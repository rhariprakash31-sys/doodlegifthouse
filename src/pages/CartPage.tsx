import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  MessageCircle,
  Pencil,
  Trash2,
} from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { PhoneVerificationBox, type PhoneVerificationState } from '@/components/ui/PhoneVerificationBox'
import { PlaceholderVisual } from '@/components/ui/PlaceholderVisual'
import { BUSINESS_INFO } from '@/config/business'
import { useCustomerAuth } from '@/features/auth/useCustomerAuth'
import { useCart } from '@/features/cart/useCart'
import { WhatsAppOrderNotice } from '@/features/orders/WhatsAppOrderNotice'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { validateIndianMobile } from '@/lib/phoneValidation'
import { loadPrivateDesignAssets } from '@/lib/privateDesignStore'
import { isSupabaseConfigured } from '@/lib/supabase'
import { submitValidatedOrderToSupabase, type ValidatedOrderResult } from '@/services/supabaseOrders'
import {
  buildWhatsAppOrderSummaryText,
  buildWhatsAppOrderUrl,
  type OrderingMethod,
} from '@/services/whatsapp'

interface PreparedOrderDraft {
  orderNumber: string
  persistedToSupabase: boolean
  whatsappUrl: string | null
  messageText: string
  serverResult?: ValidatedOrderResult
}

export function CartPage() {
  useDocumentTitle('Shopping Cart & Checkout')
  const {
    items,
    subtotalInr,
    shippingInr,
    totalInr,
    hasQuoteItems,
    updateQuantity,
    updateVariant,
    removeItem,
    clearCart,
  } = useCart()

  const inferredMethod = useMemo<OrderingMethod>(() => {
    const hasFinished = items.some((i) => i.product.division === 'finished')
    const hasBlank = items.some((i) => i.product.division === 'blank')
    if (hasFinished && hasBlank) return 'mixed'
    if (hasBlank) return 'blank_products'
    return 'finished_gifts'
  }, [items])

  const [orderingMethodOverride, setOrderingMethodOverride] = useState<OrderingMethod | null>(null)
  const orderingMethod = orderingMethodOverride ?? inferredMethod

  const [customerNameInput, setCustomerNameInput] = useState<string | null>(null)
  const [customerPhoneInput, setCustomerPhoneInput] = useState<string | null>(null)
  const [customerEmailInput, setCustomerEmailInput] = useState<string | null>(null)
  const [addressInput, setAddressInput] = useState<string | null>(null)
  const [cityInput, setCityInput] = useState<string | null>(null)
  const [stateInput, setStateInput] = useState<string | null>(null)
  const [pincodeInput, setPincodeInput] = useState<string | null>(null)
  const [customerNote, setCustomerNote] = useState('')
  const [phoneVerifyState, setPhoneVerifyState] = useState<PhoneVerificationState | null>(null)
  const { user, profile } = useCustomerAuth()

  const customerName = customerNameInput ?? profile?.full_name ?? ''
  const customerPhone = customerPhoneInput ?? profile?.phone ?? ''
  const customerEmail = customerEmailInput ?? profile?.email ?? user?.email ?? ''
  const address = addressInput ?? profile?.default_shipping_address?.address ?? ''
  const city = cityInput ?? profile?.default_shipping_address?.city ?? ''
  const stateName = stateInput ?? profile?.default_shipping_address?.state ?? ''
  const pincode = pincodeInput ?? profile?.default_shipping_address?.pincode ?? ''

  const [submitting, setSubmitting] = useState(false)
  const [orderError, setOrderError] = useState<string | null>(null)
  const [preparedDraft, setPreparedDraft] = useState<PreparedOrderDraft | null>(null)
  const [copiedMessage, setCopiedMessage] = useState(false)

  const handleDownloadSavedPrint = async (privateKey: string, slug: string) => {
    const assets = await loadPrivateDesignAssets(privateKey)
    if (!assets?.printPngDataUrl) {
      setOrderError('Saved print PNG was not found in this browser session. Open Edit Design to regenerate it.')
      return
    }
    const link = document.createElement('a')
    link.href = assets.printPngDataUrl
    link.download = `${slug}-print-ready.png`
    link.click()
  }

  const handlePrepareOrder = async (e: FormEvent) => {
    e.preventDefault()
    if (submitting) return
    setOrderError(null)
    setPreparedDraft(null)

    if (items.length === 0) {
      setOrderError('Your cart is empty.')
      return
    }
    if (customerName.trim().length < 2) {
      setOrderError('Please enter your full name (at least 2 characters).')
      return
    }
    const phoneCheck = validateIndianMobile(customerPhone)
    if (!phoneCheck.valid) {
      setOrderError(phoneCheck.error ?? 'Please enter a valid 10-digit mobile / WhatsApp number.')
      return
    }
    if (customerEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
      setOrderError('Please provide a valid email address.')
      return
    }
    if (address.trim().length < 5 || city.trim().length < 2 || stateName.trim().length < 2 || pincode.trim().length < 4) {
      setOrderError('Please provide complete delivery details (address, city, state, and PIN code).')
      return
    }

    const verifyTag =
      phoneVerifyState?.method === 'sms_otp'
        ? '[Phone Verified via SMS OTP]'
        : phoneVerifyState?.verified && phoneVerifyState.challengeCode
          ? `[WhatsApp Verification Ref: ${phoneVerifyState.challengeCode}]`
          : ''

    const combinedNote = [verifyTag, customerNote.trim()].filter(Boolean).join(' ')

    const shippingAddress = {
      address: address.trim(),
      city: city.trim(),
      state: stateName.trim(),
      pincode: pincode.trim(),
    }

    if (!isSupabaseConfigured) {
      const localOrderNo = `DGH-DRAFT-${Date.now().toString().slice(-6)}`
      const ctx = {
        orderNumber: localOrderNo,
        orderingMethod,
        customerName: customerName.trim(),
        customerPhone: `+91 ${phoneCheck.normalized}`,
        customerEmail: customerEmail.trim() || undefined,
        shippingAddress,
        customerNote: combinedNote || undefined,
        subtotalInr,
        shippingInr,
        totalInr,
        hasQuoteItems,
      }
      const messageText = buildWhatsAppOrderSummaryText(items, ctx)
      const whatsappUrl = buildWhatsAppOrderUrl(items, ctx)
      setPreparedDraft({
        orderNumber: localOrderNo,
        persistedToSupabase: false,
        whatsappUrl,
        messageText,
      })
      if (whatsappUrl) {
        window.open(whatsappUrl, '_blank', 'noopener,noreferrer')
      }
      return
    }

    setSubmitting(true)
    const res = await submitValidatedOrderToSupabase({
      customerName: customerName.trim(),
      customerPhone: phoneCheck.normalized,
      customerEmail: customerEmail.trim() || undefined,
      customerNote: combinedNote || undefined,
      shippingAddress,
      orderingMethod,
      configuredShippingInr: shippingInr,
      items,
    })
    setSubmitting(false)

    if (res.error || !res.data) {
      setOrderError(res.error ?? 'Server validation failed. Please review your cart items.')
      return
    }

    const ctx = {
      orderNumber: res.data.order_number,
      orderingMethod: res.data.ordering_method,
      customerName: customerName.trim(),
      customerPhone: `+91 ${phoneCheck.normalized}`,
      customerEmail: customerEmail.trim() || undefined,
      shippingAddress,
      customerNote: combinedNote || undefined,
      subtotalInr: res.data.subtotal_inr,
      shippingInr: res.data.shipping_inr,
      totalInr: res.data.total_inr,
      hasQuoteItems: res.data.has_quote_items,
    }
    const messageText = buildWhatsAppOrderSummaryText(items, ctx)
    const whatsappUrl = buildWhatsAppOrderUrl(items, ctx)

    setPreparedDraft({
      orderNumber: res.data.order_number,
      persistedToSupabase: true,
      whatsappUrl,
      messageText,
      serverResult: res.data,
    })

    if (whatsappUrl) {
      window.open(whatsappUrl, '_blank', 'noopener,noreferrer')
    }
  }

  const handleCopyMessage = async () => {
    if (!preparedDraft) return
    await navigator.clipboard.writeText(preparedDraft.messageText)
    setCopiedMessage(true)
    setTimeout(() => setCopiedMessage(false), 1800)
  }

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-12 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Cart & WhatsApp Order Desk"
        title="Shopping Cart & Checkout"
        description="Manage quantities and product variations, review customisation previews, enter delivery details, and send your validated order via WhatsApp."
      />

      {items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-linen bg-white/80 p-12 text-center">
          <p className="font-display text-2xl font-semibold text-charcoal">Your cart is currently empty</p>
          <p className="mt-2 text-sm text-charcoal-soft">
            Explore our Division A personalised gifts or Division B wholesale blank gift items to get started.
          </p>
          <Link
            to="/shop"
            className="mt-6 inline-flex rounded-full bg-charcoal px-7 py-3 text-xs font-semibold tracking-widest text-ivory uppercase transition hover:bg-champagne-dark"
          >
            Browse Products
          </Link>
        </div>
      ) : (
        <div className="grid min-w-0 gap-8 lg:grid-cols-12">
          {/* LEFT: CART ITEMS & ORDERING METHOD */}
          <div className="min-w-0 space-y-6 lg:col-span-7">
            <div className="rounded-3xl border border-linen bg-white p-5">
              <p className="text-xs font-semibold tracking-wider text-charcoal uppercase">
                Ordering Method
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {(
                  [
                    { id: 'finished_gifts', label: 'Finished Personalised Gifts' },
                    { id: 'blank_products', label: 'Blank Products' },
                    { id: 'wholesale_enquiry', label: 'Wholesale Enquiry (B2B)' },
                    { id: 'mixed', label: 'Mixed (Gifts + Blanks)' },
                  ] as const
                ).map((mode) => {
                  const active = orderingMethod === mode.id
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setOrderingMethodOverride(mode.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full border-2 px-4 py-2 text-xs font-semibold transition ${
                        active
                          ? 'border-charcoal bg-charcoal text-ivory shadow-xs'
                          : 'border-linen bg-ivory text-charcoal-soft hover:border-champagne'
                      }`}
                    >
                      {active ? <Check className="h-3.5 w-3.5 text-champagne" /> : null}
                      {mode.label}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="space-y-4">
              {items.map((item) => {
                const design = item.customDesign

                return (
                  <div
                    key={`${item.product.id}-${item.variantId ?? 'default'}-${design?.designId ?? 'plain'}`}
                    className="flex flex-col gap-4 rounded-3xl border border-linen bg-white p-4 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="flex min-w-0 items-start gap-4">
                      <div className="h-24 w-24 shrink-0 self-start overflow-hidden rounded-2xl border border-linen bg-ivory">
                        {design?.previewThumbnailUrl ? (
                          <img
                            src={design.previewThumbnailUrl}
                            alt={`Custom design preview for ${item.product.name}`}
                            className="aspect-square h-full w-full object-cover"
                          />
                        ) : (
                          <PlaceholderVisual
                            label={item.product.sku}
                            preset={item.product.modelPreset}
                            accentHex={item.product.accentHex}
                            imageUrl={item.product.images[0]?.imageUrl}
                            imageAlt={item.product.name}
                            aspectClassName="aspect-square"
                            compact
                          />
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold tracking-wider uppercase">
                          <span className={item.product.division === 'blank' ? 'text-sage-dark' : 'text-champagne-dark'}>
                            {item.product.division === 'blank' ? 'Division B • Blank' : 'Division A • Personalised'}
                          </span>
                          <span className="text-charcoal-soft/75">&bull; {item.product.productType}</span>
                        </div>

                        <Link
                          to={`/product/${item.product.slug}`}
                          className="font-display block text-xl font-semibold text-charcoal hover:text-champagne-dark"
                        >
                          {item.product.name}
                        </Link>

                        {item.product.variants.length > 1 ? (
                          <div className="pt-0.5">
                            <select
                              aria-label={`Select variation for ${item.product.name}`}
                              value={item.variantId ?? item.product.variants[0]?.id}
                              onChange={(e) => {
                                const nextV = item.product.variants.find((v) => v.id === e.target.value)
                                if (nextV) {
                                  updateVariant(
                                    item.product.id,
                                    item.variantId,
                                    nextV.id,
                                    nextV.title,
                                    design?.designId,
                                  )
                                }
                              }}
                              className="rounded-full border border-linen bg-ivory px-3 py-1 text-xs font-medium text-charcoal focus:border-champagne focus:outline-none"
                            >
                              {item.product.variants.map((v) => (
                                <option key={v.id} value={v.id} disabled={!v.available}>
                                  {v.title} {!v.available ? '(Out of Stock)' : ''}
                                </option>
                              ))}
                            </select>
                          </div>
                        ) : item.variantTitle ? (
                          <p className="text-xs font-medium text-charcoal">Variant: {item.variantTitle}</p>
                        ) : null}

                        <p className="text-xs text-charcoal-soft">
                          Custom quote via WhatsApp &bull; MOQ {item.product.minOrderQty}
                        </p>

                        {item.customNote ? (
                          <p className="text-xs font-medium text-sage-dark">{item.customNote}</p>
                        ) : null}

                        {design ? (
                          <div className="flex flex-wrap gap-2 pt-1">
                            <Link
                              to={`/customize/${item.product.slug}`}
                              state={{ editDesign: design }}
                              className="inline-flex items-center gap-1 rounded-full border border-linen bg-ivory px-3 py-1 text-[11px] font-semibold text-charcoal hover:border-champagne"
                            >
                              <Pencil className="h-3 w-3 text-champagne-dark" />
                              Edit Design
                            </Link>
                            <button
                              type="button"
                              onClick={() =>
                                handleDownloadSavedPrint(design.privateStorageKey, item.product.slug)
                              }
                              className="inline-flex items-center gap-1 rounded-full border border-linen bg-ivory px-3 py-1 text-[11px] font-semibold text-charcoal hover:border-champagne"
                            >
                              <Download className="h-3 w-3 text-champagne-dark" />
                              Print PNG
                            </button>
                          </div>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
                      <p className="text-xs font-bold tracking-wide text-champagne uppercase">
                        Quote on WhatsApp
                      </p>

                      <div className="flex items-center gap-2">
                        <div className="inline-flex items-center rounded-full border border-linen bg-ivory">
                          <button
                            type="button"
                            disabled={item.quantity <= item.product.minOrderQty}
                            onClick={() =>
                              updateQuantity(
                                item.product.id,
                                item.quantity - 1,
                                item.variantId,
                                design?.designId,
                              )
                            }
                            aria-label={`Decrease quantity for ${item.product.name}`}
                            className="px-3 py-1 text-sm font-semibold text-charcoal disabled:opacity-35"
                          >
                            -
                          </button>
                          <span className="min-w-8 text-center text-xs font-bold text-charcoal">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(
                                item.product.id,
                                item.quantity + 1,
                                item.variantId,
                                design?.designId,
                              )
                            }
                            aria-label={`Increase quantity for ${item.product.name}`}
                            className="px-3 py-1 text-sm font-semibold text-charcoal"
                          >
                            +
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeItem(item.product.id, item.variantId, design?.designId)}
                          aria-label={`Remove ${item.product.name}`}
                          className="rounded-full p-2 text-charcoal-soft hover:bg-ivory-deep hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* RIGHT: CHECKOUT & WHATSAPP ORDER FORM */}
          <div className="min-w-0 space-y-5 lg:col-span-5">
            <form
              noValidate
              onSubmit={handlePrepareOrder}
              className="space-y-4 rounded-3xl border border-linen bg-white p-6 shadow-2xs"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-2xl font-semibold text-charcoal">Checkout &amp; Delivery Details</h2>
                {!user ? (
                  <Link
                    to="/account"
                    className="text-[11px] font-semibold text-champagne-dark underline hover:text-crimson"
                  >
                    Sign in to auto-fill
                  </Link>
                ) : null}
              </div>

              <dl className="space-y-2 border-y border-linen py-3.5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-charcoal-soft">Items Selected</dt>
                  <dd className="font-semibold text-charcoal">{items.length}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-charcoal-soft">Total Units</dt>
                  <dd className="font-semibold text-charcoal">
                    {items.reduce((acc, i) => acc + i.quantity, 0)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-charcoal-soft">Shipping &amp; Dispatch</dt>
                  <dd className="font-medium text-charcoal">Confirmed on WhatsApp</dd>
                </div>
                <div className="flex justify-between border-t border-linen pt-2 text-base font-bold text-champagne">
                  <dt>Quotation</dt>
                  <dd>Confirmed on WhatsApp</dd>
                </div>
              </dl>

              <div className="grid gap-3 text-xs sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="order-name" className="block font-semibold text-charcoal uppercase">
                    Customer Name *
                  </label>
                  <input
                    id="order-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerNameInput(e.target.value)}
                    placeholder="Full name or print studio name"
                    className="mt-1 w-full rounded-xl border border-linen bg-ivory px-3.5 py-2 text-sm text-charcoal focus:border-champagne focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="order-phone" className="block font-semibold text-charcoal uppercase">
                    Mobile Number *
                  </label>
                  <input
                    id="order-phone"
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhoneInput(e.target.value)}
                    placeholder="10-digit WhatsApp number"
                    className="mt-1 w-full rounded-xl border border-linen bg-ivory px-3.5 py-2 text-sm text-charcoal focus:border-champagne focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="order-email" className="block font-semibold text-charcoal uppercase">
                    Email (Optional)
                  </label>
                  <input
                    id="order-email"
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmailInput(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1 w-full rounded-xl border border-linen bg-ivory px-3.5 py-2 text-sm text-charcoal focus:border-champagne focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <PhoneVerificationBox
                    phone={customerPhone}
                    onVerificationChange={setPhoneVerifyState}
                    compact
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="order-address" className="block font-semibold text-charcoal uppercase">
                    Delivery Address *
                  </label>
                  <input
                    id="order-address"
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddressInput(e.target.value)}
                    placeholder="House/Shop no., Street, Landmark"
                    className="mt-1 w-full rounded-xl border border-linen bg-ivory px-3.5 py-2 text-sm text-charcoal focus:border-champagne focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="order-city" className="block font-semibold text-charcoal uppercase">
                    City *
                  </label>
                  <input
                    id="order-city"
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCityInput(e.target.value)}
                    placeholder="e.g. Pune"
                    className="mt-1 w-full rounded-xl border border-linen bg-ivory px-3.5 py-2 text-sm text-charcoal focus:border-champagne focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="order-state" className="block font-semibold text-charcoal uppercase">
                    State *
                  </label>
                  <input
                    id="order-state"
                    type="text"
                    required
                    value={stateName}
                    onChange={(e) => setStateInput(e.target.value)}
                    placeholder="e.g. Maharashtra"
                    className="mt-1 w-full rounded-xl border border-linen bg-ivory px-3.5 py-2 text-sm text-charcoal focus:border-champagne focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="order-pin" className="block font-semibold text-charcoal uppercase">
                    PIN Code *
                  </label>
                  <input
                    id="order-pin"
                    type="text"
                    required
                    value={pincode}
                    onChange={(e) => setPincodeInput(e.target.value)}
                    placeholder="e.g. 411001"
                    className="mt-1 w-full rounded-xl border border-linen bg-ivory px-3.5 py-2 text-sm text-charcoal focus:border-champagne focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="order-note" className="block font-semibold text-charcoal uppercase">
                    Order Notes
                  </label>
                  <textarea
                    id="order-note"
                    rows={2}
                    value={customerNote}
                    onChange={(e) => setCustomerNote(e.target.value)}
                    placeholder="Gift wrap preferences, occasion date, or GST/wholesale volume notes..."
                    className="mt-1 w-full rounded-xl border border-linen bg-ivory px-3.5 py-2 text-sm text-charcoal focus:border-champagne focus:outline-none"
                  />
                </div>
              </div>

              {orderError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 p-3 text-xs text-red-700"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{orderError}</span>
                </div>
              ) : null}

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-charcoal px-6 py-3.5 text-xs font-semibold tracking-widest text-ivory uppercase transition hover:bg-sage-dark disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin text-champagne-light" />
                ) : (
                  <MessageCircle className="h-4 w-4 text-champagne-light" />
                )}
                {submitting ? 'Validating Cart on Server...' : 'Order via WhatsApp'}
              </button>

              <button
                type="button"
                onClick={clearCart}
                className="w-full rounded-full border border-linen px-4 py-2 text-xs font-semibold text-charcoal-soft hover:bg-ivory-deep"
              >
                Clear Cart
              </button>

              <WhatsAppOrderNotice />
            </form>

            {preparedDraft ? (
              <div className="space-y-3 rounded-3xl border border-champagne bg-ivory-deep p-5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-charcoal">
                    Order ID: {preparedDraft.orderNumber}
                  </span>
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-semibold text-amber-900 uppercase">
                    Pending Send &amp; Admin Confirmation (Unpaid)
                  </span>
                </div>

                <p className="text-charcoal-soft">
                  {preparedDraft.persistedToSupabase
                    ? 'Validated & saved in Supabase. Click Open WhatsApp below to review the pre-filled message and send it manually.'
                    : 'Local order summary ready. Click Open WhatsApp below to review your summary and send it manually — no payment collected yet.'}
                </p>

                <pre className="max-h-44 overflow-auto rounded-2xl border border-linen bg-white p-3 font-mono text-[11px] whitespace-pre-wrap text-charcoal">
                  {preparedDraft.messageText}
                </pre>

                <div className="flex flex-wrap gap-2">
                  {preparedDraft.whatsappUrl ? (
                    <a
                      href={preparedDraft.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Open WhatsApp ({BUSINESS_INFO.whatsappDisplay})
                    </a>
                  ) : (
                    <div className="w-full rounded-xl border border-champagne/40 bg-white p-3 text-[11px] leading-relaxed text-charcoal-soft">
                      Order reference <strong className="text-charcoal">{preparedDraft.orderNumber}</strong> is saved. Use{' '}
                      <strong className="text-charcoal">Copy Summary</strong> below and share it with our DOODLE GIFT HOUSE
                      concierge to receive your proof and payment instructions.
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleCopyMessage}
                    className="inline-flex items-center gap-1.5 rounded-full border border-linen bg-white px-4 py-2.5 text-xs font-semibold text-charcoal hover:border-champagne"
                  >
                    {copiedMessage ? <Check className="h-3.5 w-3.5 text-sage-dark" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedMessage ? 'Copied' : 'Copy Summary'}
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  )
}
