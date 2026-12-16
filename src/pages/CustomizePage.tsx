import { useLocation, useParams } from 'react-router'
import { PageHeader } from '@/components/ui/PageHeader'
import { useCatalog } from '@/features/catalog/useCatalog'
import { CustomizerStudio } from '@/features/customizer/CustomizerStudio'
import { inferEditorTypeForProduct } from '@/features/customizer/editorProfiles'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import type { SavedCustomDesign } from '@/types'

export function CustomizePage() {
  const { slug } = useParams()
  const location = useLocation()
  const { divisionAProducts, getBySlug } = useCatalog()

  const fallbackMug =
    getBySlug('personalised-white-11oz-ceramic-mug') ??
    divisionAProducts.find((p) => inferEditorTypeForProduct(p) === 'mug') ??
    divisionAProducts[0]

  const product = (slug ? getBySlug(slug) : undefined) ?? fallbackMug
  const state = location.state as { editDesign?: SavedCustomDesign } | null

  useDocumentTitle(
    `Personalise ${product.name}`,
    `Upload your photograph privately, crop, zoom, rotate, add custom text, and preview your personalised ${product.name}.`,
  )

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Personalisation Atelier"
        title="Design Your Gift in Real Time"
        description="Upload your photo privately, crop and position it across product-specific templates, customise typography, and export print-ready PNG artwork."
      />

      <CustomizerStudio key={product.id} product={product} initialDesign={state?.editDesign} />
    </div>
  )
}
