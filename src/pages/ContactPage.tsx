import { useState, type FormEvent } from 'react'
import { AlertTriangle, Check, Clock, Copy, ExternalLink, MapPin, MessageCircle, Send } from 'lucide-react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/ui/PageHeader'
import { useSiteContent } from '@/features/siteContent/useSiteContent'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { env } from '@/lib/env'
import { buildWhatsAppChatUrl } from '@/services/whatsapp'

type EnquiryDivision = 'personalised_gift' | 'blank_supplies' | 'corporate_bulk'

export function ContactPage() {
  useDocumentTitle('Contact & Bulk Quotes')
  const { getText } = useSiteContent()
  const whatsappUrl = buildWhatsAppChatUrl(`Hello ${env.brandName}, I have an enquiry.`)

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [division, setDivision] = useState<EnquiryDivision>('personalised_gift')
  const [message, setMessage] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [preparedEnquiry, setPreparedEnquiry] = useState<{
    text: string
    whatsappHref: string | null
  } | null>(null)
  const [copied, setCopied] = useState(false)

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)
    setPreparedEnquiry(null)

    if (name.trim().length < 2) {
      setFormError('Please enter your name or company name (at least 2 characters).')
      return
    }
    if (phone.replace(/[^\d]/g, '').length < 8) {
      setFormError('Please enter a valid 10-digit mobile or WhatsApp number.')
      return
    }
    if (message.trim().length < 10) {
      setFormError('Please share a brief note about products, quantity, or artwork (at least 10 characters).')
      return
    }

    const divisionLabel =
      division === 'corporate_bulk'
        ? 'Corporate Gift Hampers / Bulk Custom'
        : division === 'blank_supplies'
          ? 'Division B — Sublimation Blanks & Machines'
          : 'Division A — Personalised Gift Enquiry'

    const formatted = [
      `Hello ${env.brandName},`,
      `Enquiry Type: ${divisionLabel}`,
      `Name: ${name.trim()}`,
      `Phone / WhatsApp: ${phone.trim()}`,
      email.trim() ? `Email: ${email.trim()}` : '',
      '',
      'Message:',
      message.trim(),
    ]
      .filter(Boolean)
      .join('\n')

    const href = buildWhatsAppChatUrl(formatted)
    setPreparedEnquiry({ text: formatted, whatsappHref: href })
    if (href) {
      window.open(href, '_blank', 'noopener,noreferrer')
    }
  }

  const handleCopy = async () => {
    if (!preparedEnquiry) return
    await navigator.clipboard.writeText(preparedEnquiry.text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-12 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Concierge & Bulk Quotes"
        title="Contact DOODLE GIFT HOUSE"
        description="Reach our gifting stylists for custom keepsake proofs or our B2B desk for wholesale sublimation carton rates."
      />

      <div className="grid gap-6 md:grid-cols-3">
        <div className="rounded-3xl border border-linen bg-white p-7 shadow-2xs">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sage-soft text-sage-dark">
            <MessageCircle className="h-5 w-5" />
          </span>
          <h2 className="font-display mt-4 text-2xl font-semibold text-charcoal">WhatsApp Order Desk</h2>
          <p className="mt-2 text-sm leading-relaxed text-charcoal-soft">
            Fastest response for custom photo mockups, corporate hampers, and wholesale blank stock checks.
          </p>
          {whatsappUrl ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-charcoal px-5 py-2.5 text-xs font-semibold tracking-widest text-ivory uppercase transition hover:bg-sage-dark"
            >
              <MessageCircle className="h-4 w-4 text-champagne-light" />
              Chat on WhatsApp
            </a>
          ) : (
            <div className="mt-5 flex flex-wrap gap-2">
              <a
                href="#concierge-enquiry"
                className="inline-flex items-center gap-2 rounded-full bg-charcoal px-4 py-2 text-xs font-semibold tracking-wider text-ivory uppercase transition hover:bg-champagne-dark"
              >
                Send Enquiry Below
              </a>
              <Link
                to="/cart"
                className="inline-flex items-center rounded-full border border-linen bg-ivory px-4 py-2 text-xs font-semibold text-charcoal transition hover:border-champagne"
              >
                Open Cart
              </Link>
            </div>
          )}
        </div>

        <div className="rounded-3xl border border-linen bg-white p-7 shadow-2xs">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-champagne/20 text-champagne-dark">
            <Clock className="h-5 w-5" />
          </span>
          <h2 className="font-display mt-4 text-2xl font-semibold text-charcoal">Studio Hours</h2>
          <p className="mt-2 text-sm leading-relaxed text-charcoal-soft">{getText('studio_hours')}</p>
        </div>

        <div className="rounded-3xl border border-linen bg-white p-7 shadow-2xs">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-ivory-deep text-charcoal">
            <MapPin className="h-5 w-5" />
          </span>
          <h2 className="font-display mt-4 text-2xl font-semibold text-charcoal">Pan-India Dispatch</h2>
          <p className="mt-2 text-sm leading-relaxed text-charcoal-soft">{getText('dispatch_info')}</p>
        </div>
      </div>

      <section
        id="concierge-enquiry"
        className="grid gap-8 rounded-3xl border border-linen bg-white p-6 shadow-2xs sm:p-10 lg:grid-cols-12"
      >
        <div className="space-y-4 lg:col-span-5">
          <p className="text-xs font-semibold tracking-[0.22em] text-champagne-dark uppercase">
            Direct Studio Brief
          </p>
          <h2 className="font-display text-3xl font-semibold text-charcoal">
            Request a Custom Mockup or Wholesale Quote
          </h2>
          <p className="text-sm leading-relaxed text-charcoal-soft">
            Prepare a structured enquiry with quantities, target delivery dates, or blank machine requirements. Submit
            to open WhatsApp directly or copy your brief for our concierge desk.
          </p>
          <ul className="space-y-2 border-t border-linen pt-4 text-xs text-charcoal-soft">
            <li>&bull; Individual personalised gifts: 1+ unit custom studio proofs</li>
            <li>&bull; Corporate gifting: branded hampers, engraving &amp; multi-address shipping</li>
            <li>&bull; Sublimation businesses: carton pricing on blanks, DTF film &amp; heat presses</li>
          </ul>
        </div>

        <form noValidate onSubmit={handleSubmit} className="space-y-4 text-xs lg:col-span-7">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="contact-name" className="block font-semibold text-charcoal uppercase">
                Your Name / Business *
              </label>
              <input
                id="contact-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name or studio name"
                className="mt-1.5 w-full rounded-xl border border-linen bg-ivory px-4 py-2.5 text-sm text-charcoal focus:border-champagne focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="contact-phone" className="block font-semibold text-charcoal uppercase">
                WhatsApp / Mobile Number *
              </label>
              <input
                id="contact-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit WhatsApp number"
                className="mt-1.5 w-full rounded-xl border border-linen bg-ivory px-4 py-2.5 text-sm text-charcoal focus:border-champagne focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="contact-email" className="block font-semibold text-charcoal uppercase">
                Email (Optional)
              </label>
              <input
                id="contact-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 w-full rounded-xl border border-linen bg-ivory px-4 py-2.5 text-sm text-charcoal focus:border-champagne focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="contact-division" className="block font-semibold text-charcoal uppercase">
                Enquiry Division
              </label>
              <select
                id="contact-division"
                value={division}
                onChange={(e) => setDivision(e.target.value as EnquiryDivision)}
                className="mt-1.5 w-full rounded-xl border border-linen bg-ivory px-4 py-2.5 text-sm text-charcoal focus:border-champagne focus:outline-none"
              >
                <option value="personalised_gift">Division A — Personalised Gift</option>
                <option value="corporate_bulk">Corporate Gift Sets / Bulk Order</option>
                <option value="blank_supplies">Division B — Blanks &amp; Machines</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="contact-message" className="block font-semibold text-charcoal uppercase">
              Product Details &amp; Quantity *
            </label>
            <textarea
              id="contact-message"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell us the product names, estimated quantity, custom text/logo requirements, and target delivery city..."
              className="mt-1.5 w-full rounded-xl border border-linen bg-ivory px-4 py-2.5 text-sm text-charcoal focus:border-champagne focus:outline-none"
            />
          </div>

          {formError ? (
            <div role="alert" className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          ) : null}

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-full bg-charcoal px-7 py-3.5 text-xs font-semibold tracking-widest text-ivory uppercase transition hover:bg-champagne-dark"
          >
            <Send className="h-3.5 w-3.5 text-champagne-light" />
            Prepare Studio Enquiry
          </button>

          {preparedEnquiry ? (
            <div className="space-y-3 rounded-2xl border border-champagne/50 bg-ivory-deep p-4">
              <p className="font-semibold text-charcoal">Formatted Studio Enquiry Brief Ready</p>
              <pre className="max-h-40 overflow-auto rounded-xl border border-linen bg-white p-3 font-mono text-[11px] whitespace-pre-wrap text-charcoal">
                {preparedEnquiry.text}
              </pre>
              <div className="flex flex-wrap gap-2">
                {preparedEnquiry.whatsappHref ? (
                  <a
                    href={preparedEnquiry.whatsappHref}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open in WhatsApp
                  </a>
                ) : null}
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-full border border-linen bg-white px-4 py-2 text-xs font-semibold text-charcoal hover:border-champagne"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-sage-dark" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied Brief' : 'Copy Enquiry Brief'}
                </button>
              </div>
            </div>
          ) : null}
        </form>
      </section>
    </div>
  )
}
