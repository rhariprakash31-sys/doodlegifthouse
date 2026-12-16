import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Outlet, useLocation } from 'react-router'
import { Footer } from '@/components/navigation/Footer'
import { Navbar } from '@/components/navigation/Navbar'
import { FloatingWhatsAppButton } from '@/components/ui/FloatingWhatsAppButton'
import { CartDrawer } from '@/features/cart/CartDrawer'
import { QuickViewModal } from '@/features/products/QuickViewModal'
import { WishlistDrawer } from '@/features/wishlist/WishlistDrawer'

export function MainLayout() {
  const location = useLocation()

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [location.pathname])

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-ivory text-charcoal">
      <Navbar />
      <WishlistDrawer />
      <CartDrawer />
      <QuickViewModal />
      <AnimatePresence mode="wait">
        <motion.main
          key={location.pathname}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.24, ease: 'easeOut' }}
          className="flex-1"
        >
          <Outlet />
        </motion.main>
      </AnimatePresence>
      <Footer />
      <FloatingWhatsAppButton />
    </div>
  )
}
