// Shared Vatix Pro status for the signed-in client: one request per user,
// deduped across mounts. Stores (no cap) and guests get null.
import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/auth'
import { getProStatus, type ProStatus } from '@/lib/api'
import { useMyLimits } from '@/hooks/useMyLimits'

let cache: { key: string; status: ProStatus | null } | null = null
let inflight: { key: string; promise: Promise<void> } | null = null
const listeners = new Set<() => void>()

const notify = () => listeners.forEach((l) => l())

function load(key: string): Promise<void> {
  if (inflight?.key === key) return inflight.promise
  const promise = getProStatus()
    .catch(() => null)
    .then((status) => {
      if (inflight?.promise !== promise) return
      cache = { key, status: status ?? null }
      inflight = null
      notify()
    })
  inflight = { key, promise }
  return promise
}

/** Refetch the status (after a purchase or an auto-renew change). */
export function resetProStatus() {
  const key = cache?.key ?? inflight?.key
  inflight = null
  if (key) void load(key)
}

export function useProStatus(): ProStatus | null {
  const { user, loading } = useAuth()
  const key = !loading && user && !user.isStore ? String(user.id) : null
  const [, rerender] = useState(0)

  useEffect(() => {
    const l = () => rerender((n) => n + 1)
    listeners.add(l)
    return () => {
      listeners.delete(l)
    }
  }, [])

  useEffect(() => {
    if (key && cache?.key !== key) void load(key)
  }, [key])

  return key && cache?.key === key ? cache.status : null
}

/** Pro is on, the offer has loaded, and the user isn't Pro already. */
export function useShowProPick(): boolean {
  const status = useProStatus()
  const { isPro } = useMyLimits()
  return !!status?.enabled && !status.active && !isPro
}
