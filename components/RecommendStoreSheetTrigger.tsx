import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'expo-router'
import * as SecureStore from 'expo-secure-store'
import { useAuth } from '@/contexts/auth'
import { authFetch, markActionSeen } from '@/lib/auth'
import { getSiteSettings, type UserProfile } from '@/lib/api'
import { RecommendStoreSheet } from './RecommendStoreSheet'

const SKIP_PATH_PREFIXES = ['/products/new', '/products/add', '/products/import', '/checkout', '/dashboard/messages', '/chat', '/recommend-store', '/store-directory']
const SHOW_DELAY_MS = 20_000
const GUEST_THROTTLE_KEY = 'recommend_store_sheet_guest_at'
const GUEST_THROTTLE_MS = 7 * 24 * 60 * 60 * 1000
const APP_OPENS_KEY = 'recommend_store_app_opens'

// Counts cold starts once per launch; resolves to the opens before this one.
const priorOpens: Promise<number> = (async () => {
  const n = Number(await SecureStore.getItemAsync(APP_OPENS_KEY).catch(() => null)) || 0
  await SecureStore.setItemAsync(APP_OPENS_KEY, String(n + 1)).catch(() => {})
  return n
})()

/**
 * Shows the «رشّح محل» sheet at most once per app session — after 20s or on the
 * second screen view — and never on the first app open. Accounts follow the server flag (which needs activity on an earlier day); guests count opens locally and get a 7-day throttle.
 */
export function RecommendStoreSheetTrigger() {
  const { user, loading } = useAuth()
  const pathname = usePathname()
  const [eligible, setEligible] = useState<{ required: number | null; guest: boolean } | null>(null)
  const [open, setOpen] = useState(false)
  const [delayPassed, setDelayPassed] = useState(false)
  const checkedRef = useRef(false)
  const shownRef = useRef(false)
  const viewsRef = useRef<string[]>([])
  const authed = !!user

  const skip = !!pathname && SKIP_PATH_PREFIXES.some((p) => pathname.startsWith(p))

  useEffect(() => {
    const t = setTimeout(() => setDelayPassed(true), SHOW_DELAY_MS)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    if (pathname && viewsRef.current[viewsRef.current.length - 1] !== pathname) viewsRef.current.push(pathname)
  }, [pathname])

  // Eligibility check — re-runs only when the user logs in or out.
  useEffect(() => {
    if (loading) return
    if (checkedRef.current || shownRef.current) return

    let cancelled = false
    let settled = false
    checkedRef.current = true
    const guest = !authed

    const check = async () => {
      const settings = await getSiteSettings().catch(() => null)
      if (guest) {
        // Guests have no server activity record, so count opens locally.
        if ((await priorOpens) < 1) return null
        if (!settings?.storeRecommendEnabled) return null
        const last = Number(await SecureStore.getItemAsync(GUEST_THROTTLE_KEY).catch(() => null))
        if (last && Date.now() - last < GUEST_THROTTLE_MS) return null
      } else {
        const profile = await authFetch<UserProfile>('/user/profile')
        if (!profile?.flags?.showRecommendStoreDialog) return null
      }
      return { required: settings?.storeRecommendRequired || null, guest }
    }

    check()
      .then((r) => {
        settled = true
        if (!cancelled) setEligible(r)
      })
      .catch(() => { settled = true; checkedRef.current = false })

    return () => {
      cancelled = true
      // Logging in/out (or an unsettled fetch) re-checks with the new identity.
      checkedRef.current = false
      if (settled) setEligible(null)
    }
  }, [loading, authed])

  useEffect(() => {
    if (!eligible || shownRef.current || skip) return
    if (!delayPassed && viewsRef.current.length < 2) return
    shownRef.current = true
    setOpen(true)
    if (eligible.guest) SecureStore.setItemAsync(GUEST_THROTTLE_KEY, String(Date.now())).catch(() => {})
    else markActionSeen('recommend_store_dialog')
  }, [eligible, delayPassed, skip, pathname])

  if (!open || !eligible) return null

  return <RecommendStoreSheet required={eligible.required} guest={eligible.guest} onClose={() => setOpen(false)} />
}
