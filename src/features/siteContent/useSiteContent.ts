import { createContext, useContext } from 'react'

export interface SiteContentEntry {
  key: string
  section: string
  label: string
  value: string
}

export const DEFAULT_SITE_CONTENT: SiteContentEntry[] = [
  {
    key: 'announcement_bar',
    section: 'Header',
    label: 'Top Announcement Banner',
    value: 'Thoughtfully Gifted | Personalised Creations | Corporate Gifting',
  },
  {
    key: 'hero_badge',
    section: 'Hero',
    label: 'Hero Eyebrow Badge',
    value: 'PREMIUM GIFT MANUFACTURER',
  },
  {
    key: 'hero_title',
    section: 'Hero',
    label: 'Hero Main Headline',
    value: 'Every Gift Has a Story.',
  },
  {
    key: 'hero_title_accent',
    section: 'Hero',
    label: 'Hero Accent Headline',
    value: 'Make Yours Unforgettable.',
  },
  {
    key: 'hero_subtitle',
    section: 'Hero',
    label: 'Hero Subtitle',
    value:
      'Discover thoughtfully designed personalised gifts, beautiful keepsakes and meaningful creations made to make every occasion special.',
  },
  {
    key: 'corporate_title',
    section: 'Corporate',
    label: 'Corporate Gifting Headline',
    value: 'Make Your Brand More Memorable.',
  },
  {
    key: 'corporate_subtitle',
    section: 'Corporate',
    label: 'Corporate Gifting Subtitle',
    value:
      'Curated corporate gift sets, employee kits, business diaries, custom bottles, promotional gifts, and bulk gift orders — expertly branded and dispatched across India.',
  },
  {
    key: 'whatsapp_cta_title',
    section: 'Contact',
    label: 'WhatsApp Concierge Headline',
    value: 'Need Custom Artwork Advice or Wholesale Carton Rates?',
  },
  {
    key: 'whatsapp_cta_subtitle',
    section: 'Contact',
    label: 'WhatsApp Concierge Subtitle',
    value:
      'Chat directly with our studio team on WhatsApp. Share your photo, occasion date, or bulk gift list and receive instant confirmation.',
  },
  {
    key: 'studio_hours',
    section: 'Contact',
    label: 'Studio Operating Hours',
    value:
      'Monday – Saturday: 10:00 AM to 7:30 PM IST. Same-day digital artwork proofs for orders placed before 4:00 PM.',
  },
  {
    key: 'dispatch_info',
    section: 'Contact',
    label: 'Dispatch Information',
    value:
      'Protective foam-partitioned packaging for individual gifts and multi-carton bulk gift shipments.',
  },
]

export interface SiteContentContextValue {
  entries: SiteContentEntry[]
  getText: (key: string) => string
  refreshContent: () => Promise<void>
  saveContentEntries: (updates: SiteContentEntry[]) => Promise<{ error: string | null }>
}

export const SiteContentContext = createContext<SiteContentContextValue | null>(null)

export function useSiteContent(): SiteContentContextValue {
  const ctx = useContext(SiteContentContext)
  if (!ctx) {
    throw new Error('useSiteContent must be used within a SiteContentProvider')
  }
  return ctx
}
