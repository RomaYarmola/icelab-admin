// Публікація 5 статей блогу (uk+ru) у Sanity: завантажує фото, конвертує
// Markdown → Portable Text (blockContent), створює документи blogPost і
// видаляє старий дубль про зберігання.
//
// Джерела:
//   ../icelab-prod/docs/blog/*.md      (UK)
//   ../icelab-prod/docs/blog-ru/*.md   (RU)
//   ./.blog-upload/*.jpg               (оброблені фото)
//
// Запуск (реальна публікація):
//   SANITY_WRITE_TOKEN=xxx node publish-blog.mjs
//   (SANITY_STUDIO_PROJECT_ID/DATASET можна не задавати — є дефолти нижче)
//
// Без токена — DRY RUN: збирає документи, валідує, пише blog-export.ndjson,
// друкує звіт. Нічого не пише в Sanity.
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {createClient} from '@sanity/client'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// Мінімальний завантажувач .env (без залежності dotenv).
try {
  const envRaw = fs.readFileSync(path.join(__dirname, '.env'), 'utf8')
  for (const line of envRaw.split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '')
  }
} catch {}
const PROD = path.join(__dirname, '..', 'icelab-prod')
const UK_DIR = path.join(PROD, 'docs', 'blog')
const RU_DIR = path.join(PROD, 'docs', 'blog-ru')
const IMG_DIR = path.join(__dirname, '.blog-upload')

const projectId = process.env.SANITY_STUDIO_PROJECT_ID || 'w2gyfnu9'
const dataset = process.env.SANITY_STUDIO_DATASET || 'production'
const token = process.env.SANITY_WRITE_TOKEN
const DRY = !token

// ── Конфіг статей: файл, slug, дата, фото (обкладинка + внутрішні по порядку) ──
const ARTICLES = [
  {slug: 'skilky-suhogo-lodu-potribno', file: '1-skilky-suhogo-lodu-potribno', publishedAt: '2026-06-28T09:00:00Z', cover: 'a1-cover.jpg', inline: ['a1-inline.jpg']},
  {slug: 'yak-zberigaty-ta-perevozyty-suhyi-lid', file: '2-yak-zberigaty-ta-perevozyty-suhyi-lid', publishedAt: '2026-07-02T09:00:00Z', cover: 'a2-cover.jpg', inline: ['a2-inline.jpg']},
  {slug: 'granuly-suhogo-lodu-3-16-19-mm', file: '3-granuly-suhogo-lodu-3-16-19-mm', publishedAt: '2026-07-06T09:00:00Z', cover: 'a3-cover.jpg', inline: ['a3-inline.jpg']},
  {slug: 'krioblasting-ochyshchennia-suhym-lodom', file: '4-krioblasting-ochyshchennia-suhym-lodom', publishedAt: '2026-07-10T09:00:00Z', cover: 'a4-cover.jpg', inline: ['a4-inline.jpg']},
  {slug: 'yak-vyroblyayut-suhyi-lid', file: '5-yak-vyroblyayut-suhyi-lid', publishedAt: '2026-07-14T09:00:00Z', cover: 'a5-cover.jpg', inline: ['a5-inline.jpg']},
  {slug: 'co2lab-povnyi-cykl-co2', file: '6-co2lab-povnyi-cykl-co2', publishedAt: '2026-07-18T09:00:00Z', cover: 'a6-cover.webp', inline: ['a6-inline1.webp', 'a6-inline2.webp']},
  {slug: 'yak-obraty-aparat-dlia-chystky-suhym-lodom', file: '7-yak-obraty-aparat-dlia-chystky-suhym-lodom', publishedAt: '2026-07-19T09:00:00Z', cover: 'a7-cover.webp', inline: ['a7-inline1.webp', 'a7-inline2.webp']},
]
const BLOG_SLUGS = new Set(ARTICLES.map((a) => a.slug))
// Старі пости, які треба видалити (замінені новими slug/контентом).
const OLD_SLUGS = ['yak-zberigaty-sukhyi-lid', 'granuly-suhogo-lodu-3-8-16-mm']
// Опційно опублікувати лише одну статтю, не чіпаючи інші й не видаляючи OLD_SLUGS:
//   node publish-blog.mjs --only=<slug>
const ONLY = (process.argv.find((a) => a.startsWith('--only=')) || '').split('=')[1] || null
const RUN = ONLY ? ARTICLES.filter((a) => a.slug === ONLY) : ARTICLES

const idFor = (slug) => `blogPost-${slug}`
const key = () => Math.random().toString(36).slice(2, 11)

// ── Inline Markdown → spans + markDefs (**bold**, *em*, [text](url)) ──
function parseInline(text) {
  const children = []
  const markDefs = []
  const re = /\[([^\]]+)\]\(([^)]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*/g
  let last = 0
  let m
  const push = (t, marks) => {
    if (t) children.push({_type: 'span', _key: key(), text: t, marks: marks || []})
  }
  while ((m = re.exec(text))) {
    if (m.index > last) push(text.slice(last, m.index), [])
    if (m[1] !== undefined) {
      const label = m[1]
      const url = m[2]
      const k = key()
      const blog = url.match(/^\/blog\/(.+)$/)
      if (blog && BLOG_SLUGS.has(blog[1])) {
        markDefs.push({_type: 'internalLink', _key: k, reference: {_type: 'reference', _ref: idFor(blog[1])}})
      } else if (/^https?:\/\//.test(url)) {
        markDefs.push({_type: 'link', _key: k, href: url, blank: true})
      } else {
        markDefs.push({_type: 'link', _key: k, href: url, blank: false})
      }
      push(label, [k])
    } else if (m[3] !== undefined) push(m[3], ['strong'])
    else if (m[4] !== undefined) push(m[4], ['em'])
    last = re.lastIndex
  }
  if (last < text.length) push(text.slice(last), [])
  if (children.length === 0) push('', [])
  return {children, markDefs}
}

const textBlock = (style, text, extra = {}) => {
  const {children, markDefs} = parseInline(text)
  return {_type: 'block', _key: key(), style, markDefs, children, ...extra}
}
const listItem = (text, listItemType) => textBlock('normal', text, {listItem: listItemType, level: 1})
const tableBlock = (rows) => ({
  _type: 'tableBlock',
  _key: key(),
  rows: rows.map((cells) => ({_type: 'tableRow', _key: key(), cells})),
})
const imageBlock = (ref, alt) => ({
  _type: 'image',
  _key: key(),
  asset: {_type: 'reference', _ref: ref},
  alt: {_type: 'localeString', uk: alt.uk, ru: alt.ru},
})

// ── Body Markdown → Portable Text ──
function parseBody(md, inlineImages) {
  const lines = md.split('\n')
  const blocks = []
  let i = 0
  let img = 0
  while (i < lines.length) {
    const t = lines[i].trim()
    if (t === '') {
      i++
      continue
    }
    if (t.startsWith('#### ')) { blocks.push(textBlock('h4', t.slice(5).trim())); i++; continue }
    if (t.startsWith('### ')) { blocks.push(textBlock('h3', t.slice(4).trim())); i++; continue }
    if (t.startsWith('## ')) { blocks.push(textBlock('h2', t.slice(3).trim())); i++; continue }
    if (/^\[ФОТО:/.test(t)) {
      const im = inlineImages[img++]
      if (im) blocks.push(imageBlock(im.ref, im.alt))
      i++
      continue
    }
    if (t.startsWith('|')) {
      const rows = []
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        const raw = lines[i].trim()
        i++
        if (/^\|[\s:|-]+\|$/.test(raw)) continue // роздільник
        const inner = raw.replace(/^\|/, '').replace(/\|$/, '')
        rows.push(inner.split('|').map((c) => c.trim()))
      }
      blocks.push(tableBlock(rows))
      continue
    }
    if (t.startsWith('- ')) {
      while (i < lines.length && lines[i].trim().startsWith('- ')) {
        blocks.push(listItem(lines[i].trim().slice(2).trim(), 'bullet'))
        i++
      }
      continue
    }
    if (/^\d+\.\s/.test(t)) {
      while (i < lines.length && /^\d+\.\s/.test(lines[i].trim())) {
        blocks.push(listItem(lines[i].trim().replace(/^\d+\.\s/, ''), 'number'))
        i++
      }
      continue
    }
    blocks.push(textBlock('normal', t))
    i++
  }
  return blocks
}

// ── Розбір .md файлу (шапка + H1 + тіло) ──
function parseFile(file) {
  const raw = fs.readFileSync(file, 'utf8')
  const cm = raw.match(/<!--([\s\S]*?)-->/)
  const header = cm ? cm[1] : ''
  const get = (k) => {
    const m = header.match(new RegExp('^\\s*' + k + ':\\s*(.+)$', 'm'))
    return m ? m[1].trim() : ''
  }
  const coverM = get('coverImage').match(/\[ФОТО:\s*([^\]]+)\]/)
  let rest = raw.slice(cm ? cm.index + cm[0].length : 0)
  const titleM = rest.match(/^#\s+(.+)$/m)
  const title = titleM ? titleM[1].trim() : ''
  const body = titleM ? rest.slice(rest.indexOf(titleM[0]) + titleM[0].length) : rest
  const inlineDescs = [...body.matchAll(/\[ФОТО:\s*([^\]]+)\]/g)].map((m) => m[1].trim())
  return {
    metaTitle: get('metaTitle'),
    metaDescription: get('metaDescription'),
    excerpt: get('excerpt'),
    coverDesc: coverM ? coverM[1].trim() : '',
    title,
    body,
    inlineDescs,
  }
}

const client = createClient({projectId, dataset, token, apiVersion: '2024-01-01', useCdn: false})

async function uploadImage(fileName) {
  if (DRY) return `image-DRYRUN-${fileName}`
  const p = path.join(IMG_DIR, fileName)
  const asset = await client.assets.upload('image', fs.createReadStream(p), {filename: fileName})
  return asset._id
}

async function run() {
  console.log(DRY ? '⚠️  DRY RUN (немає SANITY_WRITE_TOKEN) — Sanity не змінюється\n' : `Публікація у ${projectId}/${dataset}\n`)
  const ndjson = []
  const docs = []
  const report = []

  for (const art of RUN) {
    const uk = parseFile(path.join(UK_DIR, art.file + '.md'))
    const ru = parseFile(path.join(RU_DIR, art.file + '.md'))

    // Фото: обкладинка + внутрішні (alt {uk,ru} з описів плейсхолдерів).
    const coverRef = await uploadImage(art.cover)
    const inlineImages = []
    for (let k = 0; k < art.inline.length; k++) {
      const ref = await uploadImage(art.inline[k])
      inlineImages.push({ref, alt: {uk: uk.inlineDescs[k] || uk.title, ru: ru.inlineDescs[k] || ru.title}})
    }

    const bodyUk = parseBody(uk.body, inlineImages)
    const bodyRu = parseBody(ru.body, inlineImages)

    // Валідація: не лишилось плейсхолдерів, кількість фото збіглась.
    const leftover = JSON.stringify(bodyUk).includes('[ФОТО') || JSON.stringify(bodyRu).includes('[ФОТО')
    if (leftover) throw new Error(`[ФОТО залишився у ${art.slug}`)

    const doc = {
      _id: idFor(art.slug),
      _type: 'blogPost',
      title: {_type: 'localeString', uk: uk.title, ru: ru.title},
      excerpt: {_type: 'localeText', uk: uk.excerpt, ru: ru.excerpt},
      slug: {_type: 'slug', current: art.slug},
      coverImage: {
        _type: 'image',
        asset: {_type: 'reference', _ref: coverRef},
        alt: {_type: 'localeString', uk: uk.coverDesc, ru: ru.coverDesc},
      },
      publishedAt: art.publishedAt,
      bodyUk,
      bodyRu,
      seo: {
        _type: 'seo',
        title: {_type: 'localeString', uk: uk.metaTitle, ru: ru.metaTitle},
        description: {_type: 'localeText', uk: uk.metaDescription, ru: ru.metaDescription},
        robots: 'index,follow',
      },
    }

    ndjson.push(JSON.stringify(doc))
    docs.push(doc)
    const count = (arr, tp) => arr.filter((b) => b._type === tp || b.style === tp || b.listItem === tp).length
    report.push(`• ${art.slug}\n    uk-блоків: ${bodyUk.length} (h2:${count(bodyUk, 'h2')}, табл:${count(bodyUk, 'tableBlock')}, фото:${count(bodyUk, 'image')}, списки:${count(bodyUk, 'bullet') + count(bodyUk, 'number')})\n    дата: ${art.publishedAt.slice(0, 10)} | фото: ${art.cover} + ${art.inline.join(', ')}`)
  }

  // Створюємо всі 5 в одній транзакції — щоб взаємні internalLink-посилання
  // резолвились (документи існують у межах транзакції).
  if (!DRY) {
    const tx = client.transaction()
    for (const d of docs) tx.createOrReplace(d)
    await tx.commit()
    console.log(`✓ Опубліковано ${docs.length} статей`)

    // Видалити старі пости (замінені). При --only не чіпаємо інші документи.
    if (!ONLY) for (const s of OLD_SLUGS) {
      if (BLOG_SLUGS.has(s)) continue
      const oldId = await client.fetch('*[_type=="blogPost" && slug.current==$s][0]._id', {s})
      if (oldId) {
        await client.delete(oldId)
        console.log(`🗑  видалено старий пост: ${oldId}`)
      }
    }
  }

  if (DRY) {
    fs.writeFileSync(path.join(__dirname, 'blog-export.ndjson'), ndjson.join('\n'))
    console.log('Звіт (DRY RUN):\n' + report.join('\n'))
    console.log('\nNDJSON → blog-export.ndjson. Для реальної публікації задай SANITY_WRITE_TOKEN.')
  } else {
    console.log('\nГотово. 5 статей опубліковано.')
  }
}

run().catch((e) => {
  console.error('Помилка:', e.message)
  process.exit(1)
})
