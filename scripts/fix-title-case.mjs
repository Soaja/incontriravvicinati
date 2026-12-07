// Converts article titles stored in ALL CAPS to normal Italian capitalisation
// (proper nouns and film titles keep their capitals), for readability and SEO.
//
// Dry run (default, read-only):  node --env-file=.env.local scripts/fix-title-case.mjs
// Apply (writes to Sanity):      SANITY_API_WRITE_TOKEN=… node --env-file=.env.local scripts/fix-title-case.mjs --apply
//
// Before --apply, back up the dataset:
//   npx sanity dataset export production backups/production-YYYY-MM-DD.tar.gz
// Only the `title` field changes; slugs (URLs) are untouched. A title is only replaced when the new
// one differs from the old by letter case alone, so no wording can change by mistake.
import {createClient} from '@sanity/client'

const titles = [
  `Un'altra rivista di cinema?`,
  `Tornare a Venezia dopo la prima volta al Festival di Cannes`,
  `50 anni di Nanni Moretti: la classifica dei suoi film`,
  `I 10 Leoni d'oro più immeritati degli ultimi 25 anni`,
  `Pastiche inglese: "Ink" e il ritorno di Boyle in concorso a Venezia`,
  `Al Lido, l'apertura di Orizzonti riflette una foto sfocata`,
  `Il ruolo del sales agent nella filiera cinematografica`,
  `Le dee in esilio`,
  `"Wild Horse Nine" è un contrappunto a ogni ritratto idealizzato`,
  `La follia di Tsukamoto colpisce l'Occidente`,
  `"Succederà questa notte" non è il Moretti che ti aspetti`,
  `Il tempo non è mai stato clemente con "The Echo Chamber"`,
  `"Bucking Fastard" a chi non sogna!`,
  `"Look Back" e il prezzo per diventare mangaka`,
  `Affleck racconta storie, ma non convince`,
  `La luna di "Possible Love" brilla per ognuno solo per una notte`,
  `"L'estranea" trascina il cinema italiano verso nuovi orizzonti`,
  `"La città dei vivi" è un occasione mancata`,
  `"Naza" ricorda che un genocidio è ancora in corso`,
  `DAU: 20th Century Schizoid Man`,
  `"The Difficult Bride" rigetta gli standard di bellezza`,
  `Venezia 83: un palmarès che lascia l'amaro in bocca . . . e che crea un precedente`,
  `Primetime: la mina vagante che non ha conquistato Venezia`,
  `Il fuoco che ti porti dentro: risate amare nel nuovo film di Edoardo De Angelis`,
  `"Un bon petit soldat" ha sulle spalle le degradazioni del tardo capitalismo`,
  `Quanto sono costati i film italiani di Venezia 83?`,
  `Serpenti: cinema grottesco o realista?`,
  `I figli della scimmia: un viaggio nella paternità con un inedito Scamarcio`,
  `Al via MIX40: il meglio del cinema queer`,
  `Leviticus: l'orrore romantico che non smette di bruciare`,
  `Tra tenerezza e brutalità, il talento di Lukas Dhont è raro`,
  `Palestina 36: raccontare il passato per spiegare il presente`,
  `"L'isola dei ricordi" è un'esplosione elettrizzante di cultura pop e folklore asiatico`,
  `"Resident Evil", ovvero: come portare un videogioco direttamente in sala`,
  `Tiger: essere queer nel Giappone contemporaneo`,
  `Ragione e sentimento: hai mai detto cosa provi?`,
  `Ci avete abbandonati: un ritratto autentico sulle nuove generazioni`,
  `"Cars" è il peggior film Pixar (o forse il migliore)`,
  `"Beast": tanti muscoli e poco cuore`,
  `"Onslaught" strizza l'occhio a Carpenter, tra miscugli di genere e ritmi forsennati`,
  `Bong Joon-ho si racconta a Torino`,
  `Roma elastica, cinema plastica`,
  `Digger (o l'imprevedibile virtù di amare la falsa verità)`,
  `Lente d'ingrandimento sul mondo (e sul cinema) contemporaneo`,
  `Adults: la serie che ci fa sentire meno sbagliati di quel che pensiamo`,
  `Trainspotting: quando è andato tutto storto?`,
  `È il momento giusto per vedere "The Bibi Files"`,
  `"Un po' di luce" in una buia realtà`,
  `The Social - Il prezzo della verità: odio artificiale`,
  `Tom Cruise: più di un maratoneta`,
  `Balcanica: il volto nuovo dei confini`,
  `Zustìssia: anatomia di un paese`,
  `Ida: la ricerca di fede nella zona`,
  `Cold War: un amore senza confini durante la Guerra fredda`,
  `"Fatherland" è un distillato di rara potenza cinematografica`,
  `Shaun, vita da pecora - Operazione Z.U.C.C.A.: tremate, tremate… le pecore sono tornate!`,
  `Il colore dei soldi: un gioco da ragazzi`,
  `“Alberi erranti" e la Sardegna del realismo magico`,
  `Klara e il sole: Taika Waititi ha perso il suo tocco?`,
  `55 anni dopo "The Devils" ci dice che non è Dio quello da temere`,
  `It Ends: un esordio horror sulle paure delle nuove generazioni`,
  `"Se domani non torno": tra il dovere della memoria e i limiti del racconto`,
  `"Low Expectations": quando il piano B non è neanche un piano`,
  `Low Expectations: intervista al regista Eivind Landsvik`,
  `"Parla con me" è un invito per i ragazzi di ieri e di oggi`,
  `Imparare a ridere per poi, forse, avere paura`,
  `Gojira: ieri e oggi`,
  `"Leviathan" riflette il cielo nel mare dell'anima russa`,
  `Loveless: ritratto di una famiglia e di una nazione`,
  `Frank-N-Furter, il primo maschio performativo della storia`,
  `Minotaur: le crepe di una famiglia, le ferite di una nazione`,
  `Franciacorta: al via la prima edizione del Capriolo Film Fest`,
  `Cinquant'anni di sangue: "Carrie" e l'educazione al dolore`,
  `Ferine: un esordio horror imperfetto`,
  `50 anni di una notte d'assedio: "Distretto 13" e la violenza come piaga sociale`,
  `Al via Oltre lo Specchio Film Festival: il lato oscuro del cinema di genere`,
  `L'inquilino del terzo piano: l'incubo di Trelkowski non è ancora finito`,
  `Godzilla Minus Zero: il kaiju che non fa più paura`,
  `Lettera di un patriota ai propri cittadini: Jafar Panahi simbolo di libertà`,
  `Il canto della foresta: ricordando la meraviglia`,
  `Rodrigo Sorogoyen: tra relazioni umane e storture del potere`,
  `Il rumore delle cose nuove: sette personaggi in cerca di una seconda occasione`,
  `L'essere amato: attraversare la vita abitando il cinema`,
  `Che cosa direbbero le donne se potessero parlare? Ricordando Sebastián Lelio`,
  `"Fjord" e la polarizzazione del mondo contemporaneo`,
  `Scrooge e gli spiriti del Natale: una rilettura poco coraggiosa del classico di Dickens`,
  `Assieme a "Fjord" amerai anche questi film`,
  `Il metodo Nathan Fielder`,
  `Hunger Games: da monito del futuro a tragico specchio del presente`,
  `Filmmaker Festival 2026: un reale che sa (ancora) sognare`,
  `Cliff Booth: la nuova disavventura di David Fincher`,
  `Tra "La ragazza con la Leica" e "Une vie manifeste": quando la forma non basta`,
  `Hexe: un incantesimo privo di meraviglia`,
  `Your Name: quando il cinema diventa un viaggio`,
  `Storie parallele: un thriller d'altri tempi tra realtà e finzione`,
  `You Can See Everything: vedere tutto, non sapere niente`,
  `La passione di GTA per il cinema`,
  `Act One: la verità è un dovere morale`,
  `Incontri Ravvicinati presenta la rubrica "Incontri Industry"`,
  `Josephine: il trauma di un'infanzia rubata`,
  `"Club Kid" e l'imparare a concedersi di amarsi`,
  `"Balcanica" e il potere dell'empatia: intervista a Nicola Sorcinelli`,
  `Butterfly Jam: fiaba urbana, illusioni apparenti`,
  `"Behemoth! Una vita. Da ricomporre." che lascia indifferenti`,
  `Anything That Moves: paura e delirio a Chicago`,
  `Exit 8: l'incubo di "Eraser Head" nel labirinto di "Backrooms"`,
]

const normalize = (value) => value.normalize('NFC').trim().replace(/\s+/g, ' ')
const key = (value) => normalize(value).toLocaleUpperCase('it-IT')
const replacements = new Map(titles.map((title) => [key(title), normalize(title)]))

const apply = process.argv.includes('--apply')
const token = process.env.SANITY_API_WRITE_TOKEN
if (apply && !token) {
  console.error('Missing SANITY_API_WRITE_TOKEN (an Editor token from sanity.io/manage → API → Tokens).')
  process.exit(1)
}

const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET,
  apiVersion: '2026-08-17',
  useCdn: false,
  token,
  perspective: 'raw',
})

// With a token, drafts are included too, so an open draft cannot bring an old title back on publish.
const documents = await client.fetch(`*[_type == "article" && defined(title)]{_id, title}`)
const changes = []
const unmatched = []

for (const document of documents) {
  const replacement = replacements.get(key(document.title))
  if (!replacement) {
    if (document.title === document.title.toLocaleUpperCase('it-IT')) unmatched.push(document)
    continue
  }
  if (replacement === document.title) continue
  if (key(replacement) !== key(document.title)) throw new Error(`Unsafe change for ${document._id}`)
  changes.push({...document, replacement})
}

for (const change of changes) console.log(`${change._id}\n  - ${change.title}\n  + ${change.replacement}`)
for (const document of unmatched) console.log(`NOT IN LIST (left unchanged): ${document._id} ${document.title}`)
console.log(`\n${changes.length} title(s) to update, ${unmatched.length} all-caps title(s) not in the list.`)

if (!apply) {
  console.log('Dry run: nothing written. Add --apply to update Sanity.')
} else if (changes.length) {
  const transaction = changes.reduce(
    (tx, change) => tx.patch(change._id, (patch) => patch.set({title: change.replacement})),
    client.transaction(),
  )
  await transaction.commit({visibility: 'async'})
  console.log(`Updated ${changes.length} title(s).`)
}
