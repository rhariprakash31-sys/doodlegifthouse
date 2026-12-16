import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, MessageCircle, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react'
import { Link } from 'react-router'
import { PlaceholderVisual } from '@/components/ui/PlaceholderVisual'
import { useCart } from '@/features/cart/useCart'

export function CartDrawer() {
  const { items, totalCount, drawerOpen, setDrawerOpen, updateQuantity, removeItem, clearCart } =
    useCart()

  useEffect(() => {
    if (!drawerOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [drawerOpen, setDrawerOpen])

  return (
    <AnimatePresence>
      {drawerOpen ? (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.button
            type="button"
            aria-label="Close shopping cart backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-charcoal/45 backdrop-blur-xs"
          />

          <motion.aside
            role="dialog"
            aria-label="Shopping Cart Drawer"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-linen bg-ivory shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-linen bg-white px-6 py-5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-champagne-light text-champagne">
                  <ShoppingBag className="h-4.5 w-4.5" />
                </span>
                <div>
                  <h2 className="font-display text-xl font-bold text-charcoal">
                    Enquiry Cart ({totalCount})
                  </h2>
                  <p className="text-[11px] text-charcoal-soft">
                    Quotes &amp; proofs confirmed via WhatsApp
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close cart drawer"
                className="rounded-full border border-linen p-2 text-charcoal-soft transition hover:bg-ivory-deep"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-3.5 overflow-y-auto p-5 sm:p-6">
              {items.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-linen bg-white p-8 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-ivory-deep text-champagne">
                    <ShoppingBag className="h-5 w-5" />
                  </div>
                  <p className="font-display mt-4 text-xl font-semibold text-charcoal">
                    Your enquiry bag is empty
                  </p>
                  <p className="mt-2 text-sm text-charcoal-soft">
                    Add finished personalised gifts or blank gift items to request an instant WhatsApp quote.
                  </p>
                  <Link
                    to="/shop"
                    onClick={() => setDrawerOpen(false)}
                    className="mt-5 inline-flex items-center gap-2 rounded-full bg-champagne px-5 py-2.5 text-xs font-semibold tracking-wider text-white uppercase transition hover:bg-champagne-dark"
                  >
                    Browse Collection
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ) : (
                items.map((entry) => {
                  const design = entry.customDesign
                  return (
                    <div
                      key={`${entry.product.id}-${entry.variantId ?? 'def'}-${design?.designId ?? 'plain'}`}
                      className="flex gap-3.5 rounded-2xl border border-linen bg-white p-3.5 shadow-2xs"
                    >
                      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-linen bg-ivory">
                        {design?.previewThumbnailUrl ? (
                          <img
                            src={design.previewThumbnailUrl}
                            alt={`Custom preview of ${entry.product.name}`}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <PlaceholderVisual
                            label={entry.product.sku}
                            preset={entry.product.modelPreset}
                            accentHex={entry.product.accentHex}
                            imageUrl={entry.product.images[0]?.imageUrl}
                            imageAlt={entry.product.name}
                            aspectClassName="aspect-square"
                            compact
                          />
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            to={`/product/${entry.product.slug}`}
                            onClick={() => setDrawerOpen(false)}
                            className="font-display line-clamp-1 text-sm font-bold text-charcoal hover:text-champagne"
                          >
                            {entry.product.name}
                          </Link>
                          <button
                            type="button"
                            onClick={() =>
                              removeItem(entry.product.id, entry.variantId, design?.designId)
                            }
                            aria-label={`Remove ${entry.product.name} from bag`}
                            className="text-charcoal-soft transition hover:text-crimson"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <p className="text-[11px] font-medium text-charcoal-soft">
                          {entry.product.division === 'blank' ? 'Blank Gift Item' : 'Personalised Gift'}
                          {entry.variantTitle ? ` • ${entry.variantTitle}` : ''}
                        </p>

                        {design ? (
                          <p className="inline-block rounded-full bg-sage-soft px-2 py-0.5 text-[10px] font-semibold text-sage-dark">
                            Custom Studio Artwork Attached
                          </p>
                        ) : null}

                        <div className="flex items-center justify-between pt-1">
                          <div className="inline-flex items-center rounded-full border border-linen bg-ivory p-0.5">
                            <button
                              type="button"
                              aria-label={`Decrease quantity for ${entry.product.name}`}
                              onClick={() =>
                                updateQuantity(
                                  entry.product.id,
                                  Math.max(entry.product.minOrderQty, entry.quantity - 1),
                                  entry.variantId,
                                  design?.designId,
                                )
                              }
                              className="flex h-6 w-6 items-center justify-center rounded-full text-charcoal hover:bg-white"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="min-w-7 text-center text-xs font-bold text-charcoal">
                              {entry.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label={`Increase quantity for ${entry.product.name}`}
                              onClick={() =>
                                updateQuantity(
                                  entry.product.id,
                                  entry.quantity + 1,
                                  entry.variantId,
                                  design?.designId,
                                )
                              }
                              className="flex h-6 w-6 items-center justify-center rounded-full text-charcoal hover:bg-white"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>

                          <span className="text-[11px] font-semibold text-champagne">
                            Quote on WhatsApp
                          </span>
                        </div>
                      </div>
                    </div>
                  )
                })
              )}
            </div>

            {items.length > 0 ? (
              <div className="space-y-3 border-t border-linen bg-white p-5 sm:p-6">
                <div className="flex items-center justify-between text-xs text-charcoal-soft">
                  <span>Items Ready for Enquiry</span>
                  <span className="font-bold text-charcoal">{totalCount} units</span>
                </div>

                <Link
                  to="/cart"
                  onClick={() => setDrawerOpen(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-champagne px-5 py-3 text-xs font-semibold tracking-widest text-white uppercase transition hover:bg-champagne-dark"
                >
                  <MessageCircle className="h-4 w-4 text-champagne-light" />
                  Proceed to WhatsApp Checkout
                </Link>

                <button
                  type="button"
                  onClick={clearCart}
                  className="w-full rounded-full border border-linen py-2 text-xs font-semibold text-charcoal-soft transition hover:border-crimson/40 hover:text-crimson"
                >
                  Clear Bag
                </button>
              </div>
            ) : null}
          </motion.aside>
        </div>
      ) : null}
    </AnimatePresence>
  )
}
