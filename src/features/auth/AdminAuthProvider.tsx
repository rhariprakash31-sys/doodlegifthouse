import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { User } from '@supabase/supabase-js'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { AdminAuthContext, type AdminAuthContextValue } from './useAdminAuth'

const ATTEMPT_STORAGE_KEY = 'dgh_admin_auth_attempts_v1'
const MAX_FAILED_ATTEMPTS = 5
const LOCKOUT_DURATION_MS = 60_000

interface AttemptTracker {
  failures: number
  lockedUntil: number
}

function readAttemptTracker(): AttemptTracker {
  try {
    const raw = sessionStorage.getItem(ATTEMPT_STORAGE_KEY)
    if (!raw) return { failures: 0, lockedUntil: 0 }
    const parsed = JSON.parse(raw) as Partial<AttemptTracker>
    return {
      failures: typeof parsed.failures === 'number' ? parsed.failures : 0,
      lockedUntil: typeof parsed.lockedUntil === 'number' ? parsed.lockedUntil : 0,
    }
  } catch {
    return { failures: 0, lockedUntil: 0 }
  }
}

function writeAttemptTracker(next: AttemptTracker): void {
  try {
    sessionStorage.setItem(ATTEMPT_STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Ignore storage restriction errors
  }
}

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
      const session = data.session
      const isExpired =
        typeof session?.expires_at === 'number' && session.expires_at * 1000 <= Date.now()
      if (isExpired) {
        await supabase?.auth.signOut()
        setUser(null)
        setIsAdmin(false)
        setAdminRole(null)
        setLoading(false)
        return
      }
      const currentUser = session?.user ?? null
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
        setError('Supabase is not configured. Add public Supabase keys to authenticate.')
        return false
      }

      const tracker = readAttemptTracker()
      const now = Date.now()
      if (tracker.lockedUntil > now) {
        const remainingSec = Math.ceil((tracker.lockedUntil - now) / 1000)
        setError(`Too many failed sign-in attempts. Wait ${remainingSec} seconds before retrying.`)
        return false
      }

      setLoading(true)
      const { data, error: authErr } = await supabase.auth.signInWithPassword({ email, password })
      if (authErr || !data.user) {
        const nextFailures = (tracker.lockedUntil > 0 && tracker.lockedUntil <= now ? 0 : tracker.failures) + 1
        const lockedUntil = nextFailures >= MAX_FAILED_ATTEMPTS ? Date.now() + LOCKOUT_DURATION_MS : 0
        writeAttemptTracker({ failures: nextFailures, lockedUntil })
        setError(
          lockedUntil > 0
            ? 'Too many failed sign-in attempts. Sign-in temporarily locked for 60 seconds.'
            : (authErr?.message ?? 'Sign-in failed.'),
        )
        setLoading(false)
        return false
      }

      const check = await verifyAdminRecord(data.user.id)
      if (!check.isAdmin) {
        await supabase.auth.signOut()
        const nextFailures = tracker.failures + 1
        const lockedUntil = nextFailures >= MAX_FAILED_ATTEMPTS ? Date.now() + LOCKOUT_DURATION_MS : 0
        writeAttemptTracker({ failures: nextFailures, lockedUntil })
        setUser(null)
        setIsAdmin(false)
        setAdminRole(null)
        setLoading(false)
        setError('Access denied: this account is not authorized as an active administrator.')
        return false
      }

      writeAttemptTracker({ failures: 0, lockedUntil: 0 })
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
