import type {Metadata} from 'next'
import Image from 'next/image'
import Link from 'next/link'

import {ArrowIcon} from '@/app/components/ArrowIcon'
import {
  issueDate,
  issueDescription,
  issueDownloadUrl,
  issueLabel,
  issuePath,
  type Issue,
} from '@/app/lib/issues'
import {seoAlternates} from '@/app/lib/seo'
import {siteUrl} from '@/app/lib/site-url'
import {urlFor} from '@/sanity/lib/image'
import {sanityFetch} from '@/sanity/lib/live'
import {ISSUES_ARCHIVE_QUERY} from '@/sanity/lib/queries'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Archivio riviste',
  description:
    'Tutti i numeri di Incontri Ravvicinati, la rivista indipendente di cinema: sfoglia online o scarica il PDF di ogni numero.',
  alternates: seoAlternates(`${siteUrl}/riviste`),
}

export default async function RivistePage() {
  const {data} = await sanityFetch({query: ISSUES_ARCHIVE_QUERY})
  const issues = data as Issue[]

  return (
    <main id="main-content" className="site-container articles-page issues-page">
      <header className="articles-page__hero">
        <div className="articles-page__label">
          <p className="type-meta">Archivio / Numeri</p>
          <span aria-hidden="true">03</span>
        </div>
        <h1>Riviste</h1>
        <p className="articles-page__intro">
          Tutti i numeri di Incontri Ravvicinati: sfogliali online oppure scarica il PDF.
        </p>
      </header>

      {issues.length ? (
        <ol className="issues-archive">
          {issues.map((issue) => {
            const label = issueLabel(issue)
            const readerPath = issuePath(issue)
            const downloadUrl = issueDownloadUrl(issue)
            const title = issue.title?.trim() || 'Incontri Ravvicinati'

            return (
              <li key={issue._id} className="issues-archive__item">
                {issue.coverImage ? (
                  <div className="issues-archive__cover">
                    <Image
                      src={urlFor(issue.coverImage).width(900).height(1200).fit('crop').auto('format').url()}
                      alt={issue.coverImage.alt?.trim() || `Copertina ${title} ${label}`}
                      fill
                      sizes="(max-width: 767px) 100vw, 33vw"
                    />
                  </div>
                ) : null}
                <div className="issues-archive__content">
                  <p className="issues-archive__number">{label}</p>
                  <h2>{readerPath && downloadUrl ? <Link href={readerPath}>{title}</Link> : title}</h2>
                  <p className="type-meta">
                    {issueDate(issue)}
                    {issue.pageCount ? ` · ${issue.pageCount} pagine` : ''}
                  </p>
                  <p className="issues-archive__description">{issueDescription(issue)}</p>
                  {downloadUrl ? (
                    <div className="issues-archive__actions">
                      {readerPath ? (
                        <Link className="issue-hero__download type-meta" href={readerPath}>
                          Sfoglia la rivista <ArrowIcon />
                        </Link>
                      ) : null}
                      <a className="issue-hero__download issue-hero__download--secondary type-meta" href={downloadUrl}>
                        Scarica PDF <ArrowIcon direction="down" />
                      </a>
                    </div>
                  ) : (
                    <p className="issue-hero__pdf-missing type-meta">PDF non disponibile</p>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
      ) : (
        <p className="issues-archive__empty">Presto il primo numero in versione digitale.</p>
      )}
    </main>
  )
}
