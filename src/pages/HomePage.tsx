import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight,
  Award,
  Briefcase,
  Camera,
  CheckCircle2,
  Gift,
  Lock,
  MessageCircle,
  Sparkles,
  Star,
  Truck,
} from 'lucide-react'
import { Link } from 'react-router'
import { BrandLogoMark, LogoSectionDivider } from '@/components/ui/BrandMotifs'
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

const heroHighlights = [
  {
    id: 'personalised-mugs',
    label: 'Personalised Mugs',
    category: 'Personalised mugs',
    segment: 'finished',
    subtitle: 'Heart-handle, magic colour-changing & 3-tone ceramic mugs with crisp full-wrap photo printing.',
    imageUrl: '/images/catalogue/hero-photo-mug.jpg',
  },
  {
    id: 'gift-boxes',
    label: 'Gift Boxes',
    category: 'Custom gift boxes',
    segment: 'finished',
    subtitle: 'Tailored ribbon-ready presentation boxes crafted for mugs, bottles, diaries, and keepsakes.',
    imageUrl: '/images/catalogue/giftset-gs3-01.webp',
  },
  {
    id: 'photo-frames',
    label: 'Photo Frames',
    category: 'Photo frames and LED lamps',
    segment: 'finished',
    subtitle: 'Faceted crystal blocks, natural rock slates, and heirloom tabletop photo displays.',
    imageUrl: '/images/catalogue/kke-crys.webp',
  },
  {
    id: 'led-lamps',
    label: 'LED Lamps',
    category: 'Photo frames and LED lamps',
    segment: 'finished',
    subtitle: 'LED magic mirror lamps and warm glowing illuminated photo frames for unforgettable gifting.',
    imageUrl: '/images/catalogue/kke-mirror.webp',
  },
  {
    id: 'diaries',
    label: 'Diaries',
    category: 'Diaries and notebooks',
    segment: 'finished',
    subtitle: 'Hardbound executive A5 diaries, cork textures, and custom embossed corporate organisers.',
    imageUrl: '/images/catalogue/dry-01.webp',
  },
  {
    id: 'bottles',
    label: 'Bottles',
    category: 'Custom sippers and bottles',
    segment: 'finished',
    subtitle: 'Vacuum insulated flasks, smart temperature bottles, and pure copper hydration gifts.',
    imageUrl: '/images/catalogue/drinkware-ys-d11-1.webp',
  },
  {
    id: 'keychains',
    label: 'Keychains',
    category: 'Personalised keychains',
    segment: 'finished',
    subtitle: 'Precision laser-engraved metal, leatherette, and acrylic keychains for daily brand recall.',
    imageUrl: '/images/catalogue/key-01.webp',
  },
  {
    id: 'corporate-gifts',
    label: 'Corporate Gifts',
    category: 'Corporate gift sets',
    segment: 'finished',
    subtitle: 'Executive 2-in-1, 3-in-1 & 4-in-1 combo boxes for onboarding kits, events, and client appreciation.',
    imageUrl: '/images/catalogue/giftset-gs2-01.webp',
  },
] as const

const WHY_CHOOSE_PILLARS = [
  {
    icon: Gift,
    title: 'Curated Around Presentation',
    description:
      '259 signature personalised keepsakes and 40 wholesale blank items inspected for clean coatings, sharp joints, and boutique boxing.',
  },
  {
    icon: Sparkles,
    title: 'Interactive Photo Studio',
    description:
      'Upload your photograph, preview mugs, lamps, frames, keychains, or T-shirts live, and adjust framing before placing an enquiry.',
  },
  {
    icon: Lock,
    title: 'Private Browser Workflow',
    description:
      'Personal portraits stay inside your browser session with human WhatsApp artwork proofing rather than public uploads.',
  },
  {
    icon: Truck,
    title: 'Pan-India Safe Dispatch',
    description:
      'Foam-partitioned protection for single gifts and coordinated multi-carton logistics for bulk orders across India.',
  },
] as const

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
    'DOODLE GIFT HOUSE — Premium gift manufacturer for personalised keepsakes, corporate hampers, custom photo lamps, and wholesale blank gift items.',
  )
  const [activeHighlight, setActiveHighlight] = useState<(typeof heroHighlights)[number]>(
    heroHighlights[0],
  )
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
  const featuredProducts = pickDistinctShelf(
    [
      ...products.filter((p) => p.tags.includes('Best Seller') || p.tags.includes('New Arrival')),
      ...divisionAProducts,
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
      {/* C & D. Pearl Marble Editorial Hero + 8-Item Interactive Showcase */}
      <section className="bg-marble-pearl relative overflow-hidden py-8 sm:py-14 lg:py-18">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
          <motion.div
            initial={{ opacity: 0.94, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="min-w-0 space-y-6 lg:col-span-6"
          >
            <div className="flex flex-wrap items-center gap-3.5">
              <BrandLogoMark size="lg" surface="light" />
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-crimson/20 bg-crimson-soft px-3.5 py-1 text-[10.5px] font-bold tracking-[0.2em] text-crimson uppercase">
                  <span className="h-1.5 w-1.5 rotate-45 rounded-[1px] bg-crimson" />
                  {getText('hero_badge') || 'PREMIUM GIFT MANUFACTURER'}
                </span>
                <p className="text-xs font-semibold tracking-[0.14em] text-champagne uppercase">
                  Thoughtfully Gifted. Beautifully Remembered.
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <h1 className="font-display text-4xl leading-[1.08] font-extrabold tracking-tight text-charcoal sm:text-5xl lg:text-[54px]">
                {getText('hero_title') || 'Every Gift Has a Story.'}{' '}
                <span className="text-champagne">
                  {getText('hero_title_accent') || 'Make Yours Unforgettable.'}
                </span>
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-charcoal-soft sm:text-lg">
                {getText('hero_subtitle') ||
                  'Discover thoughtfully designed personalised gifts, beautiful keepsakes and meaningful creations made to make every occasion special.'}
              </p>
            </div>

            <div className="flex flex-wrap gap-3.5">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 rounded-full bg-champagne px-7 py-3.5 text-xs font-semibold tracking-widest text-white uppercase shadow-sm transition hover:bg-champagne-dark"
              >
                Explore Our Collection
                <ArrowRight className="h-4 w-4 text-champagne-light" />
              </Link>
              <Link
                to="/customize"
                className="inline-flex items-center gap-2 rounded-full border border-champagne/30 bg-white px-7 py-3.5 text-xs font-semibold tracking-widest text-champagne uppercase transition hover:border-champagne hover:bg-champagne-light/40"
              >
                <Sparkles className="h-4 w-4 text-crimson" />
                Personalise Your Gift
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-2.5 border-t border-linen pt-6 text-[11px] text-charcoal-soft sm:gap-4 sm:text-xs">
              <div className="min-w-0">
                <p className="font-display text-lg font-extrabold text-champagne sm:text-2xl">
                  {products.length}+
                </p>
                <p>Catalogue Creations &amp; Blanks</p>
              </div>
              <div className="min-w-0">
                <p className="font-display text-lg font-extrabold text-charcoal sm:text-2xl">
                  Pan-India
                </p>
                <p>Factory-Direct Dispatch</p>
              </div>
              <div className="min-w-0">
                <p className="font-display text-lg font-extrabold text-crimson sm:text-2xl">
                  WhatsApp
                </p>
                <p>Direct Quote &amp; Proofing</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0.94, scale: 0.99 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.35, delay: 0.05 }}
            className="min-w-0 space-y-4 lg:col-span-6"
          >
            <div className="shadow-card-hover overflow-hidden rounded-3xl border border-linen bg-white p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="rounded-full bg-champagne-light/70 px-3 py-1 text-[11px] font-bold tracking-wider text-champagne uppercase">
                  Curated Spotlight &bull; {activeHighlight.label}
                </span>
                <Link
                  to={`/shop?category=${encodeURIComponent(activeHighlight.category)}&segment=${activeHighlight.segment}`}
                  className="inline-flex items-center gap-1 text-xs font-bold text-champagne hover:text-crimson"
                >
                  Explore Collection
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeHighlight.id}
                  initial={{ opacity: 0.35, scale: 0.985 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0.35 }}
                  transition={{ duration: 0.2 }}
                >
                  <PlaceholderVisual
                    label={activeHighlight.label}
                    imageUrl={activeHighlight.imageUrl}
                    imageAlt={activeHighlight.label}
                    aspectClassName="aspect-[4/3] sm:aspect-[16/11]"
                  />

                  <div className="mt-3.5 space-y-1 px-1">
                    <h2 className="font-display text-lg font-bold text-charcoal">
                      {activeHighlight.label}
                    </h2>
                    <p className="text-xs leading-relaxed text-charcoal-soft">
                      {activeHighlight.subtitle}
                    </p>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 lg:justify-start">
              {heroHighlights.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveHighlight(item)}
                  className={`rounded-full px-3.5 py-2 text-xs font-semibold transition ${
                    activeHighlight.id === item.id
                      ? 'bg-champagne text-white shadow-sm'
                      : 'border border-linen bg-white text-charcoal-soft hover:border-champagne hover:text-champagne'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* 1. Shop by Category */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl space-y-10 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold tracking-[0.22em] text-crimson uppercase">
                Curated Aisles
              </p>
              <h2 className="font-display mt-1 text-3xl font-bold text-charcoal sm:text-4xl">
                Shop by Category
              </h2>
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center gap-1.5 text-xs font-bold tracking-widest text-champagne uppercase hover:underline"
            >
              Browse All {products.length} Products
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {categoryTiles.map((tile) => {
              const count = products.filter(
                (p) =>
                  p.category === tile.categoryQuery &&
                  (tile.segment === 'all' || p.division === tile.segment),
              ).length
              return (
                <Link
                  key={tile.id}
                  to={`/shop?category=${encodeURIComponent(tile.categoryQuery)}&segment=${tile.segment}`}
                  className="group shadow-card-luxury hover:shadow-card-hover overflow-hidden rounded-3xl border border-linen bg-white p-4 transition-all hover:-translate-y-1 hover:border-champagne/40"
                >
                  <div className="overflow-hidden rounded-2xl">
                    <div className="transition-transform duration-500 group-hover:scale-[1.04]">
                      <PlaceholderVisual
                        label={tile.placeholderLabel}
                        accentHex={tile.accentHex}
                        imageUrl={tile.imageUrl}
                        imageAlt={tile.title}
                        aspectClassName="aspect-[5/4]"
                      />
                    </div>
                  </div>
                  <div className="mt-4 space-y-1 px-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[10px] font-bold tracking-widest uppercase ${
                          tile.segment === 'blank' ? 'text-sage' : 'text-champagne'
                        }`}
                      >
                        {tile.segment === 'blank' ? 'Blank Collection' : 'Personalised Line'}
                      </span>
                      {count > 0 ? (
                        <span className="rounded-full bg-ivory px-2.5 py-0.5 text-[10px] font-bold text-charcoal-soft">
                          {count} items
                        </span>
                      ) : null}
                    </div>
                    <h3 className="font-display text-xl font-bold text-charcoal transition group-hover:text-champagne">
                      {tile.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-charcoal-soft">{tile.subtitle}</p>
                  </div>
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      {/* 2. Personalised Gifts */}
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl space-y-10 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold tracking-[0.22em] text-champagne uppercase">
                Finished Keepsakes ({divisionAProducts.length} Items)
              </p>
              <h2 className="font-display mt-1 text-3xl font-bold text-charcoal sm:text-4xl">
                Personalised Gifts
              </h2>
            </div>
            <Link
              to="/personalised-gifts"
              className="inline-flex items-center gap-1.5 text-xs font-bold tracking-widest text-champagne uppercase hover:underline"
            >
              View All Personalised Gifts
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

      {/* 3. Blank Gift Collection */}
      <section className="bg-ivory-deep/55 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl space-y-10 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold tracking-[0.22em] text-sage uppercase">
                Verified Wholesale Blanks ({divisionBProducts.length} Items)
              </p>
              <h2 className="font-display mt-1 text-3xl font-bold text-charcoal sm:text-4xl">
                Blank Gift Collection
              </h2>
            </div>
            <Link
              to="/blank-products"
              className="inline-flex items-center gap-1.5 text-xs font-bold tracking-widest text-sage-dark uppercase hover:underline"
            >
              View All Blank Gifts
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

      {/* 4. Featured Products */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl space-y-10 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold tracking-[0.22em] text-crimson uppercase">
                Studio Curations
              </p>
              <h2 className="font-display mt-1 text-3xl font-bold text-charcoal sm:text-4xl">
                Featured Products
              </h2>
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center gap-1.5 text-xs font-bold tracking-widest text-charcoal uppercase hover:text-champagne"
            >
              Explore Full Shelf
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* 5. Corporate Gifting */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 overflow-hidden rounded-3xl border border-champagne/25 bg-champagne-dark p-8 text-white shadow-xl sm:p-12 lg:grid-cols-12">
            <div className="min-w-0 space-y-5 lg:col-span-7">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-bold tracking-widest text-champagne-light uppercase">
                <Briefcase className="h-3.5 w-3.5" />
                Corporate &amp; Bulk Gifting
              </span>
              <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
                {getText('corporate_title') || 'Make Your Brand More Memorable.'}
              </h2>
              <p className="text-sm leading-relaxed text-white/80 sm:text-base">
                {getText('corporate_subtitle') ||
                  'Curated corporate gift sets, employee kits, business diaries, custom bottles, promotional gifts, and bulk gift orders — expertly branded and dispatched across India.'}
              </p>

              <ul className="grid gap-2.5 text-sm text-white/90 sm:grid-cols-2">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-champagne-light" />
                  Corporate gift sets &amp; hampers
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-champagne-light" />
                  Employee welcome &amp; onboarding kits
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-champagne-light" />
                  Business diaries &amp; custom bottles
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-champagne-light" />
                  Promotional &amp; bulk gift orders
                </li>
              </ul>

              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  to="/shop?category=Corporate+gift+sets&segment=finished"
                  className="inline-flex items-center gap-2 rounded-full bg-crimson px-6 py-3 text-xs font-semibold tracking-widest text-white uppercase shadow-sm transition hover:bg-crimson/90"
                >
                  Browse Corporate Sets
                </Link>
                {corporateWhatsappUrl ? (
                  <a
                    href={corporateWhatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 py-3 text-xs font-semibold tracking-widest text-white uppercase transition hover:bg-white/20"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Request Quote on WhatsApp
                  </a>
                ) : (
                  <Link
                    to="/contact"
                    className="inline-flex items-center gap-2 rounded-full border border-white/25 px-6 py-3 text-xs font-semibold tracking-widest text-white uppercase transition hover:bg-white/10"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Request Quote
                  </Link>
                )}
              </div>
            </div>

            <div className="min-w-0 lg:col-span-5">
              <div className="overflow-hidden rounded-3xl border border-white/15 bg-white/5 p-2">
                <PlaceholderVisual
                  label="Executive 4-in-1 Corporate Gift Set"
                  preset="giftbox"
                  accentHex="#23217c"
                  imageUrl="/images/products/corporate-gift.jpg"
                  imageAlt="Executive Corporate Gift Set"
                  aspectClassName="aspect-square"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. How Personalisation Works */}
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl space-y-12 px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl space-y-3 text-center">
            <p className="text-xs font-bold tracking-[0.22em] text-champagne uppercase">
              Studio Workflow
            </p>
            <h2 className="font-display text-3xl font-bold text-charcoal sm:text-4xl">
              How Personalisation Works
            </h2>
            <LogoSectionDivider className="pt-2" />
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {personalisationSteps.map((item) => (
              <div
                key={item.step}
                className="shadow-card-luxury rounded-3xl border border-linen bg-ivory p-6 transition hover:border-champagne/40"
              >
                <span className="font-display inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-champagne text-sm font-extrabold text-white">
                  {item.step}
                </span>
                <h3 className="font-display mt-4 text-xl font-bold text-charcoal">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-charcoal-soft">{item.description}</p>
              </div>
            ))}
          </div>

          <div className="text-center">
            <Link
              to="/customize"
              className="inline-flex items-center gap-2 rounded-full border border-champagne/30 bg-champagne-light/45 px-7 py-3 text-xs font-bold tracking-widest text-champagne uppercase transition hover:bg-champagne hover:text-white"
            >
              <Sparkles className="h-4 w-4 text-crimson" />
              Open Interactive Photo Studio
            </Link>
          </div>
        </div>
      </section>

      {/* 7. Why Choose Doodle Gift House */}
      <section className="bg-marble-pearl py-16 sm:py-20">
        <div className="mx-auto max-w-7xl space-y-12 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold tracking-[0.22em] text-crimson uppercase">
                The Doodle Promise
              </p>
              <h2 className="font-display mt-1 text-3xl font-bold text-charcoal sm:text-4xl">
                Why Choose Doodle Gift House
              </h2>
            </div>
            <Link
              to="/about"
              className="inline-flex items-center gap-1.5 text-xs font-bold tracking-widest text-champagne uppercase hover:underline"
            >
              Read Our Story
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {WHY_CHOOSE_PILLARS.map((pillar) => {
              const Icon = pillar.icon
              return (
                <div
                  key={pillar.title}
                  className="shadow-card-luxury rounded-3xl border border-linen bg-white p-6"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-champagne-light text-champagne">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="font-display mt-4 text-lg font-bold text-charcoal">{pillar.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-charcoal-soft">{pillar.description}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* 8. Instagram Gallery */}
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl space-y-10 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold tracking-[0.22em] text-champagne uppercase">
                From Our Studio Bench
              </p>
              <h2 className="font-display mt-1 text-3xl font-bold text-charcoal sm:text-4xl">
                @doodlegifthouse Gallery
              </h2>
            </div>
            <a
              href={BUSINESS_INFO.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-xs font-bold tracking-widest text-charcoal uppercase hover:text-champagne"
            >
              <Camera className="h-4 w-4 text-crimson" />
              Follow {BUSINESS_INFO.instagramHandle}
            </a>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {instagramGallery.map((post) => (
              <a
                key={post.id}
                href={BUSINESS_INFO.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group shadow-card-luxury overflow-hidden rounded-3xl border border-linen bg-ivory p-3 transition hover:-translate-y-1 hover:border-champagne/40"
              >
                <div className="overflow-hidden rounded-2xl">
                  <div className="transition-transform duration-500 group-hover:scale-[1.04]">
                    <PlaceholderVisual
                      label={post.caption}
                      accentHex="#23217c"
                      imageUrl={post.imageUrl}
                      imageAlt={post.caption}
                      aspectClassName="aspect-square"
                    />
                  </div>
                </div>
                <p className="mt-3 line-clamp-1 px-1 text-xs font-bold text-charcoal">{post.caption}</p>
                <p className="px-1 text-[11px] font-medium text-champagne">{post.handle}</p>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* 9. Customer Testimonials */}
      <section className="bg-ivory-deep/50 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl space-y-10 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold tracking-[0.22em] text-sage uppercase">
                Client Stories
              </p>
              <h2 className="font-display mt-1 text-3xl font-bold text-charcoal sm:text-4xl">
                Trusted by Gift Buyers &amp; Corporate Teams
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-champagne">
              <Award className="h-4 w-4 text-crimson" />
              Verified Client Highlights
            </span>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {testimonials.map((t) => (
              <blockquote
                key={t.id}
                className="shadow-card-luxury flex flex-col justify-between rounded-3xl border border-linen bg-white p-6"
              >
                <div className="space-y-4">
                  <div className="flex gap-1 text-crimson">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star key={idx} className="h-4 w-4 fill-crimson" />
                    ))}
                  </div>
                  <p className="text-sm leading-relaxed text-charcoal-soft">&ldquo;{t.quote}&rdquo;</p>
                </div>
                <footer className="mt-6 border-t border-linen pt-4">
                  <p className="text-sm font-bold text-charcoal">{t.name}</p>
                  <p className="text-xs text-charcoal-soft">{t.role}</p>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* 10. WhatsApp Enquiry CTA */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="shadow-card-hover rounded-3xl border border-champagne/25 bg-white p-8 text-center sm:p-12">
            <div className="mx-auto mb-4 flex justify-center">
              <BrandLogoMark size="md" surface="light" />
            </div>
            <p className="text-xs font-bold tracking-[0.22em] text-sage uppercase">
              Direct Concierge &bull; {BUSINESS_INFO.whatsappDisplay}
            </p>
            <h2 className="font-display mt-2 text-3xl font-bold text-charcoal sm:text-4xl">
              {getText('whatsapp_cta_title') || 'Need Custom Artwork Advice or Wholesale Carton Rates?'}
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-charcoal-soft sm:text-base">
              {getText('whatsapp_cta_subtitle') ||
                'Chat directly with our studio team on WhatsApp. Share your photo, occasion date, or bulk gift list and receive personal confirmation.'}
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3.5">
              {generalWhatsappUrl ? (
                <a
                  href={generalWhatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-sage px-7 py-3.5 text-xs font-semibold tracking-widest text-white uppercase shadow-sm transition hover:bg-sage-dark"
                >
                  <MessageCircle className="h-4 w-4" />
                  Chat on WhatsApp
                </a>
              ) : null}
              <Link
                to="/contact"
                className="inline-flex items-center rounded-full border border-champagne/30 bg-ivory px-7 py-3.5 text-xs font-semibold tracking-widest text-champagne uppercase transition hover:border-champagne"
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
