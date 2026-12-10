import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { User } from '@supabase/supabase-js'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { AdminAuthContext, type AdminAuthContextValue } from './useAdminAuth'

async function verifyAdminRecord(userId: string): Promise<{ isAdmin: boolean; role: string | null }> {
  if (!supabase) return { isAdmin: false, role: null }
  const { data, error } = await supabase
    .from('admin_users')
    .select('role, is_active')
    .eq('user_id', userId)
    .eq('is_active', true)
    .maybeSingle()

  if (error || !data) {
    return { isAdmin: false, role: null }
  }
  return { isAdmin: true, role: (data as { role: string }).role }
}

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [adminRole, setAdminRole] = useState<string | null>(null)
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return
    let mounted = true

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return
      const currentUser = data.session?.user ?? null
      setUser(currentUser)
      if (currentUser) {
        const res = await verifyAdminRecord(currentUser.id)
        if (!mounted) return
        setIsAdmin(res.isAdmin)
        setAdminRole(res.role)
      }
      setLoading(false)
    })

    const { data: subscription } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!mounted) return
      const nextUser = session?.user ?? null
      setUser(nextUser)
      if (nextUser) {
        const res = await verifyAdminRecord(nextUser.id)
        if (!mounted) return
        setIsAdmin(res.isAdmin)
        setAdminRole(res.role)
      } else {
        setIsAdmin(false)
        setAdminRole(null)
      }
      setLoading(false)
    })

    return () => {
      mounted = false
      subscription.subscription.unsubscribe()
    }
  }, [])

  const value = useMemo<AdminAuthContextValue>(() => {
    const signIn = async (email: string, password: string): Promise<boolean> => {
      setError(null)
      if (!isSupabaseConfigured || !supabase) {
        setError('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local.')
        return false
      }
      setLoading(true)
      const { data, error: authErr } = await supabase.auth.signInWithPassword({ email, password })
      if (authErr || !data.user) {
        setError(authErr?.message ?? 'Sign-in failed.')
        setLoading(false)
        return false
      }
      const check = await verifyAdminRecord(data.user.id)
      if (!check.isAdmin) {
        await supabase.auth.signOut()
        setUser(null)
        setIsAdmin(false)
        setAdminRole(null)
        setLoading(false)
        setError('Access denied: this account is not authorized as an active administrator.')
        return false
      }
      setUser(data.user)
      setIsAdmin(check.isAdmin)
      setAdminRole(check.role)
      setLoading(false)
      return true
    }

    const signOut = async () => {
      if (supabase) await supabase.auth.signOut()
      setUser(null)
      setIsAdmin(false)
      setAdminRole(null)
      setError(null)
    }

    return { user, isAdmin, adminRole, loading, error, signIn, signOut }
  }, [user, isAdmin, adminRole, loading, error])

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>
}
