import { useState, type FormEvent } from 'react'
import { CheckCircle2, FileEdit, Loader2, RefreshCw } from 'lucide-react'
import { useSiteContent, type SiteContentEntry } from '@/features/siteContent/useSiteContent'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

export function AdminPagesView() {
  useDocumentTitle('Admin Storefront Pages')
  const { entries, saveContentEntries, refreshContent } = useSiteContent()
  const [drafts, setDrafts] = useState<SiteContentEntry[]>(entries)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [savedNotice, setSavedNotice] = useState<string | null>(null)

  const sections = Array.from(new Set(drafts.map((d) => d.section)))

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setSavedNotice(null)
    const res = await saveContentEntries(drafts)
    setSaving(false)
    if (res.error) setError(res.error)
    else setSavedNotice('Storefront page copy saved to Supabase and updated live.')
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-champagne-dark uppercase">
            Live Content CMS
          </p>
          <h1 className="font-display text-3xl font-semibold text-charcoal sm:text-4xl">
            Edit Storefront Pages
          </h1>
        </div>
        <button
          type="button"
          onClick={async () => {
            await refreshContent()
            setDrafts(entries)
          }}
          className="inline-flex items-center gap-2 rounded-full border border-linen bg-white px-4 py-2 text-xs font-semibold text-charcoal"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Reload from DB
        </button>
      </div>

      {error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
          {error}
        </div>
      ) : null}

      {savedNotice ? (
        <div className="flex items-center gap-2 rounded-2xl bg-sage-soft p-4 text-xs font-semibold text-sage-dark">
          <CheckCircle2 className="h-4 w-4" />
          <span>{savedNotice}</span>
        </div>
      ) : null}

      <form onSubmit={handleSave} className="space-y-6">
        {sections.map((section) => (
          <div
            key={section}
            className="space-y-4 rounded-3xl border border-linen bg-white p-6 shadow-2xs"
          >
            <h2 className="font-display flex items-center gap-2 text-2xl font-semibold text-charcoal">
              <FileEdit className="h-5 w-5 text-champagne-dark" />
              {section} Section
            </h2>

            <div className="space-y-4">
              {drafts
                .filter((d) => d.section === section)
                .map((item) => (
                  <div key={item.key} className="space-y-1.5 text-xs">
                    <label
                      htmlFor={`cms-${item.key}`}
                      className="block font-semibold text-charcoal uppercase"
                    >
                      {item.label}
                    </label>
                    {item.value.length > 85 ? (
                      <textarea
                        id={`cms-${item.key}`}
                        rows={2}
                        value={item.value}
                        onChange={(e) =>
                          setDrafts((prev) =>
                            prev.map((row) =>
                              row.key === item.key ? { ...row, value: e.target.value } : row,
                            ),
                          )
                        }
                        className="w-full rounded-xl border border-linen bg-ivory px-3.5 py-2.5 text-sm text-charcoal focus:border-champagne focus:outline-none"
                      />
                    ) : (
                      <input
                        id={`cms-${item.key}`}
                        type="text"
                        value={item.value}
                        onChange={(e) =>
                          setDrafts((prev) =>
                            prev.map((row) =>
                              row.key === item.key ? { ...row, value: e.target.value } : row,
                            ),
                          )
                        }
                        className="w-full rounded-xl border border-linen bg-ivory px-3.5 py-2.5 text-sm text-charcoal focus:border-champagne focus:outline-none"
                      />
                    )}
                  </div>
                ))}
            </div>
          </div>
        ))}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-full bg-charcoal px-7 py-3.5 text-xs font-semibold tracking-widest text-ivory uppercase transition hover:bg-champagne-dark disabled:opacity-50"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {saving ? 'Publishing...' : 'Save & Publish Page Changes'}
        </button>
      </form>
    </div>
  )
}
