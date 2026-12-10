import { loadPrivateDesignAssets } from '@/lib/privateDesignStore'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { uploadToPrivateCustomerBucket } from '@/services/supabaseStorage'
import type { CartItem } from '@/types'
import type { CheckoutAddress, OrderingMethod } from '@/services/whatsapp'

export interface ValidatedOrderResult {
  order_id: string
  order_number: string
  ordering_method: OrderingMethod
  subtotal_inr: number
  shipping_inr: number | null
  total_inr: number | null
  has_quote_items: boolean
  status: string
  payment_status: string
}

export interface AdminOrderSummary {
  id: string
  order_number: string
  ordering_method: string
  customer_name: string
  customer_phone: string
  customer_email: string | null
  status: string
  payment_status: string
  subtotal_inr: number
  shipping_inr: number | null
  total_inr: number | null
  final_confirmed_total_inr: number | null
  has_quote_items: boolean
  customer_note: string | null
  shipping_address: Record<string, string> | null
  created_at: string
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',')
  const mime = header.match(/:(.*?);/)?.[1] ?? 'image/png'
  const bin = atob(base64)
  const arr = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) {
    arr[i] = bin.charCodeAt(i)
  }
  return new Blob([arr], { type: mime })
}

/**
 * Uploads private custom design files & registers custom_designs rows for signed-in users.
 * Never exposes customer files publicly.
 */
async function associatePrivateDesignsForAuthenticatedUser(
  items: CartItem[],
  userId: string,
): Promise<Map<string, string>> {
  const map = new Map<string, string>()
  if (!supabase) return map

  for (const entry of items) {
    const design = entry.customDesign
    if (!design) continue
    const assets = await loadPrivateDesignAssets(design.privateStorageKey)
    if (!assets) continue

    let origPath: string | null = null
    if (assets.originalDataUrl) {
      const origBlob = dataUrlToBlob(assets.originalDataUrl)
      const upOrig = await uploadToPrivateCustomerBucket(
        'customer-uploads-private',
        userId,
        origBlob,
        assets.originalFileName ?? `${design.designId}-original.png`,
      )
      origPath = upOrig.path
    }

    const finalBlob = dataUrlToBlob(assets.printPngDataUrl)
    const upFinal = await uploadToPrivateCustomerBucket(
      'customer-designs-private',
      userId,
      finalBlob,
      `${design.designId}-print.png`,
    )

    const { data } = await supabase
      .from('custom_designs')
      .insert({
        customer_id: userId,
        product_slug: entry.product.slug,
        editor_type: design.editorType,
        original_file_name: design.originalFileName,
        original_storage_path: origPath,
        final_storage_path: upFinal.path,
        print_width: design.printDimensions.width,
        print_height: design.printDimensions.height,
        design_config: design.config,
      })
      .select('id')
      .single()

    if (data?.id) {
      map.set(design.designId, data.id as string)
    }
  }

  return map
}

export async function submitValidatedOrderToSupabase(params: {
  customerName: string
  customerPhone: string
  customerEmail?: string
  customerNote?: string
  shippingAddress: CheckoutAddress
  orderingMethod: OrderingMethod
  configuredShippingInr: number | null
  items: CartItem[]
}): Promise<{ data: ValidatedOrderResult | null; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      data: null,
      error: 'Supabase is not configured — generated local order reference instead.',
    }
  }

  const { data: authData } = await supabase.auth.getUser()
  const signedInUserId = authData.user?.id ?? null

  const designIdMap = signedInUserId
    ? await associatePrivateDesignsForAuthenticatedUser(params.items, signedInUserId)
    : new Map<string, string>()

  const payloadItems = params.items.map((entry) => ({
    product_slug: entry.product.slug,
    variant_id: entry.variantId ?? null,
    variant_title: entry.variantTitle ?? null,
    quantity: entry.quantity,
    custom_note: entry.customNote ?? null,
    custom_design_id: entry.customDesign
      ? (designIdMap.get(entry.customDesign.designId) ?? null)
      : null,
  }))

  const { data, error } = await supabase.rpc('create_validated_order', {
    p_customer_name: params.customerName,
    p_customer_phone: params.customerPhone,
    p_customer_email: params.customerEmail || null,
    p_customer_note: params.customerNote || null,
    p_items: payloadItems,
    p_shipping_address: params.shippingAddress,
    p_ordering_method: params.orderingMethod,
    p_configured_shipping_inr: params.configuredShippingInr,
  })

  if (error) {
    return { data: null, error: error.message }
  }

  return { data: data as ValidatedOrderResult, error: null }
}

export async function fetchOrdersForAdmin(): Promise<{
  orders: AdminOrderSummary[]
  error: string | null
}> {
  if (!supabase) return { orders: [], error: 'Supabase not configured.' }
  const { data, error } = await supabase
    .from('customer_orders')
    .select(
      'id, order_number, ordering_method, customer_name, customer_phone, customer_email, status, payment_status, subtotal_inr, shipping_inr, total_inr, final_confirmed_total_inr, has_quote_items, customer_note, shipping_address, created_at',
    )
    .order('created_at', { ascending: false })
    .limit(50)

  if (error) return { orders: [], error: error.message }
  return { orders: (data ?? []) as AdminOrderSummary[], error: null }
}

export async function updateOrderStatusForAdmin(
  orderId: string,
  status: string,
): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase not configured.' }
  const { error } = await supabase
    .from('customer_orders')
    .update({ status })
    .eq('id', orderId)
  return { error: error ? error.message : null }
}

export async function adminConfirmOrderInSupabase(
  orderId: string,
  finalTotalInr: number,
  status = 'confirmed',
): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase not configured.' }
  const { error } = await supabase.rpc('admin_confirm_order', {
    p_order_id: orderId,
    p_final_total_inr: finalTotalInr,
    p_status: status,
  })
  return { error: error ? error.message : null }
}
