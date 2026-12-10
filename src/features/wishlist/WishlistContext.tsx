import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Product } from '@/types'
import { WishlistContext, type WishlistContextValue } from './useWishlist'

const STORAGE_KEY = 'dgh_wishlist_v1'

function loadStoredWishlist(): Product[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as Product[]) : []
  } catch {
    return []
  }
}

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Product[]>(loadStoredWishlist)
  const [drawerOpen, setDrawerOpen] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    } catch {
      // Ignore storage quota errors in private browsing
    }
  }, [items])

  const value = useMemo<WishlistContextValue>(() => {
    const isWishlisted = (productId: string) => items.some((entry) => entry.id === productId)

    const toggleWishlist = (product: Product) => {
      setItems((prev) =>
        prev.some((entry) => entry.id === product.id)
          ? prev.filter((entry) => entry.id !== product.id)
          : [product, ...prev],
      )
    }

    const removeFromWishlist = (productId: string) => {
      setItems((prev) => prev.filter((entry) => entry.id !== productId))
    }

    const clearWishlist = () => setItems([])

    return {
      items,
      totalCount: items.length,
      isWishlisted,
      toggleWishlist,
      removeFromWishlist,
      clearWishlist,
      drawerOpen,
      setDrawerOpen,
    }
  }, [items, drawerOpen])

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
}
