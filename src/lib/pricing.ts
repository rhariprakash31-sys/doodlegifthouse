import type { CatalogProduct, ProductVariant } from '@/types'

/**
 * Storefront intentionally omits public unit pricing across all PDF-sourced items.
 * Customers request tailored quotes and MOQ schedules directly via WhatsApp.
 */
export function getUnitPriceInr(_product: CatalogProduct, _variantId?: string): number | null {
  return null
}

export function getVariantPriceLabel(_variant: ProductVariant): string {
  return 'Quote on WhatsApp'
}

export function formatProductPriceSummary(product: CatalogProduct): {
  primaryLabel: string
  secondaryLabel: string | null
} {
  if (product.division === 'finished') {
    return {
      primaryLabel: 'Quote on WhatsApp',
      secondaryLabel: 'Custom personalisation & gift quote',
    }
  }

  return {
    primaryLabel: 'Quote on WhatsApp',
    secondaryLabel: `MOQ ${product.minOrderQty} • Wholesale supply`,
  }
}
