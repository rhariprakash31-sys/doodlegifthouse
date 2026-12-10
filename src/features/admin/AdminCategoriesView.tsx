import { useEffect, useState, type FormEvent } from 'react'
import { Plus, RefreshCw, Trash2 } from 'lucide-react'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import {
  createAdminCategory,
  deleteAdminCategory,
  fetchAdminCategories,
  toggleAdminCategoryActive,
  type AdminCategoryRecord,
} from '@/services/supabaseAdmin'
import type { ModelPreset, ProductDivision } from '@/types'

export function AdminCategoriesView() {
  useDocumentTitle('Admin Categories')
  const [categories, setCategories] = useState<AdminCategoryRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [name, setName] = useState('')
  const [division, setDivision] = useState<ProductDivision>('finished')
  const [description, setDescription] = useState('')
  const [preset, setPreset] = useState<ModelPreset>('giftbox')
  const [accentHex, setAccentHex] = useState('#c5a059')
  const [saving, setSaving] = useState(false)

  const reload = async () => {
    setLoading(true)
    const res = await fetchAdminCategories()
    if (res.error) setError(res.error)
    else setCategories(res.categories)
    setLoading(false)
  }

  useEffect(() => {
    let active = true
    fetchAdminCategories().then((res) => {
      if (!active) return
      if (res.error) setError(res.error)
      else setCategories(res.categories)
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [])

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    const slug = `${division === 'finished' ? 'div-a' : 'div-b'}-${name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')}`

    const res = await createAdminCategory({
      name,
      slug,
      division,
      description,
      model_preset: preset,
      accent_hex: accentHex,
    })
    setSaving(false)
    if (res.error) {
      setError(res.error)
    } else {
      setName('')
      setDescription('')
      await reload()
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-champagne-dark uppercase">
            Division A &amp; Division B
          </p>
          <h1 className="font-display text-3xl font-semibold text-charcoal sm:text-4xl">
            Category Management ({categories.length})
          </h1>
        </div>
        <button
          type="button"
          onClick={() => void reload()}
          className="inline-flex items-center gap-2 rounded-full border border-linen bg-white px-4 py-2 text-xs font-semibold text-charcoal"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">{error}</div>
      ) : null}

      <form onSubmit={handleCreate} className="space-y-4 rounded-3xl border border-linen bg-white p-6 shadow-2xs">
        <h2 className="font-display text-2xl font-semibold text-charcoal">Add New Category</h2>
        <div className="grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Category name"
            className="rounded-xl border border-linen bg-ivory px-3.5 py-2.5 text-sm text-charcoal"
          />
          <select
            value={division}
            onChange={(e) => setDivision(e.target.value as ProductDivision)}
            className="rounded-xl border border-linen bg-ivory px-3.5 py-2.5 text-sm text-charcoal"
          >
            <option value="finished">Division A (Finished Gifts)</option>
            <option value="blank">Division B (Blank Supplies)</option>
          </select>
          <select
            value={preset}
            onChange={(e) => setPreset(e.target.value as ModelPreset)}
            className="rounded-xl border border-linen bg-ivory px-3.5 py-2.5 text-sm text-charcoal"
          >
            <option value="giftbox">Preset: Gift Box</option>
            <option value="mug">Preset: Mug</option>
            <option value="tumbler">Preset: Tumbler / Bottle</option>
            <option value="plaque">Preset: Frame / Plaque</option>
            <option value="cushion">Preset: Cushion</option>
          </select>
          <input
            type="text"
            value={accentHex}
            onChange={(e) => setAccentHex(e.target.value)}
            placeholder="#c5a059"
            className="rounded-xl border border-linen bg-ivory px-3.5 py-2.5 text-sm text-charcoal"
          />
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short category description..."
            className="rounded-xl border border-linen bg-ivory px-3.5 py-2.5 text-sm text-charcoal sm:col-span-2 lg:col-span-4"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-full bg-charcoal px-6 py-2.5 text-xs font-semibold tracking-widest text-ivory uppercase hover:bg-champagne-dark"
        >
          <Plus className="h-4 w-4 text-champagne-light" />
          {saving ? 'Adding...' : 'Add Category'}
        </button>
      </form>

      <div className="overflow-x-auto rounded-3xl border border-linen bg-white p-6 shadow-2xs">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-linen text-charcoal-soft uppercase">
            <tr>
              <th className="py-2 pr-4">Name</th>
              <th className="py-2 pr-4">Division</th>
              <th className="py-2 pr-4">Preset</th>
              <th className="py-2 pr-4">Active</th>
              <th className="py-2">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-linen/60">
            {categories.map((cat) => (
              <tr key={cat.id}>
                <td className="py-3 pr-4">
                  <div className="font-semibold text-charcoal">{cat.name}</div>
                  <div className="text-[11px] text-charcoal-soft">{cat.slug}</div>
                </td>
                <td className="py-3 pr-4">
                  <span className="rounded-full bg-ivory px-2.5 py-0.5 text-[10px] font-semibold uppercase">
                    {cat.division === 'blank' ? 'Division B' : 'Division A'}
                  </span>
                </td>
                <td className="py-3 pr-4 text-charcoal-soft">{cat.model_preset}</td>
                <td className="py-3 pr-4">
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await toggleAdminCategoryActive(cat.id, !cat.is_active)
                      if (res.error) setError(res.error)
                      else await reload()
                    }}
                    className={`rounded-full px-3 py-1 text-[10px] font-semibold uppercase ${
                      cat.is_active ? 'bg-sage-soft text-sage-dark' : 'bg-stone-100 text-stone-600'
                    }`}
                  >
                    {cat.is_active ? 'Active' : 'Hidden'}
                  </button>
                </td>
                <td className="py-3">
                  <button
                    type="button"
                    aria-label={`Delete category ${cat.name}`}
                    onClick={async () => {
                      const res = await deleteAdminCategory(cat.id)
                      if (res.error) setError(res.error)
                      else await reload()
                    }}
                    className="rounded-full p-1.5 text-charcoal-soft hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
