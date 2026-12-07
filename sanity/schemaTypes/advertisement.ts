import {defineArrayMember, defineField, defineType} from 'sanity'

export const advertisementPlacements = [
  {value: 'homepage', title: 'Homepage (tra le sezioni)'},
  {value: 'article', title: 'Articolo (dopo il testo)'},
] as const

export const advertisement = defineType({
  name: 'advertisement',
  title: 'Pubblicità',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Nome interno',
      type: 'string',
      description: 'Solo per la redazione (es. inserzionista e campagna); non appare sul sito.',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'active',
      title: 'Attiva',
      type: 'boolean',
      initialValue: true,
    }),
    defineField({
      name: 'placements',
      title: 'Posizioni',
      type: 'array',
      of: [defineArrayMember({type: 'string'})],
      options: {list: advertisementPlacements.map(({value, title}) => ({value, title})), layout: 'grid'},
      validation: (rule) => rule.required().min(1).unique(),
    }),
    defineField({
      name: 'image',
      title: 'Immagine (desktop)',
      type: 'image',
      description: 'Formato orizzontale consigliato: 1200 × 300 px.',
      options: {hotspot: true},
      fields: [
        defineField({
          name: 'alt',
          title: 'Testo alternativo',
          type: 'string',
          validation: (rule) => rule.required(),
        }),
      ],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'mobileImage',
      title: 'Immagine (telefono)',
      type: 'image',
      description: 'Facoltativa. Formato consigliato: 600 × 500 px. Se manca, si usa l’immagine desktop.',
      options: {hotspot: true},
    }),
    defineField({
      name: 'url',
      title: 'Link',
      type: 'url',
      validation: (rule) => rule.uri({scheme: ['http', 'https']}),
    }),
    defineField({name: 'startDate', title: 'Inizio', type: 'datetime'}),
    defineField({
      name: 'endDate',
      title: 'Fine',
      type: 'datetime',
      validation: (rule) =>
        rule.custom((value, context) => {
          const start = context.document?.startDate as string | undefined
          return !value || !start || value > start ? true : 'La fine deve essere successiva all’inizio.'
        }),
    }),
  ],
  preview: {
    select: {title: 'title', active: 'active', media: 'image'},
    prepare({title, active, media}) {
      return {title, subtitle: active ? 'Attiva' : 'Non attiva', media}
    },
  },
})
