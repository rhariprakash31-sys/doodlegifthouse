import { motion } from 'framer-motion'
import { Award, CheckCircle2, Layers, Lock, MapPin, MessageCircle, ShieldCheck, Sparkles } from 'lucide-react'
import { Link } from 'react-router'
import { BrandLogoMark, LogoSectionDivider } from '@/components/ui/BrandMotifs'
import { PageHeader } from '@/components/ui/PageHeader'
import { BUSINESS_INFO } from '@/config/business'
import { useCatalog } from '@/features/catalog/useCatalog'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { buildWhatsAppChatUrl } from '@/services/whatsapp'

const brandValues = [
  {
    icon: Award,
    title: 'Precision Craftsmanship',
    description:
      'Every personalised mug, engraved metal pen, crystal keepsake, and executive hamper undergoes manual alignment and quality inspection before dispatch.',
  },
  {
    icon: Layers,
    title: 'Dual Studio Divisions',
    description:
      'Serving both individual celebration gifts (Division A) and wholesale print houses or corporate teams sourcing certified blanks (Division B).',
  },
  {
    icon: Lock,
    title: '100% Private Photo Studio',
    description:
      'Your cherished photographs stay privately inside your browser session while creating 300-DPI-ready print layouts — never exposed publicly online.',
  },
  {
    icon: ShieldCheck,
    title: 'Human Artwork Verification',
    description:
      'Rather than impersonal auto-prints, our Coimbatore studio team reviews your crop, text alignment, and branding directly with you on WhatsApp.',
  },
] as const

export function AboutPage() {
  useDocumentTitle(
    'About Doodle Gift House',
    'Discover the story, gifting studio heritage, dual divisions, and craftsmanship behind DOODLE GIFT HOUSE in Coimbatore.',
  )
  const { divisionAProducts, divisionBProducts, products } = useCatalog()
  const whatsappUrl = buildWhatsAppChatUrl(
    `Hello ${BUSINESS_INFO.name}, I would like to learn more about custom or corporate gifting.`,
  )

  return (
    <div className="divide-y divide-linen/70">
      <section className="bg-marble-pearl py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="space-y-6 lg:col-span-7"
            >
              <PageHeader
                eyebrow={`${BUSINESS_INFO.name} • EST. COIMBATORE`}
                title="Thoughtfully Gifted. Beautifully Remembered."
                description="Built around bespoke presentation, lasting materials, and personal human service — Doodle Gift House bridges bespoke individual keepsakes with dependable corporate and wholesale manufacturing."
              />

              <div className="flex flex-wrap gap-3">
                <Link
                  to="/shop"
                  className="inline-flex items-center rounded-full bg-champagne px-7 py-3 text-xs font-semibold tracking-widest text-white uppercase shadow-sm transition hover:bg-champagne-dark"
                >
                  Explore {products.length} Creations
                </Link>
                <Link
                  to="/customize"
                  className="inline-flex items-center gap-2 rounded-full border border-linen bg-white px-6 py-3 text-xs font-semibold tracking-widest text-charcoal uppercase transition hover:border-champagne hover:text-champagne"
                >
                  <Sparkles className="h-4 w-4 text-crimson" />
                  Launch Photo Studio
                </Link>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, delay: 0.08 }}
              className="lg:col-span-5"
            >
              <div className="shadow-card-luxury rounded-3xl border border-linen bg-white p-8 text-center">
                <div className="mx-auto flex justify-center">
                  <BrandLogoMark size="lg" surface="light" />
                </div>
                <p className="mt-4 text-xs font-bold tracking-[0.22em] text-crimson uppercase">
                  Premium Gift Manufacturer
                </p>
                <h2 className="font-display mt-2 text-2xl font-bold text-charcoal">
                  Rooted in Detail &amp; Ribbon-Ready Presentation
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-charcoal-soft">
                  Our circular crest combines royal indigo typography with a crimson gift bow — reflecting our promise that every box leaving our studio carries intention, clarity, and warmth.
                </p>

                <div className="mt-6 grid grid-cols-3 gap-3 border-t border-linen pt-5 text-center">
                  <div>
                    <p className="font-display text-2xl font-bold text-champagne">
                      {divisionAProducts.length}
                    </p>
                    <p className="text-[11px] font-medium text-charcoal-soft">Personalised Gifts</p>
                  </div>
                  <div>
                    <p className="font-display text-2xl font-bold text-sage">{divisionBProducts.length}</p>
                    <p className="text-[11px] font-medium text-charcoal-soft">Blank Items</p>
                  </div>
                  <div>
                    <p className="font-display text-2xl font-bold text-charcoal">Pan-India</p>
                    <p className="text-[11px] font-medium text-charcoal-soft">Dispatch</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl space-y-12 px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl space-y-3 text-center">
            <p className="text-xs font-semibold tracking-[0.22em] text-champagne uppercase">
              Our Standards
            </p>
            <h2 className="font-display text-3xl font-bold text-charcoal sm:text-4xl">
              Crafted Around Trust &amp; Clarity
            </h2>
            <LogoSectionDivider className="pt-2" />
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {brandValues.map((pillar) => {
              const Icon = pillar.icon
              return (
                <div
                  key={pillar.title}
                  className="shadow-card-luxury rounded-3xl border border-linen bg-white p-6 transition hover:border-champagne/40"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-champagne-light text-champagne">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="font-display mt-4 text-xl font-bold text-charcoal">{pillar.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-charcoal-soft">{pillar.description}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      <section className="bg-ivory-deep/60 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-8 rounded-3xl border border-champagne/25 bg-champagne-dark p-8 text-white sm:p-12 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-semibold tracking-wider text-champagne-light uppercase">
                <MapPin className="h-3.5 w-3.5" />
                Coimbatore Studio &amp; Manufacturing
              </span>
              <h2 className="font-display text-3xl font-bold sm:text-4xl">
                Direct Quote &amp; Proofing Desk
              </h2>
              <p className="text-sm leading-relaxed text-white/80 sm:text-base">
                Visit our workshop or message our WhatsApp desk for custom mockups, festival hamper planning, employee welcome kits, and wholesale blank cartons.
              </p>
              <ul className="space-y-2 text-sm text-white/90">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-champagne-light" />
                  {BUSINESS_INFO.addressLines.join(', ')}
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-champagne-light" />
                  Studio Phone &amp; WhatsApp: {BUSINESS_INFO.whatsappDisplay}
                </li>
              </ul>
            </div>

            <div className="flex flex-wrap gap-3 lg:col-span-5 lg:justify-end">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-crimson px-6 py-3.5 text-xs font-semibold tracking-widest text-white uppercase shadow-md transition hover:bg-crimson/90"
              >
                <MessageCircle className="h-4 w-4" />
                Chat on WhatsApp
              </a>
              <Link
                to="/contact"
                className="inline-flex items-center rounded-full border border-white/30 px-6 py-3.5 text-xs font-semibold tracking-widest text-white uppercase transition hover:bg-white/10"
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
