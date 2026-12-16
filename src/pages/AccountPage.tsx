import { useEffect, useState, type FormEvent } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  LogOut,
  Mail,
  Package,
  Palette,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/ui/PageHeader'
import { PhoneVerificationBox, type PhoneVerificationState } from '@/components/ui/PhoneVerificationBox'
import { useCustomerAuth } from '@/features/auth/useCustomerAuth'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { validateIndianMobile } from '@/lib/phoneValidation'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'

interface CustomerOrderRow {
  id: string
  order_number: string
  status: string
  created_at: string
  customer_note: string | null
  shipping_address: Record<string, string> | null
  order_items?: Array<{
    id: string
    product_name_snapshot: string
    product_type_snapshot: string
    quantity: number
    variant_title: string | null
  }>
}

interface CustomDesignRow {
  id: string
  product_slug: string
  editor_type: string
  print_width: number
  print_height: number
  created_at: string
}

type AuthTab = 'signin' | 'signup' | 'email_otp'
type AccountTab = 'profile' | 'orders' | 'designs'

export function AccountPage() {
  useDocumentTitle('Customer Account & Orders')
  const {
    user,
    profile,
    loading,
    error,
    signInWithPassword,
    signUpWithPassword,
    sendEmailOtp,
    verifyEmailOtp,
    updateProfile,
    signOut,
  } = useCustomerAuth()

  const [authTab, setAuthTab] = useState<AuthTab>('signin')
  const [accountTab, setAccountTab] = useState<AccountTab>('profile')

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [otpToken, setOtpToken] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [authMessage, setAuthMessage] = useState<string | null>(null)
  const [localError, setLocalError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // Signed-in profile editor state (override-based to avoid effect sync cascades)
  const [pNameInput, setPNameInput] = useState<string | null>(null)
  const [pPhoneInput, setPPhoneInput] = useState<string | null>(null)
  const [pBusinessInput, setPBusinessInput] = useState<string | null>(null)
  const [pAddressInput, setPAddressInput] = useState<string | null>(null)
  const [pCityInput, setPCityInput] = useState<string | null>(null)
  const [pStateInput, setPStateInput] = useState<string | null>(null)
  const [pPincodeInput, setPPincodeInput] = useState<string | null>(null)
  const [phoneVerifyState, setPhoneVerifyState] = useState<PhoneVerificationState | null>(null)
  const [profileNotice, setProfileNotice] = useState<string | null>(null)

  const pName =
    pNameInput ??
    (profile?.full_name || (typeof user?.user_metadata?.full_name === 'string' ? user.user_metadata.full_name : '') || '')
  const pPhone =
    pPhoneInput ??
    (profile?.phone || (typeof user?.user_metadata?.phone === 'string' ? user.user_metadata.phone : '') || '')
  const pBusiness = pBusinessInput ?? profile?.business_name ?? ''
  const pAddress = pAddressInput ?? profile?.default_shipping_address?.address ?? ''
  const pCity = pCityInput ?? profile?.default_shipping_address?.city ?? ''
  const pState = pStateInput ?? profile?.default_shipping_address?.state ?? ''
  const pPincode = pPincodeInput ?? profile?.default_shipping_address?.pincode ?? ''

  // Orders & saved designs
  const [orders, setOrders] = useState<CustomerOrderRow[]>([])
  const [designs, setDesigns] = useState<CustomDesignRow[]>([])
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null)

  const visibleOrders = user && loadedUserId === user.id ? orders : []
  const visibleDesigns = user && loadedUserId === user.id ? designs : []
  const recordsLoading = Boolean(user && supabase && loadedUserId !== user.id)

  useEffect(() => {
    if (!user || !supabase) return
    let mounted = true
    Promise.all([
      supabase
        .from('customer_orders')
        .select(
          'id, order_number, status, created_at, customer_note, shipping_address, order_items(id, product_name_snapshot, product_type_snapshot, quantity, variant_title)',
        )
        .eq('customer_id', user.id)
        .order('created_at', { ascending: false })
        .limit(20),
      supabase
        .from('custom_designs')
        .select('id, product_slug, editor_type, print_width, print_height, created_at')
        .eq('customer_id', user.id)
        .order('created_at', { ascending: false })
        .limit(20),
    ])
      .then(([ordersRes, designsRes]) => {
        if (!mounted) return
        setOrders((ordersRes.data ?? []) as CustomerOrderRow[])
        setDesigns((designsRes.data ?? []) as CustomDesignRow[])
        setLoadedUserId(user.id)
      })
      .catch(() => {
        if (mounted) setLoadedUserId(user.id)
      })

    return () => {
      mounted = false
    }
  }, [user])

  const handleSignIn = async (e: FormEvent) => {
    e.preventDefault()
    setLocalError(null)
    setAuthMessage(null)
    setBusy(true)
    await signInWithPassword(email, password)
    setBusy(false)
  }

  const handleSignUp = async (e: FormEvent) => {
    e.preventDefault()
    setLocalError(null)
    setAuthMessage(null)
    if (fullName.trim().length < 2) {
      setLocalError('Please enter your full name.')
      return
    }
    const phoneCheck = validateIndianMobile(phone)
    if (!phoneCheck.valid) {
      setLocalError(phoneCheck.error ?? 'Please enter a valid 10-digit WhatsApp mobile number.')
      return
    }
    if (password.length < 8) {
      setLocalError('Password must be at least 8 characters long.')
      return
    }

    setBusy(true)
    const res = await signUpWithPassword({
      email,
      password,
      fullName,
      phone: phoneCheck.normalized,
    })
    setBusy(false)
    if (res.ok && res.needsEmailConfirmation && res.message) {
      setAuthMessage(res.message)
    }
  }

  const handleSendOtp = async (e: FormEvent) => {
    e.preventDefault()
    setLocalError(null)
    setAuthMessage(null)
    if (!email.trim()) {
      setLocalError('Enter your email address to receive a one-time code.')
      return
    }
    setBusy(true)
    const res = await sendEmailOtp(email)
    setBusy(false)
    if (res.ok) {
      setOtpSent(true)
      setAuthMessage(res.message)
    }
  }

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault()
    setLocalError(null)
    setBusy(true)
    await verifyEmailOtp(email, otpToken)
    setBusy(false)
  }

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault()
    setProfileNotice(null)
    setLocalError(null)
    if (pName.trim().length < 2) {
      setLocalError('Please enter your full name.')
      return
    }
    let normalizedPhone: string | null = null
    if (pPhone.trim()) {
      const check = validateIndianMobile(pPhone)
      if (!check.valid) {
        setLocalError(check.error ?? 'Enter a valid 10-digit mobile number.')
        return
      }
      normalizedPhone = check.normalized
    }

    setBusy(true)
    const res = await updateProfile({
      full_name: pName.trim(),
      phone: normalizedPhone,
      business_name: pBusiness.trim() || null,
      default_shipping_address: {
        address: pAddress.trim(),
        city: pCity.trim(),
        state: pState.trim(),
        pincode: pPincode.trim(),
      },
    })
    setBusy(false)
    if (!res.ok) {
      setLocalError(res.error ?? 'Unable to save profile.')
      return
    }
    setProfileNotice(
      phoneVerifyState?.verified
        ? 'Profile, delivery address, and verified WhatsApp number saved.'
        : 'Profile and default delivery address saved.',
    )
  }

  if (loading && !user) {
    return (
      <div className="mx-auto flex max-w-4xl items-center justify-center gap-2 px-4 py-24 text-sm text-charcoal-soft">
        <Loader2 className="h-5 w-5 animate-spin text-champagne-dark" />
        <span>Loading your Doodle Gift House account...</span>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-12 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Customer Atelier"
        title={user ? `Welcome, ${pName || user.email?.split('@')[0] || 'Guest'}` : 'Sign In & Save Your Gift Designs'}
        description={
          user
            ? 'Manage your saved delivery address, verify your WhatsApp number, and track studio quotes & custom proofs privately.'
            : 'Create a private customer account to auto-fill WhatsApp checkout, store custom gift proofs securely, and revisit your enquiries.'
        }
      />

      {!isSupabaseConfigured ? (
        <div className="rounded-3xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
          Customer accounts are powered by Supabase Auth. Configure <code>VITE_SUPABASE_URL</code> and{' '}
          <code>VITE_SUPABASE_ANON_KEY</code> to enable sign-in and private cloud design storage.
        </div>
      ) : null}

      {!user ? (
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="rounded-3xl border border-linen bg-white p-6 shadow-xs sm:p-8 lg:col-span-7">
            <div className="flex flex-wrap gap-2 border-b border-linen pb-4">
              {(
                [
                  { id: 'signin', label: 'Sign In' },
                  { id: 'signup', label: 'Create Account' },
                  { id: 'email_otp', label: 'Email OTP Sign-In' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setAuthTab(tab.id)
                    setLocalError(null)
                    setAuthMessage(null)
                  }}
                  className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                    authTab === tab.id
                      ? 'bg-charcoal text-ivory'
                      : 'border border-linen bg-ivory text-charcoal-soft hover:border-champagne'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {authTab === 'signin' ? (
              <form onSubmit={handleSignIn} className="mt-6 space-y-4 text-xs">
                <div>
                  <label htmlFor="cust-login-email" className="block font-semibold text-charcoal uppercase">
                    Email Address *
                  </label>
                  <input
                    id="cust-login-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 w-full rounded-xl border border-linen bg-ivory px-4 py-2.5 text-sm text-charcoal focus:border-champagne focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="cust-login-pass" className="block font-semibold text-charcoal uppercase">
                    Password *
                  </label>
                  <input
                    id="cust-login-pass"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="mt-1.5 w-full rounded-xl border border-linen bg-ivory px-4 py-2.5 text-sm text-charcoal focus:border-champagne focus:outline-none"
                  />
                </div>

                {(localError || error) ? (
                  <p role="alert" className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-xs text-red-700">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{localError || error}</span>
                  </p>
                ) : null}

                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-charcoal px-6 py-3.5 text-xs font-semibold tracking-widest text-ivory uppercase transition hover:bg-champagne-dark disabled:opacity-50"
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <User className="h-4 w-4 text-champagne-light" />}
                  {busy ? 'Signing In...' : 'Sign In to My Account'}
                </button>
              </form>
            ) : null}

            {authTab === 'signup' ? (
              <form noValidate onSubmit={handleSignUp} className="mt-6 space-y-4 text-xs">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="cust-signup-name" className="block font-semibold text-charcoal uppercase">
                      Full Name / Studio Name *
                    </label>
                    <input
                      id="cust-signup-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your full name"
                      className="mt-1.5 w-full rounded-xl border border-linen bg-ivory px-4 py-2.5 text-sm text-charcoal focus:border-champagne focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="cust-signup-phone" className="block font-semibold text-charcoal uppercase">
                      WhatsApp Mobile Number *
                    </label>
                    <input
                      id="cust-signup-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="10-digit mobile number"
                      className="mt-1.5 w-full rounded-xl border border-linen bg-ivory px-4 py-2.5 text-sm text-charcoal focus:border-champagne focus:outline-none"
                    />
                  </div>
                </div>

                <PhoneVerificationBox phone={phone} compact />

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="cust-signup-email" className="block font-semibold text-charcoal uppercase">
                      Email Address *
                    </label>
                    <input
                      id="cust-signup-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="mt-1.5 w-full rounded-xl border border-linen bg-ivory px-4 py-2.5 text-sm text-charcoal focus:border-champagne focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="cust-signup-pass" className="block font-semibold text-charcoal uppercase">
                      Create Password *
                    </label>
                    <input
                      id="cust-signup-pass"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      className="mt-1.5 w-full rounded-xl border border-linen bg-ivory px-4 py-2.5 text-sm text-charcoal focus:border-champagne focus:outline-none"
                    />
                  </div>
                </div>

                {(localError || error) ? (
                  <p role="alert" className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-xs text-red-700">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{localError || error}</span>
                  </p>
                ) : null}

                {authMessage ? (
                  <p className="flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{authMessage}</span>
                  </p>
                ) : null}

                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-charcoal px-6 py-3.5 text-xs font-semibold tracking-widest text-ivory uppercase transition hover:bg-champagne-dark disabled:opacity-50"
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4 text-champagne-light" />}
                  {busy ? 'Creating Account...' : 'Create Customer Account'}
                </button>
              </form>
            ) : null}

            {authTab === 'email_otp' ? (
              <div className="mt-6 space-y-4 text-xs">
                <form onSubmit={handleSendOtp} className="space-y-4">
                  <div>
                    <label htmlFor="cust-otp-email" className="block font-semibold text-charcoal uppercase">
                      Email Address *
                    </label>
                    <input
                      id="cust-otp-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="mt-1.5 w-full rounded-xl border border-linen bg-ivory px-4 py-2.5 text-sm text-charcoal focus:border-champagne focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-charcoal bg-white px-6 py-3 text-xs font-semibold tracking-widest text-charcoal uppercase transition hover:bg-ivory-deep disabled:opacity-50"
                  >
                    <Mail className="h-4 w-4 text-champagne-dark" />
                    {otpSent ? 'Resend One-Time Email Code' : 'Send Email One-Time Code'}
                  </button>
                </form>

                {otpSent ? (
                  <form onSubmit={handleVerifyOtp} className="space-y-3 border-t border-linen pt-4">
                    <label htmlFor="cust-otp-token" className="block font-semibold text-charcoal uppercase">
                      Enter 6-Digit Email Code
                    </label>
                    <input
                      id="cust-otp-token"
                      type="text"
                      inputMode="numeric"
                      required
                      value={otpToken}
                      onChange={(e) => setOtpToken(e.target.value)}
                      placeholder="6-digit verification code"
                      className="w-full rounded-xl border border-linen bg-ivory px-4 py-2.5 text-sm text-charcoal focus:border-champagne focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={busy}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-charcoal px-6 py-3 text-xs font-semibold tracking-widest text-ivory uppercase transition hover:bg-champagne-dark"
                    >
                      Verify &amp; Sign In
                    </button>
                  </form>
                ) : null}

                {(localError || error) ? (
                  <p role="alert" className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-xs text-red-700">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{localError || error}</span>
                  </p>
                ) : null}

                {authMessage ? (
                  <p className="flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{authMessage}</span>
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>

          <aside className="space-y-4 rounded-3xl border border-linen bg-ivory p-7 lg:col-span-5">
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-[11px] font-semibold tracking-wider text-champagne-dark uppercase shadow-2xs">
              <ShieldCheck className="h-4 w-4" />
              Private Customer Storage
            </span>
            <h2 className="font-display text-2xl font-semibold text-charcoal">
              Why create a Doodle Gift House account?
            </h2>
            <ul className="space-y-3 text-sm leading-relaxed text-charcoal-soft">
              <li>&bull; Auto-fill your WhatsApp checkout details and saved Coimbatore/Pan-India delivery address.</li>
              <li>&bull; Store customised photo mug, frame, cushion, and keychain artwork in private RLS-protected buckets.</li>
              <li>&bull; View past quote requests, print specifications, and dispatch updates under your private profile.</li>
              <li>&bull; Customer accounts never have access to Admin routes or other customers&apos; data.</li>
            </ul>
          </aside>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-linen bg-white p-5">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'profile', label: 'Profile & Verified WhatsApp', icon: User },
                  { id: 'orders', label: `My Orders (${visibleOrders.length})`, icon: Package },
                  { id: 'designs', label: `Saved Artwork (${visibleDesigns.length})`, icon: Palette },
                ] as const
              ).map((t) => {
                const Icon = t.icon
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setAccountTab(t.id)}
                    className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
                      accountTab === t.id
                        ? 'bg-charcoal text-ivory'
                        : 'border border-linen bg-ivory text-charcoal-soft hover:border-champagne'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {t.label}
                  </button>
                )
              })}
            </div>

            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-2 rounded-full border border-linen px-4 py-2 text-xs font-semibold text-charcoal hover:border-crimson hover:text-crimson"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>

          {accountTab === 'profile' ? (
            <form
              onSubmit={handleSaveProfile}
              className="grid gap-5 rounded-3xl border border-linen bg-white p-6 text-xs sm:grid-cols-2 sm:p-8"
            >
              <div>
                <label htmlFor="acc-name" className="block font-semibold text-charcoal uppercase">
                  Full Name *
                </label>
                <input
                  id="acc-name"
                  type="text"
                  required
                  value={pName}
                  onChange={(e) => setPNameInput(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-linen bg-ivory px-4 py-2.5 text-sm text-charcoal focus:border-champagne focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="acc-business" className="block font-semibold text-charcoal uppercase">
                  Company / Print Studio (Optional for B2B)
                </label>
                <input
                  id="acc-business"
                  type="text"
                  value={pBusiness}
                  onChange={(e) => setPBusinessInput(e.target.value)}
                  placeholder="Optional for wholesale buyers"
                  className="mt-1.5 w-full rounded-xl border border-linen bg-ivory px-4 py-2.5 text-sm text-charcoal focus:border-champagne focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="acc-phone" className="block font-semibold text-charcoal uppercase">
                  WhatsApp Mobile Number *
                </label>
                <input
                  id="acc-phone"
                  type="tel"
                  value={pPhone}
                  onChange={(e) => setPPhoneInput(e.target.value)}
                  placeholder="10-digit WhatsApp number"
                  className="mt-1.5 w-full rounded-xl border border-linen bg-ivory px-4 py-2.5 text-sm text-charcoal focus:border-champagne focus:outline-none"
                />
                <PhoneVerificationBox phone={pPhone} onVerificationChange={setPhoneVerifyState} />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="acc-address" className="block font-semibold text-charcoal uppercase">
                  Default Delivery Address
                </label>
                <input
                  id="acc-address"
                  type="text"
                  value={pAddress}
                  onChange={(e) => setPAddressInput(e.target.value)}
                  placeholder="Door no., Street, Area"
                  className="mt-1.5 w-full rounded-xl border border-linen bg-ivory px-4 py-2.5 text-sm text-charcoal focus:border-champagne focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="acc-city" className="block font-semibold text-charcoal uppercase">
                  City
                </label>
                <input
                  id="acc-city"
                  type="text"
                  value={pCity}
                  onChange={(e) => setPCityInput(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-linen bg-ivory px-4 py-2.5 text-sm text-charcoal focus:border-champagne focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="acc-state" className="block font-semibold text-charcoal uppercase">
                    State
                  </label>
                  <input
                    id="acc-state"
                    type="text"
                    value={pState}
                    onChange={(e) => setPStateInput(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-linen bg-ivory px-4 py-2.5 text-sm text-charcoal focus:border-champagne focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="acc-pin" className="block font-semibold text-charcoal uppercase">
                    PIN Code
                  </label>
                  <input
                    id="acc-pin"
                    type="text"
                    value={pPincode}
                    onChange={(e) => setPPincodeInput(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-linen bg-ivory px-4 py-2.5 text-sm text-charcoal focus:border-champagne focus:outline-none"
                  />
                </div>
              </div>

              {localError ? (
                <p role="alert" className="sm:col-span-2 rounded-xl bg-red-50 p-3 text-xs text-red-700">
                  {localError}
                </p>
              ) : null}

              {profileNotice ? (
                <p className="sm:col-span-2 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800">
                  {profileNotice}
                </p>
              ) : null}

              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center gap-2 rounded-full bg-charcoal px-6 py-3 text-xs font-semibold tracking-widest text-ivory uppercase transition hover:bg-champagne-dark disabled:opacity-50"
                >
                  {busy ? 'Saving...' : 'Save Customer Profile'}
                </button>
              </div>
            </form>
          ) : null}

          {accountTab === 'orders' ? (
            <div className="space-y-4">
              {recordsLoading ? (
                <div className="rounded-3xl border border-linen bg-white p-8 text-sm text-charcoal-soft">
                  Loading your private order history...
                </div>
              ) : visibleOrders.length === 0 ? (
                <div className="rounded-3xl border border-linen bg-white p-8 text-center">
                  <p className="font-display text-2xl font-semibold text-charcoal">No orders recorded yet</p>
                  <p className="mt-2 text-sm text-charcoal-soft">
                    Prepare an order via our WhatsApp cart while signed in to view it here.
                  </p>
                  <Link
                    to="/shop"
                    className="mt-5 inline-flex items-center gap-2 rounded-full bg-charcoal px-6 py-2.5 text-xs font-semibold text-ivory uppercase"
                  >
                    Browse Products
                  </Link>
                </div>
              ) : (
                visibleOrders.map((order) => (
                  <div key={order.id} className="rounded-3xl border border-linen bg-white p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-linen pb-3">
                      <div>
                        <p className="font-display text-lg font-bold text-charcoal">{order.order_number}</p>
                        <p className="text-xs text-charcoal-soft">
                          {new Date(order.created_at).toLocaleString()}
                        </p>
                      </div>
                      <span className="rounded-full bg-ivory-deep px-3 py-1 text-[11px] font-semibold text-champagne-dark uppercase">
                        {order.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <ul className="mt-3 space-y-1.5 text-xs text-charcoal-soft">
                      {(order.order_items ?? []).map((item) => (
                        <li key={item.id}>
                          &bull; <strong className="text-charcoal">{item.product_name_snapshot}</strong> &times;{' '}
                          {item.quantity} ({item.product_type_snapshot})
                        </li>
                      ))}
                    </ul>
                  </div>
                ))
              )}
            </div>
          ) : null}

          {accountTab === 'designs' ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {recordsLoading ? (
                <div className="rounded-3xl border border-linen bg-white p-8 text-sm text-charcoal-soft sm:col-span-2 lg:col-span-3">
                  Loading saved studio designs...
                </div>
              ) : visibleDesigns.length === 0 ? (
                <div className="rounded-3xl border border-linen bg-white p-8 text-center sm:col-span-2 lg:col-span-3">
                  <p className="font-display text-2xl font-semibold text-charcoal">No cloud-saved artwork yet</p>
                  <p className="mt-2 text-sm text-charcoal-soft">
                    Design a mug, photo frame, keychain, or cushion in our Photo Studio and submit your WhatsApp quote.
                  </p>
                  <Link
                    to="/customize"
                    className="mt-5 inline-flex items-center gap-2 rounded-full bg-charcoal px-6 py-2.5 text-xs font-semibold text-ivory uppercase"
                  >
                    Open Photo Studio
                  </Link>
                </div>
              ) : (
                visibleDesigns.map((d) => (
                  <div key={d.id} className="rounded-3xl border border-linen bg-white p-5 space-y-3">
                    <p className="text-[11px] font-semibold tracking-wider text-champagne-dark uppercase">
                      {d.editor_type} Studio
                    </p>
                    <p className="font-display text-lg font-semibold text-charcoal">{d.product_slug}</p>
                    <p className="text-xs text-charcoal-soft">
                      Print resolution: {d.print_width} &times; {d.print_height} px
                    </p>
                    <Link
                      to={`/customize/${d.product_slug}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-crimson hover:underline"
                    >
                      Customise Again &rarr;
                    </Link>
                  </div>
                ))
              )}
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}
