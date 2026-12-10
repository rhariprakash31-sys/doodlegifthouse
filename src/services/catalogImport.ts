import type { CatalogProduct, ModelPreset, ProductDivision, StockStatus } from '@/types'

export interface ImportResult {
  products: CatalogProduct[]
  errors: string[]
}

const VALID_DIVISIONS = new Set<ProductDivision>(['finished', 'blank'])
const VALID_STOCK = new Set<StockStatus>(['in_stock', 'out_of_stock', 'made_to_order'])
const VALID_PRESETS = new Set<ModelPreset>(['mug', 'cushion', 'tumbler', 'plaque', 'giftbox'])

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function parseNullableNumber(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null
  const num = Number(val)
  return Number.isFinite(num) ? num : null
}

function normalizeRecord(raw: Record<string, unknown>, index: number): { product?: CatalogProduct; error?: string } {
  const name = typeof raw.name === 'string' ? raw.name.trim() : ''
  const category = typeof raw.category === 'string' ? raw.category.trim() : ''
  const divisionRaw = typeof raw.division === 'string' ? raw.division.trim().toLowerCase() : ''

  if (!name) return { error: `Row ${index + 1}: missing required "name"` }
  if (!category) return { error: `Row ${index + 1} (${name}): missing required "category"` }
  if (!VALID_DIVISIONS.has(divisionRaw as ProductDivision)) {
    return { error: `Row ${index + 1} (${name}): "division" must be "finished" or "blank"` }
  }

  const division = divisionRaw as ProductDivision
  const stockRaw = typeof raw.stockStatus === 'string' ? raw.stockStatus.trim() : ''
  const stockStatus: StockStatus = VALID_STOCK.has(stockRaw as StockStatus)
    ? (stockRaw as StockStatus)
    : division === 'finished'
      ? 'made_to_order'
      : 'in_stock'

  const presetRaw = typeof raw.modelPreset === 'string' ? raw.modelPreset.trim() : ''
  const modelPreset: ModelPreset = VALID_PRESETS.has(presetRaw as ModelPreset) ? (presetRaw as ModelPreset) : 'giftbox'
  const accentHex = typeof raw.accentHex === 'string' && raw.accentHex.trim() ? raw.accentHex.trim() : '#c5a059'

  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : `imp-${slugify(name)}-${index + 1}`
  const slug = typeof raw.slug === 'string' && raw.slug.trim() ? raw.slug.trim() : slugify(name)
  const sku = typeof raw.sku === 'string' && raw.sku.trim() ? raw.sku.trim() : `DGH-IMP-${index + 1}`

  const sizesRaw = raw.availableSizes
  const availableSizes = Array.isArray(sizesRaw)
    ? sizesRaw.map((s) => String(s).trim()).filter(Boolean)
    : typeof sizesRaw === 'string'
      ? sizesRaw
          .split(/[;|,]/)
          .map((s) => s.trim())
          .filter(Boolean)
      : []

  const retailPriceInr = parseNullableNumber(raw.retailPriceInr)
  const wholesalePriceInr = parseNullableNumber(raw.wholesalePriceInr)
  const weightGrams = parseNullableNumber(raw.weightGrams)
  const minOrderQty = Math.max(1, parseNullableNumber(raw.minOrderQty) ?? 1)

  const product: CatalogProduct = {
    id,
    slug,
    sku,
    name,
    division,
    category,
    productType: typeof raw.productType === 'string' && raw.productType.trim() ? raw.productType.trim() : category,
    description:
      typeof raw.description === 'string' && raw.description.trim()
        ? raw.description.trim()
        : 'Imported catalogue entry — add verified specifications as needed.',
    material: typeof raw.material === 'string' && raw.material.trim() ? raw.material.trim() : null,
    dimensions: typeof raw.dimensions === 'string' && raw.dimensions.trim() ? raw.dimensions.trim() : null,
    weightGrams,
    capacity: typeof raw.capacity === 'string' && raw.capacity.trim() ? raw.capacity.trim() : null,
    colour: typeof raw.colour === 'string' && raw.colour.trim() ? raw.colour.trim() : null,
    availableSizes,
    variants: [],
    retailPriceInr,
    wholesalePriceInr,
    minOrderQty,
    moqNote: null,
    stockStatus,
    images: [
      {
        id: `${id}-img-1`,
        label: `Placeholder • Imported Item (${name})`,
        angle: 'Primary View',
        preset: modelPreset,
        accentHex,
      },
    ],
    specifications: {
      Source: 'CSV / JSON Import',
      SKU: sku,
    },
    customisationAvailable:
      typeof raw.customisationAvailable === 'boolean' ? raw.customisationAvailable : division === 'finished',
    customisationNote:
      typeof raw.customisationNote === 'string' && raw.customisationNote.trim()
        ? raw.customisationNote.trim()
        : division === 'finished'
          ? 'Customisable finished gift'
          : 'Blank product / equipment',
    productionTime:
      typeof raw.productionTime === 'string' && raw.productionTime.trim()
        ? raw.productionTime.trim()
        : 'Pending confirmation',
    deliveryInfo:
      typeof raw.deliveryInfo === 'string' && raw.deliveryInfo.trim()
        ? raw.deliveryInfo.trim()
        : 'Pending confirmation',
    modelPreset,
    accentHex,
    verificationStatus: 'imported_custom',
    tags: ['Imported'],
  }

  return { product }
}

/**
 * Parses RFC-4180 style CSV text (handles quoted commas and escaped quotes).
 */
function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i]
    const next = csvText[i + 1]

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"'
        i++
      } else if (ch === '"') {
        inQuotes = false
      } else {
        field += ch
      }
      continue
    }

    if (ch === '"') {
      inQuotes = true
    } else if (ch === ',') {
      row.push(field)
      field = ''
    } else if (ch === '\r' && next === '\n') {
      row.push(field)
      rows.push(row)
      row = []
      field = ''
      i++
    } else if (ch === '\n' || ch === '\r') {
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else {
      field += ch
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field)
    rows.push(row)
  }

  return rows.filter((r) => r.some((cell) => cell.trim().length > 0))
}

export function importCatalogFromJson(jsonText: string): ImportResult {
  try {
    const parsed = JSON.parse(jsonText)
    const rows = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.products) ? parsed.products : null
    if (!rows) {
      return { products: [], errors: ['JSON must be an array of products or an object with a "products" array.'] }
    }

    const products: CatalogProduct[] = []
    const errors: string[] = []
    rows.forEach((row: unknown, idx: number) => {
      if (!row || typeof row !== 'object') {
        errors.push(`Row ${idx + 1}: expected a JSON object`)
        return
      }
      const res = normalizeRecord(row as Record<string, unknown>, idx)
      if (res.error) errors.push(res.error)
      else if (res.product) products.push(res.product)
    })

    return { products, errors }
  } catch (err) {
    return {
      products: [],
      errors: [err instanceof Error ? err.message : 'Invalid JSON syntax'],
    }
  }
}

export function importCatalogFromCsv(csvText: string): ImportResult {
  const rows = parseCsvRows(csvText)
  if (rows.length < 2) {
    return { products: [], errors: ['CSV must include a header row and at least one data row.'] }
  }

  const headers = rows[0].map((h) => h.trim())
  const products: CatalogProduct[] = []
  const errors: string[] = []

  for (let i = 1; i < rows.length; i++) {
    const cells = rows[i]
    const obj: Record<string, unknown> = {}
    headers.forEach((h, colIdx) => {
      obj[h] = cells[colIdx] ?? ''
    })
    const res = normalizeRecord(obj, i - 1)
    if (res.error) errors.push(res.error)
    else if (res.product) products.push(res.product)
  }

  return { products, errors }
}

export function exportCatalogTemplateCsv(): string {
  const headers = [
    'sku',
    'name',
    'division',
    'category',
    'productType',
    'description',
    'material',
    'dimensions',
    'weightGrams',
    'capacity',
    'colour',
    'availableSizes',
    'retailPriceInr',
    'wholesalePriceInr',
    'minOrderQty',
    'stockStatus',
  ]
  const sampleRow = [
    'DGH-CUSTOM-001',
    'Sample Personalised Gift Item',
    'finished',
    'Personalised mugs',
    'Ceramic Mug',
    'Custom printed gift description',
    'Ceramic',
    '',
    '356',
    '11 oz',
    'White',
    '',
    '',
    '50',
    '1',
    'made_to_order',
  ]
  return `${headers.join(',')}\n${sampleRow.map((v) => `"${v}"`).join(',')}\n`
}
