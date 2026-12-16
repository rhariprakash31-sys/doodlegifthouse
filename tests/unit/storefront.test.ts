import { describe, expect, it } from 'vitest'
import { BUSINESS_INFO } from '@/config/business'
import { formatProductPriceSummary, getUnitPriceInr, getVariantPriceLabel } from '@/lib/pricing'
import { formatMoqLabel, sanitizeCatalogDescription } from '@/lib/text'
import { importCatalogFromCsv, importCatalogFromJson } from '@/services/catalogImport'
import {
  buildProductEnquiryWhatsAppUrl,
  buildWhatsAppChatUrl,
  buildWhatsAppOrderSummaryText,
  buildWhatsAppOrderUrl,
} from '@/services/whatsapp'
import type { CartItem, CatalogProduct } from '@/types'

function makeSampleProduct(overrides: Partial<CatalogProduct> = {}): CatalogProduct {
  return {
    id: 'prod-1',
    slug: 'white-mug-11-oz',
    sku: 'DGH-MUG-11',
    name: 'White Mug 11 oz',
    division: 'blank',
    category: 'Blank mugs',
    productType: 'Blank mugs',
    description: 'Clean studio blank mug.',
    material: 'Ceramic',
    dimensions: '9.5 x 8 cm',
    weightGrams: 350,
    capacity: '11 oz',
    colour: 'White',
    availableSizes: [],
    variants: [
      {
        id: 'var-1',
        title: 'Pack of 1',
        sku: 'DGH-MUG-11-1',
        priceInr: 70,
        compareAtInr: 90,
        available: true,
        weightGrams: 350,
        options: ['Pack of 1'],
      },
      {
        id: 'var-2',
        title: 'Pack of 10',
        sku: 'DGH-MUG-11-10',
        priceInr: 620,
        compareAtInr: null,
        available: true,
        weightGrams: 3500,
        options: ['Pack of 10'],
      },
    ],
    retailPriceInr: null,
    wholesalePriceInr: 70,
    minOrderQty: 1,
    moqNote: null,
    stockStatus: 'in_stock',
    images: [],
    specifications: {},
    customisationAvailable: false,
    customisationNote: '',
    productionTime: 'Ready to ship',
    deliveryInfo: 'Pan-India courier',
    modelPreset: 'mug',
    accentHex: '#c5a059',
    verificationStatus: 'verified_supplier',
    tags: [],
    ...overrides,
  }
}

describe('Pricing calculations & summaries', () => {
  it('omits public unit prices across all products and variants', () => {
    const product = makeSampleProduct()
    expect(getUnitPriceInr(product, 'var-2')).toBeNull()
    expect(getUnitPriceInr(product)).toBeNull()
  })

  it('always returns Quote on WhatsApp for finished and blank products', () => {
    const finished = makeSampleProduct({
      division: 'finished',
      retailPriceInr: 499,
      wholesalePriceInr: 70,
    })
    expect(getUnitPriceInr(finished)).toBeNull()
    expect(formatProductPriceSummary(finished).primaryLabel).toBe('Quote on WhatsApp')
  })

  it('formats variant quote label cleanly without prices', () => {
    const product = makeSampleProduct()
    expect(getVariantPriceLabel(product.variants[0])).toBe('Quote on WhatsApp')
    expect(getVariantPriceLabel({ ...product.variants[0], priceInr: null })).toBe('Quote on WhatsApp')
  })
})

describe('Text sanitisation & MOQ formatting', () => {
  it('removes third-party supplier SEO boilerplate and smooths truncated endings', () => {
    const raw =
      'Discover premium White Mugs at Deeher Gifts, Pune, India. High gloss coating for clean sublimation prints, ensure vibrant,'
    const clean = sanitizeCatalogDescription(raw)
    expect(clean).not.toMatch(/Deeher/i)
    expect(clean).toContain('DOODLE GIFT HOUSE')
    expect(clean.endsWith(',')).toBe(false)
  })

  it('preserves inner parentheses cleanly in MOQ labels', () => {
    expect(formatMoqLabel(1, 'Custom finished order starts at 1 unit (corporate bundles vary)')).toBe(
      '1 — Custom finished order starts at 1 unit (corporate bundles vary)',
    )
    expect(formatMoqLabel(5, '(Minimum box quantity)')).toBe('5 — Minimum box quantity')
    expect(formatMoqLabel(1, null)).toBe('1 unit')
  })
})

describe('WhatsApp URL generation & Phase 4 message schema', () => {
  it('builds official wa.me links targeting business number with proper URL encoding', () => {
    const url = buildWhatsAppChatUrl('Hello Doodle Gift House & Co!')
    expect(url.startsWith(`https://wa.me/${BUSINESS_INFO.whatsappNumberDigits}?text=`)).toBe(true)
    expect(decodeURIComponent(url.split('?text=')[1])).toBe('Hello Doodle Gift House & Co!')
  })

  it('includes every mandatory Phase 4 label in order message without credentials', () => {
    const items: CartItem[] = [
      {
        product: makeSampleProduct({ division: 'blank', wholesalePriceInr: 70 }),
        variantId: 'var-1',
        variantTitle: 'Pack of 1',
        quantity: 3,
        customNote: 'Add gold monogram',
      },
    ]

    const msg = buildWhatsAppOrderSummaryText(items, {
      orderNumber: 'DGH-TEST-001',
      orderingMethod: 'blank_products',
      customerName: 'Ananya',
      customerPhone: '9876543210',
      customerEmail: 'ananya@example.com',
      shippingAddress: {
        address: '12 Main Road',
        city: 'Coimbatore',
        state: 'Tamil Nadu',
        pincode: '641045',
      },
      customerNote: 'Pack gently',
      subtotalInr: 210,
      shippingInr: null,
      totalInr: 210,
      hasQuoteItems: false,
    })

    for (const requiredLabel of [
      'DOODLE GIFT HOUSE – NEW QUOTE & ORDER ENQUIRY',
      'Order Reference: DGH-TEST-001',
      'Customer Name: Ananya',
      'Phone Number: 9876543210',
      'Delivery Address: 12 Main Road, Coimbatore, Tamil Nadu - 641045',
      'ENQUIRY ITEMS:',
      'Product Name: White Mug 11 oz',
      'Product Type: Blank mugs',
      'Quantity: 3',
      'Pricing: Custom Quote on WhatsApp',
      'Personalisation Details:',
      'Additional Instructions: Pack gently',
      'Pricing Summary: Custom quote confirmed directly by studio on WhatsApp',
      'Customer Contact: 9876543210 | ananya@example.com',
    ]) {
      expect(msg).toContain(requiredLabel)
    }

    expect(msg).not.toMatch(/INR\s*\d|₹\s*\d|Unit Price:|Total Order Amount:|service_role|password|secret/i)

    const orderUrl = buildWhatsAppOrderUrl(items, {
      orderNumber: 'DGH-TEST-001',
      orderingMethod: 'blank_products',
      customerName: 'Ananya',
      customerPhone: '9876543210',
      shippingAddress: { address: '12 Main Road', city: 'Coimbatore', state: 'Tamil Nadu', pincode: '641045' },
      subtotalInr: 210,
      shippingInr: null,
      totalInr: 210,
      hasQuoteItems: false,
    })
    expect(orderUrl.startsWith('https://wa.me/919003366219?text=')).toBe(true)
    expect(decodeURIComponent(orderUrl.split('?text=')[1])).toContain('DOODLE GIFT HOUSE – NEW QUOTE & ORDER ENQUIRY')
  })

  it('builds encoded product enquiry URL with selected variant & note', () => {
    const prod = makeSampleProduct()
    const href = buildProductEnquiryWhatsAppUrl({
      product: prod,
      variant: prod.variants[1],
      quantity: 2,
      customNote: 'Custom logo front',
    })
    const decoded = decodeURIComponent(href.split('?text=')[1])
    expect(decoded).toContain('DOODLE GIFT HOUSE – PRODUCT ENQUIRY')
    expect(decoded).toContain('Variant: Pack of 10')
    expect(decoded).toContain('Quantity Requested: 2')
    expect(decoded).toContain('Personalisation Details: Custom logo front')
  })
})

describe('Catalog CSV & JSON import validation', () => {
  it('validates JSON import records and catches bad division values', () => {
    const res = importCatalogFromJson(
      JSON.stringify([
        {
          name: 'Gift Keychain',
          category: 'Personalised keychains',
          division: 'finished',
          retailPriceInr: 199,
        },
        {
          name: 'Broken Item',
          category: 'Misc',
          division: 'invalid_div',
        },
      ]),
    )
    expect(res.products).toHaveLength(1)
    expect(res.products[0].division).toBe('finished')
    expect(res.errors).toHaveLength(1)
  })

  it('parses valid CSV catalog rows cleanly', () => {
    const csv = [
      'sku,name,division,category,wholesalePriceInr,minOrderQty',
      'SKU-1,Blank Coaster Set,blank,Blank photo frames,45,5',
    ].join('\n')
    const res = importCatalogFromCsv(csv)
    expect(res.errors).toHaveLength(0)
    expect(res.products).toHaveLength(1)
    expect(res.products[0].minOrderQty).toBe(5)
    expect(res.products[0].wholesalePriceInr).toBe(45)
  })
})
