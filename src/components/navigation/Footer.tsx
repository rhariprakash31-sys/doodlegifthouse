import { Camera, ExternalLink, MapPin, MessageCircle, Phone } from 'lucide-react'
import { Link } from 'react-router'
import { BrandLogoMark } from '@/components/ui/BrandMotifs'
import { BUSINESS_INFO } from '@/config/business'
import { env } from '@/lib/env'
import { buildWhatsAppChatUrl } from '@/services/whatsapp'

const currentYear = new Date().getFullYear()

export function Footer() {
  const whatsappUrl = buildWhatsAppChatUrl(`Hello ${BUSINESS_INFO.name}, I have an enquiry.`)

  return (
    <footer className="border-t border-linen bg-champagne-dark text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <BrandLogoMark size="sm" surface="dark" />
            <div>
              <span className="font-display block text-lg leading-tight font-bold tracking-wider uppercase">
                {env.brandName}
              </span>
              <span className="text-[10px] font-bold tracking-[0.18em] text-champagne-light uppercase">
                Premium Gift Manufacturer
              </span>
            </div>
          </div>
          <p className="text-sm leading-relaxed text-white/75">
            {BUSINESS_INFO.tagline} Customised keepsakes for celebrations and bulk blank gift items for corporate teams and print studios.
          </p>
          <div className="flex items-start gap-2 text-xs leading-relaxed text-white/75">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-crimson" />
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
          <h3 className="font-display text-lg font-bold text-champagne-light">Collections</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-white/80">
            <li>
              <Link to="/shop" className="transition hover:text-white">
                Shop All Products
              </Link>
            </li>
            <li>
              <Link to="/personalised-gifts" className="transition hover:text-white">
                Personalised Gifts
              </Link>
            </li>
            <li>
              <Link to="/blank-products" className="transition hover:text-white">
                Blank Gift Collection
              </Link>
            </li>
            <li>
              <Link
                to="/shop?category=Corporate+gift+sets&segment=finished"
                className="transition hover:text-white"
              >
                Corporate Gift Sets
              </Link>
            </li>
            <li>
              <Link to="/customize" className="transition hover:text-white">
                Photo Studio Customiser
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-display text-lg font-bold text-champagne-light">Brand &amp; Care</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-white/80">
            <li>
              <Link to="/about" className="transition hover:text-white">
                About Doodle Gift House
              </Link>
            </li>
            <li>
              <Link to="/contact" className="transition hover:text-white">
                Contact &amp; Bulk Quotes
              </Link>
            </li>
            <li>
              <Link to="/cart" className="transition hover:text-white">
                WhatsApp Order Cart
              </Link>
            </li>
            <li>
              <Link to="/account" className="transition hover:text-white">
                Customer Account
              </Link>
            </li>
            <li>
              <a
                href={BUSINESS_INFO.phoneHref}
                className="inline-flex items-center gap-2 transition hover:text-white"
              >
                <Phone className="h-3.5 w-3.5 text-champagne-light" />
                {BUSINESS_INFO.whatsappDisplay}
              </a>
            </li>
          </ul>
        </div>

        <div className="space-y-4">
          <h3 className="font-display text-lg font-bold text-champagne-light">Connect With Us</h3>
          <p className="text-sm text-white/75">
            Direct human support for digital mockup approval, gift packaging, and wholesale carton orders.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-crimson px-5 py-2.5 text-xs font-semibold tracking-wider text-white uppercase transition hover:bg-crimson/90"
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp Desk
            </a>
            <a
              href={BUSINESS_INFO.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-white/25 px-4 py-2.5 text-xs font-semibold tracking-wider text-champagne-light uppercase transition hover:border-white hover:bg-white/10"
            >
              <Camera className="h-4 w-4" />
              {BUSINESS_INFO.instagramHandle}
            </a>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 px-4 py-5 text-center text-xs text-white/60">
        &copy; {currentYear} {BUSINESS_INFO.name}. {BUSINESS_INFO.tagline}
      </div>
    </footer>
  )
}
