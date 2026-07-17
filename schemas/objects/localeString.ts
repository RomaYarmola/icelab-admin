import {defineField, defineType} from 'sanity'

// Двомовний рядок { uk, ru } — коротке поле (назва, підпис тощо).
// Ключі uk/ru збігаються з локалями фронтенду (next-intl).
export default defineType({
  name: 'localeString',
  title: 'Двомовний рядок',
  type: 'object',
  fields: [
    defineField({name: 'uk', title: 'Українська', type: 'string'}),
    defineField({name: 'ru', title: 'Російська', type: 'string'}),
  ],
  preview: {
    select: {uk: 'uk', ru: 'ru'},
    prepare({uk, ru}) {
      return {
        title: uk || ru || '—',
        subtitle: uk && ru ? 'uk + ru' : 'одна мова',
      }
    },
  },
})
