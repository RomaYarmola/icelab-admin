// Створює «Набір для свята: 5 кг сухого льоду + термобокс» у категорії
// «Коробки з сухим льодом» (dry-ice-box).
//
// НАВІЩО. Гендер-паті — найсильніший споживчий спрос у ніші (автопідказки
// Google UA uk+ru з «купити», «київ», «львів»), а мінімальний готовий набір
// був 15 кг за 1 625 грн. Одному розкриттю чи точковому ефекту туману
// досить 5 кг (стаття IceLab «Скільки сухого льоду потрібно»: точковий
// ефект — 3–5 кг). Конкуренти продають набори на 5 кг (SMAKOWAY на Prom —
// 820 грн із шашкою).
//
// Склад: 5 кг гранули 16 мм + наявний термобокс 15 кг (іншої тари немає).
// Ціна = сума частин за тарифом сайту: 5 × 75 + 500 = 875 грн, без
// вигаданої знижки — змінюється в Studio, якщо власник вирішить інакше.
// Бокс заповнений частково, тому в описі чесно радимо отримати набір у день
// свята або напередодні.
//
// Фото — ті самі, що в наборі 15 кг (той самий бокс), без нових завантажень.
//
// Запуск:
//   node create-party-kit.mjs --dry   ← показати документ
//   node create-party-kit.mjs         ← записати в Sanity (createOrReplace)

import {createClient} from '@sanity/client'
import {readFileSync, existsSync} from 'node:fs'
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

const ICE_KG = 5
const BOX_PRICE = 500
const PRICE_PER_KG = 75
const PRICE = ICE_KG * PRICE_PER_KG + BOX_PRICE // 875

const titleUk = 'Набір для свята: 5 кг сухого льоду + термобокс'
const titleRu = 'Набор для праздника: 5 кг сухого льда + термобокс'

const descUk = [
  'Набір для гендер-паті, точкового ефекту туману на першому танці чи домашнього свята: 5 кг сухого льоду в гранулах 16 мм у термобоксі. Цього вистачає на один ефект густого білого туману.',
  '',
  'У комплекті:',
  '• 5 кг сухого льоду 16 мм із сертифікованої харчової CO₂',
  '• Термобокс на 15 кг (пінополістирол, багаторазовий)',
  '',
  'Як користуватися: засипте гранули в широку ємність і залийте гарячою водою — туман з’явиться одразу й триматиметься кілька хвилин. Покрокова інструкція й правила безпеки — на сторінці «Сухий лід для гендер-паті».',
  '',
  'Бокс заповнений лише частково, тож лід утрачає вагу швидше, ніж у повному боксі. Отримайте набір у день свята або напередодні.',
  '',
  'Туман із сухого льоду завжди білий. Колір дає окрема кольорова димова шашка або підсвітка — шашок ми не продаємо.',
  '',
  `Ціна набору — ${PRICE} грн (5 кг льоду + термобокс).`,
].join('\n')

const descRu = [
  'Набор для гендер-пати, точечного эффекта тумана на первом танце или домашнего праздника: 5 кг сухого льда в гранулах 16 мм в термобоксе. Этого хватает на один эффект густого белого тумана.',
  '',
  'В комплекте:',
  '• 5 кг сухого льда 16 мм из сертифицированной пищевой CO₂',
  '• Термобокс на 15 кг (пенополистирол, многоразовый)',
  '',
  'Как пользоваться: засыпьте гранулы в широкую ёмкость и залейте горячей водой — туман появится сразу и продержится несколько минут. Пошаговая инструкция и правила безопасности — на странице «Сухой лёд для гендер-пати».',
  '',
  'Бокс заполнен лишь частично, поэтому лёд теряет вес быстрее, чем в полном боксе. Получите набор в день праздника или накануне.',
  '',
  'Туман из сухого льда всегда белый. Цвет даёт отдельная цветная дымовая шашка или подсветка — шашки мы не продаём.',
  '',
  `Цена набора — ${PRICE} грн (5 кг льда + термобокс).`,
].join('\n')

async function run() {
  console.log(DRY ? '⚠️  DRY RUN — Sanity не змінюється\n' : `Запис у ${projectId}/${dataset}\n`)

  // Беремо фото з набору 15 кг — той самий бокс.
  const base = await client.fetch('*[_id == "product-combo-box-15kg"][0]{mainImage, gallery}')
  if (!base?.mainImage) throw new Error('Не знайдено product-combo-box-15kg або його фото')

  const alt = {_type: 'localeString', uk: titleUk, ru: titleRu}
  const doc = {
    _id: 'product-party-kit-5kg',
    _type: 'product',
    title: {_type: 'localeString', uk: titleUk, ru: titleRu},
    shortDescription: {
      _type: 'localeText',
      uk: '5 кг сухого льоду 16 мм у термобоксі — один ефект туману для гендер-паті чи свята.',
      ru: '5 кг сухого льда 16 мм в термобоксе — один эффект тумана для гендер-пати или праздника.',
    },
    description: {_type: 'localeText', uk: descUk, ru: descRu},
    slug: {_type: 'slug', current: 'nabir-dlia-sviata-5kg'},
    category: {_type: 'reference', _ref: 'category-dry-ice-box'},
    granuleSize: '16 мм',
    weight: ICE_KG,
    availability: 'in-stock',
    order: 9,
    badge: {_type: 'localeString', uk: 'Для свята', ru: 'Для праздника'},
    useAutoPrice: false,
    manualPrice: PRICE,
    mainImage: {...base.mainImage, alt},
    gallery: (base.gallery || []).map((g, i) => ({...g, _key: g._key || `g${i}`, alt})),
    seo: {
      _type: 'seo',
      title: {
        _type: 'localeString',
        uk: 'Набір сухого льоду для свята 5 кг — гендер-паті, туман | IceLab',
        ru: 'Набор сухого льда для праздника 5 кг — гендер-пати, туман | IceLab',
      },
      description: {
        _type: 'localeText',
        uk: `5 кг сухого льоду 16 мм + термобокс за ${PRICE} грн: туман для гендер-паті чи першого танцю. «Нова Пошта» за 1 день, самовивіз у Києві та Львові.`,
        ru: `5 кг сухого льда 16 мм + термобокс за ${PRICE} грн: туман для гендер-пати или первого танца. «Новая Почта» за 1 день, самовывоз в Киеве и Львове.`,
      },
      robots: 'index,follow',
    },
  }

  if (DRY) {
    console.log(JSON.stringify({...doc, description: '…', gallery: `${doc.gallery.length} фото`}, null, 2))
    return
  }
  const res = await client.createOrReplace(doc)
  console.log('✅ Збережено:', res._id, '→ /catalog/' + doc.slug.current, `(${PRICE} грн)`)
}

run().catch((e) => {
  console.error(e)
  process.exit(1)
})
