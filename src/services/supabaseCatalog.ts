import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { resolveCatalogImageUrl } from '@/lib/productImages'
import type { CatalogProduct, ModelPreset, ProductDivision, ProductVariant, StockStatus } from '@/types'

interface DbVariantRow {
  id: string
  external_variant_id: string | null
  title: string
  sku: string | null
  price_inr: number | null
  compare_at_inr: number | null
  available: boolean
  weight_grams: number | null
  options: string[] | null
}

interface DbProductImageRow {
  id: string
  image_url: string | null
  angle_label: string
  is_primary: boolean
  sort_order: number
}

interface DbProductRow {
  id: string
  slug: string
  sku: string
  name: string
  division: ProductDivision
  category_name: string
  product_type: string
  description: string
  material: string | null
  dimensions: string | null
  weight_grams: number | null
  capacity: string | null
  colour: string | null
  available_sizes: string[] | null
  specifications: Record<string, string> | null
  retail_price_inr: number | null
  wholesale_price_inr: number | null
  min_order_qty: number
  moq_note: string | null
  stock_status: StockStatus
  is_available: boolean
  customisation_available: boolean
  customisation_note: string
  production_time: string
  delivery_info: string
  model_preset: ModelPreset
  accent_hex: string
  verification_status: 'verified_supplier' | 'derived_template' | 'imported_custom'
  source_handle: string | null
  tags: string[] | null
  product_variants?: DbVariantRow[]
  product_images?: DbProductImageRow[]
}

function mapDbRowToProduct(row: DbProductRow): CatalogProduct {
  const variants: ProductVariant[] = (row.product_variants ?? []).map((v) => ({
    id: v.id,
    title: v.title,
    sku: v.sku,
    priceInr: v.price_inr !== null ? Number(v.price_inr) : null,
    compareAtInr: v.compare_at_inr !== null ? Number(v.compare_at_inr) : null,
    available: v.available,
    weightGrams: v.weight_grams,
    options: v.options ?? [],
  }))

  const dbImgs = [...(row.product_images ?? [])]
    .filter((img) => Boolean(img.image_url))
    .sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order)

  const fallbackImg = resolveCatalogImageUrl({
    category: row.category_name,
    name: row.name,
    productType: row.product_type,
    preset: row.model_preset,
  })

  const images =
    dbImgs.length > 0
      ? dbImgs.map((img) => ({
          id: img.id,
          label: row.name,
          angle: img.angle_label || 'Studio View',
          preset: row.model_preset,
          accentHex: row.accent_hex,
          imageUrl: img.image_url,
        }))
      : [
          {
            id: `${row.id}-img-1`,
            label: row.name,
            angle: 'Front Studio View',
            preset: row.model_preset,
            accentHex: row.accent_hex,
            imageUrl: fallbackImg,
          },
          {
            id: `${row.id}-img-2`,
            label: row.name,
            angle: 'Side & Wrap Angle',
            preset: row.model_preset,
            accentHex: row.accent_hex,
            imageUrl: fallbackImg,
          },
          {
            id: `${row.id}-img-3`,
            label: row.name,
            angle: 'Back / Packaging View',
            preset: row.model_preset,
            accentHex: row.accent_hex,
            imageUrl: fallbackImg,
          },
        ]

  return {
    id: row.id,
    slug: row.slug,
    sku: row.sku,
    name: row.name,
    division: row.division,
    category: row.category_name,
    productType: row.product_type,
    description: row.description,
    material: row.material,
    dimensions: row.dimensions,
    weightGrams: row.weight_grams,
    capacity: row.capacity,
    colour: row.colour,
    availableSizes: row.available_sizes ?? [],
    variants,
    retailPriceInr: row.retail_price_inr !== null ? Number(row.retail_price_inr) : null,
    wholesalePriceInr: row.wholesale_price_inr !== null ? Number(row.wholesale_price_inr) : null,
    minOrderQty: row.min_order_qty,
    moqNote: row.moq_note,
    stockStatus: row.stock_status,
    images,
    specifications: row.specifications ?? {},
    customisationAvailable: row.customisation_available,
    customisationNote: row.customisation_note,
    productionTime: row.production_time,
    deliveryInfo: row.delivery_info,
    modelPreset: row.model_preset,
    accentHex: row.accent_hex,
    verificationStatus: row.verification_status,
    sourceHandle: row.source_handle ?? undefined,
    tags: row.tags ?? [],
  }
}

export async function fetchProductsFromSupabase(): Promise<{
  products: CatalogProduct[]
  error: string | null
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { products: [], error: null }
  }

  const { data, error } = await supabase
    .from('products')
    .select(
      `
      id, slug, sku, name, division, category_name, product_type, description,
      material, dimensions, weight_grams, capacity, colour, available_sizes,
      specifications, retail_price_inr, wholesale_price_inr, min_order_qty, moq_note,
      stock_status, is_available, customisation_available, customisation_note,
      production_time, delivery_info, model_preset, accent_hex, verification_status,
      source_handle, tags,
      product_variants (
        id, external_variant_id, title, sku, price_inr, compare_at_inr,
        available, weight_grams, options
      ),
      product_images (
        id, image_url, angle_label, is_primary, sort_order
      )
    `,
    )
    .eq('is_available', true)
    .order('created_at', { ascending: false })
    .limit(1000)

  if (error) {
    return { products: [], error: error.message }
  }

  const mapped = ((data ?? []) as unknown as DbProductRow[])
    .map(mapDbRowToProduct)
    .sort((a, b) => {
      const rank = (p: CatalogProduct) =>
        p.verificationStatus === 'derived_template' ? 0 : p.tags.includes('Best Seller') ? 1 : 2
      return rank(a) - rank(b)
    })
  return { products: mapped, error: null }
}

export interface AdminCreateProductInput {
  name: string
  slug: string
  sku: string
  division: ProductDivision
  categoryName: string
  productType: string
  description: string
  retailPriceInr: number | null
  wholesalePriceInr: number | null
  stockStatus: StockStatus
  customisationAvailable: boolean
}

export async function createProductInSupabase(input: AdminCreateProductInput): Promise<{
  error: string | null
}> {
  if (!supabase) return { error: 'Supabase is not configured.' }

  const { error } = await supabase.from('products').insert({
    name: input.name.trim(),
    slug: input.slug.trim(),
    sku: input.sku.trim(),
    division: input.division,
    category_name: input.categoryName.trim(),
    product_type: input.productType.trim() || input.categoryName.trim(),
    description: input.description.trim(),
    retail_price_inr: input.retailPriceInr,
    wholesale_price_inr: input.wholesalePriceInr,
    stock_status: input.stockStatus,
    customisation_available: input.customisationAvailable,
    is_available: true,
    verification_status: 'imported_custom',
  })

  return { error: error ? error.message : null }
}

export async function updateProductStockStatusInSupabase(
  productId: string,
  stockStatus: StockStatus,
): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase is not configured.' }
  const { error } = await supabase
    .from('products')
    .update({ stock_status: stockStatus })
    .eq('id', productId)
  return { error: error ? error.message : null }
}
