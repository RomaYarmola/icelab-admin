import {defineField, defineType} from 'sanity'

// Товар каталогу. Усі тексти двомовні (uk/ru), slug — окремий на кожну мову.
// Ціна: useAutoPrice → рахується існуючою формулою сайту з Price Settings;
// інакше — manualPrice, введена вручну.
export default defineType({
  name: 'product',
  title: 'Товар',
  type: 'document',
  fieldsets: [
    {name: 'content', title: 'Контент', options: {collapsible: true}},
    {name: 'params', title: 'Параметри', options: {collapsible: true}},
    {name: 'price', title: 'Ціна', options: {collapsible: true}},
    {name: 'media', title: 'Медіа', options: {collapsible: true}},
  ],
  fields: [
    // Контент (двомовний)
    defineField({
      name: 'title',
      title: 'Назва',
      type: 'localeString',
      fieldset: 'content',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'shortDescription',
      title: 'Короткий опис',
      type: 'localeText',
      fieldset: 'content',
    }),
    defineField({
      name: 'description',
      title: 'Повний опис',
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

    // Параметри
    defineField({
      name: 'category',
      title: 'Категорія',
      type: 'reference',
      to: [{type: 'category'}],
      fieldset: 'params',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'granuleSize',
      title: 'Розмір гранул',
      type: 'string',
      fieldset: 'params',
      description: 'Напр. "19 мм". Для боксів — залишити порожнім.',
    }),
    defineField({
      name: 'weight',
      title: 'Вага (кг)',
      type: 'number',
      fieldset: 'params',
      validation: (Rule) => Rule.required().positive(),
    }),
    defineField({
      name: 'availability',
      title: 'Наявність',
      type: 'string',
      fieldset: 'params',
      options: {
        list: [
          {title: 'В наявності', value: 'in-stock'},
          {title: 'Немає в наявності', value: 'out-of-stock'},
        ],
        layout: 'radio',
      },
      initialValue: 'in-stock',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'order',
      title: 'Сортування',
      type: 'number',
      fieldset: 'params',
      initialValue: 0,
    }),
    defineField({
      name: 'badge',
      title: 'Плашка (промо-мітка)',
      type: 'localeString',
      fieldset: 'params',
      description:
        'Коротка кольорова мітка на картці товару: напр. «Зручно», «Хіт», «Новинка», «Готовий набір». Порожньо — без мітки.',
    }),

    // Ціна
    defineField({
      name: 'useAutoPrice',
      title: 'Автоматична ціна',
      type: 'boolean',
      fieldset: 'price',
      description:
        'Працює ЛИШЕ для сухого льоду та боксів (ціна рахується формулою сайту з Price Settings за вагою). Для інших товарів вимкніть і вкажіть ручну ціну.',
      initialValue: true,
      // Автоціну не можна вмикати для не-льодових категорій:
      // формула не знає, як їх рахувати. Блокуємо публікацію такого стану.
      validation: (Rule) =>
        Rule.custom(async (value, context) => {
          if (value !== true) return true
          const catRef = (context.document as {category?: {_ref?: string}})?.category?._ref
          if (!catRef) return true
          const client = context.getClient({apiVersion: '2024-01-01'})
          const key = await client.fetch('*[_id == $id][0].key', {id: catRef})
          if (key !== 'dry-ice' && key !== 'ice-box') {
            return 'Автоціна доступна лише для сухого льоду та боксів. Вимкніть її і вкажіть ручну ціну.'
          }
          return true
        }),
    }),
    defineField({
      name: 'manualPrice',
      title: 'Ручна ціна (грн)',
      type: 'number',
      fieldset: 'price',
      hidden: ({parent}) => parent?.useAutoPrice !== false,
      validation: (Rule) =>
        Rule.custom((value, context) => {
          const parent = context.parent as {useAutoPrice?: boolean}
          if (parent?.useAutoPrice === false && (value === undefined || value === null)) {
            return 'Вкажіть ручну ціну або увімкніть автоматичну.'
          }
          return true
        }),
    }),

    // Медіа
    defineField({
      name: 'mainImage',
      title: 'Головне зображення',
      type: 'image',
      fieldset: 'media',
      options: {hotspot: true},
      fields: [
        {
          name: 'alt',
          type: 'localeString',
          title: 'Alt',
          description: 'Якщо порожньо — фронтенд підставить назву товару.',
        },
      ],
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'gallery',
      title: 'Галерея',
      type: 'array',
      fieldset: 'media',
      of: [
        {
          type: 'image',
          options: {hotspot: true},
          fields: [
            {
              name: 'alt',
              type: 'localeString',
              title: 'Alt',
              description: 'Якщо порожньо — фронтенд підставить назву товару.',
            },
          ],
        },
      ],
    }),

    // SEO
    defineField({name: 'seo', title: 'SEO', type: 'seo'}),
  ],
  orderings: [
    {
      title: 'Сортування (order)',
      name: 'orderAsc',
      by: [{field: 'order', direction: 'asc'}],
    },
  ],
  preview: {
    select: {title: 'title.uk', weight: 'weight', media: 'mainImage'},
    prepare({title, weight, media}) {
      return {
        title: title || 'Товар',
        subtitle: weight ? `${weight} кг` : '',
        media,
      }
    },
  },
})
