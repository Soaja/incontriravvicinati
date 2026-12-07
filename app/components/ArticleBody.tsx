import type {SanityImageSource} from '@sanity/image-url'
import Image from 'next/image'
import {PortableText, type PortableTextBlock, type PortableTextComponents} from 'next-sanity'

import {getSanityImageUrl, hasValidImageReference, imageDimensions} from '@/sanity/lib/image'

type ArticleBodyImage = SanityImageSource & {
  alt?: string | null
  caption?: string | null
  credit?: string | null
  fullWidth?: boolean | null
  asset?: {
    metadata?: {
      dimensions?: {width?: number; height?: number}
      lqip?: string
    }
  }
}

function BodyImage({value, title}: {value: ArticleBodyImage; title: string}) {
  if (!hasValidImageReference(value)) {
    return null
  }

  const asset = value.asset

  if (!asset || typeof asset !== 'object') {
    return null
  }

  const {width, height} = imageDimensions(value)
  const lqip = asset.metadata?.lqip
  const imageUrl = getSanityImageUrl(value, (imageBuilder) =>
    imageBuilder.width(1400).auto('format').url(),
  )

  if (!imageUrl) {
    return null
  }

  return (
    <figure className={`article-body__figure${value.fullWidth ? ' article-body__figure--full-width' : ''}`}>
      <Image
        src={imageUrl}
        alt={value.alt?.trim() || title}
        width={width}
        height={height}
        sizes={value.fullWidth ? '(max-width: 767px) 100vw, 1200px' : '(max-width: 767px) 100vw, 740px'}
        loading="lazy"
        placeholder={lqip ? 'blur' : 'empty'}
        blurDataURL={lqip}
      />
      {value.caption || value.credit ? <figcaption>
        {value.caption ? <span>{value.caption}</span> : null}
        {value.credit ? <span className="article-body__credit">Foto: {value.credit}</span> : null}
      </figcaption> : null}
    </figure>
  )
}

const blockComponents = {
  normal: ({children}) => <p>{children}</p>,
  h2: ({children}) => <h2>{children}</h2>,
  h3: ({children}) => <h3>{children}</h3>,
  blockquote: ({children}) => <blockquote>{children}</blockquote>,
} satisfies PortableTextComponents['block']

const portableTextComponents: PortableTextComponents = {
  block: blockComponents,
  marks: {
    strong: ({children}) => <strong>{children}</strong>,
    em: ({children}) => <em>{children}</em>,
    link: ({children, value}) => {
      const href = typeof value?.href === 'string' ? value.href : '#'
      const isExternal = /^https?:\/\//i.test(href)

      return (
        <a
          href={href}
          target={isExternal ? '_blank' : undefined}
          rel={isExternal ? 'noopener noreferrer' : undefined}
        >
          {children}
        </a>
      )
    },
  },
  list: {
    bullet: ({children}) => <ul>{children}</ul>,
    number: ({children}) => <ol>{children}</ol>,
  },
  types: {
    image: ({value}) => <BodyImage value={value as ArticleBodyImage} title="Immagine dell’articolo" />,
  },
}

/** Ranking entries ("10. 2007: Lussuria …") written as plain paragraphs in Classifiche. */
const RANKING_ENTRY = /^\s*\d{1,3}\s*[.)°]\s*\S/

function blockText(block: PortableTextBlock) {
  return Array.isArray(block.children)
    ? block.children.map((child) => (typeof child?.text === 'string' ? child.text : '')).join('')
    : ''
}

function isRankingEntry(block: PortableTextBlock) {
  const text = blockText(block).trim()
  return !block.listItem && text.length <= 160 && RANKING_ENTRY.test(text)
}

export function ArticleBody({
  value,
  title = 'Immagine dell’articolo',
  ranking = false,
}: {
  value: PortableTextBlock[]
  title?: string
  /** Render ranking entries of Classifiche articles as h2 headings. */
  ranking?: boolean
}) {
  if (!Array.isArray(value) || value.length === 0) {
    return null
  }

  const components: PortableTextComponents = {
    ...portableTextComponents,
    block: {
      ...blockComponents,
      normal: ({children, value: block}) =>
        ranking && isRankingEntry(block) ? (
          <h2 className="article-body__rank">{children}</h2>
        ) : (
          <p>{children}</p>
        ),
    },
    types: {image: ({value}) => <BodyImage value={value as ArticleBodyImage} title={title} />},
  }

  return (
    <div className="article-body">
      <PortableText value={value} components={components} />
    </div>
  )
}
