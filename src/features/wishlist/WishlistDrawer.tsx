import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Heart, ShoppingBag, Trash2, X } from 'lucide-react'
import { Link } from 'react-router'
import { PlaceholderVisual } from '@/components/ui/PlaceholderVisual'
import { useCart } from '@/features/cart/useCart'
import { useWishlist } from '@/features/wishlist/useWishlist'
import { formatProductPriceSummary } from '@/lib/pricing'

export function WishlistDrawer() {
  const { items, drawerOpen, setDrawerOpen, removeFromWishlist, clearWishlist } = useWishlist()
  const { addItem } = useCart()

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
            aria-label="Close wishlist backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-charcoal/45 backdrop-blur-xs"
          />

          <motion.aside
            role="dialog"
            aria-label="Saved Wishlist"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-linen bg-ivory shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-linen px-6 py-5">
              <div className="flex items-center gap-2.5">
                <Heart className="h-5 w-5 fill-champagne text-champagne-dark" />
                <h2 className="font-display text-2xl font-semibold text-charcoal">
                  Your Wishlist ({items.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close wishlist"
                className="rounded-full border border-linen p-2 text-charcoal-soft transition hover:bg-ivory-deep"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-6">
              {items.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-linen bg-white/70 p-8 text-center">
                  <p className="font-display text-xl font-semibold text-charcoal">No saved gifts yet</p>
                  <p className="mt-2 text-sm text-charcoal-soft">
                    Tap the heart icon on any personalised gift or sublimation blank to save it here.
                  </p>
                  <Link
                    to="/shop"
                    onClick={() => setDrawerOpen(false)}
                    className="mt-5 inline-flex rounded-full bg-charcoal px-5 py-2.5 text-xs font-semibold tracking-wide text-ivory uppercase transition hover:bg-champagne-dark"
                  >
                    Explore Catalogue
                  </Link>
                </div>
              ) : (
                items.map((product) => {
                  const price = formatProductPriceSummary(product)
                  return (
                    <div
                      key={product.id}
                      className="flex gap-4 rounded-2xl border border-linen bg-white p-3.5 shadow-2xs"
                    >
                      <div className="w-24 shrink-0">
                        <PlaceholderVisual
                          label={product.sku}
                          preset={product.modelPreset}
                          accentHex={product.accentHex}
                          imageUrl={product.images[0]?.imageUrl}
                          imageAlt={product.name}
                          aspectClassName="aspect-square"
                          compact
                        />
                      </div>

                      <div className="flex flex-1 flex-col justify-between">
                        <div>
                          <p className="text-[11px] font-semibold tracking-wider text-champagne-dark uppercase">
                            {product.category}
                          </p>
                          <Link
                            to={`/product/${product.slug}`}
                            onClick={() => setDrawerOpen(false)}
                            className="mt-0.5 block text-sm font-semibold text-charcoal hover:text-champagne-dark"
                          >
                            {product.name}
                          </Link>
                          <p className="mt-1 text-sm font-bold text-charcoal">{price.primaryLabel}</p>
                        </div>

                        <div className="mt-3 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              addItem(product, product.minOrderQty)
                              removeFromWishlist(product.id)
                            }}
                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-charcoal px-3 py-1.5 text-xs font-semibold text-ivory transition hover:bg-champagne-dark"
                          >
                            <ShoppingBag className="h-3.5 w-3.5 text-champagne-light" />
                            Move to Cart
                          </button>
                          <button
                            type="button"
                            onClick={() => removeFromWishlist(product.id)}
                            aria-label={`Remove ${product.name} from wishlist`}
                            className="rounded-full border border-linen p-1.5 text-charcoal-soft hover:bg-ivory-deep hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })
              )}
            </div>

            {items.length > 0 ? (
              <div className="flex items-center justify-between border-t border-linen bg-white/80 px-6 py-4">
                <button
                  type="button"
                  onClick={clearWishlist}
                  className="text-xs font-medium text-charcoal-soft underline-offset-4 hover:underline"
                >
                  Clear all saved
                </button>
                <Link
                  to="/cart"
                  onClick={() => setDrawerOpen(false)}
                  className="rounded-full bg-champagne px-5 py-2 text-xs font-semibold tracking-wide text-charcoal uppercase transition hover:bg-champagne-dark hover:text-white"
                >
                  View Cart
                </Link>
              </div>
            ) : null}
          </motion.aside>
        </div>
      ) : null}
    </AnimatePresence>
  )
}
