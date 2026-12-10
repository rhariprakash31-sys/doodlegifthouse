import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react'
import { Box, ImagePlus, Pencil, Plus, RefreshCw, Search, Trash2, X } from 'lucide-react'
import { useCatalog } from '@/features/catalog/useCatalog'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import {
  addProductVariant,
  deleteAdminProduct,
  deleteAdminProductImage,
  deleteProductVariant,
  fetchAdminCategories,
  fetchAdminProducts,
  fetchImagesForProduct,
  fetchModelsForProduct,
  fetchVariantsForProduct,
  uploadAdminProductImage,
  uploadAdminProductModel,
  upsertAdminProduct,
  type AdminCategoryRecord,
  type AdminProductImageRecord,
  type AdminProductModelRecord,
  type AdminProductRecord,
  type AdminVariantRecord,
} from '@/services/supabaseAdmin'
import type { Model3DType, ModelPreset, ProductDivision, StockStatus } from '@/types'

interface SpecPair {
  key: string
  value: string
}

export function AdminProductsView() {
  useDocumentTitle('Admin Products')
  const { refreshCatalog } = useCatalog()
  const [products, setProducts] = useState<AdminProductRecord[]>([])
  const [categories, setCategories] = useState<AdminCategoryRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [query, setQuery] = useState('')
  const [divisionFilter, setDivisionFilter] = useState<'all' | ProductDivision>('all')

  // Editor state
  const [editingId, setEditingId] = useState<string | null>(null)
  const [confirmDeleteProduct, setConfirmDeleteProduct] = useState<AdminProductRecord | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [editorOpen, setEditorOpen] = useState(false)
  const [name, setName] = useState('')
  const [sku, setSku] = useState('')
  const [slug, setSlug] = useState('')
  const [division, setDivision] = useState<ProductDivision>('finished')
  const [categoryName, setCategoryName] = useState('Personalised mugs')
  const [productType, setProductType] = useState('')
  const [description, setDescription] = useState('')
  const [material, setMaterial] = useState('')
  const [dimensions, setDimensions] = useState('')
  const [weightGrams, setWeightGrams] = useState('')
  const [capacity, setCapacity] = useState('')
  const [colour, setColour] = useState('')
  const [sizesCsv, setSizesCsv] = useState('')
  const [retailPrice, setRetailPrice] = useState('')
  const [wholesalePrice, setWholesalePrice] = useState('')
  const [minOrderQty, setMinOrderQty] = useState('1')
  const [stockCount, setStockCount] = useState('')
  const [stockStatus, setStockStatus] = useState<StockStatus>('in_stock')
  const [isAvailable, setIsAvailable] = useState(true)
  const [customisationAvailable, setCustomisationAvailable] = useState(true)
  const [modelPreset, setModelPreset] = useState<ModelPreset>('mug')
  const [accentHex, setAccentHex] = useState('#c5a059')
  const [specs, setSpecs] = useState<SpecPair[]>([{ key: 'Finish', value: '' }])
  const [saving, setSaving] = useState(false)

  // Related media & variants when editing an existing DB product
  const [variants, setVariants] = useState<AdminVariantRecord[]>([])
  const [varTitle, setVarTitle] = useState('')
  const [varSku, setVarSku] = useState('')
  const [varPrice, setVarPrice] = useState('')

  const [images, setImages] = useState<AdminProductImageRecord[]>([])
  const [imgAngle, setImgAngle] = useState('Front Studio View')
  const [models, setModels] = useState<AdminProductModelRecord[]>([])
  const [uploadModelType, setUploadModelType] = useState<Model3DType>('mug')

  const reload = async () => {
    setLoading(true)
    const [pRes, cRes] = await Promise.all([fetchAdminProducts(), fetchAdminCategories()])
    if (pRes.error) setError(pRes.error)
    else setProducts(pRes.products)
    if (!cRes.error) setCategories(cRes.categories)
    setLoading(false)
  }

  useEffect(() => {
    let active = true
    Promise.all([fetchAdminProducts(), fetchAdminCategories()]).then(([pRes, cRes]) => {
      if (!active) return
      if (pRes.error) setError(pRes.error)
      else setProducts(pRes.products)
      if (!cRes.error) setCategories(cRes.categories)
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return products.filter((p) => {
      if (divisionFilter !== 'all' && p.division !== divisionFilter) return false
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.sku.toLowerCase().includes(q) &&
        !p.category_name.toLowerCase().includes(q)
      ) {
        return false
      }
      return true
    })
  }, [products, query, divisionFilter])

  const openCreateModal = () => {
    setEditingId(null)
    setName('')
    setSku('')
    setSlug('')
    setDivision('finished')
    setCategoryName('Personalised mugs')
    setProductType('Finished Personalised Mug')
    setDescription('')
    setMaterial('')
    setDimensions('')
    setWeightGrams('')
    setCapacity('')
    setColour('')
    setSizesCsv('')
    setRetailPrice('')
    setWholesalePrice('')
    setMinOrderQty('1')
    setStockCount('')
    setStockStatus('made_to_order')
    setIsAvailable(true)
    setCustomisationAvailable(true)
    setModelPreset('mug')
    setAccentHex('#c5a059')
    setSpecs([{ key: 'Finish', value: '' }])
    setVariants([])
    setImages([])
    setModels([])
    setEditorOpen(true)
  }

  const openEditModal = async (p: AdminProductRecord) => {
    setEditingId(p.id)
    setName(p.name)
    setSku(p.sku)
    setSlug(p.slug)
    setDivision(p.division)
    setCategoryName(p.category_name)
    setProductType(p.product_type)
    setDescription(p.description)
    setMaterial(p.material ?? '')
    setDimensions(p.dimensions ?? '')
    setWeightGrams(p.weight_grams !== null ? String(p.weight_grams) : '')
    setCapacity(p.capacity ?? '')
    setColour(p.colour ?? '')
    setSizesCsv((p.available_sizes ?? []).join(', '))
    setRetailPrice(p.retail_price_inr !== null ? String(p.retail_price_inr) : '')
    setWholesalePrice(p.wholesale_price_inr !== null ? String(p.wholesale_price_inr) : '')
    setMinOrderQty(String(p.min_order_qty))
    setStockCount(p.stock_count !== null ? String(p.stock_count) : '')
    setStockStatus(p.stock_status)
    setIsAvailable(p.is_available)
    setCustomisationAvailable(p.customisation_available)
    setModelPreset(p.model_preset)
    setAccentHex(p.accent_hex)
    const pairs = Object.entries(p.specifications ?? {}).map(([key, value]) => ({ key, value }))
    setSpecs(pairs.length > 0 ? pairs : [{ key: '', value: '' }])
    setEditorOpen(true)

    const [v, imgs, mods] = await Promise.all([
      fetchVariantsForProduct(p.id),
      fetchImagesForProduct(p.id),
      fetchModelsForProduct(p.id),
    ])
    setVariants(v)
    setImages(imgs)
    setModels(mods)
  }

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setNotice(null)

    const specMap: Record<string, string> = {}
    specs.forEach((pair) => {
      if (pair.key.trim() && pair.value.trim()) {
        specMap[pair.key.trim()] = pair.value.trim()
      }
    })

    const computedSlug =
      slug.trim() ||
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')

    const res = await upsertAdminProduct({
      id: editingId ?? undefined,
      name,
      slug: computedSlug,
      sku,
      division,
      category_name: categoryName,
      product_type: productType || categoryName,
      description,
      material: material.trim() || null,
      dimensions: dimensions.trim() || null,
      weight_grams: weightGrams ? Number(weightGrams) : null,
      capacity: capacity.trim() || null,
      colour: colour.trim() || null,
      available_sizes: sizesCsv
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      specifications: specMap,
      retail_price_inr: retailPrice ? Number(retailPrice) : null,
      wholesale_price_inr: wholesalePrice ? Number(wholesalePrice) : null,
      min_order_qty: Math.max(1, Number(minOrderQty) || 1),
      stock_count: stockCount !== '' ? Number(stockCount) : null,
      stock_status: stockStatus,
      is_available: isAvailable,
      customisation_available: customisationAvailable,
      model_preset: modelPreset,
      accent_hex: accentHex,
    })

    setSaving(false)
    if (res.error) {
      setError(res.error)
      return
    }
    setEditingId(res.productId)
    setNotice(editingId ? 'Product updated in Supabase.' : 'New product created! You can now add variants, images, or a 3D model below.')
    await Promise.all([reload(), refreshCatalog()])
  }

  const handleUploadImage = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !editingId) return
    const res = await uploadAdminProductImage(editingId, file, imgAngle, images.length === 0)
    if (res.error) setError(res.error)
    else setImages(await fetchImagesForProduct(editingId))
    e.target.value = ''
  }

  const handleUploadModel = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !editingId) return
    const res = await uploadAdminProductModel(editingId, uploadModelType, file)
    if (res.error) setError(res.error)
    else setModels(await fetchModelsForProduct(editingId))
    e.target.value = ''
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-champagne-dark uppercase">
            Catalogue Manager
          </p>
          <h1 className="font-display text-3xl font-semibold text-charcoal sm:text-4xl">
            Products, Variants &amp; 3D Assets ({filtered.length})
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void reload()}
            className="inline-flex items-center gap-1.5 rounded-full border border-linen bg-white px-4 py-2 text-xs font-semibold text-charcoal"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-full bg-charcoal px-5 py-2 text-xs font-semibold text-champagne-light uppercase hover:bg-champagne-dark hover:text-white"
          >
            <Plus className="h-4 w-4" />
            Add Product
          </button>
        </div>
      </div>

      {error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">{error}</div>
      ) : null}
      {notice ? (
        <div className="rounded-2xl bg-sage-soft p-4 text-xs font-semibold text-sage-dark">{notice}</div>
      ) : null}

      <div className="flex flex-col gap-3 rounded-3xl border border-linen bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-charcoal-soft" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products by name, SKU, or category..."
            className="w-full rounded-full border border-linen bg-ivory py-2 pr-4 pl-10 text-xs text-charcoal"
          />
        </div>
        <select
          aria-label="Filter by division"
          value={divisionFilter}
          onChange={(e) => setDivisionFilter(e.target.value as 'all' | ProductDivision)}
          className="rounded-full border border-linen bg-ivory px-4 py-2 text-xs font-medium text-charcoal"
        >
          <option value="all">All Divisions</option>
          <option value="finished">Division A (Finished)</option>
          <option value="blank">Division B (Blanks)</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-3xl border border-linen bg-white p-6 shadow-2xs">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-linen text-charcoal-soft uppercase">
            <tr>
              <th className="py-2 pr-4">Product</th>
              <th className="py-2 pr-4">Category</th>
              <th className="py-2 pr-4">Retail</th>
              <th className="py-2 pr-4">Wholesale</th>
              <th className="py-2 pr-4">MOQ / Stock</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-linen/60">
            {filtered.slice(0, 60).map((p) => (
              <tr key={p.id}>
                <td className="py-3 pr-4">
                  <div className="font-semibold text-charcoal">{p.name}</div>
                  <div className="text-[11px] text-charcoal-soft">
                    {p.sku} &bull; {p.is_available ? 'Visible' : 'Hidden'}
                  </div>
                </td>
                <td className="py-3 pr-4 text-charcoal-soft">{p.category_name}</td>
                <td className="py-3 pr-4 font-semibold text-charcoal">
                  {p.retail_price_inr !== null ? `INR ${p.retail_price_inr}` : 'Quote'}
                </td>
                <td className="py-3 pr-4 font-semibold text-charcoal">
                  {p.wholesale_price_inr !== null ? `INR ${p.wholesale_price_inr}` : '—'}
                </td>
                <td className="py-3 pr-4">
                  <span className="text-charcoal-soft">MOQ {p.min_order_qty}</span> &bull;{' '}
                  <span className="font-semibold text-sage-dark">{p.stock_status}</span>
                </td>
                <td className="py-3">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void openEditModal(p)}
                      aria-label={`Edit ${p.name}`}
                      className="rounded-full border border-linen p-1.5 text-charcoal hover:border-champagne"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteProduct(p)}
                      aria-label={`Delete ${p.name}`}
                      className="rounded-full border border-linen p-1.5 text-charcoal-soft hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Delete Product Confirmation Modal */}
      {confirmDeleteProduct ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-delete-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md space-y-4 rounded-3xl border border-linen bg-white p-6 shadow-2xl">
            <h2 id="confirm-delete-title" className="font-display text-2xl font-semibold text-charcoal">
              Confirm Product Deletion
            </h2>
            <p className="text-xs leading-relaxed text-charcoal-soft">
              Are you sure you want to permanently delete{' '}
              <strong className="text-charcoal">{confirmDeleteProduct.name}</strong> ({confirmDeleteProduct.sku})?
              This action removes the product and its variants from Supabase.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteProduct(null)}
                disabled={deleting}
                className="rounded-full border border-linen bg-ivory px-4 py-2 text-xs font-semibold text-charcoal hover:border-champagne"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={async () => {
                  const targetId = confirmDeleteProduct.id
                  setDeleting(true)
                  const res = await deleteAdminProduct(targetId)
                  setDeleting(false)
                  setConfirmDeleteProduct(null)
                  if (res.error) setError(res.error)
                  else {
                    setNotice('Product removed cleanly.')
                    await Promise.all([reload(), refreshCatalog()])
                  }
                }}
                className="rounded-full bg-red-600 px-5 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Add / Edit Product Modal */}
      {editorOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-xs">
          <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-linen bg-ivory p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-linen pb-4">
              <h2 className="font-display text-3xl font-semibold text-charcoal">
                {editingId ? 'Edit Product & Media' : 'Create Product'}
              </h2>
              <button
                type="button"
                aria-label="Close product editor"
                onClick={() => setEditorOpen(false)}
                className="rounded-full border border-linen bg-white p-2"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="mt-5 space-y-5 text-xs">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="font-semibold text-charcoal uppercase">Product Name *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-linen bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="font-semibold text-charcoal uppercase">SKU *</label>
                  <input
                    type="text"
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-linen bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="font-semibold text-charcoal uppercase">Slug</label>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="auto-generated if blank"
                    className="mt-1 w-full rounded-xl border border-linen bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="font-semibold text-charcoal uppercase">Division</label>
                  <select
                    value={division}
                    onChange={(e) => setDivision(e.target.value as ProductDivision)}
                    className="mt-1 w-full rounded-xl border border-linen bg-white px-3 py-2 text-sm"
                  >
                    <option value="finished">Division A (Finished)</option>
                    <option value="blank">Division B (Blank)</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-charcoal uppercase">Category</label>
                  <input
                    list="admin-cat-list"
                    value={categoryName}
                    onChange={(e) => setCategoryName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-linen bg-white px-3 py-2 text-sm"
                  />
                  <datalist id="admin-cat-list">
                    {categories.map((c) => (
                      <option key={c.id} value={c.name} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="font-semibold text-charcoal uppercase">Product Type</label>
                  <input
                    type="text"
                    value={productType}
                    onChange={(e) => setProductType(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-linen bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="font-semibold text-charcoal uppercase">Retail Price (INR)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={retailPrice}
                    onChange={(e) => setRetailPrice(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-linen bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="font-semibold text-charcoal uppercase">Wholesale Price (INR)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={wholesalePrice}
                    onChange={(e) => setWholesalePrice(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-linen bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="font-semibold text-charcoal uppercase">Stock Count</label>
                  <input
                    type="number"
                    min={0}
                    value={stockCount}
                    onChange={(e) => setStockCount(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-linen bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="font-semibold text-charcoal uppercase">Stock Status</label>
                  <select
                    value={stockStatus}
                    onChange={(e) => setStockStatus(e.target.value as StockStatus)}
                    className="mt-1 w-full rounded-xl border border-linen bg-white px-3 py-2 text-sm"
                  >
                    <option value="in_stock">In Stock</option>
                    <option value="made_to_order">Made to Order</option>
                    <option value="out_of_stock">Out of Stock</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-charcoal uppercase">Minimum Order Qty</label>
                  <input
                    type="number"
                    min={1}
                    value={minOrderQty}
                    onChange={(e) => setMinOrderQty(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-linen bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="font-semibold text-charcoal uppercase">Material</label>
                  <input
                    type="text"
                    value={material}
                    onChange={(e) => setMaterial(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-linen bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="font-semibold text-charcoal uppercase">Dimensions</label>
                  <input
                    type="text"
                    value={dimensions}
                    onChange={(e) => setDimensions(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-linen bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="font-semibold text-charcoal uppercase">Weight (grams)</label>
                  <input
                    type="number"
                    min={0}
                    value={weightGrams}
                    onChange={(e) => setWeightGrams(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-linen bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="font-semibold text-charcoal uppercase">Capacity</label>
                  <input
                    type="text"
                    value={capacity}
                    onChange={(e) => setCapacity(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-linen bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="font-semibold text-charcoal uppercase">Colour(s)</label>
                  <input
                    type="text"
                    value={colour}
                    onChange={(e) => setColour(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-linen bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="font-semibold text-charcoal uppercase">Sizes (comma-separated)</label>
                  <input
                    type="text"
                    value={sizesCsv}
                    onChange={(e) => setSizesCsv(e.target.value)}
                    placeholder="S, M, L, XL"
                    className="mt-1 w-full rounded-xl border border-linen bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-charcoal uppercase">Description</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-linen bg-white px-3 py-2 text-sm"
                />
              </div>

              {/* Specifications key/value editor */}
              <div className="space-y-2 rounded-2xl border border-linen bg-white p-4">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-charcoal uppercase">Specifications</span>
                  <button
                    type="button"
                    onClick={() => setSpecs((prev) => [...prev, { key: '', value: '' }])}
                    className="text-xs font-semibold text-champagne-dark hover:underline"
                  >
                    + Add Spec Row
                  </button>
                </div>
                {specs.map((pair, idx) => (
                  <div key={idx} className="grid grid-cols-5 gap-2">
                    <input
                      type="text"
                      value={pair.key}
                      onChange={(e) =>
                        setSpecs((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, key: e.target.value } : x)),
                        )
                      }
                      placeholder="Spec key"
                      className="col-span-2 rounded-lg border border-linen bg-ivory px-3 py-1.5"
                    />
                    <input
                      type="text"
                      value={pair.value}
                      onChange={(e) =>
                        setSpecs((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, value: e.target.value } : x)),
                        )
                      }
                      placeholder="Value"
                      className="col-span-2 rounded-lg border border-linen bg-ivory px-3 py-1.5"
                    />
                    <button
                      type="button"
                      onClick={() => setSpecs((prev) => prev.filter((_, i) => i !== idx))}
                      className="rounded-lg border border-linen text-red-600 hover:bg-red-50"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-5">
                <label className="flex items-center gap-2 font-semibold text-charcoal">
                  <input
                    type="checkbox"
                    checked={isAvailable}
                    onChange={(e) => setIsAvailable(e.target.checked)}
                  />
                  Product Available on Storefront
                </label>
                <label className="flex items-center gap-2 font-semibold text-charcoal">
                  <input
                    type="checkbox"
                    checked={customisationAvailable}
                    onChange={(e) => setCustomisationAvailable(e.target.checked)}
                  />
                  Enable Customer Photo Customisation
                </label>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-charcoal px-7 py-3 text-xs font-semibold tracking-widest text-ivory uppercase hover:bg-champagne-dark"
              >
                {saving ? 'Saving...' : editingId ? 'Save Product Changes' : 'Create Product'}
              </button>
            </form>

            {/* Variants, Multiple Images, and 3D Models (available once product has an ID) */}
            {editingId ? (
              <div className="mt-6 space-y-5 border-t border-linen pt-6 text-xs">
                {/* Variations */}
                <div className="space-y-3 rounded-2xl border border-linen bg-white p-4">
                  <p className="font-semibold text-charcoal uppercase">Product Variations ({variants.length})</p>
                  <div className="grid gap-2 sm:grid-cols-4">
                    <input
                      type="text"
                      value={varTitle}
                      onChange={(e) => setVarTitle(e.target.value)}
                      placeholder="Variant title (e.g. XL / Black)"
                      className="rounded-lg border border-linen bg-ivory px-3 py-1.5"
                    />
                    <input
                      type="text"
                      value={varSku}
                      onChange={(e) => setVarSku(e.target.value)}
                      placeholder="Variant SKU"
                      className="rounded-lg border border-linen bg-ivory px-3 py-1.5"
                    />
                    <input
                      type="number"
                      value={varPrice}
                      onChange={(e) => setVarPrice(e.target.value)}
                      placeholder="Price INR"
                      className="rounded-lg border border-linen bg-ivory px-3 py-1.5"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        if (!varTitle.trim()) return
                        await addProductVariant({
                          product_id: editingId,
                          title: varTitle.trim(),
                          sku: varSku.trim() || null,
                          price_inr: varPrice ? Number(varPrice) : null,
                          stock_count: null,
                          available: true,
                          weight_grams: null,
                        })
                        setVarTitle('')
                        setVarSku('')
                        setVarPrice('')
                        setVariants(await fetchVariantsForProduct(editingId))
                      }}
                      className="rounded-full bg-charcoal px-4 py-1.5 font-semibold text-champagne-light"
                    >
                      + Add Variant
                    </button>
                  </div>

                  {variants.map((v) => (
                    <div key={v.id} className="flex items-center justify-between rounded-xl bg-ivory px-3 py-2">
                      <span>
                        <strong>{v.title}</strong> {v.sku ? `(${v.sku})` : ''} &bull;{' '}
                        {v.price_inr !== null ? `INR ${v.price_inr}` : 'Default price'}
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteProductVariant(v.id)
                          setVariants(await fetchVariantsForProduct(editingId))
                        }}
                        className="text-red-600 hover:underline"
                      >
                        Delete
                      </button>
                    </div>
                  ))}
                </div>

                {/* Multiple Images */}
                <div className="space-y-3 rounded-2xl border border-linen bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-charcoal uppercase">
                      Product Images ({images.length})
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={imgAngle}
                        onChange={(e) => setImgAngle(e.target.value)}
                        placeholder="Angle label"
                        className="rounded-lg border border-linen bg-ivory px-2.5 py-1"
                      />
                      <label className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-charcoal px-3 py-1.5 font-semibold text-champagne-light">
                        <ImagePlus className="h-3.5 w-3.5" />
                        Upload Image
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleUploadImage}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    {images.map((img) => (
                      <div key={img.id} className="rounded-xl border border-linen bg-ivory p-2">
                        {img.image_url ? (
                          <img src={img.image_url} alt={img.angle_label} className="h-24 w-full rounded-lg object-cover" />
                        ) : null}
                        <div className="mt-1.5 flex items-center justify-between">
                          <span className="truncate">{img.angle_label}</span>
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteAdminProductImage(img.id, img.storage_path)
                              setImages(await fetchImagesForProduct(editingId))
                            }}
                            className="text-red-600"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 3D Models */}
                <div className="space-y-3 rounded-2xl border border-linen bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-charcoal uppercase">
                      3D Models ({models.length})
                    </span>
                    <div className="flex items-center gap-2">
                      <select
                        value={uploadModelType}
                        onChange={(e) => setUploadModelType(e.target.value as Model3DType)}
                        className="rounded-lg border border-linen bg-ivory px-2.5 py-1"
                      >
                        <option value="mug">mug</option>
                        <option value="bottle">bottle</option>
                        <option value="mobile-case">mobile-case</option>
                        <option value="photo-frame">photo-frame</option>
                        <option value="cushion">cushion</option>
                        <option value="keychain">keychain</option>
                        <option value="tshirt">tshirt</option>
                        <option value="led-lamp">led-lamp</option>
                      </select>
                      <label className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-charcoal px-3 py-1.5 font-semibold text-champagne-light">
                        <Box className="h-3.5 w-3.5" />
                        Upload .GLB/.GLTF
                        <input
                          type="file"
                          accept=".glb,.gltf"
                          onChange={handleUploadModel}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                  {models.map((m) => (
                    <div key={m.id} className="rounded-xl bg-ivory px-3 py-2">
                      <strong>{m.model_type}</strong> &bull; {m.storage_path}
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  )
}
