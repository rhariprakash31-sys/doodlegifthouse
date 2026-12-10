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
    value: 'Thoughtfully Gifted. Beautifully Remembered. • B2C Personalised Studio & B2B Sublimation Blanks',
  },
  {
    key: 'hero_badge',
    section: 'Hero',
    label: 'Hero Eyebrow Badge',
    value: '3D Personalised Gifting & Sublimation Studio',
  },
  {
    key: 'hero_title',
    section: 'Hero',
    label: 'Hero Main Headline',
    value: 'Thoughtfully Gifted.',
  },
  {
    key: 'hero_title_accent',
    section: 'Hero',
    label: 'Hero Accent Headline',
    value: 'Beautifully Remembered.',
  },
  {
    key: 'hero_subtitle',
    section: 'Hero',
    label: 'Hero Subtitle',
    value:
      'Preview custom keepsakes in interactive 3D before ordering, or source studio-grade blanks, heat presses, DTF films, and sublimation supplies.',
  },
  {
    key: 'corporate_title',
    section: 'Corporate',
    label: 'Corporate Gifting Headline',
    value: 'Bespoke Branded Hampers for Teams, Clients & Milestones',
  },
  {
    key: 'corporate_subtitle',
    section: 'Corporate',
    label: 'Corporate Gifting Subtitle',
    value:
      'Browse verified 2-in-1, 3-in-1, 4-in-1 gift sets and leather combos ready for custom monogramming, UV printing, and festive presentation packaging.',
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
      'Chat directly with our studio team on WhatsApp. Share your photo, occasion date, or blank sublimation supply list and receive instant confirmation.',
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
      'Protective foam-partitioned packaging for individual gifts and multi-carton B2B sublimation shipments.',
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
