import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { User } from '@supabase/supabase-js'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import {
  CustomerAuthContext,
  type CustomerAuthContextValue,
  type CustomerProfileRecord,
} from './useCustomerAuth'

async function fetchProfileRow(userId: string): Promise<CustomerProfileRecord | null> {
  if (!supabase) return null
  const { data, error } = await supabase
    .from('customer_profiles')
    .select('id, full_name, phone, email, business_name, gst_number, default_shipping_address')
    .eq('id', userId)
    .maybeSingle()

  if (error || !data) return null
  const row = data as Record<string, unknown>
  return {
    id: String(row.id),
    full_name: typeof row.full_name === 'string' ? row.full_name : '',
    phone: typeof row.phone === 'string' ? row.phone : null,
    email: typeof row.email === 'string' ? row.email : null,
    business_name: typeof row.business_name === 'string' ? row.business_name : null,
    gst_number: typeof row.gst_number === 'string' ? row.gst_number : null,
    default_shipping_address:
      row.default_shipping_address && typeof row.default_shipping_address === 'object'
        ? (row.default_shipping_address as CustomerProfileRecord['default_shipping_address'])
        : {},
  }
}

export function CustomerAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<CustomerProfileRecord | null>(null)
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [error, setError] = useState<string | null>(null)

  const syncUser = useCallback(async (nextUser: User | null) => {
    setUser(nextUser)
    if (!nextUser) {
      setProfile(null)
      return
    }
    const existing = await fetchProfileRow(nextUser.id)
    setProfile(existing)
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return
    let mounted = true

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return
      await syncUser(data.session?.user ?? null)
      if (mounted) setLoading(false)
    })

    const { data: sub } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!mounted) return
      await syncUser(session?.user ?? null)
      if (mounted) setLoading(false)
    })

    return () => {
      mounted = false
      sub.subscription.unsubscribe()
    }
  }, [syncUser])

  const value = useMemo<CustomerAuthContextValue>(
    () => ({
      user,
      profile,
      loading,
      error,
      async signInWithPassword(email, password) {
        if (!isSupabaseConfigured || !supabase) {
          setError('Customer accounts require Supabase configuration.')
          return false
        }
        setLoading(true)
        setError(null)
        const { data, error: authErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })
        if (authErr || !data.user) {
          setLoading(false)
          setError(authErr?.message ?? 'Invalid email or password.')
          return false
        }
        await syncUser(data.user)
        setLoading(false)
        return true
      },

      async signUpWithPassword({ email, password, fullName, phone }) {
        if (!isSupabaseConfigured || !supabase) {
          setError('Customer accounts require Supabase configuration.')
          return { ok: false, needsEmailConfirmation: false, message: 'Supabase is not configured.' }
        }
        setLoading(true)
        setError(null)
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              phone: phone?.trim() || null,
            },
          },
        })

        if (signUpErr) {
          setLoading(false)
          setError(signUpErr.message)
          return { ok: false, needsEmailConfirmation: false, message: signUpErr.message }
        }

        if (data.user && data.session) {
          await supabase.from('customer_profiles').upsert({
            id: data.user.id,
            full_name: fullName.trim(),
            email: email.trim(),
            phone: phone?.trim() || null,
          })
          await syncUser(data.user)
          setLoading(false)
          return { ok: true, needsEmailConfirmation: false }
        }

        setLoading(false)
        return {
          ok: true,
          needsEmailConfirmation: true,
          message: 'Check your email inbox to confirm your Doodle Gift House account before signing in.',
        }
      },

      async sendEmailOtp(email) {
        if (!isSupabaseConfigured || !supabase) {
          return { ok: false, message: 'Supabase is not configured.' }
        }
        setError(null)
        const { error: otpErr } = await supabase.auth.signInWithOtp({
          email: email.trim(),
          options: {
            shouldCreateUser: true,
          },
        })
        if (otpErr) {
          setError(otpErr.message)
          return { ok: false, message: otpErr.message }
        }
        return { ok: true, message: 'Verification code / login link sent to your email.' }
      },

      async verifyEmailOtp(email, token) {
        if (!isSupabaseConfigured || !supabase) return false
        setLoading(true)
        setError(null)
        const { data, error: verifyErr } = await supabase.auth.verifyOtp({
          email: email.trim(),
          token: token.trim(),
          type: 'email',
        })
        if (verifyErr || !data.user) {
          setLoading(false)
          setError(verifyErr?.message ?? 'Invalid or expired verification code.')
          return false
        }
        await syncUser(data.user)
        setLoading(false)
        return true
      },

      async updateProfile(updates) {
        if (!supabase || !user) return { ok: false, error: 'Sign in required.' }
        const payload = {
          id: user.id,
          full_name: updates.full_name ?? profile?.full_name ?? '',
          phone: updates.phone !== undefined ? updates.phone : (profile?.phone ?? null),
          email: updates.email !== undefined ? updates.email : (profile?.email ?? user.email ?? null),
          business_name:
            updates.business_name !== undefined ? updates.business_name : (profile?.business_name ?? null),
          gst_number: updates.gst_number !== undefined ? updates.gst_number : (profile?.gst_number ?? null),
          default_shipping_address:
            updates.default_shipping_address ?? profile?.default_shipping_address ?? {},
        }
        const { error: upsertErr } = await supabase.from('customer_profiles').upsert(payload)
        if (upsertErr) return { ok: false, error: upsertErr.message }
        await syncUser(user)
        return { ok: true }
      },

      async refreshProfile() {
        if (user) await syncUser(user)
      },

      async signOut() {
        setError(null)
        if (supabase) await supabase.auth.signOut()
        setUser(null)
        setProfile(null)
      },
    }),
    [user, profile, loading, error, syncUser],
  )

  return <CustomerAuthContext.Provider value={value}>{children}</CustomerAuthContext.Provider>
}
