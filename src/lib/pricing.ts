import type { CatalogProduct, ProductVariant } from '@/types'

export function getUnitPriceInr(product: CatalogProduct, variantId?: string): number | null {
  if (variantId) {
    const found = product.variants.find((v) => v.id === variantId)
    if (found && found.priceInr !== null) return found.priceInr
  }
  if (product.division === 'finished') {
    return product.retailPriceInr
  }
  return product.wholesalePriceInr ?? product.retailPriceInr
}

export function getVariantPriceLabel(variant: ProductVariant): string {
  if (variant.priceInr === null) return 'Quote on WhatsApp'
  return `INR ${variant.priceInr.toLocaleString('en-IN')}`
}

export function formatProductPriceSummary(product: CatalogProduct): {
  primaryLabel: string
  secondaryLabel: string | null
} {
  if (product.division === 'finished') {
    if (product.retailPriceInr !== null) {
      return {
        primaryLabel: `INR ${product.retailPriceInr.toLocaleString('en-IN')}`,
        secondaryLabel:
          product.wholesalePriceInr !== null
            ? `Base item ref: INR ${product.wholesalePriceInr.toLocaleString('en-IN')}`
            : null,
      }
    }
    return {
      primaryLabel: 'Quote on WhatsApp',
      secondaryLabel:
        product.wholesalePriceInr !== null
          ? `Verified base item: INR ${product.wholesalePriceInr.toLocaleString('en-IN')}`
          : 'Custom finished retail pricing pending',
    }
  }

  if (product.wholesalePriceInr !== null) {
    return {
      primaryLabel: `INR ${product.wholesalePriceInr.toLocaleString('en-IN')}`,
      secondaryLabel:
        product.retailPriceInr !== null
          ? `Compare at INR ${product.retailPriceInr.toLocaleString('en-IN')}`
          : 'Verified supplier wholesale price',
    }
  }

  return {
    primaryLabel: 'Quote on WhatsApp',
    secondaryLabel: 'Price pending supplier verification',
  }
}
