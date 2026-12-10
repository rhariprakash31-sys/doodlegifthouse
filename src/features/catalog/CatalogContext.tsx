import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { fullCatalog } from '@/data/catalog'
import { isSupabaseConfigured } from '@/lib/supabase'
import { fetchProductsFromSupabase } from '@/services/supabaseCatalog'
import type { CatalogProduct } from '@/types'
import { CatalogContext, type CatalogContextValue } from './useCatalog'

const IMPORT_STORAGE_KEY = 'dgh_imported_catalog_v1'

function loadImported(): CatalogProduct[] {
  try {
    const raw = localStorage.getItem(IMPORT_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as CatalogProduct[]) : []
  } catch {
    return []
  }
}

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [importedProducts, setImportedProducts] = useState<CatalogProduct[]>(loadImported)
  const [remoteProducts, setRemoteProducts] = useState<CatalogProduct[]>([])
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [error, setError] = useState<string | null>(null)

  const refreshCatalog = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false)
      setError(null)
      return
    }
    setLoading(true)
    setError(null)
    const res = await fetchProductsFromSupabase()
    if (res.error) {
      setError(res.error)
      setRemoteProducts([])
    } else {
      setRemoteProducts(res.products)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured) return
    let active = true
    fetchProductsFromSupabase().then((res) => {
      if (!active) return
      if (res.error) {
        setError(res.error)
        setRemoteProducts([])
      } else {
        setRemoteProducts(res.products)
        setError(null)
      }
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(IMPORT_STORAGE_KEY, JSON.stringify(importedProducts))
    } catch {
      // Ignore storage quota errors
    }
  }, [importedProducts])

  const value = useMemo<CatalogContextValue>(() => {
    const useRemote = isSupabaseConfigured && remoteProducts.length > 0 && !error
    const baseProducts = useRemote ? remoteProducts : fullCatalog
    const products = [...importedProducts, ...baseProducts]
    const divisionAProducts = products.filter((p) => p.division === 'finished')
    const divisionBProducts = products.filter((p) => p.division === 'blank')

    const addImportedProducts = (items: CatalogProduct[]) => {
      setImportedProducts((prev) => {
        const bySlug = new Map(prev.map((p) => [p.slug, p]))
        items.forEach((item) => bySlug.set(item.slug, item))
        return Array.from(bySlug.values())
      })
    }

    const clearImportedProducts = () => setImportedProducts([])

    const getBySlug = (slug?: string) => (slug ? products.find((p) => p.slug === slug) : undefined)

    const getRelated = (product: CatalogProduct, limit = 4) => {
      const sameCategory = products.filter(
        (item) => item.id !== product.id && item.division === product.division && item.category === product.category,
      )
      if (sameCategory.length >= limit) return sameCategory.slice(0, limit)
      const sameDivision = products.filter(
        (item) => item.id !== product.id && item.division === product.division && item.category !== product.category,
      )
      return [...sameCategory, ...sameDivision].slice(0, limit)
    }

    return {
      products,
      divisionAProducts,
      divisionBProducts,
      importedProducts,
      loading,
      error,
      dataSource: useRemote ? 'supabase' : 'local-snapshot',
      refreshCatalog,
      addImportedProducts,
      clearImportedProducts,
      getBySlug,
      getRelated,
    }
  }, [importedProducts, remoteProducts, loading, error, refreshCatalog])

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
}
