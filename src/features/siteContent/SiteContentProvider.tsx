import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import {
  DEFAULT_SITE_CONTENT,
  SiteContentContext,
  type SiteContentContextValue,
  type SiteContentEntry,
} from './useSiteContent'

const LEGACY_SITE_CONTENT_VALUES: Record<string, string[]> = {
  announcement_bar: [
    'thoughtfully gifted. beautifully remembered. • personalised gifts & bulk blank gift items',
  ],
  hero_badge: ['custom & corporate gifting studio'],
  hero_title: ['thoughtfully gifted.'],
  hero_title_accent: ['beautifully remembered.'],
  hero_subtitle: [
    'design custom keepsakes with live photo mockups, or browse curated corporate gift sets, drinkware, diaries, photo frames, and blank gift items.',
  ],
  corporate_title: ['bespoke branded hampers for teams, clients & milestones'],
  corporate_subtitle: [
    'browse verified 2-in-1, 3-in-1, 4-in-1 gift sets and leather combos ready for custom monogramming, uv printing, and festive presentation packaging.',
  ],
}

function mergeWithBrandDefaults(remoteRows: SiteContentEntry[]): SiteContentEntry[] {
  const byKey = new Map(remoteRows.map((row) => [row.key, row]))
  return DEFAULT_SITE_CONTENT.map((def) => {
    const remote = byKey.get(def.key)
    if (!remote?.value) return def
    const legacy = LEGACY_SITE_CONTENT_VALUES[def.key]
    if (legacy?.includes(remote.value.trim().toLowerCase())) {
      return def
    }
    return remote
  })
}

export function SiteContentProvider({ children }: { children: ReactNode }) {
  const [entries, setEntries] = useState<SiteContentEntry[]>(DEFAULT_SITE_CONTENT)

  const refreshContent = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) return
    const { data, error } = await supabase
      .from('site_content')
      .select('key, section, label, value')
    if (error || !data || data.length === 0) return

    setEntries(mergeWithBrandDefaults(data as SiteContentEntry[]))
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return
    let active = true
    supabase
      .from('site_content')
      .select('key, section, label, value')
      .then(({ data, error }) => {
        if (!active || error || !data || data.length === 0) return
        setEntries(mergeWithBrandDefaults(data as SiteContentEntry[]))
      })
    return () => {
      active = false
    }
  }, [])

  const value = useMemo<SiteContentContextValue>(() => {
    const contentMap = new Map(entries.map((e) => [e.key, e.value]))
    const getText = (key: string) =>
      contentMap.get(key) ?? DEFAULT_SITE_CONTENT.find((d) => d.key === key)?.value ?? ''

    const saveContentEntries = async (
      updates: SiteContentEntry[],
    ): Promise<{ error: string | null }> => {
      if (!isSupabaseConfigured || !supabase) {
        return { error: 'Supabase is not configured. Connect .env.local to persist page edits.' }
      }
      const { data: userData } = await supabase.auth.getUser()
      const uid = userData.user?.id ?? null

      const rows = updates.map((u) => ({
        key: u.key,
        section: u.section,
        label: u.label,
        value: u.value,
        updated_by: uid,
      }))

      const { error } = await supabase.from('site_content').upsert(rows, { onConflict: 'key' })
      if (error) return { error: error.message }
      setEntries(updates)
      return { error: null }
    }

    return { entries, getText, refreshContent, saveContentEntries }
  }, [entries, refreshContent])

  return <SiteContentContext.Provider value={value}>{children}</SiteContentContext.Provider>
}
