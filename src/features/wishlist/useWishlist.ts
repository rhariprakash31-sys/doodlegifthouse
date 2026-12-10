import { createContext, useContext } from 'react'
import type { Product } from '@/types'

export interface WishlistContextValue {
  items: Product[]
  totalCount: number
  isWishlisted: (productId: string) => boolean
  toggleWishlist: (product: Product) => void
  removeFromWishlist: (productId: string) => void
  clearWishlist: () => void
  drawerOpen: boolean
  setDrawerOpen: (open: boolean) => void
}

export const WishlistContext = createContext<WishlistContextValue | null>(null)

export function useWishlist(): WishlistContextValue {
  const ctx = useContext(WishlistContext)
  if (!ctx) {
    throw new Error('useWishlist must be used within a WishlistProvider')
  }
  return ctx
}
