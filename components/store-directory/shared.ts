// Helpers shared by the «دليل المحلات» screen and its cards.

import type { DirectoryCard, RecommendSource } from '@/lib/recommend'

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
  return [areas.slice(0, 2).join('، ') + (areas.length > 2 ? ` +${areas.length - 2}` : ''), cats.slice(0, 3).join('، ')]
    .filter(Boolean)
    .join(' · ')
}

export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  return (words.length > 1 ? words[0][0] + words[1][0] : name.trim().slice(0, 2)) || '؟'
}

export const GREEN = '#17803d'
export const GREEN_BG = '#e8f6ee'
