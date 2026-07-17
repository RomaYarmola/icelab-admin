import {defineField, defineType} from 'sanity'

// Двомовний багаторядковий текст { uk, ru } — короткі/повні описи.
export default defineType({
  name: 'localeText',
  title: 'Двомовний текст',
  type: 'object',
  fields: [
    defineField({name: 'uk', title: 'Українська', type: 'text', rows: 3}),
    defineField({name: 'ru', title: 'Російська', type: 'text', rows: 3}),
  ],
  preview: {
    select: {uk: 'uk', ru: 'ru'},
    prepare({uk, ru}) {
      const text = uk || ru || '—'
      return {
        title: text.length > 60 ? text.slice(0, 60) + '…' : text,
        subtitle: uk && ru ? 'uk + ru' : 'одна мова',
      }
    },
  },
})
