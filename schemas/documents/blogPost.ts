import {defineField, defineType} from 'sanity'

// Стаття блогу. Усі тексти двомовні (uk/ru), slug — окремий на кожну мову,
// тіло — Rich Text (окремо для кожної мови).
export default defineType({
  name: 'blogPost',
  title: 'Стаття блогу',
  type: 'document',
  fieldsets: [
    {name: 'content', title: 'Контент', options: {collapsible: true}},
    {name: 'bodyUk', title: 'Текст (UK)', options: {collapsible: true}},
    {name: 'bodyRu', title: 'Текст (RU)', options: {collapsible: true}},
  ],
  fields: [
    defineField({
      name: 'title',
      title: 'Заголовок',
      type: 'localeString',
      fieldset: 'content',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'excerpt',
      title: 'Короткий опис',
      type: 'localeText',
      fieldset: 'content',
    }),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      fieldset: 'content',
      description: 'Єдиний для обох мов. Генерується з української назви.',
      options: {source: 'title.uk', maxLength: 96},
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'coverImage',
      title: 'Обкладинка',
      type: 'image',
      fieldset: 'content',
      options: {hotspot: true},
      fields: [
        {
          name: 'alt',
          type: 'localeString',
          title: 'Alt',
          description: 'Якщо порожньо — фронтенд підставить заголовок статті.',
        },
      ],
    }),
    defineField({
      name: 'publishedAt',
      title: 'Дата публікації',
      type: 'datetime',
      fieldset: 'content',
      initialValue: () => new Date().toISOString(),
    }),

    // Тіло статті — окремий Rich Text на кожну мову.
    defineField({name: 'bodyUk', title: 'Текст (UK)', type: 'blockContent', fieldset: 'bodyUk'}),
    defineField({name: 'bodyRu', title: 'Текст (RU)', type: 'blockContent', fieldset: 'bodyRu'}),

    // SEO
    defineField({name: 'seo', title: 'SEO', type: 'seo'}),
  ],
  orderings: [
    {
      title: 'Дата публікації (спочатку нові)',
      name: 'publishedDesc',
      by: [{field: 'publishedAt', direction: 'desc'}],
    },
  ],
  preview: {
    select: {title: 'title.uk', media: 'coverImage', date: 'publishedAt'},
    prepare({title, media, date}) {
      return {
        title: title || 'Стаття',
        subtitle: date ? new Date(date).toLocaleDateString('uk-UA') : '',
        media,
      }
    },
  },
})
