import { CatalogImportPanel } from '@/features/admin/CatalogImportPanel'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

export function AdminImportView() {
  useDocumentTitle('Admin Catalogue Import')
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-[0.2em] text-champagne-dark uppercase">
          Batch Operations
        </p>
        <h1 className="font-display text-3xl font-semibold text-charcoal sm:text-4xl">
          CSV / JSON Import
        </h1>
      </div>
      <CatalogImportPanel />
    </div>
  )
}
