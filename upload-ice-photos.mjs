// Заливає «красиві» фото льоду (ice-3/1/2/4.webp) у товари сухого/харчового
// льоду в Sanity — ті самі, що раніше підмінялись оверрайдом ICE_PHOTOS на
// фронті (lib/products.js). Після цього єдине джерело фото — CMS.
//
// Головне фото = ice-3.webp (як було ICE_PHOTOS[0]); галерея = [ice-3, ice-1,
// ice-2, ice-4]. Alt = назва товару (uk/ru).
//
// Запуск:
//   node upload-ice-photos.mjs --dry   ← лише показати, які товари зачепить
//   node upload-ice-photos.mjs         ← залити фото й пропатчити товари
//
// Бере .env (SANITY_STUDIO_PROJECT_ID, SANITY_STUDIO_DATASET, SANITY_WRITE_TOKEN).
// Зображення — з ../icelab-prod/public/images/products/.

import {createClient} from '@sanity/client'
import {createReadStream, readFileSync, existsSync} from 'node:fs'
import {resolve, dirname} from 'node:path'
import {fileURLToPath} from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))

// Мінімальний парсер .env (як у seed.mjs) — токен у консоль не друкуємо.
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

const client = createClient({projectId, dataset, token, apiVersion: '2024-01-01', useCdn: false})
const DRY = process.argv.includes('--dry')

const IMAGES_DIR = resolve(__dirname, '../icelab-prod/public/images/products')
const MAIN_FILE = 'ice-3.webp'
const GALLERY_FILES = ['ice-3.webp', 'ice-1.webp', 'ice-2.webp', 'ice-4.webp']

const cache = {}
async function upload(file) {
  if (cache[file]) return cache[file]
  const path = resolve(IMAGES_DIR, file)
  if (!existsSync(path)) {
    console.warn('Немає файлу:', path)
    return null
  }
  const asset = await client.assets.upload('image', createReadStream(path), {filename: file})
  cache[file] = asset._id
  return asset._id
}
function imageField(assetId, altUk, altRu, key) {
  const f = {
    _type: 'image',
    asset: {_type: 'reference', _ref: assetId},
    alt: {_type: 'localeString', uk: altUk, ru: altRu},
  }
  if (key) f._key = key
  return f
}

async function run() {
  const products = await client.fetch(
    `*[_type=="product" && category->key in ["dry-ice","food-ice"]]{_id, title, "cat": category->key} | order(_id asc)`
  )
  console.log(`Знайдено товарів (dry-ice/food-ice): ${products.length}`)
  for (const p of products) console.log(`  • ${p._id}  [${p.cat}]  ${p.title?.uk || ''}`)

  if (DRY) {
    console.log('\n[DRY RUN] Дані НЕ змінено. Головне фото → ice-3.webp, галерея → ice-3/1/2/4.webp.')
    return
  }

  console.log('\nЗавантаження зображень у Sanity…')
  const mainId = await upload(MAIN_FILE)
  const galleryIds = []
  for (const f of GALLERY_FILES) galleryIds.push([f, await upload(f)])
  if (!mainId) {
    console.error('Не вдалося завантажити головне фото — припиняю.')
    process.exit(1)
  }

  for (const p of products) {
    const altUk = p.title?.uk || 'Сухий лід'
    const altRu = p.title?.ru || 'Сухой лёд'
    const gallery = galleryIds
      .filter(([, id]) => id)
      .map(([, id], i) => imageField(id, altUk, altRu, `ice-${i}`))
    await client
      .patch(p._id)
      .set({mainImage: imageField(mainId, altUk, altRu), gallery})
      .commit()
    console.log(`  ✓ оновлено: ${p._id}`)
  }
  console.log(`\nГотово: оновлено ${products.length} товарів.`)
}

run().catch((e) => {
  console.error(e)
  process.exit(1)
})
