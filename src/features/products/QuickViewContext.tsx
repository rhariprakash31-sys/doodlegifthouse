import { createContext, useContext } from 'react'
import type { CatalogProduct } from '@/types'

export interface QuickViewContextValue {
  activeProduct: CatalogProduct | null
  openQuickView: (product: CatalogProduct) => void
  closeQuickView: () => void
}

export const QuickViewContext = createContext<QuickViewContextValue | null>(null)

export function useQuickView(): QuickViewContextValue {
  const ctx = useContext(QuickViewContext)
  if (!ctx) {
    throw new Error('useQuickView must be used within a QuickViewProvider')
  }
  return ctx
}
