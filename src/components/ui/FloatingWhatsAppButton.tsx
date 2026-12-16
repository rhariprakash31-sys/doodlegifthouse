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
      title={`Chat with ${BUSINESS_INFO.name} on WhatsApp`}
      className="fixed right-4 bottom-4 z-40 inline-flex h-12 w-12 items-center justify-center rounded-full border border-emerald-600/30 bg-emerald-700 text-white shadow-lg transition hover:scale-105 hover:bg-emerald-800 sm:right-5 sm:bottom-5"
    >
      <MessageCircle className="h-5 w-5 shrink-0" />
    </a>
  )
}
