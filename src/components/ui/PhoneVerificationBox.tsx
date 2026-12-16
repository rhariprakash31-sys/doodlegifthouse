import { useEffect, useMemo, useState } from 'react'
import { CheckCircle2, ExternalLink, Loader2, MessageCircle, ShieldCheck } from 'lucide-react'
import { BUSINESS_INFO } from '@/config/business'
import {
  createWhatsAppChallengeCode,
  validateIndianMobile,
} from '@/lib/phoneValidation'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { buildWhatsAppChatUrl } from '@/services/whatsapp'

export interface PhoneVerificationState {
  normalizedPhone: string
  method: 'none' | 'whatsapp_challenge' | 'sms_otp'
  challengeCode: string | null
  verified: boolean
}

interface PhoneVerificationBoxProps {
  phone: string
  onVerificationChange?: (state: PhoneVerificationState) => void
  compact?: boolean
}

export function PhoneVerificationBox({
  phone,
  onVerificationChange,
  compact = false,
}: PhoneVerificationBoxProps) {
  const check = useMemo(() => validateIndianMobile(phone), [phone])

  const [challengeCode, setChallengeCode] = useState<string | null>(null)
  const [waSentForPhone, setWaSentForPhone] = useState<string | null>(null)

  const [smsStep, setSmsStep] = useState<'idle' | 'sending' | 'awaiting_code' | 'verifying' | 'verified'>('idle')
  const [otpInput, setOtpInput] = useState('')
  const [smsNote, setSmsNote] = useState<string | null>(null)

  const waActive = check.valid && waSentForPhone === check.normalized && Boolean(challengeCode)
  const smsVerified = check.valid && smsStep === 'verified'

  useEffect(() => {
    onVerificationChange?.({
      normalizedPhone: check.normalized,
      method: smsVerified ? 'sms_otp' : waActive ? 'whatsapp_challenge' : 'none',
      challengeCode: waActive ? challengeCode : null,
      verified: smsVerified || waActive,
    })
  }, [check.normalized, waActive, smsVerified, challengeCode, onVerificationChange])

  if (!phone.trim()) {
    return (
      <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-charcoal-soft">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-champagne-dark" />
        Enter a 10-digit WhatsApp number to verify ownership before placing an order.
      </p>
    )
  }

  if (!check.valid) {
    return (
      <p role="alert" className="mt-1.5 text-[11px] font-medium text-crimson">
        {check.error}
      </p>
    )
  }

  const activeCode =
    waSentForPhone === check.normalized && challengeCode
      ? challengeCode
      : createWhatsAppChallengeCode(check.normalized)

  const waChallengeHref = buildWhatsAppChatUrl(
    [
      `DOODLE GIFT HOUSE – NUMBER VERIFICATION`,
      `Customer Mobile: +91 ${check.normalized}`,
      `Verification Ref: ${activeCode}`,
      `Please verify my WhatsApp number for orders and gift mockups.`,
    ].join('\n'),
  )

  const handleStartWhatsAppVerify = () => {
    const code = createWhatsAppChallengeCode(check.normalized)
    setChallengeCode(code)
    setWaSentForPhone(check.normalized)
    const href = buildWhatsAppChatUrl(
      [
        `DOODLE GIFT HOUSE – NUMBER VERIFICATION`,
        `Customer Mobile: +91 ${check.normalized}`,
        `Verification Ref: ${code}`,
        `Please verify my WhatsApp number for orders and gift mockups.`,
      ].join('\n'),
    )
    window.open(href, '_blank', 'noopener,noreferrer')
  }

  const handleRequestSmsOtp = async () => {
    if (!isSupabaseConfigured || !supabase) {
      setSmsNote('Live SMS OTP requires Supabase phone provider setup; use WhatsApp verification on the left.')
      return
    }
    setSmsStep('sending')
    setSmsNote(null)
    const { error } = await supabase.auth.signInWithOtp({
      phone: check.e164,
    })
    if (error) {
      setSmsStep('idle')
      setSmsNote(`SMS OTP unavailable (${error.message}). Please use WhatsApp Ownership Verification.`)
      return
    }
    setSmsStep('awaiting_code')
    setSmsNote(`6-digit OTP sent to ${check.e164}. Enter it below to verify.`)
  }

  const handleVerifySmsOtp = async () => {
    if (!supabase || otpInput.trim().length < 4) return
    setSmsStep('verifying')
    setSmsNote(null)
    const { error } = await supabase.auth.verifyOtp({
      phone: check.e164,
      token: otpInput.trim(),
      type: 'sms',
    })
    if (error) {
      setSmsStep('awaiting_code')
      setSmsNote(error.message)
      return
    }
    setSmsStep('verified')
    setSmsNote(`Mobile number ${check.e164} verified via OTP.`)
  }

  return (
    <div
      className={`mt-2 rounded-2xl border border-linen bg-ivory p-3 text-[11px] ${compact ? '' : 'space-y-2'}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-semibold text-sage-dark">
          {smsVerified ? (
            <>
              <CheckCircle2 className="h-3.5 w-3.5" />
              Verified Mobile ({check.e164})
            </>
          ) : waActive ? (
            <>
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
              WhatsApp Check Started &bull; Ref: <code className="font-bold">{challengeCode}</code>
            </>
          ) : (
            <>
              <ShieldCheck className="h-3.5 w-3.5 text-champagne-dark" />
              Valid format ({check.e164}) &bull; Verify ownership
            </>
          )}
        </span>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleStartWhatsAppVerify}
            className="inline-flex items-center gap-1 rounded-full bg-emerald-700 px-3 py-1 text-[10.5px] font-semibold text-white transition hover:bg-emerald-800"
          >
            <MessageCircle className="h-3 w-3" />
            {waActive ? 'Re-send on WhatsApp' : 'Verify via WhatsApp'}
          </button>

          {!smsVerified ? (
            <button
              type="button"
              onClick={() => void handleRequestSmsOtp()}
              disabled={smsStep === 'sending'}
              className="inline-flex items-center gap-1 rounded-full border border-linen bg-white px-2.5 py-1 text-[10.5px] font-semibold text-charcoal transition hover:border-champagne disabled:opacity-50"
            >
              {smsStep === 'sending' ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
              SMS OTP
            </button>
          ) : null}
        </div>
      </div>

      {waActive ? (
        <p className="text-charcoal-soft">
          Send the prefilled code <strong className="text-charcoal">{challengeCode}</strong> from your WhatsApp app to{' '}
          <a
            href={waChallengeHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 font-semibold text-champagne-dark underline"
          >
            {BUSINESS_INFO.whatsappDisplay}
            <ExternalLink className="h-2.5 w-2.5" />
          </a>{' '}
          so our studio confirms your number directly.
        </p>
      ) : null}

      {smsStep === 'awaiting_code' || smsStep === 'verifying' ? (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={otpInput}
            onChange={(e) => setOtpInput(e.target.value)}
            placeholder="Enter 6-digit OTP"
            className="w-36 rounded-lg border border-linen bg-white px-2.5 py-1 text-xs text-charcoal focus:border-champagne focus:outline-none"
          />
          <button
            type="button"
            onClick={() => void handleVerifySmsOtp()}
            disabled={smsStep === 'verifying'}
            className="rounded-lg bg-charcoal px-3 py-1 text-[11px] font-semibold text-ivory hover:bg-champagne-dark disabled:opacity-50"
          >
            {smsStep === 'verifying' ? 'Checking...' : 'Confirm OTP'}
          </button>
        </div>
      ) : null}

      {smsNote ? <p className="text-[11px] text-charcoal-soft">{smsNote}</p> : null}
    </div>
  )
}
