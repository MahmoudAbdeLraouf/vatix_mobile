import { Platform } from 'react-native'
import { visitorIdHeader } from '@/lib/visitor-id'
import { getToken } from '@/lib/auth'
import type { BroEntryVariant } from '@/components/bro/BroEntryCard'

const API = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3005'
const CLIENT_PLATFORM = Platform.OS

let visitCounted = false

// Backend distinguishes traffic via X-Client-Platform ('ios' | 'android' | 'web').
// iOS gating for IAP-only payment methods keys off the same header, so it must
// reflect the actual device OS — not a generic 'mobile' literal.
function fireAndForget(url: string, init?: RequestInit) {
  void (async () => {
    const headers: Record<string, string> = {
      'X-Client-Platform': CLIENT_PLATFORM,
      ...(await visitorIdHeader()),
      ...((init?.headers as Record<string, string> | undefined) ?? {}),
    }
    // Signed-in users get linked as viewerId so behavior scoring can see them.
    const token = await getToken()
    if (token) headers.Authorization = `Bearer ${token}`
    fetch(url, { ...init, headers }).catch(() => {
      // analytics failures are non-critical — swallow
    })
  })()
}

export function trackHomepageView() {
  if (visitCounted) return
  visitCounted = true
  fireAndForget(`${API}/analytics/homepage-view`, { method: 'POST' })
}

// Products whose view has been counted this app session, and the subset counted by
// a card contact button. A card contact stands in for the details-page view, so
// the next details open of that product is skipped instead of counting twice.
const viewedProducts = new Set<number>()
const viewedFromCard = new Set<number>()

/** Details page open. Skipped once if a card contact already counted this product. */
export function trackProductView(productId: number) {
  if (!Number.isFinite(productId) || productId <= 0) return
  if (viewedFromCard.delete(productId)) return
  viewedProducts.add(productId)
  fireAndForget(`${API}/products/${productId}/view`, { method: 'POST' })
}

/** Call / WhatsApp / chat on a product card — counts a view unless one was already counted. */
export function trackCardContactView(productId: number) {
  if (!Number.isFinite(productId) || productId <= 0) return
  if (viewedProducts.has(productId)) return
  viewedProducts.add(productId)
  viewedFromCard.add(productId)
  fireAndForget(`${API}/products/${productId}/view`, { method: 'POST' })
}

export function trackStoreView(storeId: number) {
  if (!Number.isFinite(storeId) || storeId <= 0) return
  fireAndForget(`${API}/stores/${storeId}/view`, { method: 'POST' })
}

export function trackStorePhoneClick(storeId: number) {
  if (!Number.isFinite(storeId) || storeId <= 0) return
  fireAndForget(`${API}/stores/${storeId}/phone-click`, { method: 'POST' })
}

export function trackStoreWhatsappClick(storeId: number) {
  if (!Number.isFinite(storeId) || storeId <= 0) return
  fireAndForget(`${API}/stores/${storeId}/whatsapp-click`, { method: 'POST' })
}

export function trackProductPhoneClick(productId: number) {
  if (!Number.isFinite(productId) || productId <= 0) return
  fireAndForget(`${API}/products/${productId}/phone-click`, { method: 'POST' })
}

export function trackProductWhatsappClick(productId: number) {
  if (!Number.isFinite(productId) || productId <= 0) return
  fireAndForget(`${API}/products/${productId}/whatsapp-click`, { method: 'POST' })
}

// Pings /analytics/pulse so the backend can count this device as a daily
// active visitor (Redis HyperLogLog + site_visitors UPSERT). Attaches the
// bearer token when the user is signed in so the row can be linked to a
// userId; anonymous devices are counted by X-Visitor-Id alone.
export function trackPulse() {
  void (async () => {
    const headers: Record<string, string> = {
      'X-Client-Platform': CLIENT_PLATFORM,
      ...(await visitorIdHeader()),
    }
    const token = await getToken()
    if (token) headers.Authorization = `Bearer ${token}`
    fetch(`${API}/analytics/pulse`, { method: 'POST', headers }).catch(() => {})
  })()
}

export function trackSearch(keyword: string, zeroResults = false) {
  const trimmed = keyword.trim()
  if (!trimmed) return
  fireAndForget(`${API}/analytics/search`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ keyword: trimmed, zeroResults }),
  })
}

export type AnalyticsEvent =
  | { name: 'sign_up'; params: { method: 'phone'; user_type: 'client' | 'store' } }
  | { name: 'post_listing'; params: { product_id: string | number; category_id?: string | number; price?: number } }
  | { name: 'contact_seller'; params: { product_id: string | number; channel: 'phone' | 'whatsapp' | 'chat' } }
  | { name: 'bro_entry_view'; params: { variant: BroEntryVariant } }
  | { name: 'recommend_card'; params: { action: 'view' | 'click' | 'dismiss'; place: RecommendPlace } }

export type RecommendPlace = 'grid' | 'pdp' | 'request' | 'stores' | 'empty'

// Firebase native SDK removed — funnel events currently no-op so we can ship
// JS-only updates via `eas update` without a new native binary. Reintroduce a
// backend or GA4 transport before relying on these events again.
export async function track(_event: AnalyticsEvent) {}

export function trackRecommend(action: 'view' | 'click' | 'dismiss', place: RecommendPlace) {
  void track({ name: 'recommend_card', params: { action, place } })
}

export type TrackedPage = 'product' | 'requests' | 'price_guide' | 'price_guide_model' | 'pricing'

const PRODUCT_NON_DETAIL = new Set(['add', 'new', 'edit', 'import'])

/** Maps an expo-router pathname to a tracked page. Keep in sync with the website's PageViewTracker. */
export function pageKeyForPath(pathname: string): TrackedPage | null {
  const parts = pathname.split('/').filter(Boolean)
  if (parts[0] === 'products' && parts.length === 2 && !PRODUCT_NON_DETAIL.has(parts[1])) return 'product'
  if (parts.length === 1 && parts[0] === 'requests') return 'requests'
  if (parts[0] === 'prices') {
    if (parts.length === 1) return 'price_guide'
    if (parts.length === 2) return 'price_guide_model'
  }
  if (parts.length === 1 && parts[0] === 'pricing') return 'pricing'
  return null
}

/** Daily unique-visitor count per page (admin → Analytics → Pages). */
export function trackPageView(page: TrackedPage) {
  fireAndForget(`${API}/analytics/page-view`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ page }),
  })
}
