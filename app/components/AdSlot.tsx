import type {SanityImageSource} from '@sanity/image-url'

import {getSanityImageUrl, imageDimensions} from '@/sanity/lib/image'
import {sanityFetch} from '@/sanity/lib/live'
import {ADVERTISEMENT_QUERY} from '@/sanity/lib/queries'

type AdImage = SanityImageSource & {
  alt?: string | null
  asset?: {metadata?: {dimensions?: {width?: number; height?: number}}}
}

type Advertisement = {
  _id: string
  url: string | null
  image: AdImage | null
  mobileImage: AdImage | null
}

/** Advertising space managed in Studio → Pubblicità; renders nothing without an active ad. */
export async function AdSlot({placement}: {placement: 'homepage' | 'article'}) {
  const {data} = await sanityFetch({query: ADVERTISEMENT_QUERY, params: {placement}, stega: false})
  const ad = data as Advertisement | null
  if (!ad?.image) return null

  const desktopUrl = getSanityImageUrl(ad.image, (builder) => builder.width(1600).auto('format').url())
  if (!desktopUrl) return null
  const mobileUrl = ad.mobileImage
    ? getSanityImageUrl(ad.mobileImage, (builder) => builder.width(900).auto('format').url())
    : null
  const {width, height} = imageDimensions(ad.image)
  const alt = ad.image.alt?.trim() || 'Pubblicità'

  const creative = (
    <picture>
      {mobileUrl ? <source media="(max-width: 767px)" srcSet={mobileUrl} /> : null}
      {/* A plain img keeps the art-directed mobile source; the CDN already serves sized, optimized files. */}
      <img src={desktopUrl} alt={alt} width={width} height={height} loading="lazy" decoding="async" />
    </picture>
  )

  return (
    <aside className={`ad-slot ad-slot--${placement}`} aria-label="Pubblicità">
      <p className="ad-slot__label type-meta">Pubblicità</p>
      {ad.url ? (
        <a href={ad.url} target="_blank" rel="sponsored noopener noreferrer">
          {creative}
        </a>
      ) : (
        creative
      )}
    </aside>
  )
}
