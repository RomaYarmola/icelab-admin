import type {StructureResolver} from 'sanity/structure'

// Desk structure: Price Settings — singleton (один документ, без списку),
// решта — звичайні списки документів.
export const structure: StructureResolver = (S) =>
  S.list()
    .title('Контент')
    .items([
      S.listItem()
        .title('Налаштування цін')
        .id('priceSettings')
        .child(
          S.document().schemaType('priceSettings').documentId('priceSettings'),
        ),
      S.divider(),
      S.documentTypeListItem('product').title('Товари'),
      S.documentTypeListItem('category').title('Категорії'),
      S.documentTypeListItem('blogPost').title('Блог'),
    ])
