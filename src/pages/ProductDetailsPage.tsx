import { useEffect, useState } from 'react'
import { ArrowLeft, Box, Camera, CheckCircle2, Heart, MessageCircle, Plus, Sparkles, Truck } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { PreviewCanvas } from '@/components/three/PreviewCanvas'
import type { ViewingAngle } from '@/components/three/viewerConstants'
import { PlaceholderVisual } from '@/components/ui/PlaceholderVisual'
import { useCatalog } from '@/features/catalog/useCatalog'
import { useCart } from '@/features/cart/useCart'
import { CustomizerStudio } from '@/features/customizer/CustomizerStudio'
import { inferEditorTypeForProduct } from '@/features/customizer/editorProfiles'
import { WhatsAppOrderNotice } from '@/features/orders/WhatsAppOrderNotice'
import { ProductCard } from '@/features/products/ProductCard'
import { useWishlist } from '@/features/wishlist/useWishlist'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { formatProductPriceSummary, getVariantPriceLabel } from '@/lib/pricing'
import { formatMoqLabel, sanitizeCatalogDescription } from '@/lib/text'
import { buildProductEnquiryWhatsAppUrl } from '@/services/whatsapp'
import type { CatalogProduct } from '@/types'

const GALLERY_ANGLES: ViewingAngle[] = ['studio', 'side', 'back']

function ProductDetailsContent({ product }: { product: CatalogProduct }) {
  const { getRelated } = useCatalog()
  const { addItem } = useCart()
  const { isWishlisted, toggleWishlist } = useWishlist()

  const related = getRelated(product, 4)

  const [selectedVariantId, setSelectedVariantId] = useState<string | undefined>(
    product.variants[0]?.id,
  )
  const [selectedGalleryIdx, setSelectedGalleryIdx] = useState(0)
  const [galleryAngleTrigger, setGalleryAngleTrigger] = useState(0)
  const [mediaViewMode, setMediaViewMode] = useState<'photo' | '3d'>(
    product.images[0]?.imageUrl ? 'photo' : '3d',
  )
  const [quantity, setQuantity] = useState(product.minOrderQty)
  const [customNote, setCustomNote] = useState('')
  const [addedFeedback, setAddedFeedback] = useState(false)

  const cleanDescription = sanitizeCatalogDescription(product.description)
  useDocumentTitle(product.name, cleanDescription)

  useEffect(() => {
    const scriptId = 'dgh-product-jsonld'
    let script = document.getElementById(scriptId) as HTMLScriptElement | null
    if (!script) {
      script = document.createElement('script')
      script.id = scriptId
      script.type = 'application/ld+json'
      document.head.appendChild(script)
    }
    const price =
      product.division === 'finished'
        ? product.retailPriceInr
        : (product.wholesalePriceInr ?? product.retailPriceInr)
    const ld: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      sku: product.sku,
      category: product.category,
      description: cleanDescription,
      brand: { '@type': 'Brand', name: 'DOODLE GIFT HOUSE' },
    }
    if (price !== null) {
      ld.offers = {
        '@type': 'Offer',
        priceCurrency: 'INR',
        price: String(price),
        availability:
          product.stockStatus === 'out_of_stock'
            ? 'https://schema.org/OutOfStock'
            : 'https://schema.org/InStock',
      }
    }
    script.textContent = JSON.stringify(ld)
    return () => {
      script?.remove()
    }
  }, [product, cleanDescription])

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0]
  const activeGallery = product.images[selectedGalleryIdx] ?? product.images[0]
  const saved = isWishlisted(product.id)
  const priceSummary = formatProductPriceSummary(product)

  const activeWeight = activeVariant?.weightGrams ?? product.weightGrams
  const activeStock = activeVariant
    ? activeVariant.available
      ? 'In Stock'
      : 'Out of Stock'
    : product.stockStatus === 'made_to_order'
      ? 'Made to Order'
      : product.stockStatus === 'in_stock'
        ? 'In Stock'
        : 'Out of Stock'

  const handleAdd = () => {
    addItem(
      product,
      quantity,
      customNote.trim() || undefined,
      activeVariant?.id,
      activeVariant && activeVariant.title !== 'Default Title' ? activeVariant.title : undefined,
    )
    setAddedFeedback(true)
    setTimeout(() => setAddedFeedback(false), 1800)
  }

  return (
    <div className="mx-auto max-w-7xl space-y-14 px-4 py-12 sm:px-6 lg:px-8">
      <div className="space-y-8">
        <Link
          to={product.division === 'blank' ? '/blank-products' : '/personalised-gifts'}
          className="inline-flex items-center gap-2 text-xs font-semibold tracking-widest text-charcoal-soft uppercase hover:text-charcoal"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to {product.division === 'blank' ? 'Division B Blanks' : 'Division A Gifts'}
        </Link>

        <div className="grid gap-10 lg:grid-cols-12">
          <div className="min-w-0 space-y-4 lg:col-span-6">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex rounded-full border border-linen bg-white p-1">
                <button
                  type="button"
                  onClick={() => setMediaViewMode('photo')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    mediaViewMode === 'photo'
                      ? 'bg-charcoal text-ivory'
                      : 'text-charcoal-soft hover:text-charcoal'
                  }`}
                >
                  <Camera className="h-3.5 w-3.5" />
                  Product Photo
                </button>
                <button
                  type="button"
                  onClick={() => setMediaViewMode('3d')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    mediaViewMode === '3d'
                      ? 'bg-charcoal text-ivory'
                      : 'text-charcoal-soft hover:text-charcoal'
                  }`}
                >
                  <Box className="h-3.5 w-3.5" />
                  Interactive 3D
                </button>
              </div>
              <span className="text-[11px] font-medium text-charcoal-soft">
                {activeGallery?.angle ?? 'Studio View'}
              </span>
            </div>

            {mediaViewMode === 'photo' && activeGallery?.imageUrl ? (
              <div className="overflow-hidden rounded-3xl border border-linen bg-white p-3 shadow-sm">
                <PlaceholderVisual
                  label={activeGallery.angle}
                  preset={activeGallery.preset}
                  accentHex={activeGallery.accentHex}
                  imageUrl={activeGallery.imageUrl}
                  imageAlt={`${product.name} — ${activeGallery.angle}`}
                  aspectClassName="aspect-[4/3] sm:aspect-[16/11]"
                />
              </div>
            ) : (
              <PreviewCanvas
                modelType={inferEditorTypeForProduct(product)}
                accentColor="#faf7f2"
                label={`${product.name} (${activeGallery?.angle ?? 'Studio View'})`}
                heightClassName="h-72 sm:h-[420px]"
                externalAngle={GALLERY_ANGLES[selectedGalleryIdx] ?? 'studio'}
                externalAngleTrigger={galleryAngleTrigger}
              />
            )}

            <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
              {product.images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => {
                    setSelectedGalleryIdx(idx)
                    setGalleryAngleTrigger((n) => n + 1)
                  }}
                  className={`min-w-0 overflow-hidden rounded-2xl border p-1.5 text-left transition ${
                    selectedGalleryIdx === idx
                      ? 'border-champagne bg-white shadow-sm'
                      : 'border-linen bg-white/70 opacity-80 hover:opacity-100'
                  }`}
                >
                  <PlaceholderVisual
                    label={img.angle}
                    preset={img.preset}
                    accentHex={img.accentHex}
                    imageUrl={img.imageUrl}
                    imageAlt={`${product.name} — ${img.angle}`}
                    aspectClassName="aspect-[4/3]"
                    compact
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="min-w-0 space-y-6 lg:col-span-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-champagne/20 px-3 py-1 text-[11px] font-semibold tracking-wider text-champagne-dark uppercase">
                  {product.division === 'blank'
                    ? 'Division B • Blank / Supply'
                    : 'Division A • Finished Personalised Gift'}
                </span>
                <span className="rounded-full border border-linen bg-white px-3 py-1 text-[11px] font-medium text-charcoal-soft">
                  {product.category}
                </span>
                <span className="text-xs text-charcoal-soft">SKU: {activeVariant?.sku ?? product.sku}</span>
              </div>

              <h1 className="font-display text-3xl font-semibold text-charcoal sm:text-4xl">
                {product.name}
              </h1>

              <p className="text-xs font-medium text-charcoal-soft">Type: {product.productType}</p>

              <div className="flex flex-wrap items-baseline gap-3 pt-1">
                <p className="text-2xl font-bold text-charcoal">
                  {activeVariant && activeVariant.priceInr !== null && product.division === 'blank'
                    ? getVariantPriceLabel(activeVariant)
                    : priceSummary.primaryLabel}
                </p>
                {priceSummary.secondaryLabel ? (
                  <span className="text-xs text-charcoal-soft">{priceSummary.secondaryLabel}</span>
                ) : null}
              </div>

              <p className="text-sm leading-relaxed text-charcoal-soft">{cleanDescription}</p>
            </div>

            {product.variants.length > 1 ? (
              <div className="space-y-2">
                <p className="text-xs font-semibold tracking-wider text-charcoal uppercase">
                  Select Variant ({product.variants.length} available)
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.variants.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariantId(v.id)}
                      className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                        activeVariant?.id === v.id
                          ? 'border-charcoal bg-charcoal text-champagne-light'
                          : 'border-linen bg-white text-charcoal hover:border-champagne'
                      }`}
                    >
                      {v.title} {v.priceInr !== null ? `• INR ${v.priceInr}` : ''}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <dl className="grid grid-cols-2 gap-3 rounded-2xl border border-linen bg-white p-4 text-xs sm:grid-cols-3">
              <div>
                <dt className="font-semibold text-charcoal-soft uppercase">Material</dt>
                <dd className="mt-0.5 font-medium text-charcoal">{product.material ?? 'Not specified'}</dd>
              </div>
              <div>
                <dt className="font-semibold text-charcoal-soft uppercase">Dimensions</dt>
                <dd className="mt-0.5 font-medium text-charcoal">{product.dimensions ?? 'Not specified'}</dd>
              </div>
              <div>
                <dt className="font-semibold text-charcoal-soft uppercase">Weight</dt>
                <dd className="mt-0.5 font-medium text-charcoal">
                  {activeWeight ? `${activeWeight} g` : 'Not specified'}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-charcoal-soft uppercase">Capacity</dt>
                <dd className="mt-0.5 font-medium text-charcoal">{product.capacity ?? 'N/A'}</dd>
              </div>
              <div>
                <dt className="font-semibold text-charcoal-soft uppercase">Colour</dt>
                <dd className="mt-0.5 font-medium text-charcoal">{product.colour ?? 'Not specified'}</dd>
              </div>
              <div>
                <dt className="font-semibold text-charcoal-soft uppercase">Stock Status</dt>
                <dd className="mt-0.5 font-semibold text-sage-dark">{activeStock}</dd>
              </div>
              <div>
                <dt className="font-semibold text-charcoal-soft uppercase">Retail Price</dt>
                <dd className="mt-0.5 font-medium text-charcoal">
                  {product.retailPriceInr !== null
                    ? `INR ${product.retailPriceInr.toLocaleString('en-IN')}`
                    : 'Pending / Custom Quote'}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-charcoal-soft uppercase">Wholesale Price</dt>
                <dd className="mt-0.5 font-medium text-charcoal">
                  {product.wholesalePriceInr !== null
                    ? `INR ${product.wholesalePriceInr.toLocaleString('en-IN')}`
                    : 'Not applicable'}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-charcoal-soft uppercase">MOQ</dt>
                <dd className="mt-0.5 font-medium text-charcoal">
                  {formatMoqLabel(product.minOrderQty, product.moqNote)}
                </dd>
              </div>
            </dl>

            {product.availableSizes.length > 0 ? (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-charcoal uppercase">Available Sizes</p>
                <div className="flex flex-wrap gap-1.5">
                  {product.availableSizes.map((size) => (
                    <span
                      key={size}
                      className="rounded-lg border border-linen bg-white px-2.5 py-1 text-xs font-semibold text-charcoal"
                    >
                      {size}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="space-y-2 rounded-2xl border border-linen bg-ivory-deep/55 p-4 text-xs text-charcoal-soft">
              <p className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-champagne-dark" />
                <span>
                  <strong className="text-charcoal">Customisation:</strong>{' '}
                  {product.customisationAvailable ? 'Available — ' : 'Blank / Equipment — '}
                  {product.customisationNote}
                </span>
              </p>
              <p>
                <strong className="text-charcoal">Production Time:</strong> {product.productionTime}
              </p>
              <p>
                <strong className="text-charcoal">Delivery Info:</strong> {product.deliveryInfo}
              </p>
              <div className="flex items-start gap-2 border-t border-linen pt-2 text-[11px]">
                <Truck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sage-dark" />
                <span>
                  <strong className="text-charcoal">Estimated Transit:</strong> Metro regions 2–4 working days
                  &bull; Rest of India 5–7 working days after studio dispatch.
                </span>
              </div>
            </div>

            <div className="space-y-4 rounded-2xl border border-linen bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <label htmlFor="qty-input" className="block text-xs font-semibold text-charcoal uppercase">
                    Quantity (Min {product.minOrderQty})
                  </label>
                  <div className="mt-2 inline-flex items-center rounded-full border border-linen bg-ivory">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(product.minOrderQty, q - 1))}
                      className="px-3.5 py-1.5 text-sm font-semibold text-charcoal"
                    >
                      -
                    </button>
                    <input
                      id="qty-input"
                      type="number"
                      min={product.minOrderQty}
                      value={quantity}
                      onChange={(e) => setQuantity(Math.max(product.minOrderQty, Number(e.target.value) || 1))}
                      className="w-12 bg-transparent text-center text-sm font-semibold text-charcoal focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => q + 1)}
                      className="px-3.5 py-1.5 text-sm font-semibold text-charcoal"
                    >
                      +
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => toggleWishlist(product)}
                  className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                    saved
                      ? 'border-champagne bg-champagne/20 text-charcoal'
                      : 'border-linen bg-ivory text-charcoal-soft hover:border-champagne'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${saved ? 'fill-champagne-dark text-champagne-dark' : ''}`} />
                  {saved ? 'Saved in Wishlist' : 'Save to Wishlist'}
                </button>
              </div>

              {product.customisationAvailable ? (
                <div>
                  <label htmlFor="custom-note" className="block text-xs font-semibold text-charcoal uppercase">
                    Personalisation Note (Name / Date / Branding)
                  </label>
                  <input
                    id="custom-note"
                    type="text"
                    value={customNote}
                    onChange={(e) => setCustomNote(e.target.value)}
                    placeholder="e.g. Custom name or corporate logo instructions"
                    className="mt-2 w-full rounded-xl border border-linen bg-ivory px-4 py-2.5 text-sm text-charcoal focus:border-champagne focus:outline-none"
                  />
                </div>
              ) : null}

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleAdd}
                  disabled={activeStock === 'Out of Stock'}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-charcoal px-6 py-3.5 text-xs font-semibold tracking-widest text-ivory uppercase transition hover:bg-champagne-dark disabled:opacity-45"
                >
                  <Plus className="h-4 w-4 text-champagne-light" />
                  {addedFeedback ? 'Added to Cart' : 'Add to WhatsApp Cart'}
                </button>
                <a
                  href={buildProductEnquiryWhatsAppUrl({
                    product,
                    variant: activeVariant,
                    quantity,
                    customNote,
                  })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-emerald-700/30 bg-emerald-700 px-5 py-3.5 text-xs font-semibold tracking-widest text-white uppercase transition hover:bg-emerald-800"
                >
                  <MessageCircle className="h-4 w-4" />
                  Enquire on WhatsApp
                </a>
                <Link
                  to="/cart"
                  className="inline-flex items-center justify-center rounded-full border border-linen bg-ivory px-6 py-3.5 text-xs font-semibold tracking-widest text-charcoal uppercase transition hover:border-champagne"
                >
                  View Cart
                </Link>
              </div>
              {product.customisationAvailable ? (
                <a
                  href="#personalisation-studio"
                  className="flex w-full items-center justify-center gap-2 rounded-full border border-champagne bg-champagne/15 px-6 py-3 text-xs font-semibold tracking-widest text-charcoal uppercase transition hover:bg-champagne/30"
                >
                  <Sparkles className="h-4 w-4 text-champagne-dark" />
                  Personalise Photo &amp; Text Below
                </a>
              ) : null}
            </div>

            <WhatsAppOrderNotice />
          </div>
        </div>
      </div>

      {product.customisationAvailable ? <CustomizerStudio product={product} /> : null}

      {related.length > 0 ? (
        <section className="space-y-6 border-t border-linen pt-12">
          <div>
            <p className="text-xs font-semibold tracking-[0.22em] text-champagne-dark uppercase">
              Pair &amp; Explore
            </p>
            <h2 className="font-display mt-1 text-3xl font-semibold text-charcoal">Related Products</h2>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  )
}

export function ProductDetailsPage() {
  const { slug } = useParams()
  const { products, getBySlug } = useCatalog()
  const product = slug ? getBySlug(slug) : products[0]

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-linen bg-white p-12 text-center shadow-2xs">
          <p className="text-xs font-semibold tracking-[0.22em] text-champagne-dark uppercase">
            Catalogue Lookup
          </p>
          <h1 className="font-display mt-2 text-4xl font-semibold text-charcoal">Product not found</h1>
          <p className="mt-3 text-sm text-charcoal-soft">
            We could not find a listing matching "{slug}". Browse all verified products in our shop.
          </p>
          <Link
            to="/shop"
            className="mt-7 inline-flex rounded-full bg-charcoal px-7 py-3 text-xs font-semibold tracking-widest text-ivory uppercase transition hover:bg-champagne-dark"
          >
            Browse Shop
          </Link>
        </div>
      </div>
    )
  }

  return <ProductDetailsContent key={product.id} product={product} />
}
