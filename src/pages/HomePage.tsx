import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  Award,
  Briefcase,
  Camera,
  CheckCircle2,
  Layers,
  MessageCircle,
  Sparkles,
  Star,
} from 'lucide-react'
import { Link } from 'react-router'
import { PreviewCanvas } from '@/components/three/PreviewCanvas'
import { PlaceholderVisual } from '@/components/ui/PlaceholderVisual'
import { BUSINESS_INFO } from '@/config/business'
import { categoryTiles } from '@/data/categories'
import { instagramGallery, personalisationSteps, testimonials } from '@/data/homepage'
import { useCatalog } from '@/features/catalog/useCatalog'
import { ProductCard } from '@/features/products/ProductCard'
import { useSiteContent } from '@/features/siteContent/useSiteContent'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { env } from '@/lib/env'
import { buildWhatsAppChatUrl } from '@/services/whatsapp'
import type { Model3DType } from '@/types'

const showcasePresets: { id: Model3DType; label: string; accent: string; subtitle: string }[] = [
  { id: 'mug', label: 'Ceramic Mug', accent: '#faf7f2', subtitle: '11 oz Full-Wrap Sublimation' },
  { id: 'bottle', label: 'Sipper Bottle', accent: '#7d8f79', subtitle: '750 ml Cylindrical Wrap' },
  { id: 'mobile-case', label: 'Mobile Case', accent: '#1f1d1a', subtitle: 'Camera-Safe Sublimation' },
  { id: 'photo-frame', label: 'Photo Frame', accent: '#c5a059', subtitle: 'Bevelled Display Frame' },
  { id: 'cushion', label: 'Cushion', accent: '#faf7f2', subtitle: 'Plush Front Print' },
  { id: 'keychain', label: 'Keychain', accent: '#c5a059', subtitle: 'Engraved & Printed Tag' },
  { id: 'tshirt', label: 'T-Shirt', accent: '#1f1d1a', subtitle: '180 GSM Bio-Washed' },
  { id: 'led-lamp', label: 'LED Lamp', accent: '#1f1d1a', subtitle: '3D Illusion Acrylic Base' },
]

function pickDistinctShelf<T extends { id: string }>(
  pool: T[],
  usedIds: Set<string>,
  count: number,
): T[] {
  const picked: T[] = []
  for (const item of pool) {
    if (picked.length >= count) break
    if (usedIds.has(item.id)) continue
    usedIds.add(item.id)
    picked.push(item)
  }
  return picked
}

export function HomePage() {
  useDocumentTitle(
    'Thoughtfully Gifted. Beautifully Remembered.',
    'DOODLE GIFT HOUSE — Luxury 3D personalised gifts for individuals and blank sublimation products & printing supplies for businesses.',
  )
  const [activePreset, setActivePreset] = useState(showcasePresets[0])
  const { divisionAProducts, divisionBProducts, products } = useCatalog()
  const { getText } = useSiteContent()

  const usedShelfIds = new Set<string>()
  const personalisedGifts = pickDistinctShelf(
    [
      ...divisionAProducts.filter((p) => p.verificationStatus === 'derived_template'),
      ...divisionAProducts,
    ],
    usedShelfIds,
    4,
  )
  const blankProducts = pickDistinctShelf(
    divisionBProducts.filter((p) => p.stockStatus === 'in_stock'),
    usedShelfIds,
    4,
  )
  const bestSellers = pickDistinctShelf(
    [
      ...products.filter((p) => p.tags.includes('Best Seller')),
      ...divisionAProducts,
      ...products,
    ],
    usedShelfIds,
    4,
  )
  const newArrivals = pickDistinctShelf(
    [
      ...products.filter((p) => p.tags.includes('New Arrival')),
      ...divisionBProducts,
      ...products,
    ],
    usedShelfIds,
    4,
  )
  const corporateWhatsappUrl = buildWhatsAppChatUrl(
    `Hello ${env.brandName}, I would like a corporate gifting quote.`,
  )
  const generalWhatsappUrl = buildWhatsAppChatUrl()

  return (
    <div className="divide-y divide-linen/70">
      {/* 2 & 3. Animated Hero Section + 3D Floating Gift Product Showcase */}
      <section className="relative overflow-hidden bg-gradient-to-b from-ivory via-ivory to-ivory-deep/60 py-8 sm:py-16 lg:py-22">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
          <motion.div
            initial={{ opacity: 0.94, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="min-w-0 space-y-5 sm:space-y-7 lg:col-span-6"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-champagne/40 bg-white px-4 py-1.5 text-xs font-semibold tracking-widest text-champagne-dark uppercase shadow-2xs">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              {getText('hero_badge')}
            </span>

            <div className="space-y-4">
              <h1 className="font-display text-4xl leading-[1.06] font-semibold tracking-tight text-charcoal sm:text-5xl lg:text-6xl">
                {getText('hero_title')}{' '}
                <span className="text-champagne-dark italic">{getText('hero_title_accent')}</span>
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-charcoal-soft sm:text-lg">
                {getText('hero_subtitle')}
              </p>
            </div>

            <div className="flex flex-wrap gap-3.5">
              <Link
                to="/personalised-gifts"
                className="inline-flex items-center gap-2 rounded-full bg-charcoal px-7 py-3.5 text-xs font-semibold tracking-widest text-ivory uppercase transition hover:bg-champagne-dark"
              >
                Division A: Personalised Gifts
                <ArrowRight className="h-4 w-4 text-champagne-light" />
              </Link>
              <Link
                to="/blank-products"
                className="inline-flex items-center gap-2 rounded-full border border-sage/60 bg-sage-soft/70 px-7 py-3.5 text-xs font-semibold tracking-widest text-sage-dark uppercase transition hover:bg-sage-soft"
              >
                <Layers className="h-4 w-4" />
                Division B: Blanks &amp; Supplies
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-linen pt-6 text-xs text-charcoal-soft">
              <div>
                <p className="font-display text-2xl font-bold text-charcoal">38</p>
                <p>Categories Across A &amp; B</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-charcoal">B2C + B2B</p>
                <p>Finished Gifts &amp; Blanks</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-charcoal">WhatsApp</p>
                <p>Direct Artwork Sign-Off</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0.94, scale: 0.99 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.35, delay: 0.05 }}
            className="min-w-0 space-y-4 lg:col-span-6"
          >
            <PreviewCanvas
              key={activePreset.id}
              modelType={activePreset.id}
              accentColor={activePreset.accent}
              label={activePreset.subtitle}
              heightClassName="h-64 sm:h-[420px]"
            />

            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              {showcasePresets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setActivePreset(preset)}
                  className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                    activePreset.id === preset.id
                      ? 'bg-charcoal text-champagne-light shadow-sm'
                      : 'border border-linen bg-white text-charcoal-soft hover:border-champagne'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* 4. Shop by Category */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl space-y-10 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold tracking-[0.22em] text-champagne-dark uppercase">
                Curated Aisles
              </p>
              <h2 className="font-display mt-1 text-3xl font-semibold text-charcoal sm:text-4xl">
                Shop by Category
              </h2>
            </div>
            <Link to="/shop" className="text-xs font-semibold tracking-widest text-champagne-dark uppercase hover:underline">
              Browse Full Catalogue
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {categoryTiles.map((tile) => (
              <Link
                key={tile.id}
                to={`/shop?category=${encodeURIComponent(tile.categoryQuery)}&segment=${tile.segment}`}
                className="group overflow-hidden rounded-3xl border border-linen bg-white p-4 transition hover:-translate-y-1 hover:border-champagne/60 hover:shadow-md"
              >
                <PlaceholderVisual
                  label={tile.placeholderLabel}
                  accentHex={tile.accentHex}
                  imageUrl={tile.imageUrl}
                  imageAlt={tile.title}
                  aspectClassName="aspect-[5/4]"
                />
                <div className="mt-4 space-y-1 px-1">
                  <span className="text-[10px] font-semibold tracking-widest text-sage-dark uppercase">
                    {tile.segment === 'blank' ? 'Division B • Blanks' : 'Division A • Finished'}
                  </span>
                  <h3 className="font-display text-2xl font-semibold text-charcoal group-hover:text-champagne-dark">
                    {tile.title}
                  </h3>
                  <p className="text-xs text-charcoal-soft">{tile.subtitle}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Personalised Gift Collection */}
      <section className="bg-white/60 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl space-y-10 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold tracking-[0.22em] text-champagne-dark uppercase">
                Division A — Finished Gifts ({divisionAProducts.length} items)
              </p>
              <h2 className="font-display mt-1 text-3xl font-semibold text-charcoal sm:text-4xl">
                Personalised Gift Collection
              </h2>
            </div>
            <Link
              to="/personalised-gifts"
              className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-widest text-champagne-dark uppercase hover:underline"
            >
              View All Division A
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {personalisedGifts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* 6. Blank Sublimation Products Collection */}
      <section className="bg-sage-soft/45 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl space-y-10 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold tracking-[0.22em] text-sage-dark uppercase">
                Division B — Verified Supplier Blanks ({divisionBProducts.length} items)
              </p>
              <h2 className="font-display mt-1 text-3xl font-semibold text-charcoal sm:text-4xl">
                Blank Sublimation Products &amp; Supplies
              </h2>
            </div>
            <Link
              to="/blank-products"
              className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-widest text-sage-dark uppercase hover:underline"
            >
              View All Division B
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {blankProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* 7. Best Sellers */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl space-y-10 px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-[0.22em] text-champagne-dark uppercase">
                Studio Highlights
              </p>
              <h2 className="font-display mt-1 text-3xl font-semibold text-charcoal sm:text-4xl">
                Best Sellers
              </h2>
            </div>
            <Link to="/shop" className="text-xs font-semibold tracking-widest text-charcoal-soft uppercase hover:text-charcoal">
              Shop All
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {bestSellers.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* 8. New Arrivals */}
      <section className="bg-ivory-deep/50 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl space-y-10 px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-[0.22em] text-champagne-dark uppercase">
                Verified Supplier Additions
              </p>
              <h2 className="font-display mt-1 text-3xl font-semibold text-charcoal sm:text-4xl">
                New Arrivals
              </h2>
            </div>
            <Link to="/blank-products" className="text-xs font-semibold tracking-widest text-charcoal-soft uppercase hover:text-charcoal">
              Explore Supplies
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {newArrivals.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* 9. Corporate Gifting Section */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 overflow-hidden rounded-3xl border border-champagne/30 bg-charcoal p-8 text-ivory sm:p-12 lg:grid-cols-12">
            <div className="min-w-0 space-y-5 lg:col-span-7">
              <span className="inline-flex items-center gap-2 rounded-full border border-champagne/40 px-3.5 py-1 text-xs font-semibold tracking-widest text-champagne-light uppercase">
                <Briefcase className="h-3.5 w-3.5" />
                Corporate &amp; Event Gifting
              </span>
              <h2 className="font-display text-3xl font-semibold text-ivory sm:text-4xl">
                {getText('corporate_title')}
              </h2>
              <p className="text-sm leading-relaxed text-ivory/80 sm:text-base">
                {getText('corporate_subtitle')}
              </p>
              <ul className="grid gap-2.5 text-sm text-ivory/85 sm:grid-cols-2">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-champagne" />
                  Verified corporate base sets
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-champagne" />
                  Digital &amp; 3D mockup approval
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-champagne" />
                  Custom diaries &amp; organisers
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-champagne" />
                  Pan-India dispatch
                </li>
              </ul>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  to="/shop?category=Corporate+gift+sets&segment=finished"
                  className="inline-flex items-center gap-2 rounded-full bg-champagne px-6 py-3 text-xs font-semibold tracking-widest text-charcoal uppercase transition hover:bg-champagne-light"
                >
                  Browse Corporate Sets
                </Link>
                {corporateWhatsappUrl ? (
                  <a
                    href={corporateWhatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-white/20 px-6 py-3 text-xs font-semibold tracking-widest text-ivory uppercase transition hover:border-champagne-light"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Request Quote
                  </a>
                ) : (
                  <Link
                    to="/contact"
                    className="inline-flex items-center gap-2 rounded-full border border-white/20 px-6 py-3 text-xs font-semibold tracking-widest text-ivory uppercase transition hover:border-champagne-light"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Request Quote
                  </Link>
                )}
              </div>
            </div>

            <div className="min-w-0 lg:col-span-5">
              <PlaceholderVisual
                label="Executive 4-in-1 Corporate Gift Set"
                preset="giftbox"
                accentHex="#c5a059"
                imageUrl="/images/products/corporate-gift.jpg"
                imageAlt="Executive Corporate Gift Set"
                aspectClassName="aspect-square"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 10. How Personalisation Works */}
      <section className="bg-white/70 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl space-y-12 px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold tracking-[0.22em] text-champagne-dark uppercase">
              Studio Workflow
            </p>
            <h2 className="font-display mt-1 text-3xl font-semibold text-charcoal sm:text-4xl">
              How Personalisation Works
            </h2>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {personalisationSteps.map((item) => (
              <div
                key={item.step}
                className="rounded-3xl border border-linen bg-ivory p-6 shadow-2xs"
              >
                <span className="font-display text-3xl font-bold text-champagne-dark">{item.step}</span>
                <h3 className="font-display mt-3 text-2xl font-semibold text-charcoal">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-charcoal-soft">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 11. Customer Testimonials */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl space-y-10 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold tracking-[0.22em] text-sage-dark uppercase">
                Client Stories
              </p>
              <h2 className="font-display mt-1 text-3xl font-semibold text-charcoal sm:text-4xl">
                Trusted by Gift Buyers &amp; Print Houses
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-champagne-dark">
              <Award className="h-4 w-4" />
              Sample Showcase Reviews
            </span>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {testimonials.map((t) => (
              <blockquote
                key={t.id}
                className="flex flex-col justify-between rounded-3xl border border-linen bg-white p-6 shadow-2xs"
              >
                <div className="space-y-4">
                  <div className="flex gap-1 text-champagne">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star key={idx} className="h-4 w-4 fill-champagne" />
                    ))}
                  </div>
                  <p className="text-sm leading-relaxed text-charcoal-soft">"{t.quote}"</p>
                </div>
                <footer className="mt-6 border-t border-linen pt-4">
                  <p className="text-sm font-semibold text-charcoal">{t.name}</p>
                  <p className="text-xs text-charcoal-soft">{t.role}</p>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* 12. Instagram Gallery */}
      <section className="bg-ivory-deep/60 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl space-y-10 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold tracking-[0.22em] text-champagne-dark uppercase">
                From Our Studio Bench
              </p>
              <h2 className="font-display mt-1 text-3xl font-semibold text-charcoal sm:text-4xl">
                @doodlegifthouse Gallery
              </h2>
            </div>
            <a
              href={BUSINESS_INFO.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-xs font-semibold tracking-widest text-charcoal uppercase hover:text-champagne-dark"
            >
              <Camera className="h-4 w-4 text-champagne-dark" />
              Follow {BUSINESS_INFO.instagramHandle}
            </a>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {instagramGallery.map((post) => (
              <div
                key={post.id}
                className="overflow-hidden rounded-3xl border border-linen bg-white p-3 shadow-2xs"
              >
                <PlaceholderVisual
                  label={post.caption}
                  accentHex={post.tone === 'sage' ? '#7d8f79' : '#c5a059'}
                  imageUrl={post.imageUrl}
                  imageAlt={post.caption}
                  aspectClassName="aspect-square"
                />
                <p className="mt-2.5 px-1 text-xs font-medium text-charcoal-soft">{post.handle}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 13. WhatsApp Contact Section */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-sage/30 bg-sage-soft/75 p-8 text-center sm:p-12">
            <p className="text-xs font-semibold tracking-[0.22em] text-sage-dark uppercase">
              Direct Concierge
            </p>
            <h2 className="font-display mt-2 text-3xl font-semibold text-charcoal sm:text-4xl">
              {getText('whatsapp_cta_title')}
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-charcoal-soft sm:text-base">
              {getText('whatsapp_cta_subtitle')}
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3.5">
              {generalWhatsappUrl ? (
                <a
                  href={generalWhatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-charcoal px-7 py-3.5 text-xs font-semibold tracking-widest text-ivory uppercase transition hover:bg-sage-dark"
                >
                  <MessageCircle className="h-4 w-4 text-champagne-light" />
                  Chat on WhatsApp
                </a>
              ) : null}
              <Link
                to="/contact"
                className="inline-flex items-center rounded-full border border-charcoal/25 bg-white px-7 py-3.5 text-xs font-semibold tracking-widest text-charcoal uppercase transition hover:border-charcoal"
              >
                Visit Contact Page
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
