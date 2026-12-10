import { MessageCircle, Sparkles } from 'lucide-react'
import { Link } from 'react-router'
import { env } from '@/lib/env'
import { buildWhatsAppChatUrl } from '@/services/whatsapp'

const currentYear = new Date().getFullYear()

export function Footer() {
  const whatsappUrl = buildWhatsAppChatUrl(`Hello ${env.brandName}, I have an enquiry.`)

  return (
    <footer className="border-t border-linen bg-charcoal text-ivory">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div className="space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-champagne/50 text-champagne">
              <Sparkles className="h-4 w-4" />
            </span>
            <span className="font-display text-lg font-bold tracking-wider uppercase">{env.brandName}</span>
          </div>
          <p className="text-sm leading-relaxed text-ivory/75">
            Thoughtfully Gifted. Beautifully Remembered. Crafted 3D personalised keepsakes for individuals
            and studio-grade sublimation blanks for print businesses.
          </p>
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
          </ul>
        </div>

        <div className="space-y-4">
          <h3 className="font-display text-lg font-semibold text-champagne-light">WhatsApp Concierge</h3>
          <p className="text-sm text-ivory/75">
            Direct human support for 3D mockup verification, gift wrapping, and wholesale cartons.
          </p>
          {whatsappUrl ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-champagne px-5 py-2.5 text-xs font-semibold tracking-wider text-charcoal uppercase transition hover:bg-champagne-light"
            >
              <MessageCircle className="h-4 w-4" />
              Message on WhatsApp
            </a>
          ) : (
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 rounded-full border border-champagne/50 px-5 py-2.5 text-xs font-semibold tracking-wider text-champagne-light uppercase transition hover:bg-champagne hover:text-charcoal"
            >
              <MessageCircle className="h-4 w-4" />
              Contact Concierge
            </Link>
          )}
        </div>
      </div>

      <div className="border-t border-white/10 px-4 py-5 text-center text-xs text-ivory/60">
        &copy; {currentYear} {env.brandName}. Thoughtfully Gifted. Beautifully Remembered.
      </div>
    </footer>
  )
}
