import { useState, type FormEvent } from 'react'
import {
  AlertTriangle,
  Camera,
  Check,
  Clock,
  Copy,
  ExternalLink,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { PhoneVerificationBox, type PhoneVerificationState } from '@/components/ui/PhoneVerificationBox'
import { BUSINESS_INFO } from '@/config/business'
import { useCustomerAuth } from '@/features/auth/useCustomerAuth'
import { useSiteContent } from '@/features/siteContent/useSiteContent'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { validateIndianMobile } from '@/lib/phoneValidation'
import { buildWhatsAppChatUrl } from '@/services/whatsapp'

type EnquiryDivision = 'personalised_gift' | 'blank_supplies' | 'corporate_bulk'

export function ContactPage() {
  useDocumentTitle('Contact & Bulk Quotes')
  const { getText } = useSiteContent()
  const { user, profile } = useCustomerAuth()
  const whatsappUrl = buildWhatsAppChatUrl(`Hello ${BUSINESS_INFO.name}, I have an enquiry.`)

  const [nameInput, setNameInput] = useState<string | null>(null)
  const [phoneInput, setPhoneInput] = useState<string | null>(null)
  const [emailInput, setEmailInput] = useState<string | null>(null)
  const [division, setDivision] = useState<EnquiryDivision>('personalised_gift')
  const [message, setMessage] = useState('')
  const [phoneVerifyState, setPhoneVerifyState] = useState<PhoneVerificationState | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [preparedEnquiry, setPreparedEnquiry] = useState<{
    text: string
    whatsappHref: string
  } | null>(null)
  const [copied, setCopied] = useState(false)

  const name = nameInput ?? profile?.full_name ?? ''
  const phone = phoneInput ?? profile?.phone ?? ''
  const email = emailInput ?? profile?.email ?? user?.email ?? ''

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)
    setPreparedEnquiry(null)

    if (name.trim().length < 2) {
      setFormError('Please enter your name or company name (at least 2 characters).')
      return
    }
    const phoneCheck = validateIndianMobile(phone)
    if (!phoneCheck.valid) {
      setFormError(phoneCheck.error ?? 'Please enter a valid 10-digit WhatsApp mobile number.')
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
          ? 'Division B — Blank Gift Items'
          : 'Division A — Personalised Gift Enquiry'

    const verifyNote =
      phoneVerifyState?.method === 'sms_otp'
        ? 'Mobile Verified via SMS OTP'
        : phoneVerifyState?.verified && phoneVerifyState.challengeCode
          ? `WhatsApp Verification Ref: ${phoneVerifyState.challengeCode}`
          : 'Unverified (Number Format Validated)'

    const formatted = [
      `DOODLE GIFT HOUSE – STUDIO ENQUIRY`,
      `Enquiry Type: ${divisionLabel}`,
      `Name: ${name.trim()}`,
      `Phone / WhatsApp: +91 ${phoneCheck.normalized}`,
      `Verification Status: ${verifyNote}`,
      email.trim() ? `Email: ${email.trim()}` : '',
      '',
      'Message:',
      message.trim(),
    ]
      .filter(Boolean)
      .join('\n')

    const href = buildWhatsAppChatUrl(formatted)
    setPreparedEnquiry({ text: formatted, whatsappHref: href })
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
        eyebrow={`${BUSINESS_INFO.name} • ${BUSINESS_INFO.tagline}`}
        title={`Contact ${BUSINESS_INFO.displayName}`}
        description="Reach our gifting stylists for custom keepsake proofs, wholesale sublimation carton pricing, or studio visits in Coimbatore."
      />

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col justify-between rounded-3xl border border-linen bg-white p-7 shadow-2xs">
          <div>
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sage-soft text-sage-dark">
              <MessageCircle className="h-5 w-5" />
            </span>
            <h2 className="font-display mt-4 text-2xl font-semibold text-charcoal">WhatsApp &amp; Phone</h2>
            <p className="mt-2 text-sm leading-relaxed text-charcoal-soft">
              Chat or call us for custom proofs, personal gift help, and bulk stock quotes.
            </p>
            <a
              href={BUSINESS_INFO.phoneHref}
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-charcoal hover:text-champagne-dark"
            >
              <Phone className="h-4 w-4 text-champagne-dark" />
              {BUSINESS_INFO.whatsappDisplay}
            </a>
          </div>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-emerald-700 px-5 py-2.5 text-xs font-semibold tracking-widest text-white uppercase transition hover:bg-emerald-800"
          >
            <MessageCircle className="h-4 w-4" />
            Chat on WhatsApp
          </a>
        </div>

        <div className="flex flex-col justify-between rounded-3xl border border-linen bg-white p-7 shadow-2xs">
          <div>
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-champagne/20 text-champagne-dark">
              <Camera className="h-5 w-5" />
            </span>
            <h2 className="font-display mt-4 text-2xl font-semibold text-charcoal">Instagram Studio</h2>
            <p className="mt-2 text-sm leading-relaxed text-charcoal-soft">
              Browse daily gift reels, finished mugs &amp; hampers, or message our studio team directly on Instagram.
            </p>
          </div>
          <a
            href={BUSINESS_INFO.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex w-fit items-center gap-2 rounded-full border border-linen bg-ivory px-5 py-2.5 text-xs font-semibold tracking-wider text-charcoal uppercase transition hover:border-champagne"
          >
            <Camera className="h-4 w-4 text-champagne-dark" />
            {BUSINESS_INFO.instagramHandle}
          </a>
        </div>

        <div className="flex flex-col justify-between rounded-3xl border border-linen bg-white p-7 shadow-2xs">
          <div>
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-ivory-deep text-charcoal">
              <MapPin className="h-5 w-5" />
            </span>
            <h2 className="font-display mt-4 text-2xl font-semibold text-charcoal">Studio Address</h2>
            <address className="mt-2 text-sm leading-relaxed text-charcoal-soft not-italic">
              <strong className="block font-semibold text-charcoal">{BUSINESS_INFO.name}</strong>
              {BUSINESS_INFO.addressLines.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </address>
          </div>
          <a
            href={BUSINESS_INFO.mapsDirectionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-charcoal px-5 py-2.5 text-xs font-semibold tracking-wider text-ivory uppercase transition hover:bg-champagne-dark"
          >
            Get Directions
            <ExternalLink className="h-3.5 w-3.5 text-champagne-light" />
          </a>
        </div>

        <div className="rounded-3xl border border-linen bg-white p-7 shadow-2xs">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-champagne/20 text-champagne-dark">
            <Clock className="h-5 w-5" />
          </span>
          <h2 className="font-display mt-4 text-2xl font-semibold text-charcoal">Studio Hours &amp; Dispatch</h2>
          <p className="mt-2 text-sm leading-relaxed text-charcoal-soft">{getText('studio_hours')}</p>
          <p className="mt-3 border-t border-linen pt-3 text-xs leading-relaxed text-charcoal-soft">
            {getText('dispatch_info')}
          </p>
        </div>
      </div>

      <section
        id="concierge-enquiry"
        className="grid gap-8 rounded-3xl border border-linen bg-white p-6 shadow-2xs sm:p-10 lg:grid-cols-12"
      >
        <div className="min-w-0 space-y-4 lg:col-span-5">
          <p className="text-xs font-semibold tracking-[0.22em] text-champagne-dark uppercase">
            Direct Studio Brief
          </p>
          <h2 className="font-display text-3xl font-semibold text-charcoal">
            Request a Custom Mockup or Wholesale Quote
          </h2>
          <p className="text-sm leading-relaxed text-charcoal-soft">
            Prepare a structured enquiry with quantities, target delivery dates, or blank gift item requirements. Review
            your formatted brief, copy it, or open it directly in WhatsApp to send to{' '}
            <strong className="text-charcoal">{BUSINESS_INFO.whatsappDisplay}</strong>.
          </p>
          <ul className="space-y-2 border-t border-linen pt-4 text-xs text-charcoal-soft">
            <li>&bull; Individual personalised gifts: 1+ unit custom studio proofs</li>
            <li>&bull; Corporate gifting: branded hampers, engraving &amp; multi-address shipping</li>
            <li>&bull; Bulk blank gifts: wholesale packs of mugs, sippers, cushions, frames &amp; tees</li>
          </ul>
        </div>

        <form noValidate onSubmit={handleSubmit} className="min-w-0 space-y-4 text-xs lg:col-span-7">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="contact-name" className="block font-semibold text-charcoal uppercase">
                Your Name / Business *
              </label>
              <input
                id="contact-name"
                type="text"
                value={name}
                onChange={(e) => setNameInput(e.target.value)}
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
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="10-digit WhatsApp number"
                className="mt-1.5 w-full rounded-xl border border-linen bg-ivory px-4 py-2.5 text-sm text-charcoal focus:border-champagne focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <PhoneVerificationBox phone={phone} onVerificationChange={setPhoneVerifyState} />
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
                onChange={(e) => setEmailInput(e.target.value)}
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
                <option value="blank_supplies">Division B — Blank Gift Items</option>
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
              <p className="font-semibold text-charcoal">
                Formatted Enquiry Ready — Review and send manually in WhatsApp
              </p>
              <pre className="max-h-40 overflow-auto rounded-xl border border-linen bg-white p-3 font-mono text-[11px] whitespace-pre-wrap text-charcoal">
                {preparedEnquiry.text}
              </pre>
              <div className="flex flex-wrap gap-2">
                <a
                  href={preparedEnquiry.whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open in WhatsApp ({BUSINESS_INFO.whatsappDisplay})
                </a>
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
