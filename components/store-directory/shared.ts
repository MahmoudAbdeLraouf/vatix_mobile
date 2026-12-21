// Helpers shared by the «دليل المحلات» screen and its cards.

import { Linking, Platform, Share } from 'react-native'
import type { DirectoryCard, DirectoryHeat, RecommendSource } from '@/lib/recommend'

export interface DirectoryFilter {
  q: string
  locationId?: number
  categoryId?: number
}

/** `/recommend-store` with the directory prefill params `app/recommend-store.tsx` reads. */
export function recommendRoute(p: {
  /** Directory card id — opens the form in card mode (page link only). */
  directoryStoreId?: number
  name?: string
  locationId?: number
  categoryId?: number
  comment?: string
  src: RecommendSource
}) {
  const params: Record<string, string> = { src: p.src }
  if (p.directoryStoreId) params.storeId = String(p.directoryStoreId)
  if (p.name?.trim()) params.name = p.name.trim()
  if (p.locationId) params.locationId = String(p.locationId)
  if (p.categoryId) params.categoryId = String(p.categoryId)
  if (p.comment?.trim()) params.comment = p.comment.trim()
  return { pathname: '/recommend-store', params } as never
}

export function metaLine(card: DirectoryCard): string {
  const areas = card.areas.map((a) => a.name).filter(Boolean)
  const cats = card.categories.map((c) => c.name).filter(Boolean)
  const areaPart = areas.length ? `📍 ${areas.slice(0, 2).join('، ')}${areas.length > 2 ? ` +${areas.length - 2}` : ''}` : ''
  return [areaPart, cats.slice(0, 3).join('، ')].filter(Boolean).join(' · ')
}

const SITE_URL = process.env.EXPO_PUBLIC_SITE_URL ?? 'https://vatix.store'

/** Public web link for a directory card — also the WhatsApp share target. */
export function directoryShareUrl(id: number): string {
  return `${SITE_URL}/stores/recommended/${id}`
}

export const HEAT_STYLE: Record<DirectoryHeat, { bg: string; fg: string; border: string }> = {
  cold: { bg: '#f1f3f6', fg: '#6b7489', border: '#f1f3f6' },
  warm: { bg: '#FFF4CC', fg: '#8a6200', border: '#FFE08A' },
  hot: { bg: '#FFEDEA', fg: '#C8261B', border: '#FFD3CC' },
}

export const METER_FILL: Record<DirectoryHeat, string> = { cold: '#b9c0cc', warm: '#F5B800', hot: '#FF7A1A' }

/** Meter fill: empty at 0, full once past the last milestone. */
export function meterPct(count: number, next: number | null): number {
  if (count <= 0) return 0
  if (next == null || next <= 0) return 100
  return Math.max(0, Math.min(100, (count / next) * 100))
}

export function formatPrice(n: number, ar: boolean): string | null {
  if (!(n > 0)) return null
  return ar ? `${Math.round(n)} ج` : `${Math.round(n)} EGP`
}

export type JoinedBadge = 'promoted' | 'verified' | 'new'

/** At most two, in priority order: promoted → verified → new. */
export function joinedBadges(card: DirectoryCard): JoinedBadge[] {
  const all: [JoinedBadge, boolean][] = [['promoted', card.isPromoted], ['verified', card.storeVerified], ['new', card.isNew]]
  return all.filter(([, on]) => on).map(([b]) => b).slice(0, 2)
}

/** WhatsApp first; the system share sheet when WhatsApp isn't installed. */
export async function shareDirectoryStore(id: number, name: string, ar: boolean): Promise<void> {
  const url = directoryShareUrl(id)
  const text = ar
    ? `عايزين نشوف منتجات ${name} على فاتكس. دوس وقول إنك عايز كمان، كل واحد بيقرّب المحل: ${url}`
    : `Let's get ${name} on Vatix. Tap and say you want it too: ${url}`
  try {
    await Linking.openURL(`whatsapp://send?text=${encodeURIComponent(text)}`)
  } catch {
    await Share.share(Platform.OS === 'ios' ? { url, message: text } : { message: text })
  }
}

export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  return (words.length > 1 ? words[0][0] + words[1][0] : name.trim().slice(0, 2)) || '؟'
}

export const GREEN = '#17803d'
export const GREEN_BG = '#e8f6ee'
