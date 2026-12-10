import { env } from '@/lib/env'
import { getUnitPriceInr } from '@/lib/pricing'
import type { CartItem } from '@/types'

export type OrderingMethod = 'finished_gifts' | 'blank_products' | 'wholesale_enquiry' | 'mixed'

export interface CheckoutAddress {
  address: string
  city: string
  state: string
  pincode: string
}

export interface WhatsAppOrderContext {
  orderNumber?: string
  orderingMethod: OrderingMethod
  customerName: string
  customerPhone: string
  customerEmail?: string
  shippingAddress: CheckoutAddress
  customerNote?: string
  subtotalInr: number
  shippingInr: number | null
  totalInr: number | null
  hasQuoteItems: boolean
}

export function buildWhatsAppChatUrl(prefilledMessage?: string): string | null {
  if (!env.isWhatsappConfigured) return null
  const base = `https://wa.me/${env.whatsappNumber}`
  return prefilledMessage ? `${base}?text=${encodeURIComponent(prefilledMessage)}` : base
}

function formatOrderingMethodLabel(method: OrderingMethod): string {
  if (method === 'wholesale_enquiry') return 'Wholesale Enquiry (B2B)'
  if (method === 'blank_products') return 'Blank Sublimation Products'
  if (method === 'mixed') return 'Finished Gifts + Blank Supplies'
  return 'Finished Personalised Gifts'
}

export function buildWhatsAppOrderSummaryText(
  items: CartItem[],
  ctx: WhatsAppOrderContext,
): string {
  const lines = items.map((item, idx) => {
    const unitPrice = getUnitPriceInr(item.product, item.variantId)
    const linePrice =
      unitPrice !== null
        ? `INR ${(unitPrice * item.quantity).toLocaleString('en-IN')}`
        : 'Custom Quote'
    const divisionTag =
      item.product.division === 'blank' ? 'Division B Blank' : 'Division A Personalised'
    const variantPart = item.variantTitle ? ` | Variant: ${item.variantTitle}` : ''
    const designPart = item.customDesign
      ? ` | Custom Design: ${item.customDesign.designId} (${item.customDesign.printDimensions.width}x${item.customDesign.printDimensions.height}px)`
      : ''
    const notePart = item.customNote ? ` | Note: ${item.customNote}` : ''

    return `${idx + 1}. ${item.product.name} [${item.product.productType} • ${divisionTag}]${variantPart} x ${item.quantity} — ${linePrice}${designPart}${notePart}`
  })

  const shippingLine =
    ctx.shippingInr === null
      ? 'Shipping: To be confirmed by studio'
      : ctx.shippingInr === 0
        ? 'Shipping: FREE'
        : `Shipping: INR ${ctx.shippingInr.toLocaleString('en-IN')}`

  const totalLine =
    ctx.totalInr !== null
      ? ctx.hasQuoteItems
        ? `Estimated Total (priced items + shipping): INR ${ctx.totalInr.toLocaleString('en-IN')} + custom quote items`
        : `Estimated Total: INR ${ctx.totalInr.toLocaleString('en-IN')}`
      : 'Estimated Total: Pending custom quote'

  return [
    `Hello ${env.brandName},`,
    ctx.orderNumber
      ? `Order ID: ${ctx.orderNumber} (Awaiting Manual Confirmation)`
      : 'New Order Summary (Pending Studio Confirmation)',
    `Order Type: ${formatOrderingMethodLabel(ctx.orderingMethod)}`,
    '',
    'ITEMS:',
    ...lines,
    '',
    `Subtotal: ${ctx.subtotalInr > 0 ? `INR ${ctx.subtotalInr.toLocaleString('en-IN')}` : 'Custom Quote'}`,
    shippingLine,
    totalLine,
    'Payment Status: Unpaid (Confirm final amount before payment)',
    '',
    'CUSTOMER & DELIVERY DETAILS:',
    `Name: ${ctx.customerName}`,
    `Mobile: ${ctx.customerPhone}`,
    ctx.customerEmail ? `Email: ${ctx.customerEmail}` : '',
    `Address: ${ctx.shippingAddress.address}, ${ctx.shippingAddress.city}, ${ctx.shippingAddress.state} - ${ctx.shippingAddress.pincode}`,
    ctx.customerNote ? `Order Notes: ${ctx.customerNote}` : '',
  ]
    .filter(Boolean)
    .join('\n')
}

export function buildWhatsAppOrderUrl(
  items: CartItem[],
  ctx: WhatsAppOrderContext,
): string | null {
  const message = buildWhatsAppOrderSummaryText(items, ctx)
  return buildWhatsAppChatUrl(message)
}
