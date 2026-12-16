import { useState } from 'react'
import { motion } from 'framer-motion'
import { Box, Check, Eye, Heart, MessageCircle, Plus } from 'lucide-react'
import { Link } from 'react-router'
import { PlaceholderVisual } from '@/components/ui/PlaceholderVisual'
import { useCart } from '@/features/cart/useCart'
import { useQuickView } from '@/features/products/QuickViewContext'
import { useWishlist } from '@/features/wishlist/useWishlist'
import { sanitizeCatalogDescription } from '@/lib/text'
import { buildProductEnquiryWhatsAppUrl } from '@/services/whatsapp'
import type { CatalogProduct } from '@/types'

export function ProductCard({ product }: { product: CatalogProduct }) {
  const { addItem } = useCart()
  const { openQuickView } = useQuickView()
  const { isWishlisted, toggleWishlist } = useWishlist()
  const [justAdded, setJustAdded] = useState(false)
  const saved = isWishlisted(product.id)

  const secondaryImage = product.images[1]?.imageUrl

  const stockBadge =
    product.stockStatus === 'out_of_stock'
      ? { label: 'Out of Stock', cls: 'bg-crimson-soft text-crimson border-crimson/20' }
      : product.stockStatus === 'made_to_order'
        ? { label: 'Made to Order', cls: 'bg-champagne-light/70 text-champagne border-champagne/20' }
        : { label: 'In Stock', cls: 'bg-sage-soft text-sage-dark border-sage/20' }

  const handleQuickAdd = () => {
    addItem(product, product.minOrderQty, undefined, undefined, undefined, undefined, false)
    setJustAdded(true)
    setTimeout(() => setJustAdded(false), 1500)
  }

  return (
    <motion.article
      whileHover={{ y: -4 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
      className="group shadow-card-luxury hover:shadow-card-hover flex flex-col justify-between overflow-hidden rounded-3xl border border-linen bg-white p-4 transition-all hover:border-champagne/40"
    >
      <div className="space-y-4">
        <div className="relative overflow-hidden rounded-2xl bg-ivory">
          <Link to={`/product/${product.slug}`} className="block overflow-hidden rounded-2xl">
            <div className="relative transition-transform duration-500 ease-out group-hover:scale-[1.04]">
              <PlaceholderVisual
                label={product.images[0]?.label ?? product.name}
                preset={product.modelPreset}
                accentHex={product.accentHex}
                imageUrl={product.images[0]?.imageUrl}
                imageAlt={product.name}
                aspectClassName="aspect-[5/4]"
              />
              {secondaryImage ? (
                <img
                  src={secondaryImage}
                  alt={`${product.name} alternate view`}
                  loading="lazy"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                />
              ) : null}
            </div>
          </Link>

          <span
            className={`pointer-events-none absolute top-2.5 left-2.5 rounded-full border px-2.5 py-0.5 text-[9.5px] font-bold tracking-wide uppercase shadow-2xs ${stockBadge.cls}`}
          >
            {stockBadge.label}
          </span>

          <div className="absolute top-2.5 right-2.5 flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => toggleWishlist(product)}
              aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
              className={`flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-sm transition ${
                saved
                  ? 'border-crimson bg-crimson text-white shadow-sm'
                  : 'border-linen bg-white/95 text-charcoal-soft shadow-xs hover:border-crimson hover:text-crimson'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${saved ? 'fill-white' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => openQuickView(product)}
              aria-label={`Quick view ${product.name}`}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-linen bg-white/95 text-charcoal-soft shadow-xs backdrop-blur-sm transition hover:border-champagne hover:text-champagne"
            >
              <Eye className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="space-y-1.5 px-1">
          <div className="flex items-center justify-between gap-2 text-[10px] font-bold tracking-wider uppercase">
            <span className={`shrink-0 ${product.division === 'blank' ? 'text-sage' : 'text-champagne'}`}>
              {product.division === 'blank' ? 'Blank Gift Item' : 'Personalised Gift'}
            </span>
            <span className="truncate text-charcoal-soft/80" title={product.category}>
              {product.category}
            </span>
          </div>

          <h3 className="font-display line-clamp-2 text-lg leading-snug font-bold text-charcoal">
            <Link to={`/product/${product.slug}`} className="transition hover:text-champagne">
              {product.name}
            </Link>
          </h3>

          <p className="line-clamp-2 text-xs leading-relaxed text-charcoal-soft">
            {sanitizeCatalogDescription(product.description)}
          </p>

          {product.customisationAvailable ? (
            <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-ivory px-2.5 py-0.5 text-[10px] font-semibold text-champagne">
              <Box className="h-2.5 w-2.5 text-crimson" />
              Customisable • MOQ {product.minOrderQty}
            </span>
          ) : (
            <span className="mt-1 inline-flex items-center rounded-full bg-sage-soft px-2.5 py-0.5 text-[10px] font-semibold text-sage-dark">
              Wholesale Blank • MOQ {product.minOrderQty}
            </span>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2 border-t border-linen/80 px-1 pt-3.5">
        <Link
          to={`/product/${product.slug}`}
          className="inline-flex flex-1 items-center justify-center rounded-full border border-linen bg-ivory px-3 py-2 text-[11px] font-semibold text-charcoal transition hover:border-champagne hover:text-champagne"
        >
          View Details
        </Link>

        <a
          href={buildProductEnquiryWhatsAppUrl({
            product,
            quantity: product.minOrderQty,
          })}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Enquire on WhatsApp about ${product.name}`}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-sage/30 bg-sage-soft text-sage-dark transition hover:bg-sage hover:text-white"
        >
          <MessageCircle className="h-3.5 w-3.5" />
        </a>

        <button
          type="button"
          onClick={handleQuickAdd}
          disabled={product.stockStatus === 'out_of_stock'}
          aria-label={`Add ${product.name} to enquiry bag`}
          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-champagne px-3.5 py-2 text-[11px] font-semibold text-white transition hover:bg-champagne-dark disabled:cursor-not-allowed disabled:opacity-45"
        >
          {justAdded ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
          {justAdded ? 'Added' : 'Add'}
        </button>
      </div>
    </motion.article>
  )
}
