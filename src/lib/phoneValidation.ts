export interface PhoneValidationResult {
  valid: boolean
  normalized: string
  e164: string
  error?: string
}

const BLOCKED_DUMMY_NUMBERS = new Set([
  '9999999999',
  '9876543210',
  '9876501234',
  '9000000000',
  '9999900000',
  '8888888888',
  '7777777777',
  '6666666666',
  '9898989898',
  '9191919191',
  '9090909090',
])

export function normalizeIndianMobile(raw: string): string {
  const digits = raw.replace(/[^\d]/g, '')
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2)
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1)
  }
  return digits
}

function isRepeatedOrSequential(digits: string): boolean {
  if (/^(\d)\1{9}$/.test(digits)) return true
  if (/^(\d{2})\1{4}$/.test(digits)) return true
  if (BLOCKED_DUMMY_NUMBERS.has(digits)) return true
  let asc = true
  let desc = true
  for (let i = 1; i < digits.length; i++) {
    const prev = Number(digits[i - 1])
    const curr = Number(digits[i])
    if (curr !== (prev + 1) % 10) asc = false
    if (curr !== (prev + 9) % 10) desc = false
  }
  return asc || desc
}

export function validateIndianMobile(raw: string): PhoneValidationResult {
  const normalized = normalizeIndianMobile(raw)
  const e164 = normalized.length === 10 ? `+91${normalized}` : ''

  if (!normalized) {
    return {
      valid: false,
      normalized,
      e164,
      error: 'Please enter a 10-digit WhatsApp / mobile number.',
    }
  }

  if (!/^[6-9]\d{9}$/.test(normalized)) {
    return {
      valid: false,
      normalized,
      e164,
      error: 'Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.',
    }
  }

  if (isRepeatedOrSequential(normalized)) {
    return {
      valid: false,
      normalized,
      e164,
      error: 'Please enter your active personal or business WhatsApp number (dummy patterns are blocked).',
    }
  }

  return {
    valid: true,
    normalized,
    e164,
  }
}

export function createWhatsAppChallengeCode(phone10: string): string {
  const tail = phone10.slice(-4) || '0000'
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase()
  return `DGH-${tail}-${rand}`
}
