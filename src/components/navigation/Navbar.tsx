import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, Heart, Menu, Search, ShoppingBag, Sparkles, User, X } from 'lucide-react'
import { Link, NavLink } from 'react-router'
import { SearchModal } from '@/components/navigation/SearchModal'
import { BrandLogoMark } from '@/components/ui/BrandMotifs'
import { useCustomerAuth } from '@/features/auth/useCustomerAuth'
import { useCart } from '@/features/cart/useCart'
import { useSiteContent } from '@/features/siteContent/useSiteContent'
import { useWishlist } from '@/features/wishlist/useWishlist'
import { env } from '@/lib/env'

interface DropdownItem {
  label: string
  to: string
  description?: string
}

const SHOP_DROPDOWN: DropdownItem[] = [
  { label: 'All Gift Items (299)', to: '/shop', description: 'Complete verified catalogue' },
  {
    label: 'Corporate Gift Sets',
    to: '/shop?category=Corporate+gift+sets&segment=finished',
    description: 'Executive 2-in-1 to 4-in-1 hampers',
  },
  {
    label: 'Bottles & Drinkware',
    to: '/shop?category=Custom+sippers+and+bottles&segment=finished',
    description: 'Copper flasks, vacuum mugs & sippers',
  },
  {
    label: 'Diaries & Notebooks',
    to: '/shop?category=Diaries+and+notebooks&segment=finished',
    description: 'Hardbound organisers & folios',
  },
  {
    label: 'Pens & Desk Gifts',
    to: '/shop?category=Pens+and+desk+gifts&segment=finished',
    description: 'Engraved pens & executive clocks',
  },
  {
    label: 'Apparel & Event Bags',
    to: '/shop?category=Custom+T-shirts&segment=finished',
    description: 'Custom tees, caps, totes & pouches',
  },
]

const PERSONALISED_DROPDOWN: DropdownItem[] = [
  { label: 'All Personalised Gifts (259)', to: '/personalised-gifts', description: 'Ready-to-gift custom creations' },
  {
    label: 'Personalised Mugs',
    to: '/shop?category=Personalised+mugs&segment=finished',
    description: '3-tone, magic & heart-handle mugs',
  },
  {
    label: 'Photo Frames & LED Lamps',
    to: '/shop?category=Photo+frames+and+LED+lamps&segment=finished',
    description: 'Crystal lamps, magic mirrors & slates',
  },
  {
    label: 'Custom Cushions & Pillows',
    to: '/shop?category=Custom+cushions+and+pillows&segment=finished',
    description: 'Magic sequin & heart photo cushions',
  },
  {
    label: 'Personalised Keychains',
    to: '/shop?category=Personalised+keychains&segment=finished',
    description: 'Laser-engraved leatherette & metal',
  },
  {
    label: 'Custom Gift Boxes',
    to: '/shop?category=Custom+gift+boxes&segment=finished',
    description: 'Ribbon-ready festive presentation boxes',
  },
]

const BLANK_DROPDOWN: DropdownItem[] = [
  { label: 'All Blank Gift Items (40)', to: '/blank-products', description: 'Wholesale unprinted studio stock' },
  {
    label: 'Blank Mugs',
    to: '/shop?category=Blank+mugs&segment=blank',
    description: 'AAA white, magic & 2-tone blanks',
  },
  {
    label: 'Blank Sippers',
    to: '/shop?category=Blank+sippers&segment=blank',
    description: '600 ml & 750 ml sublimation bottles',
  },
  {
    label: 'Blank Cushions',
    to: '/shop?category=Blank+cushions&segment=blank',
    description: 'Plush fur & square pillow blanks',
  },
  {
    label: 'Blank Photo Frames',
    to: '/shop?category=Blank+photo+frames&segment=blank',
    description: 'Chiselled rock slates & plaques',
  },
  {
    label: 'Blank Keychains & Tees',
    to: '/shop?category=Blank+metal+keychains&segment=blank',
    description: 'Metal keychains & bio-washed blank tees',
  },
]

type DropdownKey = 'shop' | 'personalised' | 'blank' | null

function NavDropdownMenu({
  label,
  to,
  items,
  menuKey,
  openMenu,
  setOpenMenu,
}: {
  label: string
  to: string
  items: DropdownItem[]
  menuKey: Exclude<DropdownKey, null>
  openMenu: DropdownKey
  setOpenMenu: (key: DropdownKey) => void
}) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isOpen = openMenu === menuKey

  const handleEnter = () => {
    if (timerRef.current) clearTimeout(timerRef.current)
    setOpenMenu(menuKey)
  }

  const handleLeave = () => {
    timerRef.current = setTimeout(() => setOpenMenu(null), 130)
  }

  return (
    <div
      className="relative"
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
    >
      <div className="flex items-center gap-0.5">
        <NavLink
          to={to}
          className={({ isActive }) =>
            `relative whitespace-nowrap py-1 text-[12px] font-semibold transition-colors xl:text-[13.5px] ${
              isActive
                ? 'text-champagne after:absolute after:right-0 after:bottom-0 after:left-0 after:h-0.5 after:rounded-full after:bg-champagne'
                : 'text-charcoal-soft hover:text-champagne'
            }`
          }
        >
          {label}
        </NavLink>
        <button
          type="button"
          aria-label={`Toggle ${label} menu`}
          aria-expanded={isOpen}
          onClick={() => setOpenMenu(isOpen ? null : menuKey)}
          className="rounded-full p-0.5 text-charcoal-soft transition hover:text-champagne"
        >
          <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${isOpen ? 'rotate-180 text-champagne' : ''}`} />
        </button>
      </div>

      <AnimatePresence>
        {isOpen ? (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="shadow-card-hover absolute top-full left-0 z-50 mt-2.5 w-72 rounded-2xl border border-linen bg-white p-2"
          >
            <div className="space-y-0.5">
              {items.map((entry, idx) => (
                <Link
                  key={entry.to}
                  to={entry.to}
                  onClick={() => setOpenMenu(null)}
                  className={`block rounded-xl px-3.5 py-2.5 transition ${
                    idx === 0
                      ? 'bg-champagne-light/45 text-champagne hover:bg-champagne-light/70'
                      : 'text-charcoal hover:bg-ivory'
                  }`}
                >
                  <p className="text-xs font-bold">{entry.label}</p>
                  {entry.description ? (
                    <p className="mt-0.5 text-[11px] text-charcoal-soft">{entry.description}</p>
                  ) : null}
                </Link>
              ))}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [mobileSection, setMobileSection] = useState<DropdownKey>('shop')
  const [searchOpen, setSearchOpen] = useState(false)
  const [openMenu, setOpenMenu] = useState<DropdownKey>(null)
  const { totalCount: cartCount, setDrawerOpen: setCartDrawerOpen } = useCart()
  const { totalCount: wishlistCount, setDrawerOpen: setWishlistDrawerOpen } = useWishlist()
  const { user, profile } = useCustomerAuth()
  const { getText } = useSiteContent()

  const firstName =
    profile?.full_name?.trim().split(/\s+/)[0] ||
    (typeof user?.user_metadata?.full_name === 'string'
      ? user.user_metadata.full_name.trim().split(/\s+/)[0]
      : '') ||
    user?.email?.split('@')[0] ||
    null

  return (
    <>
      <div className="bg-gradient-to-r from-champagne-dark via-champagne to-champagne-dark px-4 py-2 text-center text-[11px] font-semibold tracking-[0.18em] text-white uppercase">
        <span className="inline-flex items-center gap-2">
          <span className="h-1.5 w-1.5 rotate-45 rounded-[1px] bg-crimson" aria-hidden="true" />
          {getText('announcement_bar') || 'Thoughtfully Gifted | Personalised Creations | Corporate Gifting'}
          <span className="h-1.5 w-1.5 rotate-45 rounded-[1px] bg-crimson" aria-hidden="true" />
        </span>
      </div>

      <header className="sticky top-0 z-40 border-b border-linen bg-white/95 shadow-2xs backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-2.5 py-2.5 sm:gap-2.5 sm:px-5 sm:py-3 lg:px-6 xl:px-8">
          <Link to="/" className="flex shrink-0 items-center gap-1.5 text-charcoal sm:gap-2.5">
            <BrandLogoMark size="sm" surface="light" className="!h-8 !w-8 sm:!h-9.5 sm:!w-9.5 xl:!h-11 xl:!w-11" />
            <div>
              <span className="font-display block whitespace-nowrap text-[10.5px] leading-none font-extrabold tracking-tight text-champagne uppercase sm:text-sm sm:tracking-normal xl:text-lg xl:tracking-wider">
                {env.brandName}
              </span>
              <span className="hidden whitespace-nowrap text-[8.5px] font-bold tracking-[0.12em] text-crimson uppercase sm:mt-0.5 sm:block xl:text-[9px] xl:tracking-[0.18em]">
                Premium Gift Manufacturer
              </span>
            </div>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-2 lg:flex xl:gap-5">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `relative whitespace-nowrap py-1 text-[12px] font-semibold transition-colors xl:text-[13.5px] ${
                  isActive
                    ? 'text-champagne after:absolute after:right-0 after:bottom-0 after:left-0 after:h-0.5 after:rounded-full after:bg-champagne'
                    : 'text-charcoal-soft hover:text-champagne'
                }`
              }
            >
              Home
            </NavLink>

            <NavDropdownMenu
              label="Shop"
              to="/shop"
              items={SHOP_DROPDOWN}
              menuKey="shop"
              openMenu={openMenu}
              setOpenMenu={setOpenMenu}
            />

            <NavDropdownMenu
              label="Personalised Gifts"
              to="/personalised-gifts"
              items={PERSONALISED_DROPDOWN}
              menuKey="personalised"
              openMenu={openMenu}
              setOpenMenu={setOpenMenu}
            />

            <NavDropdownMenu
              label="Blank Gifts"
              to="/blank-products"
              items={BLANK_DROPDOWN}
              menuKey="blank"
              openMenu={openMenu}
              setOpenMenu={setOpenMenu}
            />

            <NavLink
              to="/customize"
              className={({ isActive }) =>
                `relative inline-flex items-center gap-1 whitespace-nowrap py-1 text-[12px] font-semibold transition-colors xl:text-[13.5px] ${
                  isActive
                    ? 'text-champagne after:absolute after:right-0 after:bottom-0 after:left-0 after:h-0.5 after:rounded-full after:bg-champagne'
                    : 'text-charcoal-soft hover:text-champagne'
                }`
              }
            >
              <Sparkles className="h-3 w-3 text-crimson xl:h-3.5 xl:w-3.5" />
              Photo Studio
            </NavLink>

            <NavLink
              to="/about"
              className={({ isActive }) =>
                `relative whitespace-nowrap py-1 text-[12px] font-semibold transition-colors xl:text-[13.5px] ${
                  isActive
                    ? 'text-champagne after:absolute after:right-0 after:bottom-0 after:left-0 after:h-0.5 after:rounded-full after:bg-champagne'
                    : 'text-charcoal-soft hover:text-champagne'
                }`
              }
            >
              About Us
            </NavLink>

            <NavLink
              to="/contact"
              className={({ isActive }) =>
                `relative whitespace-nowrap py-1 text-[12px] font-semibold transition-colors xl:text-[13.5px] ${
                  isActive
                    ? 'text-champagne after:absolute after:right-0 after:bottom-0 after:left-0 after:h-0.5 after:rounded-full after:bg-champagne'
                    : 'text-charcoal-soft hover:text-champagne'
                }`
              }
            >
              Contact
            </NavLink>
          </nav>

          <div className="flex shrink-0 items-center gap-1 xl:gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false)
                setSearchOpen(true)
              }}
              aria-label="Open product search"
              className="inline-flex h-7.5 w-7.5 items-center justify-center rounded-full border border-linen bg-ivory text-charcoal transition hover:border-champagne hover:text-champagne sm:h-9.5 sm:w-9.5"
            >
              <Search className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileOpen(false)
                setWishlistDrawerOpen(true)
              }}
              aria-label="Open wishlist"
              className="relative inline-flex h-7.5 w-7.5 items-center justify-center rounded-full border border-linen bg-ivory text-charcoal transition hover:border-champagne hover:text-champagne sm:h-9.5 sm:w-9.5"
            >
              <Heart className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              {wishlistCount > 0 ? (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-sage px-1 text-[9px] font-bold text-white sm:h-4.5 sm:min-w-4.5 sm:text-[10px]">
                  {wishlistCount}
                </span>
              ) : null}
            </button>

            <Link
              to="/account"
              onClick={() => setMobileOpen(false)}
              aria-label={user ? 'Customer account' : 'Sign in or create customer account'}
              className="inline-flex h-7.5 items-center gap-1 rounded-full border border-linen bg-ivory px-2 text-xs font-semibold text-charcoal transition hover:border-champagne hover:text-champagne sm:h-9.5 sm:gap-1.5 sm:px-3"
            >
              <User className="h-3.5 w-3.5 text-champagne sm:h-4 sm:w-4" />
              <span className="hidden max-w-[80px] truncate xl:inline">
                {user ? firstName : 'Account'}
              </span>
            </Link>

            <button
              type="button"
              onClick={() => {
                setMobileOpen(false)
                setCartDrawerOpen(true)
              }}
              aria-label="Open shopping cart"
              className="inline-flex h-7.5 items-center gap-1 rounded-full bg-champagne px-2 text-xs font-semibold tracking-wide text-white transition hover:bg-champagne-dark sm:h-9.5 sm:gap-1.5 sm:px-3.5"
            >
              <ShoppingBag className="h-3.5 w-3.5 text-champagne-light sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">Cart</span>
              <span className="rounded-full bg-crimson px-1.5 py-0.5 text-[9.5px] font-bold text-white sm:text-[10.5px]">
                {cartCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="inline-flex h-7.5 w-7.5 items-center justify-center rounded-full border border-linen bg-ivory text-charcoal sm:h-9.5 sm:w-9.5 lg:hidden"
            >
              {mobileOpen ? <X className="h-4.5 w-4.5" /> : <Menu className="h-4.5 w-4.5" />}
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
              className="overflow-hidden border-t border-linen bg-white lg:hidden"
            >
              <div className="flex max-h-[80vh] flex-col gap-1 overflow-y-auto px-4 py-4">
                <NavLink
                  to="/"
                  end
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-xl px-4 py-2.5 text-sm font-semibold ${
                      isActive ? 'bg-champagne-light/55 text-champagne' : 'text-charcoal hover:bg-ivory'
                    }`
                  }
                >
                  Home
                </NavLink>

                {(
                  [
                    { key: 'shop', label: 'Shop Collections', items: SHOP_DROPDOWN },
                    { key: 'personalised', label: 'Personalised Gifts', items: PERSONALISED_DROPDOWN },
                    { key: 'blank', label: 'Blank Gifts (Wholesale)', items: BLANK_DROPDOWN },
                  ] as const
                ).map((group) => {
                  const expanded = mobileSection === group.key
                  return (
                    <div key={group.key} className="rounded-xl border border-linen/70 bg-ivory/60">
                      <button
                        type="button"
                        onClick={() => setMobileSection(expanded ? null : group.key)}
                        className="flex w-full items-center justify-between px-4 py-2.5 text-sm font-semibold text-charcoal"
                      >
                        <span>{group.label}</span>
                        <ChevronDown
                          className={`h-4 w-4 text-champagne transition-transform ${expanded ? 'rotate-180' : ''}`}
                        />
                      </button>
                      {expanded ? (
                        <div className="space-y-1 border-t border-linen/60 px-2 py-2">
                          {group.items.map((item) => (
                            <Link
                              key={item.to}
                              to={item.to}
                              onClick={() => setMobileOpen(false)}
                              className="block rounded-lg px-3 py-2 text-xs font-semibold text-charcoal-soft hover:bg-white hover:text-champagne"
                            >
                              {item.label}
                            </Link>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  )
                })}

                <NavLink
                  to="/customize"
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold ${
                      isActive ? 'bg-champagne-light/55 text-champagne' : 'text-charcoal hover:bg-ivory'
                    }`
                  }
                >
                  <Sparkles className="h-4 w-4 text-crimson" />
                  Photo Studio
                </NavLink>

                <NavLink
                  to="/about"
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-xl px-4 py-2.5 text-sm font-semibold ${
                      isActive ? 'bg-champagne-light/55 text-champagne' : 'text-charcoal hover:bg-ivory'
                    }`
                  }
                >
                  About Us
                </NavLink>

                <NavLink
                  to="/contact"
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-xl px-4 py-2.5 text-sm font-semibold ${
                      isActive ? 'bg-champagne-light/55 text-champagne' : 'text-charcoal hover:bg-ivory'
                    }`
                  }
                >
                  Contact
                </NavLink>

                <div className="mt-2 grid grid-cols-2 gap-2 border-t border-linen pt-3">
                  <Link
                    to="/account"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl border border-linen bg-ivory px-3 py-2.5 text-center text-xs font-semibold text-champagne"
                  >
                    {user ? `Hi, ${firstName}` : 'Sign In / Register'}
                  </Link>
                  <Link
                    to="/cart"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl bg-champagne px-3 py-2.5 text-center text-xs font-semibold text-white"
                  >
                    Checkout Bag ({cartCount})
                  </Link>
                </div>
              </div>
            </motion.nav>
          ) : null}
        </AnimatePresence>
      </header>

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  )
}
