import { useState } from 'react'
import type { ModelPreset } from '@/types'

interface PlaceholderVisualProps {
  label: string
  preset?: ModelPreset
  accentHex?: string
  aspectClassName?: string
  compact?: boolean
  imageUrl?: string | null
  imageAlt?: string
}

function StudioSilhouette({
  preset,
  accentHex,
  compact,
}: {
  preset: ModelPreset
  accentHex: string
  compact: boolean
}) {
  const sizeClass = compact ? 'h-11 w-14' : 'h-16 w-20 sm:h-[72px] sm:w-[88px] drop-shadow-sm'

  if (preset === 'mug') {
    return (
      <svg viewBox="0 0 120 100" className={sizeClass} aria-hidden="true">
        <ellipse cx="52" cy="84" rx="28" ry="6" fill="rgba(31,29,26,0.10)" />
        <path
          d="M78 36h10a12 12 0 0 1 0 24H78"
          fill="none"
          stroke={accentHex}
          strokeWidth="6"
          strokeLinecap="round"
        />
        <rect x="26" y="22" width="52" height="58" rx="8" fill="#ffffff" stroke={accentHex} strokeWidth="2.5" />
        <rect x="33" y="34" width="38" height="32" rx="4" fill={accentHex} fillOpacity="0.16" />
        <ellipse cx="52" cy="22" rx="26" ry="5" fill="#faf7f2" stroke={accentHex} strokeWidth="2" />
      </svg>
    )
  }

  if (preset === 'tumbler') {
    return (
      <svg viewBox="0 0 120 100" className={sizeClass} aria-hidden="true">
        <ellipse cx="60" cy="86" rx="22" ry="5" fill="rgba(31,29,26,0.10)" />
        <rect x="48" y="14" width="24" height="10" rx="3" fill="#1f1d1a" />
        <path d="M44 24h32l4 10v48a4 4 0 0 1-4 4H44a4 4 0 0 1-4-4V34z" fill="#ffffff" stroke={accentHex} strokeWidth="2.5" />
        <rect x="46" y="42" width="28" height="28" rx="3" fill={accentHex} fillOpacity="0.18" />
      </svg>
    )
  }

  if (preset === 'cushion') {
    return (
      <svg viewBox="0 0 120 100" className={sizeClass} aria-hidden="true">
        <ellipse cx="60" cy="85" rx="34" ry="6" fill="rgba(31,29,26,0.10)" />
        <path
          d="M24 24 Q60 16 96 24 Q102 52 96 78 Q60 86 24 78 Q18 52 24 24 Z"
          fill="#ffffff"
          stroke={accentHex}
          strokeWidth="2.5"
        />
        <rect x="36" y="32" width="48" height="36" rx="6" fill={accentHex} fillOpacity="0.16" />
      </svg>
    )
  }

  if (preset === 'plaque') {
    return (
      <svg viewBox="0 0 120 100" className={sizeClass} aria-hidden="true">
        <ellipse cx="60" cy="86" rx="34" ry="5" fill="rgba(31,29,26,0.10)" />
        <rect x="22" y="20" width="76" height="58" rx="6" fill="#ffffff" stroke={accentHex} strokeWidth="4" />
        <rect x="31" y="29" width="58" height="40" rx="2" fill={accentHex} fillOpacity="0.15" />
        <circle cx="46" cy="43" r="5" fill={accentHex} fillOpacity="0.55" />
        <path d="M35 65 L52 48 L64 58 L74 50 L85 65 Z" fill={accentHex} fillOpacity="0.32" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 120 100" className={sizeClass} aria-hidden="true">
      <ellipse cx="60" cy="85" rx="30" ry="6" fill="rgba(31,29,26,0.10)" />
      <rect x="28" y="34" width="64" height="46" rx="6" fill="#ffffff" stroke={accentHex} strokeWidth="2.5" />
      <rect x="24" y="26" width="72" height="12" rx="4" fill="#faf7f2" stroke={accentHex} strokeWidth="2.5" />
      <line x1="60" y1="26" x2="60" y2="80" stroke={accentHex} strokeWidth="3.5" />
      <path d="M60 26 C49 16 42 26 54 26 M60 26 C71 16 78 26 66 26" fill="none" stroke={accentHex} strokeWidth="2.5" />
    </svg>
  )
}

export function PlaceholderVisual({
  label,
  preset = 'giftbox',
  accentHex = '#c5a059',
  aspectClassName = 'aspect-[4/3]',
  compact = false,
  imageUrl,
  imageAlt,
}: PlaceholderVisualProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const cleanLabel = label.replace(/^Placeholder\s*[•·-]\s*/i, '').replace(/^Temp Category Visual\s*[•·-]\s*/i, '')
  const showPhoto = Boolean(imageUrl) && failedUrl !== imageUrl

  if (showPhoto && imageUrl) {
    return (
      <div
        className={`relative flex w-full items-center justify-center overflow-hidden rounded-2xl border border-linen bg-white p-2 ${aspectClassName}`}
      >
        <img
          src={imageUrl}
          alt={imageAlt || cleanLabel}
          loading="lazy"
          decoding="async"
          onError={() => setFailedUrl(imageUrl)}
          className="h-full w-full object-contain object-center transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>
    )
  }

  return (
    <div
      className={`relative flex w-full flex-col items-center justify-center overflow-hidden rounded-2xl border border-linen bg-gradient-to-br from-ivory via-white to-ivory-deep text-center ${
        compact ? 'p-2' : 'px-4 pt-9 pb-3'
      } ${aspectClassName}`}
    >
      <div
        className="pointer-events-none absolute -top-12 -right-12 h-36 w-36 rounded-full opacity-20 blur-2xl"
        style={{ backgroundColor: accentHex }}
      />
      <div
        className="pointer-events-none absolute -bottom-10 -left-10 h-28 w-28 rounded-full bg-sage opacity-15 blur-2xl"
      />

      <div className={`relative z-10 flex w-full min-w-0 flex-col items-center justify-center ${compact ? 'gap-1' : 'gap-1.5'}`}>
        <div className={compact ? '' : 'transition-transform duration-300 group-hover:scale-105'}>
          <StudioSilhouette preset={preset} accentHex={accentHex} compact={compact} />
        </div>

        <p
          className={`w-full min-w-0 font-medium text-charcoal-soft ${
            compact ? 'truncate px-1 text-[9.5px] leading-tight' : 'line-clamp-1 max-w-[13rem] text-[11px]'
          }`}
          title={cleanLabel}
        >
          {cleanLabel}
        </p>

        {!compact ? (
          <span className="text-[9px] font-semibold tracking-[0.16em] text-charcoal-soft/65 uppercase">
            Studio Visual Preview
          </span>
        ) : null}
      </div>
    </div>
  )
}
