import { motion } from 'framer-motion'
import { Box, Heart, Plus } from 'lucide-react'
import { Link } from 'react-router'
import { PlaceholderVisual } from '@/components/ui/PlaceholderVisual'
import { useCart } from '@/features/cart/useCart'
import { useWishlist } from '@/features/wishlist/useWishlist'
import { formatProductPriceSummary } from '@/lib/pricing'
import { sanitizeCatalogDescription } from '@/lib/text'
import type { CatalogProduct } from '@/types'

export function ProductCard({ product }: { product: CatalogProduct }) {
  const { addItem } = useCart()
  const { isWishlisted, toggleWishlist } = useWishlist()
  const saved = isWishlisted(product.id)
  const price = formatProductPriceSummary(product)

  const stockBadge =
    product.stockStatus === 'out_of_stock'
      ? { label: 'Out of Stock', cls: 'bg-red-50 text-red-700' }
      : product.stockStatus === 'made_to_order'
        ? { label: 'Made to Order', cls: 'bg-amber-50 text-champagne-dark' }
        : { label: 'In Stock', cls: 'bg-sage-soft text-sage-dark' }

  return (
    <motion.article
      whileHover={{ y: -4 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
      className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-linen bg-white p-4 shadow-2xs transition-shadow hover:border-champagne/60 hover:shadow-lg"
    >
      <div className="space-y-4">
        <div className="relative">
          <Link to={`/product/${product.slug}`} className="block overflow-hidden rounded-2xl">
            <div className="transition-transform duration-300 group-hover:scale-[1.03]">
              <PlaceholderVisual
                label={product.images[0]?.label ?? product.name}
                preset={product.modelPreset}
                accentHex={product.accentHex}
                imageUrl={product.images[0]?.imageUrl}
                imageAlt={product.name}
              />
            </div>
          </Link>

          <div className="pointer-events-none absolute top-2.5 right-12 left-2.5 flex flex-nowrap items-center gap-1 overflow-hidden">
            <span className={`shrink-0 rounded-full px-2 py-0.5 text-[9.5px] font-semibold uppercase ${stockBadge.cls}`}>
              {stockBadge.label}
            </span>
            {product.customisationAvailable ? (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-[9.5px] font-semibold text-charcoal shadow-2xs">
                <Box className="h-2.5 w-2.5 text-champagne-dark" />
                Custom
              </span>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => toggleWishlist(product)}
            aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
            className={`absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-sm transition ${
              saved
                ? 'border-champagne bg-champagne text-charcoal'
                : 'border-linen bg-white/90 text-charcoal-soft hover:border-champagne hover:text-champagne-dark'
            }`}
          >
            <Heart className={`h-4 w-4 ${saved ? 'fill-charcoal' : ''}`} />
          </button>
        </div>

        <div className="space-y-1.5 px-1">
          <div className="flex items-center justify-between gap-2 text-[10px] font-semibold tracking-wider uppercase">
            <span className={`shrink-0 ${product.division === 'blank' ? 'text-sage-dark' : 'text-champagne-dark'}`}>
              {product.division === 'blank' ? 'Division B • Blank' : 'Division A • Custom'}
            </span>
            <span className="truncate text-charcoal-soft/75" title={product.category}>
              {product.category}
            </span>
          </div>

          <h3 className="font-display line-clamp-2 text-xl leading-snug font-semibold text-charcoal">
            <Link to={`/product/${product.slug}`} className="transition hover:text-champagne-dark">
              {product.name}
            </Link>
          </h3>

          <p className="line-clamp-2 text-xs leading-relaxed text-charcoal-soft">
            {sanitizeCatalogDescription(product.description)}
          </p>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-2 border-t border-linen/80 px-1 pt-4">
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-charcoal">{price.primaryLabel}</p>
          <p className="truncate text-[11px] text-charcoal-soft">
            {price.secondaryLabel ?? `MOQ ${product.minOrderQty}`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => addItem(product, product.minOrderQty)}
          disabled={product.stockStatus === 'out_of_stock'}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-charcoal px-4 py-2 text-xs font-semibold text-ivory transition hover:bg-champagne-dark disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Plus className="h-3.5 w-3.5 text-champagne-light" />
          Add
        </button>
      </div>
    </motion.article>
  )
}
