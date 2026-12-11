import divisionASupplierBaseRaw from '@/data/divisionASupplierBase.json'
import divisionBRaw from '@/data/divisionB.json'
import { divisionACategories, divisionBCategories } from '@/data/categories'
import { finishedTemplateSeeds } from '@/data/divisionATemplates'
import { resolveCatalogImageUrl } from '@/lib/productImages'
import type { CatalogProduct, ModelPreset, ProductDivision, ProductGalleryItem, ProductVariant, StockStatus } from '@/types'

interface RawSupplierRecord {
  id: string
  slug: string
  sku: string
  name: string
  category: string
  productType: string
  description: string
  material: string | null
  dimensions: string | null
  weightGrams: number | null
  capacity: string | null
  colour: string | null
  availableSizes: string[]
  variants: ProductVariant[]
  retailPriceInr: number | null
  wholesalePriceInr: number | null
  minOrderQty: number
  moqNote: string | null
  stockStatus: 'in_stock' | 'out_of_stock'
  preset: ModelPreset
  accentHex: string
  tags: string[]
}

function buildPlaceholderGallery(
  id: string,
  name: string,
  preset: ModelPreset,
  accentHex: string,
  imageUrl?: string,
): ProductGalleryItem[] {
  const shortName = name.length > 36 ? `${name.slice(0, 36)}...` : name
  return [
    {
      id: `${id}-img-1`,
      label: `Placeholder • Front Studio View (${shortName})`,
      angle: 'Front Studio View',
      preset,
      accentHex,
      imageUrl,
    },
    {
      id: `${id}-img-2`,
      label: `Placeholder • Print / Spec Detail (${shortName})`,
      angle: 'Specification & Wrap Zone',
      preset,
      accentHex,
      imageUrl,
    },
    {
      id: `${id}-img-3`,
      label: `Placeholder • Packaging & Scale (${shortName})`,
      angle: 'Packaging View',
      preset,
      accentHex,
      imageUrl,
    },
  ]
}

function hydrateSupplierItem(raw: RawSupplierRecord, division: ProductDivision): CatalogProduct {
  const specs: Record<string, string> = {
    'Supplier Reference': 'orderdeehergifts.com',
    'Supplier Handle': raw.slug,
    Variants: String(raw.variants.length),
  }
  if (raw.material) specs.Material = raw.material
  if (raw.dimensions) specs.Dimensions = raw.dimensions
  if (raw.capacity) specs.Capacity = raw.capacity
  if (raw.weightGrams) specs.Weight = `${raw.weightGrams} g`
  if (raw.colour) specs.Colour = raw.colour

  const isBlank = division === 'blank'

  return {
    id: raw.id,
    slug: raw.slug,
    sku: raw.sku,
    name: raw.name,
    division,
    category: raw.category,
    productType: raw.productType,
    description:
      raw.description ||
      'Verified supplier catalog listing. Detailed narrative description pending supplier update.',
    material: raw.material,
    dimensions: raw.dimensions,
    weightGrams: raw.weightGrams,
    capacity: raw.capacity,
    colour: raw.colour,
    availableSizes: raw.availableSizes,
    variants: raw.variants,
    retailPriceInr: isBlank ? raw.retailPriceInr : null,
    wholesalePriceInr: raw.wholesalePriceInr,
    minOrderQty: raw.minOrderQty,
    moqNote: raw.moqNote,
    stockStatus: raw.stockStatus,
    images: buildPlaceholderGallery(
      raw.id,
      raw.name,
      raw.preset,
      raw.accentHex,
      resolveCatalogImageUrl({
        category: raw.category,
        name: raw.name,
        productType: raw.productType,
        preset: raw.preset,
      }),
    ),
    specifications: specs,
    customisationAvailable: !isBlank,
    customisationNote: isBlank
      ? 'Supplied blank / ready for studio sublimation, DTF, HTV, or laser marking.'
      : 'Custom logo, UV print, or name personalisation available on verified base set — quote confirmed via WhatsApp.',
    productionTime:
      raw.stockStatus === 'in_stock'
        ? isBlank
          ? 'Supplier stock ready — exact dispatch SLA confirmed on order'
          : 'Base item in stock at supplier — customisation lead time quoted on WhatsApp'
        : 'Out of stock at supplier — restock ETA pending',
    deliveryInfo: 'Pan-India courier & bulk transport — shipping charges calculated at WhatsApp confirmation.',
    modelPreset: raw.preset,
    accentHex: raw.accentHex,
    verificationStatus: 'verified_supplier',
    sourceHandle: raw.slug,
    tags: raw.tags,
  }
}

export const divisionBCatalog: CatalogProduct[] = (divisionBRaw as RawSupplierRecord[]).map((r) =>
  hydrateSupplierItem(r, 'blank'),
)

const divisionABaseMap = new Map(divisionBCatalog.map((item) => [item.slug, item]))

const divisionATemplates: CatalogProduct[] = finishedTemplateSeeds.map((seed) => {
  const baseBlank = seed.baseBlankHandle ? divisionABaseMap.get(seed.baseBlankHandle) : undefined
  const stockStatus: StockStatus = baseBlank
    ? baseBlank.stockStatus === 'in_stock'
      ? 'made_to_order'
      : 'out_of_stock'
    : 'made_to_order'

  const specs: Record<string, string> = {
    'Template Status': baseBlank
      ? `Backed by verified blank (${baseBlank.sku})`
      : 'Studio customisation template (base specs pending)',
  }
  if (seed.material ?? baseBlank?.material) specs.Material = seed.material ?? baseBlank!.material!
  if (seed.dimensions ?? baseBlank?.dimensions) specs.Dimensions = seed.dimensions ?? baseBlank!.dimensions!
  if (seed.capacity ?? baseBlank?.capacity) specs.Capacity = seed.capacity ?? baseBlank!.capacity!
  if (seed.weightGrams ?? baseBlank?.weightGrams) specs.Weight = `${seed.weightGrams ?? baseBlank!.weightGrams} g`

  return {
    id: seed.id,
    slug: seed.slug,
    sku: seed.sku,
    name: seed.name,
    division: 'finished',
    category: seed.category,
    productType: seed.productType,
    description: seed.description,
    material: seed.material ?? baseBlank?.material ?? null,
    dimensions: seed.dimensions ?? baseBlank?.dimensions ?? null,
    weightGrams: seed.weightGrams ?? baseBlank?.weightGrams ?? null,
    capacity: seed.capacity ?? baseBlank?.capacity ?? null,
    colour: seed.colour ?? baseBlank?.colour ?? null,
    availableSizes: seed.availableSizes.length > 0 ? seed.availableSizes : (baseBlank?.availableSizes ?? []),
    variants: [],
    retailPriceInr: null,
    wholesalePriceInr: baseBlank?.wholesalePriceInr ?? null,
    minOrderQty: 1,
    moqNote: 'Custom finished order starts at 1 unit (corporate bundles vary)',
    stockStatus,
    images: buildPlaceholderGallery(
      seed.id,
      seed.name,
      seed.preset,
      seed.accentHex,
      resolveCatalogImageUrl({
        category: seed.category,
        name: seed.name,
        productType: seed.productType,
        preset: seed.preset,
      }),
    ),
    specifications: specs,
    customisationAvailable: true,
    customisationNote: 'Upload photo, monogram, or brand artwork with live 3D wrap preview.',
    productionTime: 'Custom studio production — exact turnaround confirmed on WhatsApp',
    deliveryInfo: 'Pan-India protective gift box courier — delivery timeline confirmed at checkout.',
    modelPreset: seed.preset,
    accentHex: seed.accentHex,
    verificationStatus: 'derived_template',
    sourceHandle: baseBlank?.slug,
    tags: seed.tags,
  }
})

const divisionASupplierItems: CatalogProduct[] = (
  divisionASupplierBaseRaw as RawSupplierRecord[]
).map((r) => hydrateSupplierItem(r, 'finished'))

export const divisionACatalog: CatalogProduct[] = [...divisionATemplates, ...divisionASupplierItems]

export const fullCatalog: CatalogProduct[] = [...divisionACatalog, ...divisionBCatalog]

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
  verifiedSupplierProductsCount:
    divisionBCatalog.length + divisionASupplierItems.length,
  divisionBVerifiedCount: divisionBCatalog.length,
  divisionASupplierBaseCount: divisionASupplierItems.length,
  divisionATemplateCount: divisionATemplates.length,
  totalCatalogEntries: fullCatalog.length,
}
