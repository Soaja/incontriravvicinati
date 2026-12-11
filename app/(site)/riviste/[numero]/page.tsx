import type {Metadata} from 'next'
import Link from 'next/link'
import {notFound} from 'next/navigation'

import {ArrowIcon} from '@/app/components/ArrowIcon'
import {IssueFlipbook} from '@/app/components/IssueFlipbook'
import {issueDate, issueDescription, issueDownloadUrl, issueFlipbookEmbedUrl, issueLabel, type Issue} from '@/app/lib/issues'
import {metaDescription, seoAlternates} from '@/app/lib/seo'
import {siteUrl} from '@/app/lib/site-url'
import {getSanityImageUrl} from '@/sanity/lib/image'
import {sanityFetch} from '@/sanity/lib/live'
import {ISSUE_QUERY} from '@/sanity/lib/queries'

export const revalidate = 60

type Props = {params: Promise<{numero: string}>}

/** Only canonical integers ("0", "1", not "01" or "1.0") are issue URLs. */
function parseIssueNumber(value: string) {
  return /^(0|[1-9]\d{0,5})$/.test(value) ? Number(value) : null
}

async function loadIssue(numero: string) {
  const issueNumber = parseIssueNumber(numero)
  if (issueNumber === null) return null
  const {data} = await sanityFetch({query: ISSUE_QUERY, params: {issueNumber}, stega: false})
  return data as Issue | null
}

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {numero} = await params
  const issue = await loadIssue(numero)
  if (!issue) return {title: 'Numero non trovato'}

  const title = `${issue.title?.trim() || 'Incontri Ravvicinati'} ${issueLabel(issue)} · Sfoglia la rivista`
  const description = metaDescription(issueDescription(issue))
  const canonical = `${siteUrl}/riviste/${issue.issueNumber}`
  const image = getSanityImageUrl(issue.coverImage, (builder) =>
    builder.width(1200).height(630).fit('crop').auto('format').url(),
  )

  return {
    title,
    description,
    alternates: seoAlternates(canonical),
    openGraph: {
      type: 'website',
      url: canonical,
      siteName: 'Incontri Ravvicinati',
      title,
      description,
      images: image ? [{url: image, width: 1200, height: 630}] : undefined,
    },
  }
}

export default async function IssuePage({params}: Props) {
  const {numero} = await params
  const issue = await loadIssue(numero)
  if (!issue) notFound()

  const title = issue.title?.trim() || 'Incontri Ravvicinati'
  const label = issueLabel(issue)
  const downloadUrl = issueDownloadUrl(issue)
  const flipbookEmbedUrl = issueFlipbookEmbedUrl(issue)

  return (
    <main id="main-content" className="site-container issue-page">
      <nav className="article-breadcrumbs type-meta" aria-label="Percorso di navigazione">
        <ol>
          <li><Link href="/">Homepage</Link></li>
          <li><Link href="/riviste">Riviste</Link></li>
          <li><span aria-current="page">{label}</span></li>
        </ol>
      </nav>

      <header className="issue-page__header">
        <p className="issue-hero__number">{label}</p>
        <h1 className="issue-hero__title">{title}</h1>
        <p className="type-meta">
          {issueDate(issue)}
          {issue.pageCount ? ` · ${issue.pageCount} pagine` : ''}
        </p>
        <p className="issue-page__description">{issueDescription(issue)}</p>
      </header>

      {flipbookEmbedUrl ? (
        <div className="issue-reader issue-reader--embed">
          <iframe
            className="issue-reader__embed"
            src={flipbookEmbedUrl}
            title={`${title} ${label} · rivista sfogliabile`}
            allow="fullscreen; clipboard-write"
            allowFullScreen
            loading="lazy"
          />
        </div>
      ) : issue.pdfUrl ? (
        <IssueFlipbook pdfUrl={issue.pdfUrl} title={`${title} ${label}`} downloadUrl={downloadUrl} />
      ) : (
        <p className="issue-hero__pdf-missing type-meta">PDF non disponibile</p>
      )}

      <div className="issue-page__actions">
        {downloadUrl ? (
          <a className="issue-hero__download type-meta" href={downloadUrl}>
            Scarica PDF <ArrowIcon direction="down" />
          </a>
        ) : null}
        <Link className="article-back-link type-meta" href="/riviste">
          <ArrowIcon direction="left" /> Archivio riviste
        </Link>
      </div>
    </main>
  )
}
