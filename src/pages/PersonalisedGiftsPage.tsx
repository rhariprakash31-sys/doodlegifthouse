import { PageHeader } from '@/components/ui/PageHeader'
import { divisionACategories } from '@/data/categories'
import { useCatalog } from '@/features/catalog/useCatalog'
import { CatalogExplorer } from '@/features/products/CatalogExplorer'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

export function PersonalisedGiftsPage() {
  useDocumentTitle(
    'Division A — Finished Personalised Gifts',
    'Custom-printed mugs, sippers, photo frames, cushions, LED lamps, apparel, diaries, organisers & gift boxes.',
  )
  const { divisionAProducts, loading } = useCatalog()

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Personalised Gifts • 259 Custom Creations"
        title="Personalised Gifts & Corporate Keepsakes"
        description={`Explore all ${divisionACategories.length} finished gift categories — custom mugs, sippers, frames, cushions, apparel, diaries, organisers & gift boxes.`}
      />

      <CatalogExplorer products={divisionAProducts} lockedDivision="finished" isLoading={loading} />
    </div>
  )
}
