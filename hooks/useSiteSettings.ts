import { useEffect, useState } from 'react'
import { getSiteSettings, type SiteSettings } from '@/lib/api'

/** Public site settings (cached by getSiteSettings). Null until loaded or on failure. */
export function useSiteSettings(): SiteSettings | null {
  const [settings, setSettings] = useState<SiteSettings | null>(null)
  useEffect(() => {
    let cancelled = false
    getSiteSettings()
      .then((s) => {
        if (!cancelled) setSettings(s)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])
  return settings
}

/** Paid-leads mode: hide call/WhatsApp so buyers go through chat. */
export function useChatOnlyContact(): boolean {
  return useSiteSettings()?.chatOnlyContact === true
}
