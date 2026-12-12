import { useEffect, useSyncExternalStore } from 'react'
import { useAuth } from '@/contexts/auth'
import { getMyOffers } from '@/lib/api'

// The viewer's offers, fetched once per signed-in user and shared by every offer button on screen.

type Offers = Record<string, number>
const EMPTY: Offers = {}

let offers: Offers = EMPTY
let loadedFor: number | null = null
const listeners = new Set<() => void>()

function emit() {
  for (const l of listeners) l()
}

function load(userId: number | null) {
  if (userId === loadedFor) return
  loadedFor = userId
  offers = EMPTY
  emit()
  if (!userId) return
  getMyOffers()
    .then(res => {
      if (loadedFor !== userId || !res) return
      offers = { ...res, ...offers }
      emit()
    })
    .catch(() => {})
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

/** Records an offer the viewer just made (or one the server says already exists). */
export function rememberOffer(productId: number, amount: number) {
  offers = { ...offers, [productId]: amount }
  emit()
}

/** Amount the viewer offered on this product, or null. */
export function useMyOffer(productId: number): number | null {
  const userId = useAuth().user?.id ?? null
  useEffect(() => {
    load(userId)
  }, [userId])
  return useSyncExternalStore(subscribe, () => offers[productId] ?? null)
}
