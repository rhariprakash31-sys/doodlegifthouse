import { BUSINESS_INFO } from '@/config/business'
import { env } from '@/lib/env'
import { formatProductPriceSummary, getUnitPriceInr } from '@/lib/pricing'
import type { CartItem, CatalogProduct, ProductVariant } from '@/types'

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

export function buildWhatsAppChatUrl(prefilledMessage?: string): string {
  const digits = env.whatsappNumber || BUSINESS_INFO.whatsappNumberDigits
  const base = `https://wa.me/${digits}`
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
  const productBlocks = items.map((item, idx) => {
    const unitPrice = getUnitPriceInr(item.product, item.variantId)
    const unitPriceLabel =
      unitPrice !== null ? `INR ${unitPrice.toLocaleString('en-IN')}` : 'Custom Quote'
    const lineSubtotalLabel =
      unitPrice !== null
        ? `INR ${(unitPrice * item.quantity).toLocaleString('en-IN')}`
        : 'Custom Quote'

    const divisionTag =
      item.product.division === 'blank' ? 'Division B — Blank' : 'Division A — Personalised'

    const personalisationParts: string[] = []
    if (item.variantTitle) personalisationParts.push(`Variant: ${item.variantTitle}`)
    if (item.customDesign) {
      personalisationParts.push(
        `Studio Design ID: ${item.customDesign.designId} (${item.customDesign.printDimensions.width}x${item.customDesign.printDimensions.height}px)`,
      )
      if (item.customDesign.config.primaryText) {
        personalisationParts.push(`Text: "${item.customDesign.config.primaryText}"`)
      }
      if (item.customDesign.config.secondaryText) {
        personalisationParts.push(`Subtext: "${item.customDesign.config.secondaryText}"`)
      }
    }
    if (item.customNote) personalisationParts.push(item.customNote)

    const personalisationDetails =
      personalisationParts.length > 0 ? personalisationParts.join(' | ') : 'Standard / None specified'

    return [
      `${idx + 1}. Product Name: ${item.product.name}`,
      `   Product Type: ${item.product.productType} (${divisionTag})`,
      `   Quantity: ${item.quantity}`,
      `   Unit Price: ${unitPriceLabel}`,
      `   Subtotal: ${lineSubtotalLabel}`,
      `   Personalisation Details: ${personalisationDetails}`,
    ].join('\n')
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
        ? `INR ${ctx.totalInr.toLocaleString('en-IN')} + Custom Quote Items`
        : `INR ${ctx.totalInr.toLocaleString('en-IN')}`
      : 'Pending Custom Quote'

  return [
    'DOODLE GIFT HOUSE – NEW ORDER',
    `Order Reference: ${ctx.orderNumber ?? 'Pending Studio Reference'}`,
    `Order Type: ${formatOrderingMethodLabel(ctx.orderingMethod)}`,
    `Customer Name: ${ctx.customerName}`,
    `Phone Number: ${ctx.customerPhone}`,
    `Customer Contact: ${ctx.customerPhone}${ctx.customerEmail ? ` | ${ctx.customerEmail}` : ''}`,
    `Delivery Address: ${ctx.shippingAddress.address}, ${ctx.shippingAddress.city}, ${ctx.shippingAddress.state} - ${ctx.shippingAddress.pincode}`,
    '',
    'ORDER ITEMS:',
    ...productBlocks,
    '',
    `Subtotal: ${ctx.subtotalInr > 0 ? `INR ${ctx.subtotalInr.toLocaleString('en-IN')}` : 'Custom Quote'}`,
    shippingLine,
    `Additional Instructions: ${ctx.customerNote?.trim() ? ctx.customerNote.trim() : 'None'}`,
    `Total Order Amount: ${totalLine}`,
    'Status: Pending Manual Review (Customer reviews and sends in WhatsApp; payment confirmed after studio verification)',
  ]
    .filter(Boolean)
    .join('\n')
}

export function buildWhatsAppOrderUrl(
  items: CartItem[],
  ctx: WhatsAppOrderContext,
): string {
  const message = buildWhatsAppOrderSummaryText(items, ctx)
  return buildWhatsAppChatUrl(message)
}

export function buildProductEnquiryWhatsAppUrl(params: {
  product: CatalogProduct
  variant?: ProductVariant
  quantity: number
  customNote?: string
}): string {
  const priceSummary = formatProductPriceSummary(params.product)
  const unitPrice =
    params.variant && params.variant.priceInr !== null && params.product.division === 'blank'
      ? `INR ${params.variant.priceInr.toLocaleString('en-IN')}`
      : priceSummary.primaryLabel

  const msg = [
    'DOODLE GIFT HOUSE – PRODUCT ENQUIRY',
    `Product Name: ${params.product.name}`,
    `SKU: ${params.variant?.sku ?? params.product.sku}`,
    `Product Type: ${params.product.productType}`,
    params.variant && params.variant.title !== 'Default Title'
      ? `Variant: ${params.variant.title}`
      : '',
    `Quantity Requested: ${params.quantity} (MOQ: ${params.product.minOrderQty})`,
    `Reference Price: ${unitPrice}`,
    params.customNote?.trim() ? `Personalisation Details: ${params.customNote.trim()}` : '',
    'Please share availability, customisation turnaround, and dispatch details.',
  ]
    .filter(Boolean)
    .join('\n')

  return buildWhatsAppChatUrl(msg)
}
