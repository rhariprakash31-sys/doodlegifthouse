import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, Heart, MessageCircle, Plus, Sparkles, X } from 'lucide-react'
import { Link } from 'react-router'
import { PlaceholderVisual } from '@/components/ui/PlaceholderVisual'
import { useCart } from '@/features/cart/useCart'
import { useWishlist } from '@/features/wishlist/useWishlist'
import { sanitizeCatalogDescription } from '@/lib/text'
import { buildProductEnquiryWhatsAppUrl } from '@/services/whatsapp'
import type { CatalogProduct } from '@/types'
import { QuickViewContext, useQuickView } from './QuickViewContext'

export function QuickViewProvider({ children }: { children: ReactNode }) {
  const [activeProduct, setActiveProduct] = useState<CatalogProduct | null>(null)

  const value = useMemo(
    () => ({
      activeProduct,
      openQuickView: (product: CatalogProduct) => setActiveProduct(product),
      closeQuickView: () => setActiveProduct(null),
    }),
    [activeProduct],
  )

  return <QuickViewContext.Provider value={value}>{children}</QuickViewContext.Provider>
}

function QuickViewDialogContent({
  activeProduct,
  closeQuickView,
}: {
  activeProduct: CatalogProduct
  closeQuickView: () => void
}) {
  const { addItem } = useCart()
  const { isWishlisted, toggleWishlist } = useWishlist()
  const [galleryIdx, setGalleryIdx] = useState(0)
  const [added, setAdded] = useState(false)

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`Quick view: ${activeProduct.name}`}
      initial={{ opacity: 0, scale: 0.96, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, y: 10 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="relative z-10 grid max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-linen bg-white shadow-2xl md:grid-cols-12"
    >
      <button
        type="button"
        onClick={closeQuickView}
        aria-label="Close quick view"
        className="absolute top-4 right-4 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-linen bg-white text-charcoal transition hover:border-champagne hover:text-champagne"
      >
        <X className="h-4 w-4" />
      </button>

      <div className="space-y-3 bg-ivory p-5 sm:p-7 md:col-span-6">
        <div className="overflow-hidden rounded-2xl border border-linen bg-white p-2">
          <PlaceholderVisual
            label={activeProduct.name}
            preset={activeProduct.modelPreset}
            accentHex={activeProduct.accentHex}
            imageUrl={activeProduct.images[galleryIdx]?.imageUrl ?? activeProduct.images[0]?.imageUrl}
            imageAlt={activeProduct.name}
            aspectClassName="aspect-[4/3]"
          />
        </div>

        {activeProduct.images.length > 1 ? (
          <div className="grid grid-cols-4 gap-2">
            {activeProduct.images.map((img, idx) => (
              <button
                key={img.id}
                type="button"
                onClick={() => setGalleryIdx(idx)}
                className={`overflow-hidden rounded-xl border p-1 transition ${
                  galleryIdx === idx
                    ? 'border-champagne ring-1 ring-champagne'
                    : 'border-linen bg-white opacity-80 hover:opacity-100'
                }`}
              >
                <PlaceholderVisual
                  label={img.angle}
                  preset={activeProduct.modelPreset}
                  accentHex={activeProduct.accentHex}
                  imageUrl={img.imageUrl}
                  imageAlt={img.angle}
                  aspectClassName="aspect-square"
                  compact
                />
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="flex flex-col justify-between space-y-5 p-6 sm:p-8 md:col-span-6">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 pr-8">
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase ${
                activeProduct.division === 'blank'
                  ? 'bg-sage-soft text-sage-dark'
                  : 'bg-champagne-light text-champagne'
              }`}
            >
              {activeProduct.division === 'blank' ? 'Blank Collection' : 'Personalised Gift'}
            </span>
            <span className="rounded-full bg-ivory-deep px-2.5 py-0.5 text-[10px] font-semibold text-charcoal-soft">
              {activeProduct.category}
            </span>
          </div>

          <h2 className="font-display text-2xl font-bold text-charcoal sm:text-3xl">
            {activeProduct.name}
          </h2>

          <p className="text-sm leading-relaxed text-charcoal-soft">
            {sanitizeCatalogDescription(activeProduct.description)}
          </p>

          <dl className="grid grid-cols-2 gap-2.5 rounded-2xl border border-linen bg-ivory p-4 text-xs">
            <div>
              <dt className="text-[10px] font-semibold text-charcoal-soft uppercase">SKU</dt>
              <dd className="font-semibold text-charcoal">{activeProduct.sku}</dd>
            </div>
            <div>
              <dt className="text-[10px] font-semibold text-charcoal-soft uppercase">MOQ</dt>
              <dd className="font-semibold text-charcoal">{activeProduct.minOrderQty} unit(s)</dd>
            </div>
            {activeProduct.material ? (
              <div className="col-span-2">
                <dt className="text-[10px] font-semibold text-charcoal-soft uppercase">Material</dt>
                <dd className="font-medium text-charcoal">{activeProduct.material}</dd>
              </div>
            ) : null}
          </dl>
        </div>

        <div className="space-y-2.5 border-t border-linen pt-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                addItem(activeProduct, activeProduct.minOrderQty, undefined, undefined, undefined, undefined, false)
                setAdded(true)
                setTimeout(() => setAdded(false), 1600)
              }}
              disabled={activeProduct.stockStatus === 'out_of_stock'}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-champagne px-5 py-3 text-xs font-semibold tracking-wider text-white uppercase transition hover:bg-champagne-dark disabled:opacity-50"
            >
              {added ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {added ? 'Added to Bag' : 'Add to Enquiry'}
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(activeProduct)}
              aria-label="Toggle wishlist"
              className={`flex h-11 w-11 items-center justify-center rounded-full border transition ${
                isWishlisted(activeProduct.id)
                  ? 'border-crimson bg-crimson text-white'
                  : 'border-linen bg-ivory text-charcoal hover:border-champagne'
              }`}
            >
              <Heart className={`h-4 w-4 ${isWishlisted(activeProduct.id) ? 'fill-white' : ''}`} />
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {activeProduct.customisationAvailable ? (
              <Link
                to={`/customize/${activeProduct.slug}`}
                onClick={closeQuickView}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-champagne/30 bg-champagne-light/40 px-4 py-2.5 text-xs font-semibold text-champagne uppercase transition hover:bg-champagne-light"
              >
                <Sparkles className="h-3.5 w-3.5 text-crimson" />
                Personalise in Studio
              </Link>
            ) : null}

            <a
              href={buildProductEnquiryWhatsAppUrl({
                product: activeProduct,
                quantity: activeProduct.minOrderQty,
              })}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-sage px-4 py-2.5 text-xs font-semibold text-white uppercase transition hover:bg-sage-dark"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              Enquire on WhatsApp
            </a>
          </div>

          <Link
            to={`/product/${activeProduct.slug}`}
            onClick={closeQuickView}
            className="block pt-1 text-center text-xs font-semibold text-champagne underline-offset-4 hover:underline"
          >
            View Full Specifications &rarr;
          </Link>
        </div>
      </div>
    </motion.div>
  )
}

export function QuickViewModal() {
  const { activeProduct, closeQuickView } = useQuickView()

  useEffect(() => {
    if (!activeProduct) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeQuickView()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeProduct, closeQuickView])

  return (
    <AnimatePresence>
      {activeProduct ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
          <motion.button
            type="button"
            aria-label="Close quick view backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeQuickView}
            className="fixed inset-0 bg-charcoal/55 backdrop-blur-xs"
          />

          <QuickViewDialogContent
            key={activeProduct.id}
            activeProduct={activeProduct}
            closeQuickView={closeQuickView}
          />
        </div>
      ) : null}
    </AnimatePresence>
  )
}
