import {defineConfig} from 'sanity'
import {structureTool} from 'sanity/structure'
import {visionTool} from '@sanity/vision'
import {schemaTypes} from './schemaTypes'
import {structure} from './structure'

// projectId публічний (не секрет) — задано дефолтом, щоб збірка (Vercel)
// працювала без env. За потреби перевизначається змінними оточення.
const projectId = process.env.SANITY_STUDIO_PROJECT_ID || 'w2gyfnu9'
const dataset = process.env.SANITY_STUDIO_DATASET || 'production'

export default defineConfig({
  name: 'default',
  title: 'IceLab Admin',

  projectId,
  dataset,

  plugins: [structureTool({structure}), visionTool()],

  schema: {
    types: schemaTypes,
    // Price Settings — singleton: ховаємо з глобального меню "Create".
    templates: (templates) =>
      templates.filter((t) => t.schemaType !== 'priceSettings'),
  },

  document: {
    // Не дублювати singleton через "New document".
    newDocumentOptions: (prev, {creationContext}) => {
      if (creationContext.type === 'global') {
        return prev.filter((item) => item.templateId !== 'priceSettings')
      }
      return prev
    },
  },
})
