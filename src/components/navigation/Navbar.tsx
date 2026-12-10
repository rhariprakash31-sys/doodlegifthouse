import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Heart, Menu, Search, ShoppingBag, Sparkles, X } from 'lucide-react'
import { Link, NavLink } from 'react-router'
import { SearchModal } from '@/components/navigation/SearchModal'
import { useCart } from '@/features/cart/useCart'
import { useSiteContent } from '@/features/siteContent/useSiteContent'
import { useWishlist } from '@/features/wishlist/useWishlist'
import { env } from '@/lib/env'

const navLinks = [
  { to: '/', label: 'Home' },
  { to: '/shop', label: 'Shop' },
  { to: '/personalised-gifts', label: 'Personalised Gifts' },
  { to: '/blank-products', label: 'Blank Supplies' },
  { to: '/customize', label: 'Photo Studio' },
  { to: '/contact', label: 'Contact' },
  { to: '/admin', label: 'Admin' },
] as const

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const { totalCount: cartCount } = useCart()
  const { totalCount: wishlistCount, setDrawerOpen } = useWishlist()
  const { getText } = useSiteContent()

  return (
    <>
      <div className="bg-charcoal px-4 py-2 text-center text-[11px] font-medium tracking-widest text-champagne-light uppercase">
        {getText('announcement_bar')}
      </div>

      <header className="sticky top-0 z-40 border-b border-linen bg-ivory/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-3 sm:gap-4 sm:px-6 sm:py-3.5 lg:px-8">
          <Link to="/" className="flex min-w-0 items-center gap-2 text-charcoal sm:gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-champagne/40 bg-charcoal text-champagne sm:h-10 sm:w-10">
              <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </span>
            <div className="min-w-0">
              <span className="font-display block whitespace-nowrap text-[11px] leading-none font-bold tracking-tight uppercase sm:text-xl sm:tracking-wider">
                {env.brandName}
              </span>
              <span className="hidden text-[10px] tracking-[0.2em] text-charcoal-soft uppercase sm:block">
                3D Gifting &amp; Sublimation Atelier
              </span>
            </div>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-6 lg:flex">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `relative py-1 text-sm font-medium transition-colors ${
                    isActive
                      ? 'text-champagne-dark after:absolute after:right-0 after:bottom-0 after:left-0 after:h-0.5 after:rounded-full after:bg-champagne'
                      : 'text-charcoal-soft hover:text-charcoal'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-1 sm:gap-2.5">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false)
                setSearchOpen(true)
              }}
              aria-label="Open product search"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-linen bg-white text-charcoal transition hover:border-champagne hover:text-champagne-dark sm:h-10 sm:w-10"
            >
              <Search className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileOpen(false)
                setDrawerOpen(true)
              }}
              aria-label="Open wishlist"
              className="relative inline-flex h-8 w-8 items-center justify-center rounded-full border border-linen bg-white text-charcoal transition hover:border-champagne hover:text-champagne-dark sm:h-10 sm:w-10"
            >
              <Heart className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              {wishlistCount > 0 ? (
                <span className="absolute -top-1 -right-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-sage-dark px-1 text-[9.5px] font-bold text-white sm:h-5 sm:min-w-5 sm:text-[10px]">
                  {wishlistCount}
                </span>
              ) : null}
            </button>

            <Link
              to="/cart"
              aria-label="View shopping cart"
              className="inline-flex h-8 items-center gap-1 rounded-full bg-charcoal px-2.5 text-xs font-semibold tracking-wide text-ivory transition hover:bg-champagne-dark sm:h-10 sm:gap-2 sm:px-4"
            >
              <ShoppingBag className="h-3.5 w-3.5 text-champagne-light sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">Cart</span>
              <span className="rounded-full bg-champagne px-1.5 py-0.5 text-[10.5px] font-bold text-charcoal sm:text-[11px]">
                {cartCount}
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-linen bg-white text-charcoal sm:h-10 sm:w-10 lg:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileOpen ? (
            <motion.nav
              aria-label="Mobile"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden border-t border-linen bg-ivory lg:hidden"
            >
              <div className="flex flex-col gap-1.5 px-4 py-4">
                {navLinks.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `rounded-xl px-4 py-2.5 text-sm font-medium ${
                        isActive ? 'bg-champagne/15 text-champagne-dark' : 'text-charcoal hover:bg-ivory-deep'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </div>
            </motion.nav>
          ) : null}
        </AnimatePresence>
      </header>

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  )
}
