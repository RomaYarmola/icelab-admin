import {defineField, defineType} from 'sanity'

// SEO-блок з двомовними полями. Порожні поля мають fallback на фронтенді
// (ogTitle → seoTitle → назва товару тощо).
export default defineType({
  name: 'seo',
  title: 'SEO',
  type: 'object',
  options: {collapsible: true, collapsed: true},
  fields: [
    defineField({name: 'title', title: 'SEO Title', type: 'localeString'}),
    defineField({name: 'description', title: 'SEO Description', type: 'localeText'}),
    defineField({
      name: 'keywords',
      title: 'SEO Keywords',
      type: 'localeString',
      description: 'Ключові слова через кому.',
    }),
    defineField({
      name: 'canonical',
      title: 'Canonical URL',
      type: 'localeString',
      description: 'Переозначення canonical. Якщо порожньо — генерується автоматично.',
    }),
    defineField({name: 'ogTitle', title: 'OpenGraph Title', type: 'localeString'}),
    defineField({name: 'ogDescription', title: 'OpenGraph Description', type: 'localeText'}),
    defineField({
      name: 'ogImage',
      title: 'OpenGraph Image',
      type: 'image',
      options: {hotspot: true},
    }),
    defineField({name: 'twitterTitle', title: 'Twitter Title', type: 'localeString'}),
    defineField({name: 'twitterDescription', title: 'Twitter Description', type: 'localeText'}),
    defineField({
      name: 'twitterImage',
      title: 'Twitter Image',
      type: 'image',
      options: {hotspot: true},
    }),
    defineField({
      name: 'robots',
      title: 'Robots',
      type: 'string',
      options: {
        list: [
          {title: 'index, follow', value: 'index,follow'},
          {title: 'noindex, follow', value: 'noindex,follow'},
          {title: 'index, nofollow', value: 'index,nofollow'},
          {title: 'noindex, nofollow', value: 'noindex,nofollow'},
        ],
        layout: 'radio',
      },
      initialValue: 'index,follow',
    }),
  ],
})
