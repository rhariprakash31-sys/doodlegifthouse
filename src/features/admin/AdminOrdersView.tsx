import { useEffect, useMemo, useState } from 'react'
import { Download, Eye, Lock, RefreshCw, Search, X } from 'lucide-react'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import {
  fetchAdminOrderItemsWithDesigns,
  ORDER_STATUS_OPTIONS,
  type AdminOrderItemDetail,
  type OrderStatus,
} from '@/services/supabaseAdmin'
import {
  adminConfirmOrderInSupabase,
  fetchOrdersForAdmin,
  updateOrderStatusForAdmin,
  type AdminOrderSummary,
} from '@/services/supabaseOrders'

export function AdminOrdersView() {
  useDocumentTitle('Admin Orders')
  const [orders, setOrders] = useState<AdminOrderSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')

  const [selectedOrder, setSelectedOrder] = useState<AdminOrderSummary | null>(null)
  const [orderItems, setOrderItems] = useState<AdminOrderItemDetail[]>([])
  const [itemsLoading, setItemsLoading] = useState(false)
  const [finalAmountInput, setFinalAmountInput] = useState('')
  const [statusNotice, setStatusNotice] = useState<string | null>(null)

  const reload = async () => {
    setLoading(true)
    setError(null)
    const res = await fetchOrdersForAdmin()
    if (res.error) setError(res.error)
    else setOrders(res.orders)
    setLoading(false)
  }

  useEffect(() => {
    let active = true
    fetchOrdersForAdmin().then((res) => {
      if (!active) return
      if (res.error) setError(res.error)
      else setOrders(res.orders)
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false
      if (
        q &&
        !o.order_number.toLowerCase().includes(q) &&
        !o.customer_name.toLowerCase().includes(q) &&
        !o.customer_phone.toLowerCase().includes(q) &&
        !(o.customer_email ?? '').toLowerCase().includes(q)
      ) {
        return false
      }
      return true
    })
  }, [orders, query, statusFilter])

  const openOrderDetail = async (order: AdminOrderSummary) => {
    setSelectedOrder(order)
    setFinalAmountInput(
      String(order.final_confirmed_total_inr ?? order.total_inr ?? order.subtotal_inr),
    )
    setStatusNotice(null)
    setItemsLoading(true)
    const res = await fetchAdminOrderItemsWithDesigns(order.id)
    if (res.error) setError(res.error)
    else setOrderItems(res.items)
    setItemsLoading(false)
  }

  const handleUpdateStatus = async (orderId: string, nextStatus: OrderStatus) => {
    const res = await updateOrderStatusForAdmin(orderId, nextStatus)
    if (res.error) {
      setError(res.error)
      return
    }
    setStatusNotice(`Updated order status to "${nextStatus}".`)
    if (selectedOrder?.id === orderId) {
      setSelectedOrder({ ...selectedOrder, status: nextStatus })
    }
    await reload()
  }

  const handleConfirmFinalAmount = async () => {
    if (!selectedOrder) return
    const amt = Number(finalAmountInput)
    if (!Number.isFinite(amt) || amt < 0) {
      setError('Enter a valid non-negative final amount.')
      return
    }
    const res = await adminConfirmOrderInSupabase(selectedOrder.id, amt, 'confirmed')
    if (res.error) {
      setError(res.error)
      return
    }
    setStatusNotice(`Order ${selectedOrder.order_number} manually confirmed at INR ${amt}.`)
    setSelectedOrder({
      ...selectedOrder,
      status: 'confirmed',
      final_confirmed_total_inr: amt,
      total_inr: amt,
    })
    await reload()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-champagne-dark uppercase">
            Order Desk
          </p>
          <h1 className="font-display text-3xl font-semibold text-charcoal sm:text-4xl">
            Orders &amp; Custom Print Files ({filtered.length})
          </h1>
        </div>
        <button
          type="button"
          onClick={() => void reload()}
          className="inline-flex items-center gap-2 rounded-full border border-linen bg-white px-4 py-2 text-xs font-semibold text-charcoal"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">{error}</div>
      ) : null}

      <div className="flex flex-col gap-3 rounded-3xl border border-linen bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-charcoal-soft" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search order #, customer name, phone, or email..."
            className="w-full rounded-full border border-linen bg-ivory py-2 pr-4 pl-10 text-xs text-charcoal focus:border-champagne focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter orders by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-full border border-linen bg-ivory px-4 py-2 text-xs font-medium text-charcoal"
        >
          <option value="all">All Statuses</option>
          {ORDER_STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-x-auto rounded-3xl border border-linen bg-white p-6 shadow-2xs">
        {filtered.length === 0 ? (
          <p className="text-sm text-charcoal-soft">No matching orders found.</p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-linen text-charcoal-soft uppercase">
              <tr>
                <th className="py-2 pr-4">Order #</th>
                <th className="py-2 pr-4">Customer</th>
                <th className="py-2 pr-4">Method</th>
                <th className="py-2 pr-4">Subtotal</th>
                <th className="py-2 pr-4">Payment</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-linen/60">
              {filtered.map((ord) => {
                const badge =
                  ORDER_STATUS_OPTIONS.find((s) => s.value === ord.status) ?? ORDER_STATUS_OPTIONS[0]
                return (
                  <tr key={ord.id}>
                    <td className="py-3 pr-4 font-semibold text-charcoal">{ord.order_number}</td>
                    <td className="py-3 pr-4">
                      <div className="font-medium text-charcoal">{ord.customer_name}</div>
                      <div className="text-[11px] text-charcoal-soft">{ord.customer_phone}</div>
                    </td>
                    <td className="py-3 pr-4 text-charcoal-soft">{ord.ordering_method}</td>
                    <td className="py-3 pr-4 font-semibold text-charcoal">
                      INR {Number(ord.final_confirmed_total_inr ?? ord.total_inr ?? ord.subtotal_inr).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 pr-4">
                      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-900 uppercase">
                        {ord.payment_status}
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${badge.badgeClass}`}>
                        {badge.label}
                      </span>
                    </td>
                    <td className="py-3">
                      <button
                        type="button"
                        onClick={() => void openOrderDetail(ord)}
                        className="inline-flex items-center gap-1 rounded-full bg-charcoal px-3 py-1.5 text-[11px] font-semibold text-champagne-light hover:bg-champagne-dark hover:text-white"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Details
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Order Inspector Modal */}
      {selectedOrder ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/50 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-linen bg-ivory p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-linen pb-4">
              <div>
                <p className="text-xs font-semibold tracking-widest text-champagne-dark uppercase">
                  Order Inspector
                </p>
                <h2 className="font-display text-3xl font-semibold text-charcoal">
                  {selectedOrder.order_number}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close order details"
                onClick={() => setSelectedOrder(null)}
                className="rounded-full border border-linen bg-white p-2 text-charcoal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {statusNotice ? (
              <p className="mt-4 rounded-xl bg-sage-soft px-4 py-2.5 text-xs font-semibold text-sage-dark">
                {statusNotice}
              </p>
            ) : null}

            <div className="mt-5 grid gap-4 sm:grid-cols-2 text-xs">
              <div className="space-y-1.5 rounded-2xl border border-linen bg-white p-4">
                <p className="font-semibold text-charcoal uppercase">Customer Details</p>
                <p><strong className="text-charcoal">Name:</strong> {selectedOrder.customer_name}</p>
                <p><strong className="text-charcoal">Mobile:</strong> {selectedOrder.customer_phone}</p>
                <p><strong className="text-charcoal">Email:</strong> {selectedOrder.customer_email ?? '—'}</p>
                <p>
                  <strong className="text-charcoal">Address:</strong>{' '}
                  {selectedOrder.shipping_address?.address}, {selectedOrder.shipping_address?.city},{' '}
                  {selectedOrder.shipping_address?.state} - {selectedOrder.shipping_address?.pincode}
                </p>
                {selectedOrder.customer_note ? (
                  <p><strong className="text-charcoal">Note:</strong> {selectedOrder.customer_note}</p>
                ) : null}
              </div>

              <div className="space-y-3 rounded-2xl border border-linen bg-white p-4">
                <p className="font-semibold text-charcoal uppercase">Status &amp; Final Confirmation</p>
                <select
                  aria-label="Change order status"
                  value={selectedOrder.status}
                  onChange={(e) => void handleUpdateStatus(selectedOrder.id, e.target.value as OrderStatus)}
                  className="w-full rounded-xl border border-linen bg-ivory px-3 py-2 text-xs font-semibold text-charcoal"
                >
                  {ORDER_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="number"
                    min={0}
                    value={finalAmountInput}
                    onChange={(e) => setFinalAmountInput(e.target.value)}
                    placeholder="Final INR"
                    className="w-full rounded-xl border border-linen bg-ivory px-3 py-2 text-xs text-charcoal"
                  />
                  <button
                    type="button"
                    onClick={() => void handleConfirmFinalAmount()}
                    className="shrink-0 rounded-full bg-charcoal px-4 py-2 text-[11px] font-semibold text-champagne-light uppercase hover:bg-champagne-dark hover:text-white"
                  >
                    Confirm Order
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-5 space-y-3">
              <h3 className="font-display text-2xl font-semibold text-charcoal">
                Ordered Items &amp; Custom Print Files
              </h3>

              {itemsLoading ? (
                <p className="text-xs text-charcoal-soft">Loading items &amp; signed print links...</p>
              ) : (
                orderItems.map((item) => (
                  <div key={item.id} className="space-y-3 rounded-2xl border border-linen bg-white p-4 text-xs">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-charcoal">{item.product_name}</p>
                        <p className="text-charcoal-soft">
                          Qty: {item.quantity}{' '}
                          {item.variant_title ? `• Variant: ${item.variant_title}` : ''}
                        </p>
                        {item.custom_note ? (
                          <p className="mt-1 font-medium text-sage-dark">Note: {item.custom_note}</p>
                        ) : null}
                      </div>
                      <p className="font-bold text-charcoal">
                        {item.line_total_inr !== null
                          ? `INR ${Number(item.line_total_inr).toLocaleString('en-IN')}`
                          : 'Custom Quote'}
                      </p>
                    </div>

                    {item.designMeta ? (
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-champagne/30 bg-ivory p-3">
                        <div className="flex items-center gap-3">
                          {item.signedPrintPngUrl ? (
                            <img
                              src={item.signedPrintPngUrl}
                              alt="Customer customisation preview"
                              className="h-16 w-16 rounded-xl border border-linen object-cover"
                            />
                          ) : null}
                          <div>
                            <p className="flex items-center gap-1 font-semibold text-charcoal">
                              <Lock className="h-3.5 w-3.5 text-sage-dark" />
                              Authorised Private Customisation ({item.designMeta.editor_type})
                            </p>
                            <p className="text-charcoal-soft">
                              Print Resolution: {item.designMeta.print_width}&times;{item.designMeta.print_height} px
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {item.signedOriginalUrl ? (
                            <a
                              href={item.signedOriginalUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-full border border-linen bg-white px-3 py-1.5 font-semibold text-charcoal hover:border-champagne"
                            >
                              <Download className="h-3.5 w-3.5 text-champagne-dark" />
                              Original Photo
                            </a>
                          ) : null}
                          {item.signedPrintPngUrl ? (
                            <a
                              href={item.signedPrintPngUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-full bg-charcoal px-3 py-1.5 font-semibold text-champagne-light"
                            >
                              <Download className="h-3.5 w-3.5" />
                              Final Print PNG
                            </a>
                          ) : null}
                        </div>
                      </div>
                    ) : null}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
