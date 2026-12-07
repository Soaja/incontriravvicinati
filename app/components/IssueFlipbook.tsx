'use client'

import {useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent} from 'react'
import type {PDFDocumentProxy} from 'pdfjs-dist'

import {ArrowIcon} from './ArrowIcon'

type IssueFlipbookProps = {
  pdfUrl: string
  title: string
  downloadUrl: string | null
}

type Status = 'loading' | 'ready' | 'error'
/** One screen of the reader: a page per side, null where a side is empty. */
type View = [number | null, number | null]

/** Below this reader width pages are shown one at a time. */
const SPREAD_MIN_WIDTH = 760
const MAX_CACHED_PAGES = 14

function buildViews(pageCount: number, spread: boolean): View[] {
  if (!spread) return Array.from({length: pageCount}, (_, index) => [null, index + 1])

  // Like a printed magazine: the cover alone on the right, then facing pages.
  const views: View[] = [[null, 1]]
  for (let page = 2; page <= pageCount; page += 2) {
    views.push([page, page + 1 <= pageCount ? page + 1 : null])
  }
  return views
}

export function IssueFlipbook({pdfUrl, title, downloadUrl}: IssueFlipbookProps) {
  const readerRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const slotRefs = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)]
  const pdfRef = useRef<PDFDocumentProxy | null>(null)
  const renderCache = useRef(new Map<string, Promise<HTMLCanvasElement>>())
  const readyCache = useRef(new Map<string, HTMLCanvasElement>())
  const pointerStart = useRef<{x: number; y: number} | null>(null)

  const [status, setStatus] = useState<Status>('loading')
  const [pageCount, setPageCount] = useState(0)
  const [pageRatio, setPageRatio] = useState(1.414)
  const [readerWidth, setReaderWidth] = useState(0)
  const [maxHeight, setMaxHeight] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [canFullscreen, setCanFullscreen] = useState(false)

  const spread = readerWidth >= SPREAD_MIN_WIDTH
  const views = useMemo(() => buildViews(pageCount, spread), [pageCount, spread])
  const viewIndex = Math.max(
    0,
    views.findIndex(([left, right]) => left === currentPage || right === currentPage),
  )
  const view = views[viewIndex] ?? [null, 1]
  const pagesPerView = spread ? 2 : 1
  const pageWidth = Math.max(
    0,
    Math.floor(Math.min(readerWidth / pagesPerView, maxHeight > 0 ? maxHeight / pageRatio : Infinity)),
  )
  const pageHeight = Math.floor(pageWidth * pageRatio)

  // Load the PDF only in the browser; pdf.js parses it in a worker.
  useEffect(() => {
    let cancelled = false
    let loadingTask: {destroy: () => Promise<void>} | null = null

    async function load() {
      try {
        const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
        pdfjs.GlobalWorkerOptions.workerSrc = new URL(
          'pdfjs-dist/legacy/build/pdf.worker.min.mjs',
          import.meta.url,
        ).toString()
        const task = pdfjs.getDocument({url: pdfUrl})
        loadingTask = task
        const pdf = await task.promise
        if (cancelled) return
        const firstPage = await pdf.getPage(1)
        const viewport = firstPage.getViewport({scale: 1})
        if (cancelled) return
        pdfRef.current = pdf
        setPageRatio(viewport.height / viewport.width)
        setPageCount(pdf.numPages)
        setStatus('ready')
      } catch {
        if (!cancelled) setStatus('error')
      }
    }

    load()
    const cache = renderCache.current
    const ready = readyCache.current
    return () => {
      cancelled = true
      cache.clear()
      ready.clear()
      pdfRef.current = null
      void loadingTask?.destroy()
    }
  }, [pdfUrl])

  // Fit the pages to the available width and to the visible height.
  useEffect(() => {
    const reader = readerRef.current
    if (!reader) return

    const measure = () => {
      const fullscreen = document.fullscreenElement === reader
      const style = window.getComputedStyle(reader)
      setReaderWidth(
        reader.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight),
      )
      setMaxHeight(fullscreen ? window.innerHeight - 96 : Math.min(window.innerHeight * 0.8, 1200))
      setIsFullscreen(fullscreen)
    }

    setCanFullscreen(Boolean(document.fullscreenEnabled))
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(reader)
    window.addEventListener('resize', measure)
    document.addEventListener('fullscreenchange', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
      document.removeEventListener('fullscreenchange', measure)
    }
  }, [status])

  const renderPage = useCallback(
    (pageNumber: number) => {
      const pdf = pdfRef.current
      if (!pdf || pageWidth <= 0) return null
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
      const key = `${pageNumber}:${pageWidth}:${pixelRatio}`
      const cached = renderCache.current.get(key)
      if (cached) return {key, promise: cached}

      const promise = (async () => {
        const page = await pdf.getPage(pageNumber)
        const base = page.getViewport({scale: 1})
        const viewport = page.getViewport({scale: (pageWidth * pixelRatio) / base.width})
        const canvas = document.createElement('canvas')
        canvas.width = Math.floor(viewport.width)
        canvas.height = Math.floor(viewport.height)
        canvas.setAttribute('aria-hidden', 'true')
        await page.render({canvas, viewport}).promise
        readyCache.current.set(key, canvas)
        return canvas
      })()

      renderCache.current.set(key, promise)
      promise.catch(() => renderCache.current.delete(key))
      // Bound memory: forget the oldest rendered pages.
      while (renderCache.current.size > MAX_CACHED_PAGES) {
        const oldest = renderCache.current.keys().next().value as string
        renderCache.current.delete(oldest)
        readyCache.current.delete(oldest)
      }
      return {key, promise}
    },
    [pageWidth],
  )

  // Paint the current view, then prepare the neighbouring ones.
  useEffect(() => {
    if (status !== 'ready' || pageWidth <= 0) return
    let cancelled = false

    view.forEach((pageNumber, side) => {
      const slot = slotRefs[side].current
      if (!slot) return
      if (pageNumber === null) {
        slot.replaceChildren()
        return
      }
      const job = renderPage(pageNumber)
      if (!job) return
      const ready = readyCache.current.get(job.key)
      if (ready) {
        slot.replaceChildren(ready)
        return
      }
      slot.replaceChildren()
      job.promise.then((canvas) => {
        if (!cancelled) slot.replaceChildren(canvas)
      }, () => undefined)
    })

    for (const neighbour of [views[viewIndex + 1], views[viewIndex - 1]]) {
      neighbour?.forEach((pageNumber) => {
        if (pageNumber !== null) renderPage(pageNumber)?.promise.catch(() => undefined)
      })
    }

    return () => {
      cancelled = true
    }
    // slotRefs are stable refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, view, views, viewIndex, pageWidth, renderPage])

  const turn = useCallback(
    (direction: 1 | -1) => {
      const target = views[viewIndex + direction]
      if (!target) return

      // Fold the outgoing page around the spine while the next view appears below it.
      const stage = stageRef.current
      const outgoing = slotRefs[direction === 1 ? 1 : 0].current ?? slotRefs[1].current
      const canvas = outgoing?.querySelector('canvas')
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      if (stage && outgoing && canvas && !reducedMotion) {
        const overlay = document.createElement('div')
        overlay.className = `issue-reader__fold issue-reader__fold--${direction === 1 ? 'next' : 'prev'}`
        overlay.style.left = `${outgoing.offsetLeft}px`
        overlay.style.top = `${outgoing.offsetTop}px`
        overlay.style.width = `${outgoing.offsetWidth}px`
        overlay.style.height = `${outgoing.offsetHeight}px`
        overlay.append(canvas)
        overlay.addEventListener('animationend', () => overlay.remove(), {once: true})
        stage.append(overlay)
        window.setTimeout(() => overlay.remove(), 1200)
      }

      setCurrentPage(target[0] ?? target[1] ?? 1)
    },
    // slotRefs are stable refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [views, viewIndex],
  )

  useEffect(() => {
    if (status !== 'ready') return
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target?.closest('input, textarea, select, [contenteditable="true"], dialog')) return
      if (event.key === 'ArrowRight') turn(1)
      if (event.key === 'ArrowLeft') turn(-1)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [status, turn])

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    pointerStart.current = {x: event.clientX, y: event.clientY}
  }

  function onPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    const start = pointerStart.current
    pointerStart.current = null
    if (!start) return
    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      turn(dx < 0 ? 1 : -1)
      return
    }
    // A tap or click on the right half goes forward, on the left half back.
    if (Math.abs(dx) < 10 && Math.abs(dy) < 10) {
      const bounds = event.currentTarget.getBoundingClientRect()
      turn(event.clientX - bounds.left > bounds.width / 2 ? 1 : -1)
    }
  }

  function toggleFullscreen() {
    const reader = readerRef.current
    if (!reader) return
    if (document.fullscreenElement) void document.exitFullscreen()
    else void reader.requestFullscreen?.()
  }

  const shownPages = view.filter((page): page is number => page !== null)
  const pageStatus = shownPages.length
    ? `${shownPages.length > 1 ? 'Pagine' : 'Pagina'} ${shownPages.join('–')} di ${pageCount}`
    : ''

  if (status === 'error') {
    return (
      <div className="issue-reader issue-reader--error">
        <p>Non è stato possibile aprire la rivista sfogliabile.</p>
        {downloadUrl ? (
          <a className="type-meta" href={downloadUrl}>
            Scarica il PDF <ArrowIcon direction="down" />
          </a>
        ) : null}
      </div>
    )
  }

  return (
    <div
      ref={readerRef}
      className={`issue-reader${isFullscreen ? ' issue-reader--fullscreen' : ''}`}
      role="region"
      aria-roledescription="rivista sfogliabile"
      aria-label={title}
    >
      {status === 'loading' ? (
        <p className="issue-reader__loading type-meta" role="status">
          Caricamento della rivista…
        </p>
      ) : (
        <>
          <div
            ref={stageRef}
            className={`issue-reader__stage${spread ? ' issue-reader__stage--spread' : ''}`}
            style={{height: pageHeight || undefined}}
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
            onPointerCancel={() => (pointerStart.current = null)}
          >
            {(spread ? [0, 1] : [1]).map((side) => (
              <div
                key={side}
                ref={slotRefs[side]}
                className={`issue-reader__page${view[side] === null ? ' issue-reader__page--blank' : ''}`}
                style={{width: pageWidth || undefined, height: pageHeight || undefined}}
              />
            ))}
          </div>

          <div className="issue-reader__controls type-meta">
            <button type="button" onClick={() => turn(-1)} disabled={viewIndex === 0} aria-label="Pagina precedente">
              <ArrowIcon direction="left" /> <span>Indietro</span>
            </button>
            <p aria-live="polite">{pageStatus}</p>
            <button type="button" onClick={() => turn(1)} disabled={viewIndex >= views.length - 1} aria-label="Pagina successiva">
              <span>Avanti</span> <ArrowIcon direction="right" />
            </button>
          </div>

          <div className="issue-reader__tools type-meta">
            <label>
              <span className="sr-only">Vai alla pagina</span>
              <input
                type="range"
                min={1}
                max={Math.max(1, pageCount)}
                value={currentPage}
                onChange={(event) => setCurrentPage(Number(event.target.value))}
                aria-valuetext={pageStatus}
              />
            </label>
            {canFullscreen ? (
              <button type="button" onClick={toggleFullscreen}>
                {isFullscreen ? 'Esci da schermo intero' : 'Schermo intero'}
              </button>
            ) : null}
          </div>
        </>
      )}
    </div>
  )
}
