// Seed-скрипт: наповнює Sanity початковими даними (Price Settings, категорії,
// 14 товарів, приклад статті блогу). Ідемпотентний (createOrReplace за _id).
//
// Запуск:
//   1) заповніть .env (SANITY_STUDIO_PROJECT_ID, SANITY_STUDIO_DATASET, SANITY_WRITE_TOKEN)
//   2) npm run seed
//
// Зображення беруться з ../icelab-prod/public/images/products/.

import {createClient} from '@sanity/client'
import {createReadStream, readFileSync, existsSync} from 'node:fs'
import {resolve, dirname} from 'node:path'
import {fileURLToPath} from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))

// Мінімальний парсер .env (без залежностей).
function loadEnv() {
  const p = resolve(__dirname, '.env')
  if (!existsSync(p)) return
  for (const line of readFileSync(p, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (m) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
}
loadEnv()

const projectId = process.env.SANITY_STUDIO_PROJECT_ID
const dataset = process.env.SANITY_STUDIO_DATASET || 'production'
const token = process.env.SANITY_WRITE_TOKEN

if (!projectId || !token) {
  console.error('Заповніть SANITY_STUDIO_PROJECT_ID та SANITY_WRITE_TOKEN у .env')
  process.exit(1)
}

const client = createClient({projectId, dataset, token, apiVersion: '2024-01-01', useCdn: false})

const IMAGES_DIR = resolve(__dirname, '../icelab-prod/public/images/products')
const assetCache = {}
async function uploadImage(file) {
  if (assetCache[file]) return assetCache[file]
  const path = resolve(IMAGES_DIR, file)
  if (!existsSync(path)) {
    console.warn('Немає зображення:', path)
    return null
  }
  const asset = await client.assets.upload('image', createReadStream(path), {filename: file})
  assetCache[file] = asset._id
  return asset._id
}
function imageField(assetId, altUk) {
  if (!assetId) return undefined
  return {_type: 'image', asset: {_type: 'reference', _ref: assetId}, alt: {_type: 'localeString', uk: altUk, ru: altUk}}
}

// ── Конфіг товарів (той самий, що й на сайті) ─────────────────────────────
const GRANULES = ['19 мм', '16 мм', '3 мм']
const DRY_WEIGHTS = [5, 10, 20, 50]
const BOX = [
  {w: 15, main: 'ice-box.png', gallery: ['ice-box.png', 'box.png']},
  {w: 30, main: 'box.png', gallery: ['box.png', 'ice-box.png']},
]
const DRY_GALLERY = ['dry-ice.png', 'ice.png', 'ice2.png']

async function run() {
  console.log('Завантаження зображень…')
  for (const f of [...DRY_GALLERY, 'box.png', 'ice-box.png']) await uploadImage(f)

  // Категорії — усі три мають відповідати frontend (lib/categories.js).
  const catDry = {_id: 'category-dry-ice', _type: 'category', key: 'dry-ice', title: {_type: 'localeString', uk: 'Сухий лід', ru: 'Сухой лёд'}}
  const catBox = {_id: 'category-ice-box', _type: 'category', key: 'ice-box', title: {_type: 'localeString', uk: 'Термобокси для льоду', ru: 'Термобоксы для льда'}}
  const catFood = {_id: 'category-food-ice', _type: 'category', key: 'food-ice', title: {_type: 'localeString', uk: 'Харчовий лід', ru: 'Пищевой лёд'}}
  await client.createOrReplace(catDry)
  await client.createOrReplace(catBox)
  await client.createOrReplace(catFood)

  // Price Settings (singleton) — поточні константи сайту.
  await client.createOrReplace({
    _id: 'priceSettings',
    _type: 'priceSettings',
    dryIceTiers: [
      {_key: 't1', min: 5, max: 30, price: 75},
      {_key: 't2', min: 31, max: 100, price: 60},
      {_key: 't3', min: 101, max: 300, price: 60},
      {_key: 't4', min: 301, max: 500, price: 55},
    ],
    dryIceRange: {min: 5, max: 500, step: 5},
    granuleSizes: GRANULES,
    catalogWeights: DRY_WEIGHTS,
    boxPrices: [
      {_key: 'b15', size: 15, price: 500},
      {_key: 'b30', size: 30, price: 650},
    ],
  })

  // Товари сухого льоду
  let order = 1
  for (const g of GRANULES) {
    const gnum = parseInt(g, 10)
    for (const w of DRY_WEIGHTS) {
      const _id = `product-dry-${gnum}mm-${w}kg`
      const mainId = await uploadImage('dry-ice.png')
      const gallery = []
      for (const f of DRY_GALLERY) gallery.push({...imageField(await uploadImage(f), `Сухий лід ${g} ${w} кг`), _key: f})
      await client.createOrReplace({
        _id,
        _type: 'product',
        title: {_type: 'localeString', uk: `Сухий лід, ${g}, ${w} кг`, ru: `Сухой лёд, ${g}, ${w} кг`},
        shortDescription: {_type: 'localeText', uk: 'Сухий лід з високоякісної вуглекислоти.', ru: 'Сухой лёд из высококачественной углекислоты.'},
        description: {_type: 'localeText', uk: 'Сухий лід виготовлений з високоякісної вуглекислоти (CO₂).', ru: 'Сухой лёд изготовлен из высококачественной углекислоты (CO₂).'},
        slug: {_type: 'slug', current: `sukhyi-lid-${gnum}mm-${w}kg`},
        category: {_type: 'reference', _ref: 'category-dry-ice'},
        granuleSize: g,
        weight: w,
        availability: 'in-stock',
        order: order++,
        useAutoPrice: true,
        mainImage: imageField(mainId, `Сухий лід ${g} ${w} кг`),
        gallery,
      })
    }
  }

  // Термобокси
  let boxOrder = 100
  for (const b of BOX) {
    const mainId = await uploadImage(b.main)
    const gallery = []
    for (const f of b.gallery) gallery.push({...imageField(await uploadImage(f), `Бокс ${b.w} кг`), _key: f})
    await client.createOrReplace({
      _id: `product-box-${b.w}kg`,
      _type: 'product',
      title: {_type: 'localeString', uk: `Бокс для льоду, ${b.w} кг`, ru: `Бокс для льда, ${b.w} кг`},
      shortDescription: {_type: 'localeText', uk: 'Термобокс для зберігання та транспортування льоду.', ru: 'Термобокс для хранения и транспортировки льда.'},
      description: {_type: 'localeText', uk: 'Термобокс сповільнює природну сублімацію сухого льоду.', ru: 'Термобокс замедляет естественную сублимацию сухого льда.'},
      slug: {_type: 'slug', current: `termoboks-${b.w}kg`},
      category: {_type: 'reference', _ref: 'category-ice-box'},
      weight: b.w,
      availability: 'in-stock',
      order: boxOrder++,
      useAutoPrice: true,
      mainImage: imageField(mainId, `Бокс ${b.w} кг`),
      gallery,
    })
  }

  // Приклад статті блогу
  await client.createOrReplace({
    _id: 'blogPost-sample',
    _type: 'blogPost',
    title: {_type: 'localeString', uk: 'Як зберігати сухий лід', ru: 'Как хранить сухой лёд'},
    excerpt: {_type: 'localeText', uk: 'Практичні поради зі зберігання та транспортування сухого льоду.', ru: 'Практические советы по хранению и транспортировке сухого льда.'},
    slug: {_type: 'slug', current: 'yak-zberigaty-sukhyi-lid'},
    publishedAt: new Date().toISOString(),
    bodyUk: [{_type: 'block', _key: 'b1', style: 'normal', children: [{_type: 'span', _key: 's1', text: 'Сухий лід зберігають у спеціалізованих термобоксах.'}]}],
    bodyRu: [{_type: 'block', _key: 'b1', style: 'normal', children: [{_type: 'span', _key: 's1', text: 'Сухой лёд хранят в специализированных термобоксах.'}]}],
  })

  console.log('Готово: категорії, Price Settings, 14 товарів, 1 стаття.')
}

run().catch((e) => {
  console.error(e)
  process.exit(1)
})
