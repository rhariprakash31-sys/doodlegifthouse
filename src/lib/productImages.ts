import type { ModelPreset } from '@/types'

/**
 * Resolves a verified local studio/product image path based on product category, type, name, or preset.
 * Used as a fallback when product-specific uploaded photos are not yet present in `product_images`.
 */
export function resolveCatalogImageUrl(params: {
  category?: string
  name?: string
  productType?: string
  preset?: ModelPreset
}): string {
  const hay = `${params.category ?? ''} ${params.productType ?? ''} ${params.name ?? ''}`.toLowerCase()

  if (
    hay.includes('press') ||
    hay.includes('printer') ||
    hay.includes('machine') ||
    hay.includes('cricut') ||
    hay.includes('plotter')
  ) {
    return '/images/products/heat-press.jpg'
  }
  if (hay.includes('dtf') || hay.includes('vinyl') || hay.includes('paper') || hay.includes('ink') || hay.includes('tape')) {
    return '/images/products/sublimation-supplies.jpg'
  }
  if (hay.includes('mobile') || hay.includes('phone') || hay.includes('case')) {
    return '/images/products/mobile-case.jpg'
  }
  if (hay.includes('hoodie') || hay.includes('sweatshirt')) {
    return '/images/products/hoodie.jpg'
  }
  if (hay.includes('t-shirt') || hay.includes('tshirt') || hay.includes('tee')) {
    return '/images/products/tshirt.jpg'
  }
  if (hay.includes('keychain')) {
    return '/images/products/keychain.jpg'
  }
  if (hay.includes('cushion') || hay.includes('pillow') || params.preset === 'cushion') {
    return '/images/products/cushion.jpg'
  }
  if (hay.includes('led') || hay.includes('lamp')) {
    return '/images/products/led-lamp.jpg'
  }
  if (hay.includes('magnet') || hay.includes('polaroid')) {
    return '/images/products/fridge-magnet.jpg'
  }
  if (hay.includes('sipper') || hay.includes('bottle') || hay.includes('tumbler') || hay.includes('flask') || params.preset === 'tumbler') {
    return '/images/products/bottle.jpg'
  }
  if (hay.includes('mug') || params.preset === 'mug') {
    return '/images/products/mug.jpg'
  }
  if (hay.includes('frame') || hay.includes('plaque') || hay.includes('stone') || hay.includes('glass')) {
    return '/images/products/photo-frame.jpg'
  }
  if (/\bcaps?\b/.test(hay) || /\bpatch(es)?\b/.test(hay)) {
    return '/images/products/cap.jpg'
  }
  if (hay.includes('sublimation') || hay.includes('acrylic')) {
    return '/images/products/sublimation-supplies.jpg'
  }
  if (hay.includes('engraving') || hay.includes('pen') || hay.includes('hair brush') || hay.includes('stand')) {
    return '/images/products/engraving-supplies.jpg'
  }
  if (hay.includes('diary') || hay.includes('notebook') || hay.includes('organiser') || hay.includes('purse') || hay.includes('wallet')) {
    return '/images/products/diary.jpg'
  }
  if (hay.includes('corporate') || hay.includes('gift box') || hay.includes('packing') || hay.includes('hamper')) {
    return '/images/products/corporate-gift.jpg'
  }
  return '/images/products/corporate-gift.jpg'
}
