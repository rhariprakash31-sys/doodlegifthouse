import { Camera, ExternalLink, Mail, MapPin, MessageCircle, Phone, Sparkles } from 'lucide-react'
import { Link } from 'react-router'
import { BUSINESS_INFO } from '@/config/business'
import { env } from '@/lib/env'
import { buildWhatsAppChatUrl } from '@/services/whatsapp'

const currentYear = new Date().getFullYear()

export function Footer() {
  const whatsappUrl = buildWhatsAppChatUrl(`Hello ${BUSINESS_INFO.name}, I have an enquiry.`)

  return (
    <footer className="border-t border-linen bg-charcoal text-ivory">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div className="space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-champagne/50 text-champagne">
              <Sparkles className="h-4 w-4" />
            </span>
            <span className="font-display text-lg font-bold tracking-wider uppercase">{env.brandName}</span>
          </div>
          <p className="text-sm leading-relaxed text-ivory/75">
            {BUSINESS_INFO.tagline} Crafted 3D personalised keepsakes for individuals and studio-grade
            sublimation blanks for print businesses.
          </p>
          <div className="flex items-start gap-2 text-xs leading-relaxed text-ivory/75">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-champagne" />
            <address className="not-italic">
              {BUSINESS_INFO.addressLines.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
              <a
                href={BUSINESS_INFO.mapsDirectionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1.5 inline-flex items-center gap-1 font-semibold text-champagne-light hover:underline"
              >
                Google Maps Directions
                <ExternalLink className="h-3 w-3" />
              </a>
            </address>
          </div>
        </div>

        <div>
          <h3 className="font-display text-lg font-semibold text-champagne-light">Collections</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-ivory/75">
            <li>
              <Link to="/shop" className="transition hover:text-champagne-light">
                Shop All Products
              </Link>
            </li>
            <li>
              <Link to="/personalised-gifts" className="transition hover:text-champagne-light">
                Personalised Gifts (B2C)
              </Link>
            </li>
            <li>
              <Link to="/blank-products" className="transition hover:text-champagne-light">
                Blank Sublimation Supplies (B2B)
              </Link>
            </li>
            <li>
              <Link
                to="/shop?category=Corporate+gift+sets&segment=finished"
                className="transition hover:text-champagne-light"
              >
                Corporate Gift Hampers
              </Link>
            </li>
            <li>
              <Link to="/customize" className="transition hover:text-champagne-light">
                3D Photo Customiser
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-display text-lg font-semibold text-champagne-light">Customer Care</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-ivory/75">
            <li>
              <Link to="/contact" className="transition hover:text-champagne-light">
                Contact &amp; Bulk Quotes
              </Link>
            </li>
            <li>
              <Link to="/cart" className="transition hover:text-champagne-light">
                WhatsApp Order Cart
              </Link>
            </li>
            <li>
              <Link to="/admin" className="transition hover:text-champagne-light">
                Admin Workspace
              </Link>
            </li>
            <li>
              <a
                href={BUSINESS_INFO.phoneHref}
                className="inline-flex items-center gap-2 transition hover:text-champagne-light"
              >
                <Phone className="h-3.5 w-3.5 text-champagne" />
                {BUSINESS_INFO.whatsappDisplay}
              </a>
            </li>
            <li>
              <a
                href={BUSINESS_INFO.emailHref}
                className="inline-flex items-center gap-2 transition hover:text-champagne-light"
              >
                <Mail className="h-3.5 w-3.5 text-champagne" />
                {BUSINESS_INFO.email}
              </a>
            </li>
          </ul>
        </div>

        <div className="space-y-4">
          <h3 className="font-display text-lg font-semibold text-champagne-light">Connect With Us</h3>
          <p className="text-sm text-ivory/75">
            Direct human support for 3D mockup verification, gift wrapping, and wholesale cartons.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-champagne px-5 py-2.5 text-xs font-semibold tracking-wider text-charcoal uppercase transition hover:bg-champagne-light"
            >
              <MessageCircle className="h-4 w-4" />
              Message on WhatsApp
            </a>
            <a
              href={BUSINESS_INFO.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-champagne/40 px-4 py-2.5 text-xs font-semibold tracking-wider text-champagne-light uppercase transition hover:border-champagne hover:bg-white/5"
            >
              <Camera className="h-4 w-4" />
              {BUSINESS_INFO.instagramHandle}
            </a>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 px-4 py-5 text-center text-xs text-ivory/60">
        &copy; {currentYear} {BUSINESS_INFO.name}. {BUSINESS_INFO.tagline}
      </div>
    </footer>
  )
}
