import {defineArrayMember, defineType} from 'sanity'

// Rich Text (Portable Text) для однієї мови статті блогу.
// Підтримує: заголовки, списки, цитати, жирний/курсив, посилання
// (зовнішні та внутрішні), зображення з підписом і alt, таблиці.
export default defineType({
  name: 'blockContent',
  title: 'Контент',
  type: 'array',
  of: [
    defineArrayMember({
      type: 'block',
      styles: [
        {title: 'Звичайний', value: 'normal'},
        {title: 'Заголовок H2', value: 'h2'},
        {title: 'Заголовок H3', value: 'h3'},
        {title: 'Заголовок H4', value: 'h4'},
        {title: 'Цитата', value: 'blockquote'},
      ],
      lists: [
        {title: 'Маркований список', value: 'bullet'},
        {title: 'Нумерований список', value: 'number'},
      ],
      marks: {
        decorators: [
          {title: 'Жирний', value: 'strong'},
          {title: 'Курсив', value: 'em'},
          {title: 'Підкреслений', value: 'underline'},
        ],
        annotations: [
          {
            name: 'link',
            type: 'object',
            title: 'Зовнішнє посилання',
            fields: [
              {
                name: 'href',
                type: 'url',
                title: 'URL',
                validation: (Rule) =>
                  Rule.uri({allowRelative: true, scheme: ['http', 'https', 'mailto', 'tel']}),
              },
              {
                name: 'blank',
                type: 'boolean',
                title: 'Відкривати в новій вкладці',
                initialValue: true,
              },
            ],
          },
          {
            name: 'internalLink',
            type: 'object',
            title: 'Внутрішнє посилання',
            description: 'Посилання на товар або статтю блогу.',
            fields: [
              {
                name: 'reference',
                type: 'reference',
                title: 'Документ',
                to: [{type: 'product'}, {type: 'blogPost'}],
              },
            ],
          },
        ],
      },
    }),

    // Зображення з підписом і alt (двомовні).
    defineArrayMember({
      type: 'image',
      title: 'Зображення',
      options: {hotspot: true},
      fields: [
        {
          name: 'alt',
          type: 'localeString',
          title: 'Alt (двомовний)',
          description: 'Якщо порожньо — фронтенд підставить заголовок статті.',
        },
        {name: 'caption', type: 'localeString', title: 'Підпис (двомовний)'},
      ],
    }),

    // Таблиця.
    defineArrayMember({type: 'tableBlock', title: 'Таблиця'}),
  ],
})
