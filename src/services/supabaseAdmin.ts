import { supabase } from '@/lib/supabase'
import { createPrivateSignedUrl, uploadPublicCatalogAsset } from '@/services/supabaseStorage'
import type { Model3DType, ModelPreset, ProductDivision, StockStatus } from '@/types'

export type OrderStatus =
  | 'pending'
  | 'awaiting_confirmation'
  | 'confirmed'
  | 'processing'
  | 'ready_for_dispatch'
  | 'shipped'
  | 'delivered'
  | 'cancelled'

export const ORDER_STATUS_OPTIONS: { value: OrderStatus; label: string; badgeClass: string }[] = [
  { value: 'pending', label: 'Pending', badgeClass: 'bg-stone-100 text-stone-700' },
  { value: 'awaiting_confirmation', label: 'Awaiting confirmation', badgeClass: 'bg-amber-100 text-amber-900' },
  { value: 'confirmed', label: 'Confirmed', badgeClass: 'bg-sage-soft text-sage-dark' },
  { value: 'processing', label: 'Processing', badgeClass: 'bg-blue-50 text-blue-800' },
  { value: 'ready_for_dispatch', label: 'Ready for dispatch', badgeClass: 'bg-indigo-50 text-indigo-800' },
  { value: 'shipped', label: 'Shipped', badgeClass: 'bg-purple-50 text-purple-800' },
  { value: 'delivered', label: 'Delivered', badgeClass: 'bg-emerald-100 text-emerald-900' },
  { value: 'cancelled', label: 'Cancelled', badgeClass: 'bg-red-100 text-red-800' },
]

export interface AdminCategoryRecord {
  id: string
  slug: string
  name: string
  division: ProductDivision
  description: string
  model_preset: ModelPreset
  accent_hex: string
  sort_order: number
  is_active: boolean
}

export interface AdminProductRecord {
  id: string
  slug: string
  sku: string
  name: string
  division: ProductDivision
  category_id: string | null
  category_name: string
  product_type: string
  description: string
  material: string | null
  dimensions: string | null
  weight_grams: number | null
  capacity: string | null
  colour: string | null
  available_sizes: string[]
  specifications: Record<string, string>
  retail_price_inr: number | null
  wholesale_price_inr: number | null
  min_order_qty: number
  stock_count: number | null
  stock_status: StockStatus
  is_available: boolean
  customisation_available: boolean
  model_preset: ModelPreset
  accent_hex: string
  created_at: string
}

export interface AdminVariantRecord {
  id: string
  product_id: string
  title: string
  sku: string | null
  price_inr: number | null
  compare_at_inr: number | null
  stock_count: number | null
  available: boolean
  weight_grams: number | null
  options: string[]
}

export interface AdminProductImageRecord {
  id: string
  product_id: string
  storage_path: string
  image_url: string | null
  angle_label: string
  is_primary: boolean
}

export interface AdminProductModelRecord {
  id: string
  product_id: string | null
  model_type: Model3DType
  storage_path: string
  model_url: string
  is_active: boolean
}

export interface AdminOrderItemDetail {
  id: string
  product_slug: string
  product_name: string
  variant_title: string | null
  quantity: number
  unit_price_inr: number | null
  line_total_inr: number | null
  custom_note: string | null
  custom_design_id: string | null
  signedOriginalUrl?: string | null
  signedPrintPngUrl?: string | null
  designMeta?: {
    editor_type: string
    print_width: number
    print_height: number
    original_file_name: string | null
    design_config: Record<string, unknown>
  } | null
}

// ---------- CATEGORIES ----------

export async function fetchAdminCategories(): Promise<{
  categories: AdminCategoryRecord[]
  error: string | null
}> {
  if (!supabase) return { categories: [], error: 'Supabase not configured.' }
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .order('sort_order', { ascending: true })
  if (error) return { categories: [], error: error.message }
  return { categories: (data ?? []) as AdminCategoryRecord[], error: null }
}

export async function createAdminCategory(input: {
  name: string
  slug: string
  division: ProductDivision
  description: string
  model_preset: ModelPreset
  accent_hex: string
}): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase not configured.' }
  const { error } = await supabase.from('categories').insert({
    name: input.name.trim(),
    slug: input.slug.trim(),
    division: input.division,
    description: input.description.trim(),
    model_preset: input.model_preset,
    accent_hex: input.accent_hex.trim() || '#c5a059',
    is_active: true,
  })
  return { error: error ? error.message : null }
}

export async function toggleAdminCategoryActive(id: string, isActive: boolean): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase not configured.' }
  const { error } = await supabase.from('categories').update({ is_active: isActive }).eq('id', id)
  return { error: error ? error.message : null }
}

export async function deleteAdminCategory(id: string): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase not configured.' }
  const { error } = await supabase.from('categories').delete().eq('id', id)
  return { error: error ? error.message : null }
}

// ---------- PRODUCTS ----------

export async function fetchAdminProducts(): Promise<{
  products: AdminProductRecord[]
  error: string | null
}> {
  if (!supabase) return { products: [], error: 'Supabase not configured.' }
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(1000)
  if (error) return { products: [], error: error.message }
  return { products: (data ?? []) as AdminProductRecord[], error: null }
}

export interface UpsertAdminProductInput {
  id?: string
  name: string
  slug: string
  sku: string
  division: ProductDivision
  category_name: string
  product_type: string
  description: string
  material: string | null
  dimensions: string | null
  weight_grams: number | null
  capacity: string | null
  colour: string | null
  available_sizes: string[]
  specifications: Record<string, string>
  retail_price_inr: number | null
  wholesale_price_inr: number | null
  min_order_qty: number
  stock_count: number | null
  stock_status: StockStatus
  is_available: boolean
  customisation_available: boolean
  model_preset: ModelPreset
  accent_hex: string
}

export async function upsertAdminProduct(input: UpsertAdminProductInput): Promise<{
  productId: string | null
  error: string | null
}> {
  if (!supabase) return { productId: null, error: 'Supabase not configured.' }

  if (!input.name.trim() || !input.sku.trim() || !input.slug.trim()) {
    return { productId: null, error: 'Name, SKU, and slug are required.' }
  }
  if (input.min_order_qty < 1) {
    return { productId: null, error: 'Minimum order quantity must be at least 1.' }
  }

  const { data: catRow } = await supabase
    .from('categories')
    .select('id')
    .eq('name', input.category_name.trim())
    .maybeSingle()

  const payload = {
    name: input.name.trim(),
    slug: input.slug.trim(),
    sku: input.sku.trim(),
    division: input.division,
    category_id: (catRow?.id as string | undefined) ?? null,
    category_name: input.category_name.trim(),
    product_type: input.product_type.trim() || input.category_name.trim(),
    description: input.description.trim(),
    material: input.material,
    dimensions: input.dimensions,
    weight_grams: input.weight_grams,
    capacity: input.capacity,
    colour: input.colour,
    available_sizes: input.available_sizes,
    specifications: input.specifications,
    retail_price_inr: input.retail_price_inr,
    wholesale_price_inr: input.wholesale_price_inr,
    min_order_qty: input.min_order_qty,
    stock_count: input.stock_count,
    stock_status: input.stock_status,
    is_available: input.is_available,
    customisation_available: input.customisation_available,
    model_preset: input.model_preset,
    accent_hex: input.accent_hex,
  }

  if (input.id) {
    const { data, error } = await supabase
      .from('products')
      .update(payload)
      .eq('id', input.id)
      .select('id')
      .single()
    return { productId: (data?.id as string | undefined) ?? input.id, error: error ? error.message : null }
  }

  const { data, error } = await supabase
    .from('products')
    .insert({ ...payload, verification_status: 'imported_custom' })
    .select('id')
    .single()
  return { productId: (data?.id as string | undefined) ?? null, error: error ? error.message : null }
}

export async function deleteAdminProduct(id: string): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase not configured.' }
  const { error } = await supabase.from('products').delete().eq('id', id)
  return { error: error ? error.message : null }
}

// ---------- VARIANTS ----------

export async function fetchVariantsForProduct(productId: string): Promise<AdminVariantRecord[]> {
  if (!supabase) return []
  const { data } = await supabase
    .from('product_variants')
    .select('*')
    .eq('product_id', productId)
    .order('sort_order', { ascending: true })
  return (data ?? []) as AdminVariantRecord[]
}

export async function addProductVariant(input: {
  product_id: string
  title: string
  sku: string | null
  price_inr: number | null
  stock_count: number | null
  available: boolean
  weight_grams: number | null
}): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase not configured.' }
  const { error } = await supabase.from('product_variants').insert(input)
  return { error: error ? error.message : null }
}

export async function deleteProductVariant(variantId: string): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase not configured.' }
  const { error } = await supabase.from('product_variants').delete().eq('id', variantId)
  return { error: error ? error.message : null }
}

// ---------- PRODUCT IMAGES & 3D MODELS ----------

export async function fetchImagesForProduct(productId: string): Promise<AdminProductImageRecord[]> {
  if (!supabase) return []
  const { data } = await supabase
    .from('product_images')
    .select('*')
    .eq('product_id', productId)
    .order('sort_order', { ascending: true })
  return (data ?? []) as AdminProductImageRecord[]
}

const ALLOWED_ADMIN_IMAGE_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp'])
const MAX_ADMIN_IMAGE_BYTES = 8 * 1024 * 1024
const MAX_ADMIN_MODEL_BYTES = 25 * 1024 * 1024

export async function uploadAdminProductImage(
  productId: string,
  file: File,
  angleLabel: string,
  isPrimary: boolean,
): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase not configured.' }
  if (!ALLOWED_ADMIN_IMAGE_TYPES.has(file.type.toLowerCase())) {
    return { error: 'Only JPG, PNG, or WEBP images are allowed.' }
  }
  if (file.size <= 0 || file.size > MAX_ADMIN_IMAGE_BYTES) {
    return { error: 'Product image size must be under 8 MB.' }
  }
  const path = `${productId}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
  const up = await uploadPublicCatalogAsset('product-images', path, file)
  if (up.error || !up.publicUrl) return { error: up.error ?? 'Upload failed.' }

  const { error } = await supabase.from('product_images').insert({
    product_id: productId,
    storage_bucket: 'product-images',
    storage_path: path,
    image_url: up.publicUrl,
    angle_label: angleLabel,
    is_primary: isPrimary,
  })
  return { error: error ? error.message : null }
}

export async function deleteAdminProductImage(imageId: string, storagePath: string): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase not configured.' }
  await supabase.storage.from('product-images').remove([storagePath])
  const { error } = await supabase.from('product_images').delete().eq('id', imageId)
  return { error: error ? error.message : null }
}

export async function fetchModelsForProduct(productId: string): Promise<AdminProductModelRecord[]> {
  if (!supabase) return []
  const { data } = await supabase
    .from('product_models')
    .select('*')
    .eq('product_id', productId)
  return (data ?? []) as AdminProductModelRecord[]
}

export async function uploadAdminProductModel(
  productId: string,
  modelType: Model3DType,
  file: File,
): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase not configured.' }
  const lower = file.name.toLowerCase()
  if (!lower.endsWith('.glb') && !lower.endsWith('.gltf')) {
    return { error: 'Only .GLB or .GLTF 3D model files are allowed.' }
  }
  if (file.size <= 0 || file.size > MAX_ADMIN_MODEL_BYTES) {
    return { error: '3D model file size must be under 25 MB.' }
  }
  const path = `${productId}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
  const up = await uploadPublicCatalogAsset('product-models', path, file)
  if (up.error || !up.publicUrl) return { error: up.error ?? '3D model upload failed.' }

  const { error } = await supabase.from('product_models').insert({
    product_id: productId,
    model_type: modelType,
    storage_bucket: 'product-models',
    storage_path: path,
    model_url: up.publicUrl,
    is_active: true,
  })
  return { error: error ? error.message : null }
}

// ---------- ORDER ITEMS & AUTHORISED PRIVATE PRINT ACCESS ----------

export async function fetchAdminOrderItemsWithDesigns(orderId: string): Promise<{
  items: AdminOrderItemDetail[]
  error: string | null
}> {
  if (!supabase) return { items: [], error: 'Supabase not configured.' }

  const { data, error } = await supabase
    .from('order_items')
    .select(
      `
      id, product_slug, product_name, variant_title, quantity,
      unit_price_inr, line_total_inr, custom_note, custom_design_id
    `,
    )
    .eq('order_id', orderId)

  if (error) return { items: [], error: error.message }

  const rows = (data ?? []) as AdminOrderItemDetail[]

  // Hydrate private customisation files using short-lived signed URLs (admin-authorised)
  for (const row of rows) {
    if (!row.custom_design_id) continue
    const { data: design } = await supabase
      .from('custom_designs')
      .select('editor_type, print_width, print_height, original_file_name, original_storage_path, final_storage_path, design_config')
      .eq('id', row.custom_design_id)
      .maybeSingle()

    if (design) {
      row.designMeta = {
        editor_type: design.editor_type as string,
        print_width: design.print_width as number,
        print_height: design.print_height as number,
        original_file_name: design.original_file_name as string | null,
        design_config: (design.design_config ?? {}) as Record<string, unknown>,
      }
      if (design.original_storage_path) {
        const signedOrig = await createPrivateSignedUrl(
          'customer-uploads-private',
          design.original_storage_path as string,
          600,
        )
        row.signedOriginalUrl = signedOrig.signedUrl
      }
      if (design.final_storage_path) {
        const signedPrint = await createPrivateSignedUrl(
          'customer-designs-private',
          design.final_storage_path as string,
          600,
        )
        row.signedPrintPngUrl = signedPrint.signedUrl
      }
    }
  }

  return { items: rows, error: null }
}
