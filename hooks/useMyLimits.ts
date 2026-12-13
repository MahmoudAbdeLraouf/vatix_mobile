// Shared seller limits (tier + products/offers/leads counters) for the signed-in
// user. One request per user, deduped across mounts; refetched on app foreground
// and after purchases via refreshMyLimits().
import { useEffect, useState } from 'react'
import { AppState } from 'react-native'
import { useAuth } from '@/contexts/auth'
import { getStoredUser } from '@/lib/auth'
import { getMyLimits, isProActive, type SellerLimits } from '@/lib/api'

let state: { key: string; limits: SellerLimits | null; loaded: boolean; failed?: boolean } | null = null
let inflight: { key: string; promise: Promise<void> } | null = null
const listeners = new Set<() => void>()

const notify = () => listeners.forEach((l) => l())

function load(key: string): Promise<void> {
  if (inflight?.key === key) return inflight.promise
  const promise = getMyLimits()
    .then(
      (limits) => {
        if (inflight?.promise !== promise) return
        state = { key, limits: limits ?? null, loaded: true }
      },
      () => {
        if (inflight?.promise !== promise) return
        // Keep the last known value on a failed refetch.
        state =
          state?.key === key && !state.failed
            ? { ...state, loaded: true }
            : { key, limits: null, loaded: true, failed: true }
      },
    )
    .finally(() => {
      if (inflight?.promise === promise) inflight = null
      notify()
    })
  inflight = { key, promise }
  return promise
}

/** Force a refetch (after buying Pro, publishing, sending an offer…). */
export function refreshMyLimits() {
  const run = (key: string) => {
    inflight = null
    void load(key)
  }
  if (state) return run(state.key)
  void getStoredUser().then((u) => {
    if (u) run(String(u.id))
  })
}

export function useMyLimits() {
  const { user, loading } = useAuth()
  const key = !loading && user ? String(user.id) : null
  const [, rerender] = useState(0)

  useEffect(() => {
    const l = () => rerender((n) => n + 1)
    listeners.add(l)
    return () => {
      listeners.delete(l)
    }
  }, [])

  useEffect(() => {
    if (!key) return
    if (state?.key !== key) void load(key)
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') void load(key)
    })
    return () => sub.remove()
  }, [key])

  const current = key && state?.key === key ? state : null
  const limits = current?.limits ?? null
  return {
    limits,
    loaded: !key || !!current?.loaded,
    isPro: limits?.tier === 'pro' && isProActive(limits.proUntil),
  }
}
