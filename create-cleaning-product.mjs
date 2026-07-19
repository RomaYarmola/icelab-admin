// Створює нову категорію «Чистка сухим льодом» (key: krioblasting) і товар —
// апарат для кріобластингу WC60 Pro, а також додає реальні фото у товар
// «Бокс для льоду, 30 кг». Фото беруться з ../icelab-prod/public/images/products.
//
// Ціна апарата: 13 300 € з ПДВ → у гривні за курсом НБУ (51,0595 грн/€ на
// 20.07.2026) ≈ 679 091 грн. useAutoPrice=false, manualPrice у гривні.
//
// Запуск:
//   node create-cleaning-product.mjs --dry   ← показати, що буде зроблено
//   node create-cleaning-product.mjs         ← реально записати в Sanity
//
// Бере .env (SANITY_STUDIO_PROJECT_ID, SANITY_STUDIO_DATASET, SANITY_WRITE_TOKEN).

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

// ── Курс НБУ (EUR→UAH) на 20.07.2026 ──
const EUR = 13300
const NBU_RATE = 51.0595
const UAH = Math.round(EUR * NBU_RATE) // 679091

const DESC_UK = [
  'WC60 Pro — надійний промисловий кріобластер від досвідченого китайського виробника. Забезпечує стабільну та якісну роботу за помітно нижчої вартості порівняно з європейськими брендами. Очищає сухим льодом без води, хімії та абразиву — прямо на місці, без розбирання обладнання.',
  '',
  'Технічні характеристики:',
  '• Максимальна витрата льоду: 0,1–1 кг/хв (≈ 10–60 кг/год)',
  '• Робочий тиск: 6–15 бар',
  '• Потреба в стисненому повітрі: ≥ 2 м³/хв',
  '• Середня витрата сухого льоду: 40 кг/год',
  '',
  'Вартість сухого льоду на 1 годину роботи — близько 2 880 грн з ПДВ (72 грн/кг).',
  '',
  `Ціна апарата: 13 300 € з ПДВ. Вартість у гривні розраховується за курсом НБУ на день оплати (станом на 20.07.2026 — 51,06 грн/€, тобто ≈ ${UAH.toLocaleString('uk-UA')} грн). Умови доставки: DDP згідно з «Інкотермс». Умови оплати: передоплата.`,
  '',
  'Постачаємо апарат разом із сухим льодом у гранулах 3 мм власного виробництва — щільна суха гранула дає стабільний струмінь і якісне очищення.',
].join('\n')

const DESC_RU = [
  'WC60 Pro — надёжный промышленный криобластер от опытного китайского производителя. Обеспечивает стабильную и качественную работу при заметно более низкой стоимости по сравнению с европейскими брендами. Очищает сухим льдом без воды, химии и абразива — прямо на месте, без разборки оборудования.',
  '',
  'Технические характеристики:',
  '• Максимальный расход льда: 0,1–1 кг/мин (≈ 10–60 кг/ч)',
  '• Рабочее давление: 6–15 бар',
  '• Потребность в сжатом воздухе: ≥ 2 м³/мин',
  '• Средний расход сухого льда: 40 кг/ч',
  '',
  'Стоимость сухого льда на 1 час работы — около 2 880 грн с НДС (72 грн/кг).',
  '',
  `Цена аппарата: 13 300 € с НДС. Стоимость в гривне рассчитывается по курсу НБУ на день оплаты (на 20.07.2026 — 51,06 грн/€, то есть ≈ ${UAH.toLocaleString('ru-RU')} грн). Условия доставки: DDP согласно «Инкотермс». Условия оплаты: предоплата.`,
  '',
  'Поставляем аппарат вместе с сухим льдом в гранулах 3 мм собственного производства — плотная сухая гранула даёт стабильную струю и качественную очистку.',
].join('\n')

const TITLE_UK = 'Апарат для чистки сухим льодом WC60 Pro'
const TITLE_RU = 'Аппарат для чистки сухим льдом WC60 Pro'

async function run() {
  console.log(DRY ? '⚠️  DRY RUN — Sanity не змінюється\n' : `Запис у ${projectId}/${dataset}\n`)

  // 1) Категорія
  const category = {
    _id: 'category-krioblasting',
    _type: 'category',
    key: 'krioblasting',
    title: {_type: 'localeString', uk: 'Чистка сухим льодом', ru: 'Чистка сухим льдом'},
  }

  // 2) Товар — апарат WC60 Pro
  const mainId = await upload('wc60-1.webp')
  const wcGallery = await gallery(['wc60-1.webp', 'wc60-2.webp', 'wc60-3.webp'], TITLE_UK, TITLE_RU)
  const product = {
    _id: 'product-wc60-pro',
    _type: 'product',
    title: {_type: 'localeString', uk: TITLE_UK, ru: TITLE_RU},
    shortDescription: {
      _type: 'localeText',
      uk: 'Промисловий кріобластер: очищення сухим льодом без води, хімії та абразиву.',
      ru: 'Промышленный криобластер: очистка сухим льдом без воды, химии и абразива.',
    },
    description: {_type: 'localeText', uk: DESC_UK, ru: DESC_RU},
    slug: {_type: 'slug', current: 'aparat-chystky-suhym-lodom-wc60-pro'},
    category: {_type: 'reference', _ref: 'category-krioblasting'},
    weight: 1, // службове значення (схема вимагає >0); на сайті не показується
    availability: 'in-stock',
    order: 200,
    useAutoPrice: false,
    manualPrice: UAH,
    mainImage: img(mainId, TITLE_UK, TITLE_RU),
    gallery: wcGallery,
    seo: {
      _type: 'seo',
      title: {
        _type: 'localeString',
        uk: 'Апарат для чистки сухим льодом WC60 Pro — купити | IceLab',
        ru: 'Аппарат для чистки сухим льдом WC60 Pro — купить | IceLab',
      },
      description: {
        _type: 'localeText',
        uk: 'Промисловий кріобластер WC60 Pro: витрата до 60 кг/год, тиск 6–15 бар. Очищення сухим льодом без води й хімії. Апарат + сухий лід 3 мм від виробника IceLab.',
        ru: 'Промышленный криобластер WC60 Pro: расход до 60 кг/ч, давление 6–15 бар. Очистка сухим льдом без воды и химии. Аппарат + сухой лёд 3 мм от производителя IceLab.',
      },
      robots: 'index,follow',
    },
  }

  // 3) Реальні фото у бокс 30 кг (patch — інші поля не чіпаємо)
  const box30Main = await upload('box30-holding.webp')
  const box30Gallery = await gallery(
    ['box30-holding.webp', 'box30-closer.webp', 'box30-overview.webp', 'box30-packing.webp', 'box50-overview.webp', 'box50-overview-2.webp'],
    'Термобокс для сухого льоду 30 кг',
    'Термобокс для сухого льда 30 кг'
  )

  if (DRY) {
    console.log('Буде створено категорію:', category._id, '| key=' + category.key)
    console.log('Буде створено товар:', product._id)
    console.log('  slug:', product.slug.current)
    console.log('  ціна:', UAH, 'грн (13 300 € × ' + NBU_RATE + ')')
    console.log('  фото:', ['wc60-1.webp', 'wc60-2.webp', 'wc60-3.webp'].join(', '))
    console.log('Буде оновлено бокс 30 кг: product-box-30kg — main + gallery (6 реальних фото)')
    return
  }

  await client.createOrReplace(category)
  console.log('✓ категорія:', category._id)
  await client.createOrReplace(product)
  console.log('✓ товар:', product._id, '→', UAH, 'грн')

  const box = await client.fetch('*[_type=="product" && category->key=="ice-box" && weight==30][0]._id')
  if (box) {
    await client.patch(box).set({mainImage: img(box30Main, 'Термобокс для сухого льоду 30 кг', 'Термобокс для сухого льда 30 кг'), gallery: box30Gallery}).commit()
    console.log('✓ оновлено фото боксу 30 кг:', box)
  } else {
    console.warn('! бокс 30 кг не знайдено — пропущено')
  }

  console.log('\nГотово.')
}

run().catch((e) => {
  console.error('Помилка:', e.message)
  process.exit(1)
})
