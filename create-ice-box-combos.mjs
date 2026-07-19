// Створює категорію «Коробки з сухим льодом» (key: dry-ice-box) і два готові
// набори (бокс + сухий лід) на 15 кг та 30 кг. Ціна фіксована (manualPrice),
// розмір гранул — на вибір, ціна від нього не залежить. Плашка (badge) «Зручно».
// Фото — з ../icelab-prod/public/images/products.
//
// Ціна = ціна боксу + сухий лід під його об'єм за тарифом сайту (75 грн/кг у
// діапазоні 5–30 кг):
//   15 кг: 500 + 15×75 = 1 625 грн
//   30 кг: 650 + 30×75 = 2 900 грн
//
// Запуск:
//   node create-ice-box-combos.mjs --dry   ← показати, що буде зроблено
//   node create-ice-box-combos.mjs         ← реально записати в Sanity

import {createClient} from '@sanity/client'
import {createReadStream, readFileSync, existsSync} from 'node:fs'
import {resolve, dirname} from 'node:path'
import {fileURLToPath} from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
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
  console.error('Потрібні SANITY_STUDIO_PROJECT_ID та SANITY_WRITE_TOKEN у .env')
  process.exit(1)
}
const DRY = process.argv.includes('--dry')
const client = createClient({projectId, dataset, token, apiVersion: '2024-01-01', useCdn: false})

const IMAGES_DIR = resolve(__dirname, '../icelab-prod/public/images/products')
const cache = {}
async function upload(file) {
  if (cache[file]) return cache[file]
  const path = resolve(IMAGES_DIR, file)
  if (!existsSync(path)) throw new Error('Немає файлу: ' + path)
  if (DRY) return (cache[file] = `image-DRYRUN-${file}`)
  const asset = await client.assets.upload('image', createReadStream(path), {filename: file})
  return (cache[file] = asset._id)
}
function img(assetId, altUk, altRu, key) {
  const f = {_type: 'image', asset: {_type: 'reference', _ref: assetId}, alt: {_type: 'localeString', uk: altUk, ru: altRu}}
  if (key) f._key = key
  return f
}
async function gallery(files, altUk, altRu) {
  const out = []
  for (let i = 0; i < files.length; i++) out.push(img(await upload(files[i]), altUk, altRu, `g${i}`))
  return out
}

const descUk = (w, price) =>
  [
    `Готовий набір «під ключ»: пінополістироловий термобокс на ${w} кг, повністю заповнений сухим льодом. Беріть і користуйтеся — не треба окремо шукати лід і тару.`,
    '',
    'Розмір гранул — 3, 16 або 19 мм на ваш вибір, ціна не змінюється. Вкажіть потрібний розмір у коментарі до замовлення (за замовчуванням — універсальні 16 мм).',
    '',
    'У комплекті:',
    `• Термобокс ${w} кг (пінополістирол)`,
    `• ${w} кг сухого льоду з харчової CO₂`,
    '',
    `Природні втрати від сублімації — близько 10% ваги на добу. Ціна набору — ${price.toLocaleString('uk-UA')} грн (бокс + лід).`,
  ].join('\n')

const descRu = (w, price) =>
  [
    `Готовый набор «под ключ»: пенополистироловый термобокс на ${w} кг, полностью заполненный сухим льдом. Берите и пользуйтесь — не нужно отдельно искать лёд и тару.`,
    '',
    'Размер гранул — 3, 16 или 19 мм на ваш выбор, цена не меняется. Укажите нужный размер в комментарии к заказу (по умолчанию — универсальные 16 мм).',
    '',
    'В комплекте:',
    `• Термобокс ${w} кг (пенополистирол)`,
    `• ${w} кг сухого льда из пищевой CO₂`,
    '',
    `Естественные потери от сублимации — около 10% веса в сутки. Цена набора — ${price.toLocaleString('ru-RU')} грн (бокс + лёд).`,
  ].join('\n')

async function combo({id, w, price, main, gal, order}) {
  const titleUk = `Коробка з сухим льодом, ${w} кг`
  const titleRu = `Коробка с сухим льдом, ${w} кг`
  const mainId = await upload(main)
  return {
    _id: id,
    _type: 'product',
    title: {_type: 'localeString', uk: titleUk, ru: titleRu},
    shortDescription: {
      _type: 'localeText',
      uk: `Готовий набір: термобокс + ${w} кг сухого льоду. Гранули на вибір, ціна фіксована.`,
      ru: `Готовый набор: термобокс + ${w} кг сухого льда. Гранулы на выбор, цена фиксированная.`,
    },
    description: {_type: 'localeText', uk: descUk(w, price), ru: descRu(w, price)},
    slug: {_type: 'slug', current: `korobka-z-suhym-lodom-${w}kg`},
    category: {_type: 'reference', _ref: 'category-dry-ice-box'},
    weight: w,
    availability: 'in-stock',
    order,
    badge: {_type: 'localeString', uk: 'Зручно', ru: 'Удобно'},
    useAutoPrice: false,
    manualPrice: price,
    mainImage: img(mainId, titleUk, titleRu),
    gallery: await gallery(gal, titleUk, titleRu),
    seo: {
      _type: 'seo',
      title: {
        _type: 'localeString',
        uk: `Коробка з сухим льодом ${w} кг купити — набір бокс + лід | IceLab`,
        ru: `Коробка с сухим льдом ${w} кг купить — набор бокс + лёд | IceLab`,
      },
      description: {
        _type: 'localeText',
        uk: `Готовий набір: термобокс ${w} кг + сухий лід. Гранули 3/16/19 мм на вибір, ціна не змінюється. Виробник IceLab, доставка по Україні.`,
        ru: `Готовый набор: термобокс ${w} кг + сухой лёд. Гранулы 3/16/19 мм на выбор, цена не меняется. Производитель IceLab, доставка по Украине.`,
      },
      robots: 'index,follow',
    },
  }
}

async function run() {
  console.log(DRY ? '⚠️  DRY RUN — Sanity не змінюється\n' : `Запис у ${projectId}/${dataset}\n`)

  const category = {
    _id: 'category-dry-ice-box',
    _type: 'category',
    key: 'dry-ice-box',
    title: {_type: 'localeString', uk: 'Коробки з сухим льодом', ru: 'Коробки с сухим льдом'},
  }

  const c15 = await combo({
    id: 'product-combo-box-15kg',
    w: 15,
    price: 1625,
    main: 'box30-closer.webp',
    gal: ['box30-closer.webp', 'box30-overview.webp', 'box30-holding.webp', 'box30-packing.webp'],
    order: 10,
  })
  const c30 = await combo({
    id: 'product-combo-box-30kg',
    w: 30,
    price: 2900,
    main: 'box30-holding.webp',
    gal: ['box30-holding.webp', 'box30-overview.webp', 'box30-closer.webp', 'box50-overview.webp', 'box50-overview-2.webp'],
    order: 20,
  })

  if (DRY) {
    console.log('Категорія:', category._id, '| key=' + category.key)
    for (const p of [c15, c30]) console.log('Товар:', p._id, '|', p.slug.current, '|', p.manualPrice, 'грн | badge:', p.badge.uk)
    return
  }

  await client.createOrReplace(category)
  console.log('✓ категорія:', category._id)
  for (const p of [c15, c30]) {
    await client.createOrReplace(p)
    console.log('✓ товар:', p._id, '→', p.manualPrice, 'грн')
  }
  console.log('\nГотово.')
}

run().catch((e) => {
  console.error('Помилка:', e.message)
  process.exit(1)
})
