import {defineField, defineType} from 'sanity'

// Категорія товару (напр. сухий лід, бокси). Двомовна назва + машинний ключ,
// який використовує фронтенд/цінова логіка (dry-ice / ice-box).
export default defineType({
  name: 'category',
  title: 'Категорія',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Назва',
      type: 'localeString',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'key',
      title: 'Ключ',
      type: 'string',
      description: 'Машинний ключ для логіки цін: dry-ice, ice-box, food-ice, krioblasting.',
      options: {
        list: [
          {title: 'Сухий лід', value: 'dry-ice'},
          {title: 'Бокс для льоду', value: 'ice-box'},
          {title: 'Харчовий лід', value: 'food-ice'},
          {title: 'Чистка сухим льодом (обладнання)', value: 'krioblasting'},
          {title: 'Коробки з сухим льодом (набори)', value: 'dry-ice-box'},
        ],
      },
      validation: (Rule) => Rule.required(),
    }),
  ],
  preview: {
    select: {title: 'title.uk', key: 'key'},
    prepare({title, key}) {
      return {title: title || key, subtitle: key}
    },
  },
})
