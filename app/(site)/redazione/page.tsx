import type {SanityImageSource} from '@sanity/image-url'
import type {Metadata} from 'next'
import Link from 'next/link'
import {seoAlternates} from '@/app/lib/seo'
import {siteUrl} from '@/app/lib/site-url'

import {AuthorPhoto} from '@/app/components/AuthorPhoto'
import {sanityFetch} from '@/sanity/lib/live'
import {EDITORIAL_TEAM_ASSETS_QUERY} from '@/sanity/lib/queries'

export const metadata: Metadata = {
  title: 'Redazione',
  description: 'La redazione di Incontri Ravvicinati.',
  alternates: seoAlternates(`${siteUrl}/redazione`),
}

type RosterMember = {
  name: string
  role: string
  /** Other spellings used by the author document in Sanity. */
  aliases?: string[]
}

type AuthorAsset = {
  _id: string
  name: string | null
  slug: string | null
  role: string | null
  bio: string | null
  photo: (SanityImageSource & {alt?: string | null}) | null
}

const PHOTO_SIZE = 112

const direction: RosterMember[] = [
  {role: 'Direttore', name: 'Giorgio Centrella'},
  {role: 'Coordinatore editoriale', name: 'Alessandro Ritrovato'},
  {role: 'Coordinatore editoriale', name: 'Eugenio Begato'},
  {role: 'Caporedattrice', name: 'Penelope Beltrami'},
  {role: 'Caporedattore', name: 'Luca Dimauro'},
]

const artDirection: RosterMember[] = [
  {role: 'Direttrice creativa', name: 'Martina Piazza'},
  {role: 'Grafica rivista', name: 'Simone De Col'},
  {role: 'Grafica social', name: 'Pamela Vinciguerra'},
]

const editors: RosterMember[] = [
  {role: 'Redattore', name: 'Lorenzo Bertoldo'},
  {role: 'Redattore', name: 'Michele Biocotino'},
  {role: 'Redattore', name: 'Elena Cosentino'},
  {role: 'Redattore', name: 'Tommaso Clementi'},
  {role: 'Redattore', name: 'Letizia Giribaldi'},
  {role: 'Redattore', name: 'Alfonso La Manna'},
  {role: 'Redattore', name: 'Alessandro Lombardi'},
  {role: 'Redattore', name: 'Yasmine Isabella Pattaro', aliases: ['Yasmine Pattaro']},
  {role: 'Redattore', name: 'Rebecca Tassinari'},
]

const events: RosterMember[] = [
  {role: 'Eventi / Logistica', name: 'Martina Corbani'},
  {role: 'Eventi / Logistica', name: 'Maria Vittoria Ferraioli'},
  {role: 'Eventi / Logistica', name: 'Camilla Laviano'},
]

const communication: RosterMember[] = [
  {role: 'Comunicazione / Social', name: 'Angelica Salerno'},
  {role: 'Comunicazione / Social', name: 'Simone Sgambetterra'},
  {role: 'Comunicazione / Social', name: 'Francesca Suman'},
]

function normalizedName(name: string) {
  return name.normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('it-IT')
}

function authorHref(asset: AuthorAsset) {
  return `/articoli?author=${encodeURIComponent(asset.slug?.trim() || asset._id)}`
}

function MemberName({member, asset}: {member: RosterMember; asset?: AuthorAsset}) {
  return asset ? (
    <Link href={authorHref(asset)}>{member.name}</Link>
  ) : (
    member.name
  )
}

/** The biography stays available for every department, but only opens on request. */
function MemberBio({asset}: {asset?: AuthorAsset}) {
  const bio = asset?.bio?.trim()

  return bio ? (
    <details className="member-bio">
      <summary className="type-meta">Leggi la bio</summary>
      <p>{bio}</p>
    </details>
  ) : null
}

function SocialMemberName({member, asset}: {member: RosterMember; asset?: AuthorAsset}) {
  const [firstName, ...surnameParts] = member.name.split(' ')
  const name = (
    <>
      <span className="social-member-name__line">{firstName}</span>
      <span className="social-member-name__line">{surnameParts.join(' ')}</span>
    </>
  )

  return asset ? (
    <Link href={authorHref(asset)}>{name}</Link>
  ) : (
    name
  )
}

export default async function RedazionePage() {
  const {data} = await sanityFetch({
    query: EDITORIAL_TEAM_ASSETS_QUERY,
  })
  const authorAssets = data as AuthorAsset[]
  const assetsByName = new Map(
    authorAssets.flatMap((author) => (author.name ? [[normalizedName(author.name), author] as const] : [])),
  )
  const assetFor = (member: RosterMember) =>
    [member.name, ...(member.aliases ?? [])]
      .map((name) => assetsByName.get(normalizedName(name)))
      .find(Boolean)

  return (
    <main id="main-content" className="site-container redazione-page masthead-page">
      <header className="redazione-hero">
        <div className="redazione-hero__label">
          <p className="type-meta">Persone / Ruoli / Prospettive</p>
          <span aria-hidden="true">04</span>
        </div>

        <h1>La redazione</h1>
      </header>

      <section className="masthead-direction" aria-labelledby="direction-heading">
        <header className="masthead-section-header">
          <p className="type-meta">Responsabilità / 01</p>
          <h2 id="direction-heading">Direzione</h2>
        </header>

        <div className="direction-list">
          {direction.map((member, index) => {
            const asset = assetFor(member)

            return (
              <article key={member.name} className="direction-member">
                <span aria-hidden="true">0{index + 1}</span>
                <p className="type-meta">{member.role}</p>
                <h3 className="masthead-name">
                  <AuthorPhoto author={asset ?? {name: member.name}} size={PHOTO_SIZE} />
                  <MemberName member={member} asset={asset} />
                </h3>
                <MemberBio asset={asset} />
              </article>
            )
          })}
        </div>
      </section>

      <section className="masthead-art" aria-labelledby="art-direction-heading">
        <header className="masthead-section-header masthead-section-header--negative">
          <p className="type-meta">Immagine / 02</p>
          <h2 id="art-direction-heading">Grafica e Art Direction</h2>
        </header>

        <div className="art-roster">
          {artDirection.map((member, index) => {
            const asset = assetFor(member)

            return (
              <article
                key={member.name}
                className="art-roster-member"
              >
                <div className="art-roster-member__label">
                  <p className="type-meta">{member.role}</p>
                  <span aria-hidden="true">A/{String(index + 1).padStart(2, '0')}</span>
                </div>



                <h3 className="masthead-name">
                  <AuthorPhoto author={asset ?? {name: member.name}} size={PHOTO_SIZE} />
                  <MemberName member={member} asset={asset} />
                </h3>
                <MemberBio asset={asset} />
              </article>
            )
          })}
        </div>
      </section>

      <section className="masthead-editors" aria-labelledby="editors-heading">
        <header className="masthead-section-header">
          <p className="type-meta">Testi / 03</p>
          <h2 id="editors-heading">Redattori</h2>
        </header>

        <ol className="editors-roster">
          {editors.map((member, index) => {
            const asset = assetFor(member)

            return (
              <li key={member.name}>
                <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                <p className="type-meta">{member.role}</p>
                <h3 className="masthead-name">
                  <AuthorPhoto author={asset ?? {name: member.name}} size={PHOTO_SIZE} />
                  <MemberName member={member} asset={asset} />
                </h3>
                <MemberBio asset={asset} />
              </li>
            )
          })}
        </ol>
      </section>

      <section className="masthead-social masthead-events" aria-labelledby="events-heading">
        <header className="masthead-section-header">
          <p className="type-meta">Organizzazione / 04</p>
          <h2 id="events-heading">Eventi e logistica</h2>
        </header>

        <ul className="social-roster">
          {events.map((member, index) => {
            const asset = assetFor(member)

            return (
              <li key={member.name}>
                <span aria-hidden="true">E/{String(index + 1).padStart(2, '0')}</span>
                <h3 className="masthead-name">
                  <AuthorPhoto author={asset ?? {name: member.name}} size={PHOTO_SIZE} />
                  <SocialMemberName member={member} asset={asset} />
                </h3>
                <p className="type-meta">{member.role}</p>
                <MemberBio asset={asset} />
              </li>
            )
          })}
        </ul>
      </section>

      <section className="masthead-social" aria-labelledby="social-heading">
        <header className="masthead-section-header">
          <p className="type-meta">Relazioni / 05</p>
          <h2 id="social-heading">Comunicazione e Social</h2>
        </header>

        <ul className="social-roster">
          {communication.map((member, index) => {
            const asset = assetFor(member)

            return (
              <li key={member.name}>
                <span aria-hidden="true">S/{String(index + 1).padStart(2, '0')}</span>
                <h3 className="masthead-name">
                  <AuthorPhoto author={asset ?? {name: member.name}} size={PHOTO_SIZE} />
                  <SocialMemberName member={member} asset={asset} />
                </h3>
                <p className="type-meta">{member.role}</p>
                <MemberBio asset={asset} />
              </li>
            )
          })}
        </ul>
      </section>
    </main>
  )
}
