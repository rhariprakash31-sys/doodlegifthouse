import { createContext, useContext } from 'react'
import type { CartItem, CatalogProduct, SavedCustomDesign } from '@/types'

export interface CartContextValue {
  items: CartItem[]
  totalCount: number
  subtotalInr: number
  shippingInr: number | null
  totalInr: number | null
  hasQuoteItems: boolean
  drawerOpen: boolean
  setDrawerOpen: (open: boolean) => void
  addItem: (
    product: CatalogProduct,
    quantity?: number,
    customNote?: string,
    variantId?: string,
    variantTitle?: string,
    customDesign?: SavedCustomDesign,
    openDrawer?: boolean,
  ) => void
  updateQuantity: (productId: string, quantity: number, variantId?: string, designId?: string) => void
  updateVariant: (
    productId: string,
    currentVariantId: string | undefined,
    nextVariantId: string,
    nextVariantTitle: string,
    designId?: string,
  ) => void
  removeItem: (productId: string, variantId?: string, designId?: string) => void
  clearCart: () => void
}

export const CartContext = createContext<CartContextValue | null>(null)

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext)
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider')
  }
  return ctx
}
