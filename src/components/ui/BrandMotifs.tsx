interface BrandLogoMarkProps {
  size?: 'xs' | 'sm' | 'md' | 'lg'
  surface?: 'light' | 'dark'
  className?: string
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoMarkProps['size']>, string> = {
  xs: 'h-9 w-9 p-0.5',
  sm: 'h-11 w-11 p-0.5',
  md: 'h-14 w-14 p-1',
  lg: 'h-16 w-16 p-1 sm:h-[72px] sm:w-[72px]',
}

/**
 * Displays the authentic circular Doodle Gift House emblem while preserving
 * strict 1:1 proportions, transparent breathing room, and surface contrast.
 */
export function BrandLogoMark({
  size = 'sm',
  surface = 'light',
  className = '',
}: BrandLogoMarkProps) {
  const ringClass =
    surface === 'dark'
      ? 'bg-white ring-2 ring-champagne-light/40 shadow-md'
      : 'bg-white ring-2 ring-champagne/25 shadow-2xs'

  return (
    <img
      src="/images/brand/logo.png"
      alt="DOODLE GIFT HOUSE Logo"
      className={`aspect-square shrink-0 rounded-full object-contain ${SIZE_CLASSES[size]} ${ringClass} ${className}`}
    />
  )
}

/**
 * Editorial section divider inspired by the logo's outer dual-ring lines
 * and four-point crimson diamond star emblem.
 */
export function LogoSectionDivider({ className = '' }: { className?: string }) {
  return (
    <div className={`mx-auto flex w-full max-w-xs items-center gap-3 ${className}`} aria-hidden="true">
      <span className="h-px flex-1 bg-gradient-to-r from-transparent via-champagne/35 to-champagne/60" />
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-crimson">
        <path
          d="M12 2 L14.8 9.2 L22 12 L14.8 14.8 L12 22 L9.2 14.8 L2 12 L9.2 9.2 Z"
          fill="currentColor"
        />
      </svg>
      <span className="h-px flex-1 bg-gradient-to-l from-transparent via-champagne/35 to-champagne/60" />
    </div>
  )
}
