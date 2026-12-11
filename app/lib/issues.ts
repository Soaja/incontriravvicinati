import type {SanityImageSource} from '@sanity/image-url'

export type Issue = {
  _id: string
  title: string | null
  issueNumber: number | null
  publicationDate: string | null
  description: string | null
  pageCount: number | null
  coverImage: (SanityImageSource & {alt?: string | null}) | null
  pdfUrl: string | null
  flipbookUrl?: string | null
}

/** Shown only while the issue has no "Descrizione" in Sanity. */
export const fallbackIssueDescription =
  "Il numero d’esordio di Incontri Ravvicinati è dedicato alla Mostra del Cinema di Venezia e ai grandi protagonisti dell’83ª edizione (02/09–12/09). Quale migliore occasione per inaugurare il nostro progetto. Scoprila scaricandola qui sotto!"

const dateFormatter = new Intl.DateTimeFormat('it-IT', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

export function issueDescription(issue: Pick<Issue, 'description'>) {
  return issue.description?.trim() || fallbackIssueDescription
}

export function issueDate(issue: Pick<Issue, 'publicationDate'>) {
  return issue.publicationDate
    ? dateFormatter.format(new Date(`${issue.publicationDate}T00:00:00Z`))
    : 'Data non disponibile'
}

export function issueLabel(issue: Pick<Issue, 'issueNumber'>) {
  return issue.issueNumber !== null ? `N. ${String(issue.issueNumber).padStart(2, '0')}` : 'Numero'
}

/** Page with the page-turning reader of an issue. */
export function issuePath(issue: Pick<Issue, 'issueNumber'>) {
  return issue.issueNumber !== null ? `/riviste/${issue.issueNumber}` : null
}

/** Heyzine embed URL, only for https links on heyzine.com. */
export function issueFlipbookEmbedUrl(issue: Pick<Issue, 'flipbookUrl'>) {
  if (!issue.flipbookUrl) return null
  try {
    const url = new URL(issue.flipbookUrl.trim())
    if (url.protocol !== 'https:') return null
    if (url.hostname !== 'heyzine.com' && !url.hostname.endsWith('.heyzine.com')) return null
    return url.toString()
  } catch {
    return null
  }
}

export function issueDownloadUrl(issue: Pick<Issue, 'pdfUrl' | 'issueNumber'>) {
  if (!issue.pdfUrl) return null
  const number = issue.issueNumber !== null ? String(issue.issueNumber).padStart(2, '0') : ''
  return `${issue.pdfUrl}?dl=${encodeURIComponent(`Incontri-Ravvicinati-n${number}.pdf`)}`
}
