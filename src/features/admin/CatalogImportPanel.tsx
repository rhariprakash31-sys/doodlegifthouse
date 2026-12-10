import { useState, type ChangeEvent } from 'react'
import { Download, FileSpreadsheet, Trash2, Upload } from 'lucide-react'
import { catalogStats } from '@/data/catalog'
import { useCatalog } from '@/features/catalog/useCatalog'
import {
  exportCatalogTemplateCsv,
  importCatalogFromCsv,
  importCatalogFromJson,
} from '@/services/catalogImport'

export function CatalogImportPanel() {
  const { importedProducts, addImportedProducts, clearImportedProducts } = useCatalog()
  const [rawInput, setRawInput] = useState('')
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [errors, setErrors] = useState<string[]>([])

  const handleImportText = (text: string, mode: 'csv' | 'json') => {
    const result = mode === 'json' ? importCatalogFromJson(text) : importCatalogFromCsv(text)
    setErrors(result.errors)
    if (result.products.length > 0) {
      addImportedProducts(result.products)
      setStatusMessage(`Imported ${result.products.length} product(s) into the live store catalogue.`)
    } else {
      setStatusMessage('No valid products were imported.')
    }
  }

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const text = await file.text()
    const isJson = file.name.toLowerCase().endsWith('.json') || text.trim().startsWith('[') || text.trim().startsWith('{')
    handleImportText(text, isJson ? 'json' : 'csv')
    e.target.value = ''
  }

  const handleDownloadCsvTemplate = () => {
    const csv = exportCatalogTemplateCsv()
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'doodle-gift-house-catalog-template.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6 rounded-3xl border border-linen bg-white p-7 shadow-2xs">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sage-soft text-sage-dark">
            <FileSpreadsheet className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-2xl font-semibold text-charcoal">
              CSV / JSON Catalogue Importer
            </h2>
            <p className="text-xs text-charcoal-soft">
              Import verified products cleanly across Division A &amp; Division B without inventing missing prices or specs.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDownloadCsvTemplate}
          className="inline-flex items-center gap-2 rounded-full border border-linen bg-ivory px-4 py-2 text-xs font-semibold text-charcoal hover:border-champagne"
        >
          <Download className="h-4 w-4 text-champagne-dark" />
          Download CSV Template
        </button>
      </div>

      <dl className="grid gap-3 rounded-2xl bg-ivory p-4 text-xs sm:grid-cols-4">
        <div>
          <dt className="font-semibold text-charcoal-soft uppercase">Total Categories</dt>
          <dd className="mt-1 text-base font-bold text-charcoal">
            {catalogStats.totalCategories} (16 A + 22 B)
          </dd>
        </div>
        <div>
          <dt className="font-semibold text-charcoal-soft uppercase">Verified Supplier Items</dt>
          <dd className="mt-1 text-base font-bold text-charcoal">
            {catalogStats.verifiedSupplierProductsCount}
          </dd>
        </div>
        <div>
          <dt className="font-semibold text-charcoal-soft uppercase">Division A Templates</dt>
          <dd className="mt-1 text-base font-bold text-charcoal">
            {catalogStats.divisionATemplateCount}
          </dd>
        </div>
        <div>
          <dt className="font-semibold text-charcoal-soft uppercase">Custom Imported</dt>
          <dd className="mt-1 text-base font-bold text-charcoal">{importedProducts.length}</dd>
        </div>
      </dl>

      <div className="space-y-3">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-charcoal px-5 py-2.5 text-xs font-semibold tracking-wider text-ivory uppercase transition hover:bg-champagne-dark">
          <Upload className="h-4 w-4 text-champagne-light" />
          Upload .CSV or .JSON File
          <input type="file" accept=".csv,.json,text/csv,application/json" onChange={handleFileUpload} className="hidden" />
        </label>

        <textarea
          value={rawInput}
          onChange={(e) => setRawInput(e.target.value)}
          rows={5}
          placeholder="Or paste JSON array / CSV rows here..."
          className="w-full rounded-2xl border border-linen bg-ivory p-4 font-mono text-xs text-charcoal focus:border-champagne focus:outline-none"
        />

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={!rawInput.trim()}
            onClick={() => handleImportText(rawInput, 'csv')}
            className="rounded-full border border-linen bg-white px-5 py-2 text-xs font-semibold text-charcoal hover:border-champagne disabled:opacity-45"
          >
            Import Pasted CSV
          </button>
          <button
            type="button"
            disabled={!rawInput.trim()}
            onClick={() => handleImportText(rawInput, 'json')}
            className="rounded-full border border-linen bg-white px-5 py-2 text-xs font-semibold text-charcoal hover:border-champagne disabled:opacity-45"
          >
            Import Pasted JSON
          </button>
          {importedProducts.length > 0 ? (
            <button
              type="button"
              onClick={clearImportedProducts}
              className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Imported ({importedProducts.length})
            </button>
          ) : null}
        </div>
      </div>

      {statusMessage ? (
        <p className="rounded-xl bg-sage-soft px-4 py-2.5 text-xs font-semibold text-sage-dark">
          {statusMessage}
        </p>
      ) : null}

      {errors.length > 0 ? (
        <ul className="space-y-1 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
          {errors.map((err, i) => (
            <li key={i}>{err}</li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
