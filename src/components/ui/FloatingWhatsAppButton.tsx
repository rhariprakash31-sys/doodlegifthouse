import { MessageCircle } from 'lucide-react'
import { useLocation } from 'react-router'
import { BUSINESS_INFO } from '@/config/business'
import { buildWhatsAppChatUrl } from '@/services/whatsapp'

export function FloatingWhatsAppButton() {
  const location = useLocation()
  if (location.pathname.startsWith('/admin')) return null

  const href = buildWhatsAppChatUrl(
    `Hello ${BUSINESS_INFO.name}, I would like assistance with an order or custom gift.`,
  )

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Chat with ${BUSINESS_INFO.name} on WhatsApp`}
      className="fixed right-4 bottom-4 z-40 inline-flex items-center gap-2 rounded-full border border-emerald-600/30 bg-emerald-700 px-4 py-3 text-xs font-semibold tracking-wider text-white uppercase shadow-lg transition hover:scale-[1.03] hover:bg-emerald-800 sm:right-6 sm:bottom-6"
    >
      <MessageCircle className="h-4 w-4 shrink-0" />
      <span className="hidden sm:inline">WhatsApp Us</span>
    </a>
  )
}
