function parseOptionalNumber(raw: string | undefined): number | null {
  if (!raw || !raw.trim()) return null
  const n = Number(raw.trim())
  return Number.isFinite(n) && n >= 0 ? n : null
}

const rawWhatsapp = (import.meta.env.VITE_WHATSAPP_NUMBER ?? '').replace(/[^\d]/g, '')

export const env = {
  supabaseUrl: (import.meta.env.VITE_SUPABASE_URL ?? '').trim(),
  supabaseAnonKey: (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim(),
  whatsappNumber: rawWhatsapp,
  isWhatsappConfigured: rawWhatsapp.length >= 8,
  brandName: (import.meta.env.VITE_BRAND_NAME ?? 'DOODLE GIFT HOUSE').trim(),
  standardShippingInr: parseOptionalNumber(import.meta.env.VITE_STANDARD_SHIPPING_INR),
  freeShippingThresholdInr: parseOptionalNumber(import.meta.env.VITE_FREE_SHIPPING_THRESHOLD_INR),
} as const
