/**
 * Store application (signup → admin approval). Types mirror the backend
 * contract of GET /store-applications/me; see vatix_website/lib/api.ts.
 */

import { authFetch, authPost } from '@/lib/auth'

export type StoreApplicationStatus = 'pending' | 'needs_changes' | 'rejected' | 'approved'

export interface MyStoreApplication {
  status: StoreApplicationStatus
  storeName: string
  description: string | null
  locationId: number | null
  logo: string
  cover: string | null
  facebook?: string | null
  categoryIds?: number[] | null
  reasonCode: string | null
  /** Arabic label for reasonCode, ready to show. */
  reasonLabel: string | null
  adminNote: string | null
  resubmitCount: number
  submittedAt: string
  reviewedAt: string | null
  reviewSlaHours: number
  /** Live products right now; below `minProducts` the review waits on the merchant. */
  activeProductCount?: number
  minProducts?: number
}

// Backend labels are Arabic-only; English copy is keyed by reason code.
export const REASON_EN: Record<string, string> = {
  unclear_logo: 'The logo is unclear or does not belong to your store',
  generic_name: 'The store name is too generic or not allowed',
  not_electronics: 'Your business is not electronics-related',
  suspected_fake: 'The account details could not be trusted',
  individual_seller: 'Your account fits an individual seller rather than a store',
  meant_to_add_product: 'Looks like you applied for a store by mistake and only wanted to add a product',
  no_products: 'You did not add any product within 24 hours of applying',
}

/** Null when the user never applied. */
export function getMyStoreApplication() {
  return authFetch<MyStoreApplication>('/store-applications/me')
}

/** Omitted logo/cover keep the current image. Allowed from any non-pending status. */
export function resubmitStoreApplication(body: {
  storeName: string
  description?: string
  locationId?: number
  logo?: string
  cover?: string
  facebook?: string
  categoryIds?: number[]
}) {
  return authPost<MyStoreApplication>('/store-applications/me/resubmit', body)
}

/** facebook.com paths that are never a store page — mirrors the backend's NOT_A_PAGE. */
const FB_NOT_A_PAGE = new Set(['groups', 'watch', 'events', 'marketplace', 'gaming', 'hashtag', 'login', 'home.php', 'search', 'reel', 'stories'])

/** Same shape check as the backend's assertStoreDetails (uniqueness is server-only). */
export function isFacebookPageLink(raw: string): boolean {
  const key = raw
    .trim()
    .toLowerCase()
    .replace(/^[a-z][a-z0-9+.-]*:\/\//, '')
    .split(/[?#]/)[0]
    .replace(/^(www\.|m\.|web\.|mbasic\.|touch\.)/, '')
    .replace(/^fb\.com\//, 'facebook.com/')
    .replace(/\/+$/, '')
  if (!key.startsWith('facebook.com/')) return false
  const path = key.slice('facebook.com/'.length)
  return !!path && !FB_NOT_A_PAGE.has(path.split('/')[0])
}

export type StoreNudgeTrigger = 'offer_cap' | 'product_cap' | 'offers' | 'products'

/** GET /store-applications/me/nudge. `offers` is null while Bro is off. Ignores the
 *  application itself — callers check `useMyStoreApplication()` before pitching. */
export interface StoreNudge {
  trigger: StoreNudgeTrigger | null
  products: { used: number; cap: number }
  offers: { used: number; cap: number } | null
}

export function getStoreNudge() {
  return authFetch<StoreNudge>('/store-applications/me/nudge')
}
