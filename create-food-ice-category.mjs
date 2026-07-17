// Безпечно створює лише категорію «Харчовий лід» (food-ice), не чіпаючи інші
// дані. Потрібно, бо на сайті 3 категорії (lib/categories.js), а в CMS були
// заведені лише 2 (dry-ice, ice-box).
//
// Запуск:  SANITY_WRITE_TOKEN=... SANITY_STUDIO_PROJECT_ID=... node create-food-ice-category.mjs
// (значення можна взяти з .env або зі студії Sanity)
import 'dotenv/config'
import {createClient} from '@sanity/client'

const projectId = process.env.SANITY_STUDIO_PROJECT_ID
const dataset = process.env.SANITY_STUDIO_DATASET || 'production'
const token = process.env.SANITY_WRITE_TOKEN

if (!projectId || !token) {
  console.error('Потрібні SANITY_STUDIO_PROJECT_ID та SANITY_WRITE_TOKEN (у .env або env).')
  process.exit(1)
}

const client = createClient({projectId, dataset, token, apiVersion: '2024-01-01', useCdn: false})

const catFood = {
  _id: 'category-food-ice',
  _type: 'category',
  key: 'food-ice',
  title: {_type: 'localeString', uk: 'Харчовий лід', ru: 'Пищевой лёд'},
}

// createIfNotExists — не перезаписує, якщо категорія вже є.
client
  .createIfNotExists(catFood)
  .then((res) => console.log('OK: категорія food-ice готова →', res._id))
  .catch((err) => {
    console.error('Помилка:', err.message)
    process.exit(1)
  })
