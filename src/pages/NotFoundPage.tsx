import { Link } from 'react-router'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

export function NotFoundPage() {
  useDocumentTitle('Page Not Found')

  return (
    <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-linen bg-white p-12 text-center shadow-2xs">
        <p className="text-xs font-semibold tracking-[0.22em] text-champagne-dark uppercase">404</p>
        <h1 className="font-display mt-2 text-4xl font-semibold text-charcoal">Page not found</h1>
        <p className="mt-3 text-sm text-charcoal-soft">
          The page you requested does not exist in DOODLE GIFT HOUSE.
        </p>
        <Link
          to="/"
          className="mt-7 inline-flex rounded-full bg-charcoal px-7 py-3 text-xs font-semibold tracking-widest text-ivory uppercase transition hover:bg-champagne-dark"
        >
          Return Home
        </Link>
      </div>
    </div>
  )
}
