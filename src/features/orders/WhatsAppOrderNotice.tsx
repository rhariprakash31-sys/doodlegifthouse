import { Clock, CreditCard, MessageCircle } from 'lucide-react'

export function WhatsAppOrderNotice() {
  return (
    <div className="space-y-2.5 rounded-2xl border border-sage/35 bg-sage-soft/75 p-4 text-xs text-charcoal">
      <div className="flex items-start gap-2.5">
        <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-sage-dark" />
        <div>
          <p className="font-semibold text-charcoal">Manual Admin Confirmation Required</p>
          <p className="mt-0.5 leading-relaxed text-charcoal-soft">
            Sending your summary on WhatsApp submits an enquiry only. Our studio reviews artwork, stock, and
            shipping before manually confirming your final order amount.
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-sage/20 pt-2 text-[11px] text-charcoal-soft">
        <span className="inline-flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 text-champagne-dark" />
          Status on submit: Pending WhatsApp
        </span>
        <span aria-hidden="true">&bull;</span>
        <span className="inline-flex items-center gap-1.5">
          <CreditCard className="h-3.5 w-3.5 text-champagne-dark" />
          Online payments coming in Phase 2
        </span>
      </div>
    </div>
  )
}
