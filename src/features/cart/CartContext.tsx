import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { env } from '@/lib/env'
import { getUnitPriceInr } from '@/lib/pricing'
import type { CartItem, CatalogProduct, SavedCustomDesign } from '@/types'
import { CartContext, type CartContextValue } from './useCart'

const STORAGE_KEY = 'dgh_cart_v2'

function loadStoredCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as CartItem[]) : []
  } catch {
    return []
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(loadStoredCart)
  const [drawerOpen, setDrawerOpen] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    } catch {
      // Ignore storage quota errors
    }
  }, [items])

  const value = useMemo<CartContextValue>(() => {
    const matchesEntry = (
      entry: CartItem,
      productId: string,
      variantId?: string,
      designId?: string,
    ) =>
      entry.product.id === productId &&
      (variantId === undefined || entry.variantId === variantId) &&
      (designId === undefined || entry.customDesign?.designId === designId)

    const addItem = (
      product: CatalogProduct,
      quantity = 1,
      customNote?: string,
      variantId?: string,
      variantTitle?: string,
      customDesign?: SavedCustomDesign,
      openDrawer = false,
    ) => {
      const safeQty = Math.max(product.minOrderQty, quantity)
      const resolvedVariant =
        variantId ?? (product.variants.length > 0 ? product.variants[0].id : undefined)
      const resolvedVariantTitle =
        variantTitle ??
        (product.variants.length > 0 && product.variants[0].title !== 'Default Title'
          ? product.variants[0].title
          : undefined)

      setItems((prev) => {
        const existing = prev.find(
          (entry) =>
            entry.product.id === product.id &&
            entry.variantId === resolvedVariant &&
            entry.customDesign?.designId === customDesign?.designId,
        )
        if (existing) {
          return prev.map((entry) =>
            entry.product.id === product.id &&
            entry.variantId === resolvedVariant &&
            entry.customDesign?.designId === customDesign?.designId
              ? {
                  ...entry,
                  quantity: entry.quantity + safeQty,
                  customNote: customNote ?? entry.customNote,
                  customDesign: customDesign ?? entry.customDesign,
                }
              : entry,
          )
        }
        return [
          ...prev,
          {
            product,
            variantId: resolvedVariant,
            variantTitle: resolvedVariantTitle,
            quantity: safeQty,
            customNote,
            customDesign,
          },
        ]
      })

      if (openDrawer) {
        setDrawerOpen(true)
      }
    }

    const updateQuantity = (
      productId: string,
      quantity: number,
      variantId?: string,
      designId?: string,
    ) => {
      setItems((prev) =>
        prev.map((entry) =>
          matchesEntry(entry, productId, variantId, designId)
            ? { ...entry, quantity: Math.max(entry.product.minOrderQty, quantity) }
            : entry,
        ),
      )
    }

    const updateVariant = (
      productId: string,
      currentVariantId: string | undefined,
      nextVariantId: string,
      nextVariantTitle: string,
      designId?: string,
    ) => {
      setItems((prev) =>
        prev.map((entry) =>
          matchesEntry(entry, productId, currentVariantId, designId)
            ? {
                ...entry,
                variantId: nextVariantId,
                variantTitle: nextVariantTitle === 'Default Title' ? undefined : nextVariantTitle,
              }
            : entry,
        ),
      )
    }

    const removeItem = (productId: string, variantId?: string, designId?: string) => {
      setItems((prev) => prev.filter((entry) => !matchesEntry(entry, productId, variantId, designId)))
    }

    const clearCart = () => setItems([])

    const totalCount = items.reduce((sum, entry) => sum + entry.quantity, 0)
    const hasQuoteItems = items.some((entry) => getUnitPriceInr(entry.product, entry.variantId) === null)

    const subtotalInr = items.reduce((sum, entry) => {
      const unit = getUnitPriceInr(entry.product, entry.variantId)
      return sum + (unit ?? 0) * entry.quantity
    }, 0)

    let shippingInr: number | null = null
    if (env.standardShippingInr !== null && items.length > 0) {
      if (
        env.freeShippingThresholdInr !== null &&
        subtotalInr >= env.freeShippingThresholdInr &&
        subtotalInr > 0
      ) {
        shippingInr = 0
      } else {
        shippingInr = env.standardShippingInr
      }
    }

    const totalInr =
      items.length === 0
        ? 0
        : shippingInr !== null
          ? subtotalInr + shippingInr
          : hasQuoteItems && subtotalInr === 0
            ? null
            : subtotalInr

    return {
      items,
      totalCount,
      subtotalInr,
      shippingInr,
      totalInr,
      hasQuoteItems,
      drawerOpen,
      setDrawerOpen,
      addItem,
      updateQuantity,
      updateVariant,
      removeItem,
      clearCart,
    }
  }, [items, drawerOpen])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
