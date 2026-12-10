import { ShieldCheck } from 'lucide-react'
import { isSupabaseConfigured } from '@/lib/supabase'

export function AdminStatusCard() {
  return (
    <div className="rounded-3xl border border-linen bg-white p-7 shadow-2xs">
      <div className="flex items-center gap-3.5">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-charcoal text-champagne">
          <ShieldCheck className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h2 className="font-display text-2xl font-semibold text-charcoal">Protected Studio Workspace</h2>
          <p className="text-xs text-charcoal-soft">
            Role-restricted catalog, order confirmation, and storefront page editing backed by Supabase Auth &amp; RLS.
          </p>
        </div>
      </div>

      <dl className="mt-6 grid gap-4 border-t border-linen pt-5 text-sm sm:grid-cols-2">
        <div className="rounded-2xl bg-ivory p-4">
          <dt className="text-xs font-semibold tracking-wider text-charcoal-soft uppercase">Supabase Client</dt>
          <dd className="mt-1 font-semibold text-charcoal">
            {isSupabaseConfigured ? 'Connected via live environment keys' : 'Awaiting Supabase configuration'}
          </dd>
        </div>
        <div className="rounded-2xl bg-ivory p-4">
          <dt className="text-xs font-semibold tracking-wider text-charcoal-soft uppercase">Enabled Modules</dt>
          <dd className="mt-1 font-semibold text-charcoal">
            Products, Categories, 3D Media, Orders &amp; Storefront Pages
          </dd>
        </div>
      </dl>
    </div>
  )
}
