// Реєстр усіх типів схем Studio.
import localeString from '../schemas/objects/localeString'
import localeText from '../schemas/objects/localeText'
import tableBlock from '../schemas/objects/tableBlock'
import blockContent from '../schemas/objects/blockContent'
import seo from '../schemas/objects/seo'

import category from '../schemas/documents/category'
import product from '../schemas/documents/product'
import priceSettings from '../schemas/documents/priceSettings'
import blogPost from '../schemas/documents/blogPost'

export const schemaTypes = [
  // objects
  localeString,
  localeText,
  tableBlock,
  blockContent,
  seo,
  // documents
  category,
  product,
  priceSettings,
  blogPost,
]
