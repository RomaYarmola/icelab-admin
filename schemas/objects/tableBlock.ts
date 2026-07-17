import {defineArrayMember, defineField, defineType} from 'sanity'

// Проста таблиця для контенту блогу: масив рядків, кожен — масив комірок.
export default defineType({
  name: 'tableBlock',
  title: 'Таблиця',
  type: 'object',
  fields: [
    defineField({
      name: 'rows',
      title: 'Рядки',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'tableRow',
          title: 'Рядок',
          fields: [
            defineField({
              name: 'cells',
              title: 'Комірки',
              type: 'array',
              of: [defineArrayMember({type: 'string', title: 'Комірка'})],
            }),
          ],
          preview: {
            select: {cells: 'cells'},
            prepare({cells}) {
              const arr = Array.isArray(cells) ? cells : []
              return {
                title: arr[0] || 'Порожній рядок',
                subtitle: `Комірок: ${arr.length}`,
              }
            },
          },
        }),
      ],
    }),
  ],
  preview: {
    select: {rows: 'rows'},
    prepare({rows}) {
      const count = Array.isArray(rows) ? rows.length : 0
      return {title: 'Таблиця', subtitle: `Рядків: ${count}`}
    },
  },
})
