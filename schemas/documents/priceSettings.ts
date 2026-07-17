import {defineArrayMember, defineField, defineType} from 'sanity'

// Singleton-документ налаштувань калькулятора/цін.
// ЄДИНЕ джерело тарифів для калькулятора головної сторінки та каталогу.
export default defineType({
  name: 'priceSettings',
  title: 'Налаштування цін',
  type: 'document',
  fields: [
    // Тарифна сітка сухого льоду (грн/кг за діапазонами ваги).
    defineField({
      name: 'dryIceTiers',
      title: 'Тарифи сухого льоду (грн/кг)',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'tier',
          fields: [
            {name: 'min', title: 'Від (кг)', type: 'number', validation: (R) => R.required()},
            {name: 'max', title: 'До (кг)', type: 'number', validation: (R) => R.required()},
            {name: 'price', title: 'Ціна (грн/кг)', type: 'number', validation: (R) => R.required()},
          ],
          preview: {
            select: {min: 'min', max: 'max', price: 'price'},
            prepare({min, max, price}) {
              return {title: `${min}–${max} кг`, subtitle: `${price} грн/кг`}
            },
          },
        }),
      ],
      validation: (Rule) => Rule.required().min(1),
    }),

    // Діапазон повзунка ваги на головній (кг).
    defineField({
      name: 'dryIceRange',
      title: 'Діапазон ваги (повзунок на головній)',
      type: 'object',
      fields: [
        {name: 'min', title: 'Мін (кг)', type: 'number', initialValue: 5},
        {name: 'max', title: 'Макс (кг)', type: 'number', initialValue: 500},
        {name: 'step', title: 'Крок (кг)', type: 'number', initialValue: 5},
      ],
    }),

    // Доступні розміри гранул.
    defineField({
      name: 'granuleSizes',
      title: 'Розміри гранул',
      type: 'array',
      of: [defineArrayMember({type: 'string'})],
      description: 'Напр. 19 мм, 16 мм, 3 мм.',
    }),

    // Дискретні ваги для каталогу (штучні фасування сухого льоду).
    defineField({
      name: 'catalogWeights',
      title: 'Ваги каталогу (кг)',
      type: 'array',
      of: [defineArrayMember({type: 'number'})],
      description: 'Напр. 5, 10, 20, 50.',
    }),

    // Ціни термобоксів.
    defineField({
      name: 'boxPrices',
      title: 'Ціни термобоксів',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'boxPrice',
          fields: [
            {name: 'size', title: 'Розмір (кг)', type: 'number', validation: (R) => R.required()},
            {name: 'price', title: 'Ціна (грн)', type: 'number', validation: (R) => R.required()},
          ],
          preview: {
            select: {size: 'size', price: 'price'},
            prepare({size, price}) {
              return {title: `${size} кг`, subtitle: `${price} грн`}
            },
          },
        }),
      ],
    }),
  ],
  preview: {
    prepare() {
      return {title: 'Налаштування цін'}
    },
  },
})
