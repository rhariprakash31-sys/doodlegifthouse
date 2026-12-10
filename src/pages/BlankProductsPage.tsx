import { PageHeader } from '@/components/ui/PageHeader'
import { divisionBCategories } from '@/data/categories'
import { useCatalog } from '@/features/catalog/useCatalog'
import { CatalogExplorer } from '@/features/products/CatalogExplorer'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

export function BlankProductsPage() {
  useDocumentTitle(
    'Division B — Blank Products & Supplies',
    'Wholesale sublimation blanks, DTF materials, HTV, engraving supplies, heat presses, mug/cap/sipper presses & packaging.',
  )
  const { divisionBProducts } = useCatalog()

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Division B • Blank Products & Supplies"
        title="Wholesale Blanks, Presses & Printing Supplies"
        description={`Browse ${divisionBCategories.length} B2B categories verified against supplier catalogue listings, including blank drinkware, DTF, HTV, heat presses, printers & packaging.`}
      />

      <CatalogExplorer products={divisionBProducts} lockedDivision="blank" />
    </div>
  )
}
