import pdfCatalogRaw from '@/data/pdfCatalog.json'
import { divisionACategories, divisionBCategories } from '@/data/categories'
import type { CatalogProduct, ModelPreset, ProductDivision, ProductGalleryItem, StockStatus } from '@/types'

interface RawPdfProduct {
  id: string
  slug: string
  sku: string
  name: string
  division: ProductDivision
  category: string
  productType: string
  description: string
  material: string | null
  dimensions: string | null
  weightGrams: number | null
  capacity: string | null
  colour: string | null
  availableSizes: string[]
  variants: never[]
  retailPriceInr: null
  wholesalePriceInr: null
  minOrderQty: number
  moqNote: string | null
  stockStatus: StockStatus
  preset: ModelPreset
  accentHex: string
  tags: string[]
  imageUrl: string
  sourceCatalog: string
  customisationAvailable: boolean
}

function buildCatalogGallery(
  id: string,
  name: string,
  preset: ModelPreset,
  accentHex: string,
  imageUrl: string,
): ProductGalleryItem[] {
  return [
    {
      id: `${id}-img-1`,
      label: name,
      angle: 'Studio Catalogue View',
      preset,
      accentHex,
      imageUrl,
    },
  ]
}

function hydratePdfProduct(raw: RawPdfProduct): CatalogProduct {
  const isBlank = raw.division === 'blank'
  const specs: Record<string, string> = {
    'Catalogue Collection': raw.sourceCatalog,
    Division: isBlank ? 'Blank Products & Supplies (B2B)' : 'Finished Personalised Gifts',
  }
  if (raw.material) specs.Material = raw.material
  if (raw.dimensions) specs.Dimensions = raw.dimensions
  if (raw.capacity) specs.Capacity = raw.capacity
  if (raw.weightGrams) specs.Weight = `${raw.weightGrams} g`
  if (raw.colour) specs.Colour = raw.colour

  return {
    id: raw.id,
    slug: raw.slug,
    sku: raw.sku,
    name: raw.name,
    division: raw.division,
    category: raw.category,
    productType: raw.productType,
    description: raw.description,
    material: raw.material,
    dimensions: raw.dimensions,
    weightGrams: raw.weightGrams,
    capacity: raw.capacity,
    colour: raw.colour,
    availableSizes: raw.availableSizes,
    variants: [],
    retailPriceInr: null,
    wholesalePriceInr: null,
    minOrderQty: raw.minOrderQty,
    moqNote: raw.moqNote,
    stockStatus: raw.stockStatus,
    images: buildCatalogGallery(raw.id, raw.name, raw.preset, raw.accentHex, raw.imageUrl),
    specifications: specs,
    customisationAvailable: raw.customisationAvailable,
    customisationNote: isBlank
      ? 'Supplied blank / ready for studio sublimation or custom logo branding.'
      : 'Custom logo, UV print, photo wrap, or name engraving available — quote confirmed via WhatsApp.',
    productionTime: isBlank
      ? 'Stock dispatch schedule confirmed on WhatsApp'
      : 'Custom studio turnaround confirmed with artwork proof on WhatsApp',
    deliveryInfo: 'Pan-India protective courier & bulk transport arranged via WhatsApp.',
    modelPreset: raw.preset,
    accentHex: raw.accentHex,
    verificationStatus: 'verified_supplier',
    sourceHandle: raw.slug,
    tags: raw.tags,
  }
}

const allHydrated: CatalogProduct[] = (pdfCatalogRaw as RawPdfProduct[]).map(hydratePdfProduct)

export const divisionACatalog: CatalogProduct[] = allHydrated.filter((p) => p.division === 'finished')

export const divisionBCatalog: CatalogProduct[] = allHydrated.filter((p) => p.division === 'blank')

export const fullCatalog: CatalogProduct[] = allHydrated

export const sampleCatalog = fullCatalog

export function getRelatedProducts(product: CatalogProduct, limit = 4): CatalogProduct[] {
  const sameCategory = fullCatalog.filter(
    (item) => item.id !== product.id && item.division === product.division && item.category === product.category,
  )
  if (sameCategory.length >= limit) return sameCategory.slice(0, limit)
  const sameDivision = fullCatalog.filter(
    (item) => item.id !== product.id && item.division === product.division && item.category !== product.category,
  )
  return [...sameCategory, ...sameDivision].slice(0, limit)
}

export const catalogStats = {
  divisionACategoryCount: divisionACategories.length,
  divisionBCategoryCount: divisionBCategories.length,
  totalCategories: divisionACategories.length + divisionBCategories.length,
  verifiedSupplierProductsCount: fullCatalog.length,
  divisionBVerifiedCount: divisionBCatalog.length,
  divisionASupplierBaseCount: divisionACatalog.length,
  divisionATemplateCount: 0,
  totalCatalogEntries: fullCatalog.length,
}
