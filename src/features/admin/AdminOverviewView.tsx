import { useEffect, useState } from 'react'
import { AlertTriangle, Box, CheckCircle2, Clock, Layers, RefreshCw, Sparkles } from 'lucide-react'
import { Link } from 'react-router'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import {
  fetchAdminProducts,
  ORDER_STATUS_OPTIONS,
  type AdminProductRecord,
} from '@/services/supabaseAdmin'
import { fetchOrdersForAdmin, type AdminOrderSummary } from '@/services/supabaseOrders'

export function AdminOverviewView() {
  useDocumentTitle('Admin Overview')
  const [products, setProducts] = useState<AdminProductRecord[]>([])
  const [orders, setOrders] = useState<AdminOrderSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadData = async () => {
    setLoading(true)
    setError(null)
    const [prodRes, ordRes] = await Promise.all([fetchAdminProducts(), fetchOrdersForAdmin()])
    if (prodRes.error || ordRes.error) {
      setError(prodRes.error ?? ordRes.error)
    }
    setProducts(prodRes.products)
    setOrders(ordRes.orders)
    setLoading(false)
  }

  useEffect(() => {
    let active = true
    Promise.all([fetchAdminProducts(), fetchOrdersForAdmin()]).then(([prodRes, ordRes]) => {
      if (!active) return
      if (prodRes.error || ordRes.error) {
        setError(prodRes.error ?? ordRes.error)
      }
      setProducts(prodRes.products)
      setOrders(ordRes.orders)
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [])

  const finishedCount = products.filter((p) => p.division === 'finished').length
  const blankCount = products.filter((p) => p.division === 'blank').length
  const lowStockProducts = products.filter(
    (p) => p.stock_status === 'out_of_stock' || (p.stock_count !== null && p.stock_count <= 5),
  )

  const pendingOrdersCount = orders.filter((o) =>
    o.status === 'pending' || o.status === 'awaiting_confirmation',
  ).length
  const confirmedOrdersCount = orders.filter((o) =>
    ['confirmed', 'processing', 'ready_for_dispatch', 'shipped', 'delivered'].includes(o.status),
  ).length

  const kpis = [
    { label: 'Total Products', value: products.length, icon: Box, tone: 'text-charcoal' },
    { label: 'Finished Gifts (A)', value: finishedCount, icon: Sparkles, tone: 'text-champagne-dark' },
    { label: 'Blank Products (B)', value: blankCount, icon: Layers, tone: 'text-sage-dark' },
    { label: 'Pending Orders', value: pendingOrdersCount, icon: Clock, tone: 'text-amber-700' },
    { label: 'Confirmed Orders', value: confirmedOrdersCount, icon: CheckCircle2, tone: 'text-emerald-700' },
    { label: 'Low / Out-of-Stock', value: lowStockProducts.length, icon: AlertTriangle, tone: 'text-red-700' },
  ]

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-champagne-dark uppercase">
            Operations Overview
          </p>
          <h1 className="font-display text-3xl font-semibold text-charcoal sm:text-4xl">
            Dashboard Summary
          </h1>
        </div>

        <button
          type="button"
          onClick={() => void loadData()}
          className="inline-flex items-center gap-2 rounded-full border border-linen bg-white px-4 py-2 text-xs font-semibold text-charcoal hover:border-champagne"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Metrics
        </button>
      </div>

      {error ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          {error}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {kpis.map((kpi) => {
          const Icon = kpi.icon
          return (
            <div
              key={kpi.label}
              className="flex items-center justify-between rounded-3xl border border-linen bg-white p-5 shadow-2xs"
            >
              <div>
                <p className="text-xs font-semibold tracking-wider text-charcoal-soft uppercase">
                  {kpi.label}
                </p>
                <p className={`font-display mt-1 text-3xl font-bold ${kpi.tone}`}>{kpi.value}</p>
              </div>
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-ivory text-charcoal">
                <Icon className={`h-5 w-5 ${kpi.tone}`} />
              </span>
            </div>
          )
        })}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        {/* Recent Orders */}
        <div className="space-y-4 rounded-3xl border border-linen bg-white p-6 shadow-2xs">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-charcoal">Recent Orders</h2>
            <Link to="/admin/orders" className="text-xs font-semibold text-champagne-dark hover:underline">
              Manage all orders
            </Link>
          </div>

          {orders.length === 0 ? (
            <p className="text-sm text-charcoal-soft">No orders found in Supabase yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-linen text-charcoal-soft uppercase">
                  <tr>
                    <th className="py-2 pr-3">Order #</th>
                    <th className="py-2 pr-3">Customer</th>
                    <th className="py-2 pr-3">Total</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-linen/60">
                  {orders.slice(0, 6).map((ord) => {
                    const badge =
                      ORDER_STATUS_OPTIONS.find((s) => s.value === ord.status) ??
                      ORDER_STATUS_OPTIONS[0]
                    return (
                      <tr key={ord.id}>
                        <td className="py-2.5 pr-3 font-semibold text-charcoal">{ord.order_number}</td>
                        <td className="py-2.5 pr-3 text-charcoal">{ord.customer_name}</td>
                        <td className="py-2.5 pr-3 font-semibold text-charcoal">
                          INR {Number(ord.final_confirmed_total_inr ?? ord.total_inr ?? ord.subtotal_inr).toLocaleString('en-IN')}
                        </td>
                        <td className="py-2.5">
                          <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${badge.badgeClass}`}>
                            {badge.label}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Low-stock Products */}
        <div className="space-y-4 rounded-3xl border border-linen bg-white p-6 shadow-2xs">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-charcoal">Low-Stock &amp; Out-of-Stock</h2>
            <Link to="/admin/products" className="text-xs font-semibold text-champagne-dark hover:underline">
              Update stock
            </Link>
          </div>

          {lowStockProducts.length === 0 ? (
            <p className="text-sm text-charcoal-soft">All products are currently stocked cleanly.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-linen text-charcoal-soft uppercase">
                  <tr>
                    <th className="py-2 pr-3">SKU</th>
                    <th className="py-2 pr-3">Product</th>
                    <th className="py-2">Stock</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-linen/60">
                  {lowStockProducts.slice(0, 8).map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 pr-3 font-mono text-[11px] text-charcoal-soft">{p.sku}</td>
                      <td className="py-2.5 pr-3 font-medium text-charcoal">{p.name}</td>
                      <td className="py-2.5">
                        <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-[10px] font-semibold text-red-700 uppercase">
                          {p.stock_status === 'out_of_stock' ? 'Out of stock' : `${p.stock_count ?? 0} left`}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
