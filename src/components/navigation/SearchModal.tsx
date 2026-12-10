import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Search, X } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { useCatalog } from '@/features/catalog/useCatalog'
import { formatProductPriceSummary } from '@/lib/pricing'

interface SearchModalProps {
  open: boolean
  onClose: () => void
}

export function SearchModal({ open, onClose }: SearchModalProps) {
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const { products } = useCatalog()

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  const matches = useMemo(() => {
    const trimmed = query.trim().toLowerCase()
    if (!trimmed) return products.slice(0, 6)
    return products
      .filter(
        (item) =>
          item.name.toLowerCase().includes(trimmed) ||
          item.category.toLowerCase().includes(trimmed) ||
          item.productType.toLowerCase().includes(trimmed) ||
          item.sku.toLowerCase().includes(trimmed) ||
          item.description.toLowerCase().includes(trimmed),
      )
      .slice(0, 12)
  }, [query, products])

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = query.trim()
    onClose()
    navigate(trimmed ? `/shop?q=${encodeURIComponent(trimmed)}` : '/shop')
  }

  return (
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-16 sm:pt-24">
          <motion.button
            type="button"
            aria-label="Close search overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-charcoal/50 backdrop-blur-xs"
          />

          <motion.div
            role="dialog"
            aria-label="Search Doodle Gift House"
            initial={{ opacity: 0, y: -16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="relative z-10 w-full max-w-2xl overflow-hidden rounded-3xl border border-linen bg-ivory shadow-2xl"
          >
            <form onSubmit={handleSubmit} className="flex items-center gap-3 border-b border-linen bg-white px-5 py-4">
              <Search className="h-5 w-5 text-champagne-dark" />
              <input
                type="search"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search across ${products.length} gifts, blanks, heat presses & supplies...`}
                className="w-full bg-transparent text-sm text-charcoal placeholder:text-charcoal-soft/60 focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close search"
                className="rounded-full p-1.5 text-charcoal-soft hover:bg-ivory-deep"
              >
                <X className="h-4 w-4" />
              </button>
            </form>

            <div className="max-h-96 space-y-2 overflow-y-auto p-4">
              <p className="px-2 text-[11px] font-semibold tracking-widest text-charcoal-soft uppercase">
                {query.trim() ? `Top Matches (${matches.length})` : 'Featured Creations & Blanks'}
              </p>

              {matches.length === 0 ? (
                <p className="px-2 py-6 text-center text-sm text-charcoal-soft">
                  No products matched "{query}". Try "mug", "sipper", "heat press", "dtf", or "diary".
                </p>
              ) : (
                matches.map((product) => {
                  const price = formatProductPriceSummary(product)
                  return (
                    <Link
                      key={product.id}
                      to={`/product/${product.slug}`}
                      onClick={onClose}
                      className="flex items-center justify-between gap-4 rounded-2xl border border-transparent bg-white/80 px-4 py-3 transition hover:border-champagne/40 hover:bg-white"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-charcoal">{product.name}</p>
                        <p className="text-xs text-charcoal-soft">
                          {product.category} &bull;{' '}
                          {product.division === 'blank' ? 'Division B Blank' : 'Division A Finished'}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <span className="text-xs font-bold text-charcoal">{price.primaryLabel}</span>
                        <ArrowRight className="h-4 w-4 text-champagne-dark" />
                      </div>
                    </Link>
                  )
                })
              )}
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  )
}
