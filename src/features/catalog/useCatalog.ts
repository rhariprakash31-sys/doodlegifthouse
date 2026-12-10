import { createContext, useContext } from 'react'
import type { CatalogProduct } from '@/types'

export interface CatalogContextValue {
  products: CatalogProduct[]
  divisionAProducts: CatalogProduct[]
  divisionBProducts: CatalogProduct[]
  importedProducts: CatalogProduct[]
  loading: boolean
  error: string | null
  dataSource: 'supabase' | 'local-snapshot'
  refreshCatalog: () => Promise<void>
  addImportedProducts: (items: CatalogProduct[]) => void
  clearImportedProducts: () => void
  getBySlug: (slug?: string) => CatalogProduct | undefined
  getRelated: (product: CatalogProduct, limit?: number) => CatalogProduct[]
}

export const CatalogContext = createContext<CatalogContextValue | null>(null)

export function useCatalog(): CatalogContextValue {
  const ctx = useContext(CatalogContext)
  if (!ctx) {
    throw new Error('useCatalog must be used within a CatalogProvider')
  }
  return ctx
}
