import { useEffect, useState, type FormEvent } from 'react'
import {
  AlertTriangle,
  Box,
  FileEdit,
  FileSpreadsheet,
  FolderTree,
  LayoutDashboard,
  Loader2,
  Lock,
  LogOut,
  Menu,
  ShoppingCart,
  Store,
  X,
} from 'lucide-react'
import { Link, NavLink, Outlet } from 'react-router'
import { useAdminAuth } from '@/features/auth/useAdminAuth'
import { isSupabaseConfigured } from '@/lib/supabase'

const sidebarLinks = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products & Media', icon: Box, end: false },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree, end: false },
  { to: '/admin/orders', label: 'Orders & Print Files', icon: ShoppingCart, end: false },
  { to: '/admin/pages', label: 'Edit Storefront Pages', icon: FileEdit, end: false },
  { to: '/admin/import', label: 'CSV / JSON Import', icon: FileSpreadsheet, end: false },
] as const

function AdminSignInScreen() {
  const { user, isAdmin, signIn, signOut, loading, error } = useAdminAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    await signIn(email.trim(), password)
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-md rounded-3xl border border-linen bg-white p-8 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-charcoal text-champagne">
            <Lock className="h-5 w-5" />
          </span>
          <div>
            <h1 className="font-display text-3xl font-semibold text-charcoal">Admin Sign In</h1>
            <p className="text-xs text-charcoal-soft">Authorised Personnel Only</p>
          </div>
        </div>

        {!isSupabaseConfigured ? (
          <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
            Authentication service configuration is currently unavailable.
          </div>
        ) : null}

        {user && !isAdmin ? (
          <div
            role="alert"
            className="mt-5 space-y-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-800"
          >
            <p className="font-semibold">
              Access Denied: This account is not authorised for studio administration.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/account"
                className="rounded-full bg-white px-3 py-1 font-semibold text-charcoal ring-1 ring-linen hover:ring-champagne"
              >
                Go to Customer Account
              </Link>
              <button
                type="button"
                onClick={() => void signOut()}
                className="rounded-full bg-red-700 px-3 py-1 font-semibold text-white hover:bg-red-800"
              >
                Sign Out
              </button>
            </div>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4 text-xs">
          <div>
            <label htmlFor="admin-email" className="block font-semibold text-charcoal uppercase">
              Admin Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter authorized admin email"
              className="mt-1.5 w-full rounded-xl border border-linen bg-ivory px-4 py-2.5 text-sm text-charcoal focus:border-champagne focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="admin-pass" className="block font-semibold text-charcoal uppercase">
              Password
            </label>
            <input
              id="admin-pass"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 w-full rounded-xl border border-linen bg-ivory px-4 py-2.5 text-sm text-charcoal focus:border-champagne focus:outline-none"
            />
          </div>

          {error ? (
            <p role="alert" className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-xs text-red-700">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </p>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-charcoal px-6 py-3 text-xs font-semibold tracking-widest text-ivory uppercase transition hover:bg-champagne-dark disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {loading ? 'Verifying...' : 'Sign In to Admin Dashboard'}
          </button>
        </form>
      </div>
    </div>
  )
}

export function AdminLayout() {
  const { user, isAdmin, adminRole, loading, signOut } = useAdminAuth()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  useEffect(() => {
    let robotsMeta = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null
    const created = !robotsMeta
    if (!robotsMeta) {
      robotsMeta = document.createElement('meta')
      robotsMeta.name = 'robots'
      document.head.appendChild(robotsMeta)
    }
    const previousContent = robotsMeta.getAttribute('content')
    robotsMeta.setAttribute('content', 'noindex, nofollow, noarchive')
    return () => {
      if (created) {
        robotsMeta?.remove()
      } else if (previousContent !== null) {
        robotsMeta?.setAttribute('content', previousContent)
      }
    }
  }, [])

  if (loading) {
    return (
      <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-20 text-sm text-charcoal-soft">
        <Loader2 className="h-5 w-5 animate-spin text-champagne-dark" />
        <span>Verifying admin permissions...</span>
      </div>
    )
  }

  if (!isAdmin) {
    return <AdminSignInScreen />
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-140px)] max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row lg:px-8">
      {/* Mobile Sidebar Bar */}
      <div className="flex items-center justify-between rounded-2xl border border-linen bg-white px-4 py-3 lg:hidden">
        <div>
          <p className="text-[11px] font-semibold tracking-wider text-champagne-dark uppercase">
            Admin Console ({adminRole})
          </p>
          <p className="text-xs font-medium text-charcoal">{user?.email}</p>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen((s) => !s)}
          aria-label="Toggle admin sidebar"
          className="rounded-xl border border-linen p-2 text-charcoal"
        >
          {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={`w-full shrink-0 space-y-5 rounded-3xl border border-linen bg-white p-5 shadow-2xs lg:block lg:w-64 lg:self-start ${
          sidebarOpen ? 'block' : 'hidden'
        }`}
      >
        <div className="border-b border-linen pb-4">
          <p className="text-[10px] font-semibold tracking-[0.2em] text-champagne-dark uppercase">
            Doodle Gift House
          </p>
          <h2 className="font-display mt-1 text-2xl font-semibold text-charcoal">Admin Atelier</h2>
          <p className="mt-1 truncate text-xs text-charcoal-soft">{user?.email}</p>
          <span className="mt-2 inline-block rounded-full bg-sage-soft px-2.5 py-0.5 text-[10px] font-semibold text-sage-dark uppercase">
            {adminRole ?? 'admin'}
          </span>
        </div>

        <nav aria-label="Admin navigation" className="space-y-1.5">
          {sidebarLinks.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-xs font-semibold transition ${
                    isActive
                      ? 'bg-charcoal text-champagne-light'
                      : 'text-charcoal-soft hover:bg-ivory hover:text-charcoal'
                  }`
                }
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        </nav>

        <div className="space-y-2 border-t border-linen pt-4">
          <Link
            to="/shop"
            className="flex items-center gap-2.5 rounded-2xl px-3.5 py-2 text-xs font-semibold text-charcoal-soft hover:bg-ivory hover:text-charcoal"
          >
            <Store className="h-4 w-4" />
            View Storefront
          </Link>
          <button
            type="button"
            onClick={() => void signOut()}
            className="flex w-full items-center gap-2.5 rounded-2xl px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Admin Workspace */}
      <div className="min-w-0 flex-1">
        <Outlet />
      </div>
    </div>
  )
}
