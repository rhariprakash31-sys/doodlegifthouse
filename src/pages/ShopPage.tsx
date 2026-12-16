import { AlertTriangle, RefreshCw } from 'lucide-react'
import { useSearchParams } from 'react-router'
import { PageHeader } from '@/components/ui/PageHeader'
import { useCatalog } from '@/features/catalog/useCatalog'
import { CatalogExplorer } from '@/features/products/CatalogExplorer'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

export function ShopPage() {
  useDocumentTitle(
    'Shop All Products',
    'Browse finished personalised gifts (Division A) and wholesale blank gift items including mugs, sippers, cushions & frames (Division B).',
  )
  const [searchParams, setSearchParams] = useSearchParams()
  const { products, loading, error, dataSource, refreshCatalog } = useCatalog()

  const initialCategory = searchParams.get('category') ?? 'All'
  const initialQuery = searchParams.get('q') ?? ''
  const seg = searchParams.get('segment')
  const initialDivision = seg === 'finished' || seg === 'blank' ? seg : 'all'

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow={`Complete Storefront Catalogue (${dataSource === 'supabase' ? 'Live Supabase DB' : 'Verified Snapshot'})`}
        title="Shop All Products"
        description="Browse Division A (Finished Personalised Gifts) and Division B (Blank Gift Items & Keepsakes)."
      />

      {loading ? (
        <div className="flex items-center gap-2 rounded-2xl border border-linen bg-white px-4 py-3 text-xs text-charcoal-soft">
          <RefreshCw className="h-4 w-4 animate-spin text-champagne-dark" />
          <span>Syncing live product catalogue from Supabase...</span>
        </div>
      ) : null}

      {error ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>Supabase sync note ({error}). Showing verified local snapshot.</span>
          </div>
          <button
            type="button"
            onClick={() => void refreshCatalog()}
            className="font-semibold underline"
          >
            Retry
          </button>
        </div>
      ) : null}

      <CatalogExplorer
        key={`${initialCategory}-${initialQuery}-${initialDivision}`}
        products={products}
        initialCategory={initialCategory}
        initialQuery={initialQuery}
        initialDivision={initialDivision}
        isLoading={loading}
        onResetAll={() => setSearchParams({})}
      />
    </div>
  )
}
