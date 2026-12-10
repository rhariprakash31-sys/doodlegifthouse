import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import {
  DEFAULT_SITE_CONTENT,
  SiteContentContext,
  type SiteContentContextValue,
  type SiteContentEntry,
} from './useSiteContent'

export function SiteContentProvider({ children }: { children: ReactNode }) {
  const [entries, setEntries] = useState<SiteContentEntry[]>(DEFAULT_SITE_CONTENT)

  const refreshContent = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) return
    const { data, error } = await supabase
      .from('site_content')
      .select('key, section, label, value')
    if (error || !data || data.length === 0) return

    const byKey = new Map((data as SiteContentEntry[]).map((row) => [row.key, row]))
    setEntries(DEFAULT_SITE_CONTENT.map((def) => byKey.get(def.key) ?? def))
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return
    let active = true
    supabase
      .from('site_content')
      .select('key, section, label, value')
      .then(({ data, error }) => {
        if (!active || error || !data || data.length === 0) return
        const byKey = new Map((data as SiteContentEntry[]).map((row) => [row.key, row]))
        setEntries(DEFAULT_SITE_CONTENT.map((def) => byKey.get(def.key) ?? def))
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
