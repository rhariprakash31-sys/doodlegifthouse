import { PageHeader } from '@/components/ui/PageHeader'
import { divisionBCategories } from '@/data/categories'
import { useCatalog } from '@/features/catalog/useCatalog'
import { CatalogExplorer } from '@/features/products/CatalogExplorer'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

export function BlankProductsPage() {
  useDocumentTitle(
    'Division B — Blank Gift Items',
    'Wholesale unprinted mugs, sipper bottles, fur cushions, rock frames, keychains, blank T-shirts, pens & event bags.',
  )
  const { divisionBProducts, loading } = useCatalog()

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Blank Gift Collection • 40 Wholesale Supplies"
        title="Blank Mugs, Drinkware &amp; Gift Blanks"
        description={`Browse ${divisionBCategories.length} blank gift categories ready for custom logo or photo printing, including mugs, sippers, fur cushions, rock frames, T-shirts, bags & promo pens.`}
      />

      <CatalogExplorer products={divisionBProducts} lockedDivision="blank" isLoading={loading} />
    </div>
  )
}
