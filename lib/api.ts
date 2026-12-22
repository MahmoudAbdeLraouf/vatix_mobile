import { Platform } from 'react-native'
import type { PublicSalesRecord, SalesCounts, SaleVerificationStatus } from '@/lib/salesRecord'
import * as Sentry from '@sentry/react-native'
import { AUTH_ERR, authFetch, authPatch, authPost, authRawRequest, getToken, normalizeUserType } from '@/lib/auth'
import { getOrCreateVisitorId, visitorIdHeader } from '@/lib/visitor-id'
import type { BroMessageMeta } from '@/lib/bro'
import type { ChatMessage, LeadInfo, QuickReply, UrgentInfo } from '@/lib/chat/types'

const BASE = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3005'
const MINIO_PUBLIC = process.env.EXPO_PUBLIC_MINIO_URL ?? 'http://localhost:9000'
const CLIENT_PLATFORM = Platform.OS

// eslint-disable-next-line no-console
console.log('[api] BASE=', BASE, 'MINIO=', MINIO_PUBLIC)

// When `opts.w` is passed we route through the backend's on-the-fly resize
// endpoint (`/image?src=…&w=…`) so grid cells fetch ~400px thumbs instead of
// the original multi-MB upload — huge win for FlatList scroll perf on mobile.
export function imgUrl(
  url: string | null | undefined,
  opts?: { w?: number },
): string | null {
  if (!url) return null
  const path = url.startsWith('http') ? url.replace(/^https?:\/\/[^/]+/, '') : url
  const direct = `${MINIO_PUBLIC.replace(/\/$/, '')}${path.startsWith('/') ? '' : '/'}${path}`
  if (!opts?.w) return direct
  const w = Math.round(opts.w)
  return `${BASE.replace(/\/$/, '')}/image?src=${encodeURIComponent(direct)}&w=${w}`
}

export type Locale = 'ar' | 'en'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Translation {
  id: number
  locale: string
  name: string
}

export interface Category {
  id: number
  isActive: boolean
  translations: Translation[]
  /** Parent category id (null/missing = top-level). Only sent on `?all=1`; older backends omit it. */
  parentId?: number | null
  /** Number of subcategories. Missing on older backends. */
  childrenCount?: number
}

export interface Brand {
  id: number
  isActive: boolean
  logo?: string | null
  translations: Translation[]
}

export interface ProductModel {
  id: number
  name: string
  brandId: number
  categoryId: number
  series?: string | null
  releaseYear?: number | null
  /** Arabic spellings ("ايفون 15 برو") used for search only — display `name` */
  aliases?: string[] | null
}

export interface ProductImage {
  id: number
  url: string
  sortOrder: number
}

export type VerificationCheck = 'phone' | 'commercial_register' | 'storefront' | 'facebook'

/** Public verification payload. Never carries CR numbers, photos or reasons. */
export interface StoreVerification {
  verified: boolean
  checks: VerificationCheck[]
}

export type OptionalCheck = Exclude<VerificationCheck, 'phone'>
export type VerificationStatus = 'draft' | 'pending' | 'approved' | 'rejected' | 'cancelled'
export type CheckResult = 'pass' | 'fail'

/** Owner-only view of the store's verification state (GET /stores/me/verification). */
export interface StoreVerificationView {
  verification: StoreVerification
  phone: { verified: boolean; masked: string }
  vatixFacebookUrl: string | null
  request: null | {
    id: number
    status: VerificationStatus
    crNumber: string | null
    hasCrPhoto: boolean
    hasSignPhoto: boolean
    facebookPageUrl: string | null
    /** True once an admin has sent a code to the page's Messenger inbox (the code itself is never exposed). */
    facebookCodeSent: boolean
    facebookCodeExpiresAt: string | null
    facebookCodeConfirmed: boolean
    carriedChecks: OptionalCheck[]
    results: Partial<Record<OptionalCheck, { result: CheckResult; reason: string | null }>>
    submittedAt: string | null
    reviewedAt: string | null
  }
  prefillFacebookUrl: string | null
}

export interface Product {
  id: number
  slug: string | null
  title: string
  description: string
  condition: string
  price: number
  isActive: boolean
  showPhone: boolean
  promotedUntil: string | null
  soldAt: string | null
  soldChannel: 'vatix' | 'offline' | null
  // Only present on the owner's own listings (GET /products/mine) when the sales-record flag is on.
  saleVerification?: { status: SaleVerificationStatus } | null
  averageRating?: number
  ratingsCount?: number
  images: ProductImage[]
  category: Category
  brand: Brand
  productModelId?: number | null
  /** Only on detail responses */
  productModel?: { id: number; name: string } | null
  /** Free text like "256GB" */
  variant?: string | null
  // `owner` is only joined by some endpoints (e.g. /products, /products/:id).
  // Endpoints like /stores/:id/products omit it, so consumers must null-check.
  owner?: {
    id: number
    type: string
    phone: string | null
    contactPhone?: string | null
    subscriptionExpired?: boolean
    salesRecord?: SalesCounts | null
    storeProfile?: {
      id: number
      name: string
      slug: string | null
      logo: string | null
      promotedUntil?: string | null
      verification?: StoreVerification
    } | null
    verification?: StoreVerification
    clientProfile?: { id: number; firstName: string; lastName?: string } | null
  }
  location?: { id: number; translations: Translation[] } | null
  createdAt: string
  updatedAt: string
}

export interface ProductListResponse {
  items: Product[]
  meta: { total: number; page: number; limit: number; pages: number }
}

export interface StoreProfile {
  id: number
  name: string
  slug: string | null
  description: string | null
  logo: string | null
  cover: string | null
  websiteUrl: string | null
  instagram: string | null
  facebook: string | null
  twitter: string | null
  tiktok: string | null
  youtube: string | null
  linkedin: string | null
  status: string
  locationId: number | null
  promotedUntil?: string | null
  verification?: StoreVerification
  // Raw owner-side columns returned by GET /user/profile (non-null verifiedAt = verified).
  verifiedAt?: string | null
  verifiedChecks?: string[] | null
}

export interface Store {
  id: number
  type: string
  isPromoted?: boolean
  phone: string | null
  contactPhone?: string | null
  isActive: boolean
  createdAt: string
  storeProfile: StoreProfile
  verification?: StoreVerification
  salesRecord?: SalesCounts | null
}

export interface LocationNode {
  id: number
  type: string
  parentId: number | null
  isActive: boolean
  translations: Translation[]
}

export interface AuthResponse {
  user: {
    id: number
    type: string
    phone: string | null
    storeProfile?: { name: string } | null
    clientProfile?: { firstName?: string; lastName?: string } | null
  }
  accessToken: string
  refreshToken: string
}

/**
 * `POST /auth/login` returns this shape (instead of tokens) when the store's
 * subscription has expired. The client must offer one of `options` — currently
 * `pay_instapay`, `pay_mobile_wallet`, or `convert_to_client` — before login can complete.
 */
export type ExpiredLoginOption =
  | 'convert_to_client'
  | 'pay_instapay'
  | 'pay_mobile_wallet'
  | 'pro_instapay'
  | 'pro_mobile_wallet'
  | 'pro_iap'

export interface ExpiredLoginResponse {
  status: 'expired'
  userId?: number
  storeType: 'store'
  currentPlanId: number | null
  options: ExpiredLoginOption[]
  /** Monthly store plan price. */
  storePrice?: number | null
  /** Monthly Pro price; present only when Pro is on. */
  proPrice?: number | null
  /** When the store auto-converts to a client if it does nothing. */
  autoConvertAt?: string | null
}

export type LoginResult = AuthResponse | ExpiredLoginResponse

export function isExpiredLogin(res: LoginResult): res is ExpiredLoginResponse {
  return (res as ExpiredLoginResponse).status === 'expired'
}

export interface UserActionFlags {
  showStoreShareDialog: boolean
  showStoreLogoDialog: boolean
  showAddProductDialog: boolean
  showSubscriptionExpiredIcon: boolean
  showSubscriptionExpiringDialog?: boolean
  showRateAppDialog?: boolean
  showUsePromoCreditsDialog?: boolean
  showStoreCategoriesBrandsDialog?: boolean
  showStoreVerifyDialog?: boolean
  showPromoGiftOfferDialog?: boolean
  showRecommendStoreDialog?: boolean
  subscriptionEndsAt?: string | null
  promoCreditsBalance?: number
}

export interface UserProfile {
  id: number
  type: string
  phone: string | null
  contactPhone: string | null
  isActive: boolean
  storeProfile?: StoreProfile | null
  clientProfile?: {
    id: number
    firstName: string
    lastName?: string
    status: string
  } | null
  createdAt: string
  storeShareDialogSeenAt?: string | null
  storeShareCount?: number
  // Stores only; absent when the sales-record flag is off.
  salesRecord?: SalesCounts | null
  flags?: UserActionFlags
  pendingUpgrade?: PendingUpgradeRequest | null
  // True once the user consumed their one free store trial.
  trialUsed?: boolean
  extraProductSlots?: number
  walletBalance?: number
  promoGiftOffer?: {
    enabled: boolean
    threshold: number
    days: number
    productCount: number
    eligible: boolean
    gotOfferGift: boolean
  } | null
  promoGiftsAvailable?: number
}

export interface PendingUpgradeRequest {
  id: number
  targetType: 'store'
  paymentId: number | null
  billingCycle: 'monthly' | 'yearly'
  requestedAt: string
}

export interface FavoriteProduct {
  id: number
  userId: number
  productId: number
  product: Product
  createdAt: string
}

export interface ProductRatingItem {
  id: number
  productId: number
  userId: number
  rating: number
  comment: string | null
  createdAt: string
  updatedAt: string
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

export function localeName(translations: Translation[], locale: Locale): string {
  return (
    translations.find(t => t.locale === locale)?.name ??
    translations.find(t => t.locale === 'ar')?.name ??
    ''
  )
}

// ─── URL Helpers (mirror vatix_website/lib/api.ts) ───────────────────────────
// All share URLs prefer the slug and fall back to the numeric id, so that
// links keep working even for legacy stores/products that haven't been
// slugified yet.

type OwnerLike = {
  id: number
  type: string
  storeProfile?: { slug: string | null } | null
} | null | undefined

export function storeHref(owner: OwnerLike): string | null {
  if (!owner?.storeProfile) return null
  if (normalizeUserType(owner.type) !== 'store') return null
  const slug = owner.storeProfile.slug
  return `/stores/${slug ?? owner.id}`
}

export function productHref(product: { id: number; slug: string | null } | null | undefined): string {
  if (!product) return '/products'
  return `/products/${product.slug ?? product.id}`
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly body?: unknown,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${BASE}${path}`
  let res: Response
  try {
    res = await fetch(url, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        'X-Client-Platform': CLIENT_PLATFORM,
        ...(await visitorIdHeader()),
        ...(init?.headers as Record<string, string> | undefined),
      },
    })
  } catch (e) {
    const method = (init?.method ?? 'GET').toUpperCase()
    const errObj = e as Error & { cause?: unknown }
    // Collecting native error details (name/message/cause) so a Sentry event
    // surfaces the actual iOS/Android transport reason — e.g.
    // `kCFURLErrorSecureConnectionFailed`, `NSURLErrorCancelled`, HSTS mismatch
    // — instead of the generic RN "Network request failed" string. Needed to
    // diagnose the "works only after reinstall" case where persistent sandbox
    // state (cookies / HSTS / URLCache) blocks fetch before any HTTP response.
    const details = {
      url,
      method,
      name: errObj?.name ?? 'Error',
      message: errObj?.message ?? String(e),
      cause: errObj?.cause == null ? undefined : String(errObj.cause),
      ownProps: e && typeof e === 'object' ? Object.getOwnPropertyNames(e) : undefined,
    }
    // eslint-disable-next-line no-console
    console.log('[api] NETWORK FAIL', details)
    // No-op if Sentry.init wasn't called (DSN unset for this build).
    // `beforeSend` in lib/sentryScrub.ts scrubs `extra` for JWTs/phones/tokens.
    Sentry.captureMessage('[api] NETWORK FAIL', {
      level: 'warning',
      tags: { kind: 'network-fail', method },
      extra: details,
    })
    // React Native fetch throws `TypeError: Network request failed` on offline/
    // DNS/TLS failures. Rewrap so authErrorMessage(err, t) shows the Arabic
    // "تعذّر الاتصال بالإنترنت" instead of the raw English string.
    throw new ApiError(0, AUTH_ERR.NETWORK_ERROR)
  }
  if (!res.ok) {
    // eslint-disable-next-line no-console
    console.log('[api] HTTP', res.status, url)
    const data = await res.json().catch(() => ({}))
    const backendMsg = Array.isArray(data.message)
      ? data.message.join(', ')
      : data.message
    // Map generic HTTP failures to sentinel codes so authErrorMessage() can
    // localize them. Preserve backend text on other 4xx (validation, conflict,
    // etc.) since those messages are often the actionable part.
    let msg: string
    if (res.status === 401) msg = AUTH_ERR.UNAUTHORIZED
    else if (res.status >= 500) msg = AUTH_ERR.SERVER_ERROR
    else msg = backendMsg ?? AUTH_ERR.SERVER_ERROR
    throw new ApiError(res.status, msg, data)
  }
  return res.json() as Promise<T>
}

// Multipart-safe variant of the try/catch wrap in apiFetch. Multipart callers
// (uploadPublic) can't go through apiFetch because it forces
// application/json — but they still need the same Sentry breadcrumb +
// AUTH_ERR.NETWORK_ERROR translation on offline/DNS/TLS transport failures.
// Otherwise the raw `TypeError: Network request failed` leaks up as an
// `onunhandledrejection` Sentry event and reaches the UI as an untranslated
// English string.
async function fetchOrThrowNetworkApi(
  url: string,
  init: RequestInit,
  method: string,
): Promise<Response> {
  try {
    return await fetch(url, init)
  } catch (e) {
    const errObj = e as Error & { cause?: unknown }
    const details = {
      url,
      method,
      name: errObj?.name ?? 'Error',
      message: errObj?.message ?? String(e),
      cause: errObj?.cause == null ? undefined : String(errObj.cause),
      ownProps: e && typeof e === 'object' ? Object.getOwnPropertyNames(e) : undefined,
    }
    // eslint-disable-next-line no-console
    console.log('[api] NETWORK FAIL', details)
    Sentry.captureMessage('[api] NETWORK FAIL', {
      level: 'warning',
      tags: { kind: 'network-fail', method },
      extra: details,
    })
    throw new ApiError(0, AUTH_ERR.NETWORK_ERROR)
  }
}

// GET-cache lives in its own module (see lib/api-cache.ts) so that mutation
// write helpers in lib/auth.ts can invalidate it without creating an import
// cycle back through this file.
export { cachedFetch, clearApiCache } from './api-cache'
import { cachedFetch } from './api-cache'

/** Marker returned by public fetchers when the backend responded with 410 Gone
 *  (resource exists but its owner's subscription is expired). */
export interface ExpiredResource {
  status: 'expired'
}

export function isExpiredResource(res: unknown): res is ExpiredResource {
  return (
    typeof res === 'object' &&
    res !== null &&
    (res as ExpiredResource).status === 'expired'
  )
}

async function fetchOrExpired<T>(fn: () => Promise<T>): Promise<T | ExpiredResource> {
  try {
    return await fn()
  } catch (err) {
    if (err instanceof ApiError && err.status === 410) return { status: 'expired' }
    throw err
  }
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Default: top-level categories only (what every old build gets).
 * `all = true`: every category, flat, with `parentId` — use `lib/category-tree.ts`
 * to group children under their parent.
 */
export function getCategories(all = false): Promise<Category[]> {
  const path = all ? '/categories?all=1' : '/categories'
  return cachedFetch(path, () => apiFetch(path))
}

export function getRateAppEnabled(): Promise<{ enabled: boolean }> {
  return cachedFetch('/user-actions/public/rate-app', () =>
    apiFetch('/user-actions/public/rate-app'),
  )
}

/** Default: top 40 by listing count (filters). `all`: every brand (pickers). */
export function getBrands(all = false): Promise<Brand[]> {
  const path = all ? '/brands?all=1' : '/brands'
  return cachedFetch(path, () => apiFetch(path))
}

export function getLocations(type?: string): Promise<LocationNode[]> {
  const path = `/locations${type ? `?type=${encodeURIComponent(type)}` : ''}`
  return cachedFetch(path, () => apiFetch(path))
}

export interface GetProductsParams {
  page?: number
  limit?: number
  q?: string
  categoryId?: number
  brandId?: number
  locationId?: number
  minPrice?: number
  maxPrice?: number
  condition?: string
  sort?: string
  promoted?: boolean
  storeFirst?: boolean
  seed?: string
}

export async function getProducts(params?: GetProductsParams): Promise<ProductListResponse> {
  const q = new URLSearchParams()
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v != null) q.set(k, String(v))
    })
  }
  if (!q.has('seed')) {
    try {
      q.set('seed', await getOrCreateVisitorId())
    } catch {
      // SecureStore unavailable — proceed without seed; interleave still runs
      // in the search path, just without a per-install shuffle.
    }
  }
  const path = `/products?${q}`
  return cachedFetch(path, () => apiFetch(path))
}

export function getProduct(id: number): Promise<Product | ExpiredResource> {
  return fetchOrExpired(() => apiFetch<Product>(`/products/${id}`))
}

export function getProductRatings(productId: number): Promise<ProductRatingItem[]> {
  return apiFetch(`/products/${productId}/ratings`)
}

export function getStores(): Promise<Store[]> {
  return cachedFetch('/stores', () => apiFetch('/stores'))
}

export function getFeaturedStores(): Promise<Store[]> {
  return cachedFetch('/stores/featured', () => apiFetch('/stores/featured'))
}

export function getSpotlightStores(limit = 10): Promise<Store[]> {
  const path = `/stores/spotlight?limit=${limit}`
  return cachedFetch(path, () => apiFetch(path))
}

// Paid ("crowned") stores for the gold rail. `id` is the store's user id.
export interface CrownedStore {
  id: number
  slug: string | null
  name: string
  logo: string | null
  cover: string | null
  city: { ar: string | null; en: string | null } | null
  isPromoted: true
  promotedUntil: string
  verification: StoreVerification
  salesRecord?: SalesCounts
  products: { id: number; slug: string | null; title: string; price: number; image: string | null }[]
}

export function getCrownedStores(
  opts: { limit?: number; categoryId?: number; excludeStoreId?: number } = {},
): Promise<CrownedStore[]> {
  const qs = new URLSearchParams()
  if (opts.limit) qs.set('limit', String(opts.limit))
  if (opts.categoryId) qs.set('categoryId', String(opts.categoryId))
  if (opts.excludeStoreId) qs.set('excludeStoreId', String(opts.excludeStoreId))
  const q = qs.toString()
  const path = `/stores/crowned${q ? `?${q}` : ''}`
  return cachedFetch(path, () => apiFetch(path))
}

export function getStoreProfile(id: number): Promise<Store | ExpiredResource> {
  return fetchOrExpired(() => apiFetch<Store>(`/stores/${id}`))
}

// 404 when the sales-record flag is off (callers treat that as "nothing to show").
export function getStoreSalesRecord(storeId: number): Promise<PublicSalesRecord> {
  return apiFetch<PublicSalesRecord>(`/stores/${storeId}/sales-record`)
}

export interface Branch {
  id: number
  storeId: number
  name: string
  phone: string | null
  type: 'branch' | 'general'
  locationId: number | null
}

export function getStoreBranches(storeId: number): Promise<Branch[]> {
  const path = `/stores/${storeId}/branches`
  return cachedFetch(path, () => apiFetch(path))
}

export function getStoreProducts(
  storeId: number,
  params?: GetProductsParams,
): Promise<ProductListResponse> {
  const q = new URLSearchParams()
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v != null) q.set(k, String(v))
    })
  }
  const path = `/stores/${storeId}/products?${q}`
  return cachedFetch(path, () => apiFetch(path))
}

// ─── Auth ─────────────────────────────────────────────────────────────────────

export function loginUser(phone: string, password: string): Promise<LoginResult> {
  return apiFetch('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ phone, password }),
  })
}

/** Expired store recovery: downgrade to client. Returns a full auth response. */
export function expiredConvertToClient(
  phone: string,
  password: string,
): Promise<AuthResponse> {
  return apiFetch('/auth/expired/convert-to-client', {
    method: 'POST',
    body: JSON.stringify({ phone, password }),
  })
}

/**
 * Expired store recovery: submit an InstaPay renewal. Returns a payment id
 * pending admin review — no tokens are issued until the admin approves.
 * NB: backend DTO names the URL field `screenshotKey` even though it's a URL.
 */
export function expiredPayInstapay(
  phone: string,
  password: string,
  screenshotKey: string,
  buyerPhone: string,
  billingCycle: BillingCycle,
): Promise<{ paymentId: number; status: 'pending_verification' }> {
  return apiFetch('/auth/expired/pay-instapay', {
    method: 'POST',
    body: JSON.stringify({ phone, password, screenshotKey, buyerPhone, billingCycle }),
  })
}

/**
 * Expired store recovery: submit a Mobile Wallet renewal. Same lifecycle as
 * InstaPay — the admin must approve before tokens are issued.
 */
export function expiredPayMobileWallet(
  phone: string,
  password: string,
  screenshotKey: string,
  buyerPhone: string,
  billingCycle: BillingCycle,
): Promise<{ paymentId: number; status: 'pending_verification' }> {
  return apiFetch('/auth/expired/pay-mobile-wallet', {
    method: 'POST',
    body: JSON.stringify({ phone, password, screenshotKey, buyerPhone, billingCycle }),
  })
}

/**
 * Expired store recovery: renew via Apple IAP. Unlike InstaPay/Mobile Wallet,
 * IAP is instantly final, so the backend returns a full AuthResponse and the
 * user is logged straight in.
 */
export function expiredPayIap(
  phone: string,
  password: string,
  signedTransaction: string,
  metadata?: Record<string, unknown>,
): Promise<AuthResponse> {
  return apiFetch('/auth/expired/pay-iap', {
    method: 'POST',
    body: JSON.stringify({ phone, password, signedTransaction, metadata }),
  })
}

/**
 * Expired store recovery: switch to Vatix Pro via InstaPay. Pending admin review;
 * the store→Pro switch runs on approval.
 */
export function expiredProInstapay(
  phone: string,
  password: string,
  screenshotKey: string,
  buyerPhone: string,
): Promise<{ paymentId: number; status: 'pending_verification' }> {
  return apiFetch('/auth/expired/pro/instapay', {
    method: 'POST',
    body: JSON.stringify({ phone, password, screenshotKey, buyerPhone, cycle: 'monthly' }),
  })
}

/** Expired store recovery: switch to Vatix Pro via Mobile Wallet. Same lifecycle as InstaPay. */
export function expiredProMobileWallet(
  phone: string,
  password: string,
  screenshotKey: string,
  buyerPhone: string,
): Promise<{ paymentId: number; status: 'pending_verification' }> {
  return apiFetch('/auth/expired/pro/mobile-wallet', {
    method: 'POST',
    body: JSON.stringify({ phone, password, screenshotKey, buyerPhone, cycle: 'monthly' }),
  })
}

/** Expired store recovery: switch to Vatix Pro via Apple IAP — logs straight in as a Pro client. */
export function expiredProIap(
  phone: string,
  password: string,
  signedTransaction: string,
  metadata?: Record<string, unknown>,
): Promise<AuthResponse> {
  return apiFetch('/auth/expired/pro/iap', {
    method: 'POST',
    body: JSON.stringify({ phone, password, signedTransaction, metadata }),
  })
}

/**
 * Anonymous public upload — used by pre-auth flows (e.g. expired-store InstaPay
 * screenshots) where no JWT is available. Throttled 5/60s by the backend.
 * Returns the public MinIO URL.
 */
export async function uploadPublic(
  localUri: string,
  mimeType: string = 'image/jpeg',
): Promise<string> {
  const form = new FormData()
  const filename = localUri.split('/').pop() ?? `upload-${Date.now()}.jpg`
  // React Native FormData accepts { uri, name, type } file objects.
  form.append('file', {
    uri: localUri,
    name: filename,
    type: mimeType,
  } as unknown as Blob)
  const res = await fetchOrThrowNetworkApi(
    `${BASE}/uploads/public`,
    {
      method: 'POST',
      body: form,
      headers: { 'X-Client-Platform': CLIENT_PLATFORM },
    },
    'POST',
  )
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    const msg = Array.isArray(data.message) ? data.message.join(', ') : (data.message ?? 'Upload failed')
    throw new ApiError(res.status, msg, data)
  }
  const json = (await res.json()) as { url: string }
  return json.url
}

export function registerClient(data: {
  phone: string
  password: string
  firstName: string
  lastName?: string
  contactPhone?: string
  inviteCode?: string
}): Promise<AuthResponse> {
  return apiFetch('/auth/register/client', { method: 'POST', body: JSON.stringify(data) })
}

// ─── Authenticated product creation ──────────────────────────────────────────

export type ProductCondition =
  | 'new'
  | 'used_excellent'
  | 'used_good'
  | 'used_acceptable'

export interface CreateProductInput {
  title: string
  description?: string
  condition?: ProductCondition
  price: number
  categoryId: number
  brandId?: number
  /** null clears it (edit) */
  productModelId?: number | null
  /** Pending user-suggested model — linked once an admin approves it */
  suggestedModelId?: number | null
  variant?: string | null
  locationId?: number
  showPhone?: boolean
  images?: { url: string; sortOrder?: number }[]
}

export interface Notification {
  id: number
  type: string
  title: string
  body: string
  isRead: boolean
  createdAt: string
  link?: string | null
}

export interface Message {
  id: number
  conversationId?: number
  senderId: number
  content: string
  isRead?: boolean
  /** Structured payload on Vatix Bro system messages; absent on normal chat. */
  meta?: BroMessageMeta | null
  createdAt: string
}

export interface ConversationListItem {
  id: number
  productId: number | null
  product: { id: number; title: string; image: string | null } | null
  createdAt: string
  updatedAt: string
  otherUser: { id: number; displayName: string; isStore: boolean; logo: string | null; isBro?: boolean }
  lastMessage: Message | null
  unreadCount: number
}

export interface ConversationDetail {
  conversation: {
    id: number
    user1Id: number
    user2Id: number
    productId: number | null
    product: { id: number; title: string; image: string | null } | null
    createdAt: string
    updatedAt: string
  }
  messages: Message[]
}

export function checkPhoneAvailable(phone: string): Promise<{ available: boolean }> {
  return apiFetch(`/auth/check-phone?phone=${encodeURIComponent(phone)}`)
}

export function sendOtp(phone: string): Promise<{ sid: string; status: string }> {
  return apiFetch('/auth/verify/send', { method: 'POST', body: JSON.stringify({ phone }) })
}

export function checkOtp(phone: string, code: string): Promise<{ verified: boolean }> {
  return apiFetch('/auth/verify/check', { method: 'POST', body: JSON.stringify({ phone, code }) })
}

export function forgotPasswordSend(phone: string): Promise<{ success: boolean }> {
  return apiFetch('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ phone }),
  })
}

export function forgotPasswordVerify(
  phone: string,
  code: string,
): Promise<{ success: boolean }> {
  return apiFetch('/auth/forgot-password/verify', {
    method: 'POST',
    body: JSON.stringify({ phone, code }),
  })
}

export function forgotPasswordReset(
  phone: string,
  newPassword: string,
): Promise<{ success: boolean }> {
  return apiFetch('/auth/forgot-password/reset', {
    method: 'POST',
    body: JSON.stringify({ phone, newPassword }),
  })
}

// ============================================================================
// Phase 4 — Monetization Tier types & public fetchers
// ============================================================================

export type SubscriptionStatus = 'trial' | 'active' | 'expired'
export type PaymentStatus = 'success' | 'pending' | 'failed' | 'pending_verification'
export type PaymentMethod = 'instapay' | 'wallet' | 'mobile_wallet'
export type BillingCycle = 'monthly' | 'yearly'

export interface SubStatus {
  type: string
  subscriptionStatus: SubscriptionStatus | null
  trialEndsAt: string | null
  subscriptionEndsAt: string | null
  daysLeft: number | null
  subDaysLeft: number | null
}

export interface PlanData {
  id: number
  storeType: string
  billingCycle?: string
  price: string | number
  isActive: boolean
}

export interface PaymentRecord {
  id: number
  type: string
  amount: number
  status: PaymentStatus | string
  method: PaymentMethod | string | null
  createdAt: string
  // metadata.customerPrice: the exact amount the buyer was charged on the
  // channel that took the payment (e.g. Apple's App Store tier in EGP). We
  // display this in history rather than `amount`, which is the net-proceeds
  // figure the backend books against SubscriptionPlan.price and doesn't match
  // what the user saw at checkout on iOS.
  metadata?: ({
    customerPrice?: number
    customerCurrency?: string
  } & Record<string, unknown>) | null
}

export interface WalletBalance {
  balance: number
  totalToppedUp: number
  totalSpent: number
}

export interface BundleTranslation {
  id: number
  locale: string
  name: string
  description: string | null
  bundleId: number
}

export interface Bundle {
  id: number
  name: string
  description: string | null
  productCount: number
  price: number | string
  isActive: boolean
  translations: BundleTranslation[]
  createdAt?: string
  updatedAt?: string
}

export interface PromoInfo {
  total: number
}

export interface PromotedProductItem {
  productId: number
  title: string
  price: number
  image: string | null
  promotedUntil: string
  status: 'active' | 'completed'
  method: 'wallet' | 'instapay' | 'gift' | null
  promotedAt: string | null
}

export interface PromotionHistoryRow {
  id: number
  credits: number
  method: 'wallet' | 'instapay' | 'gift' | null
  status: 'pending' | 'pending_verification' | 'success' | 'failed'
  amount: number
  currency: string
  adminGrant: boolean
  gift: boolean
  createdAt: string
}

export interface ProductRow {
  id: number
  title: string
  imageUrl: string | null
  views: number
  phoneClicks: number
  favorites: number
  isActive: boolean
}

export interface DayRow {
  date: string
  views: number
}

export interface Analytics {
  totalProducts: number
  activeProducts: number
  totalViews: number
  totalPhoneClicks: number
  totalFavorites: number
  products: ProductRow[]
  viewsByDay: DayRow[]
}

export interface SiteSettings {
  // Trial length from backend TRIAL_DAYS env (public /site-settings only).
  trialDays?: number
  chatQuickReplies?: QuickReply[]
  instapayEnabled: boolean
  instapayAccount: string | null
  instapayName: string | null
  mobileWalletEnabled: boolean
  mobileWalletAccount: string | null
  mobileWalletName: string | null
  otpVerificationEnabled: boolean
  /** Store signup files a request for admin approval instead of creating the store directly. */
  storeApprovalRequired?: boolean
  email: string | null
  phone: string | null
  whatsapp: string | null
  twitter: string | null
  instagram: string | null
  facebook: string | null
  tiktok: string | null
  youtube: string | null
  linkedin: string | null
  iosMinVersion: string | null
  iosLatestVersion: string | null
  iosStoreUrl: string | null
  androidMinVersion: string | null
  androidLatestVersion: string | null
  androidStoreUrl: string | null
  maxProductsPerClient: number
  broClientOffersPerMonth?: number
  /** Buyer messages to non-store sellers lock after the free monthly quota. */
  paidLeadsEnabled?: boolean
  referralEnabled?: boolean
  referralLeadsPerFriend?: number
  /** Hide call / WhatsApp buttons everywhere; contact goes through chat only. */
  chatOnlyContact?: boolean
  freeLeadsPerMonth?: number
  storePromotionPrice: number
  storePromotionDays: number
  storePromotionAppleProductId: string | null
  salesRecordEnabled?: boolean
  /** Days of the free product promotion granted with every store subscription payment (0 = off). */
  subscriptionGiftDays?: number
  /** EGP value of the subscription gift shown in the store pitch. */
  subscriptionGiftValue?: number
  /** Store list price shown struck through next to the plan price; 0 hides it. */
  storeListPrice?: number
  /** Days a paid product promotion lasts. */
  productPromotionDays?: number
  /** Smallest wallet top-up in EGP. */
  walletMinTopup?: number
  proEnabled?: boolean
  proMonthlyPrice?: number
  proYearlyPrice?: number
  /** First-month price for the first `proLaunchCount` subscribers. 0 = off. */
  proLaunchPrice?: number
  proLaunchCount?: number
  proActiveProducts?: number
  proOffersPerMonth?: number
  proLeadsPerMonth?: number
  /** Store recommendations ("رشّح محل"). */
  storeRecommendEnabled?: boolean
  /** Counted recommendations per period that unlock one gift. */
  storeRecommendRequired?: number
  /** Public store directory ("دليل المحلات"). */
  storeDirectoryEnabled?: boolean
  storeDirectoryMixEvery?: number
}

export function getSubscriptionPlans(): Promise<PlanData[]> {
  return cachedFetch('/subscriptions/plans', () => apiFetch('/subscriptions/plans'))
}

export function getPromotionBundles(): Promise<Bundle[]> {
  return cachedFetch('/promotions/bundles', () => apiFetch('/promotions/bundles'))
}

export interface ClientSlotBundleTranslation {
  id: number
  locale: string
  name: string
  description: string | null
}

export interface ClientSlotBundle {
  id: number
  name: string
  slotCount: number
  price: number | string
  description: string | null
  appleBundleId: string | null
  isActive: boolean
  translations: ClientSlotBundleTranslation[]
  createdAt?: string
  updatedAt?: string
}

export function getClientSlotBundles(): Promise<ClientSlotBundle[]> {
  return cachedFetch('/client-slot-bundles', () => apiFetch('/client-slot-bundles'))
}

// ── Bro offer packs (client) ──────────────────────────────────────────────────

export interface ClientOfferPackTranslation { locale: string; name: string; description: string | null }

export interface ClientOfferPack {
  id: number
  name: string
  offerCount: number
  /** MySQL decimal: may arrive as a string ("300.00"). Coerce with Number(). */
  price: number | string
  description: string | null
  appleProductId: string | null
  translations: ClientOfferPackTranslation[]
}

/** Active packs. The API orders by `offerCount` ASC; callers sort as they need. */
export function getClientOfferPacks(): Promise<ClientOfferPack[]> {
  return cachedFetch('/client-offer-packs', () => apiFetch('/client-offer-packs'))
}

// ── Paid leads (seller unlocks buyer messages) ───────────────────────────────

export interface LeadPack {
  id: number
  name: string
  count: number
  /** MySQL decimal: may arrive as a string ("50.00"). Coerce with Number(). */
  price: number | string
  isActive: boolean
  appleProductId: string | null
}

export interface LeadsMe {
  enabled: boolean
  freeLeft: number
  freePerMonth: number
  credits: number
  /** ISO date the free quota renews (start of next Cairo month). */
  resetsAt: string
  lockedCount: number
}

export function getLeadPacks(): Promise<LeadPack[]> {
  return cachedFetch('/lead-packs', () => apiFetch('/lead-packs'))
}

export function getLeadsMe(): Promise<LeadsMe | null> {
  return authFetch<LeadsMe>('/leads/me')
}

export type UnlockLeadResult =
  | { ok: true; lead: LeadInfo }
  | { ok: false; noCredits: boolean; message: string | null }

/** `authPost` drops error bodies, so read the 402 `LEAD_NO_CREDITS` via `authRawRequest`. */
export async function unlockLead(conversationId: number): Promise<UnlockLeadResult> {
  const res = await authRawRequest(`/conversations/${conversationId}/unlock`, { method: 'POST' })
  if (res.status >= 200 && res.status < 300) {
    return { ok: true, lead: res.body?.lead }
  }
  const code = typeof res.body?.code === 'string' ? res.body.code : res.body?.message?.code
  const message = typeof res.body?.message === 'string' ? res.body.message : null
  return { ok: false, noCredits: res.status === 402 || code === 'LEAD_NO_CREDITS', message }
}

/** Buyer asks Geeko to nudge a seller who hasn't replied yet (single-use). 409 = already sent. */
export async function requestUrgent(conversationId: number): Promise<{ ok: boolean; already: boolean; urgent: UrgentInfo | null }> {
  const res = await authRawRequest(`/conversations/${conversationId}/urgent`, { method: 'POST' })
  if (res.status >= 200 && res.status < 300) return { ok: true, already: false, urgent: res.body?.urgent ?? null }
  return { ok: false, already: res.status === 409, urgent: null }
}

/** Lowest offer the server accepts on a listing (60% of the price, rounded up). */
export function minOffer(price: number): number {
  return Math.ceil(price * 0.6)
}

/** Rejected offer: `code` is OFFER_EXISTS / OFFER_IN_FLIGHT / BUYER_DAILY_CHATS_CAP; `amount` + `conversationId` come with OFFER_EXISTS. */
export class OfferError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string | null,
    readonly amount: number | null,
    readonly conversationId: number | null,
  ) {
    super(message)
  }
}

/** `authPost` drops error bodies, so read the 409 `OFFER_EXISTS` payload via `authRawRequest`. */
export async function sendOffer(
  productId: number,
  amount: number,
  clientMsgId?: string,
): Promise<{ conversationId: number; message: ChatMessage }> {
  const res = await authRawRequest('/conversations/offer', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ productId, amount, ...(clientMsgId ? { clientMsgId } : {}) }),
  })
  if (res.status >= 200 && res.status < 300) return res.body
  const b = res.body ?? {}
  const inner = typeof b.message === 'object' && b.message ? b.message : b
  const code = typeof inner.code === 'string' ? inner.code : null
  const message = typeof inner.message === 'string' ? inner.message : code ?? 'Request failed'
  throw new OfferError(
    message,
    res.status,
    code,
    typeof inner.amount === 'number' ? inner.amount : null,
    typeof inner.conversationId === 'number' ? inner.conversationId : null,
  )
}

/** The viewer's offers as `{ productId: amount }`. */
export function getMyOffers() {
  return authFetch<Record<string, number>>('/conversations/my-offers')
}

export function payLeadPackWallet(packId: number, conversationId?: number) {
  return authPost<{ status: string; newBalance: number }>('/payments/lead-packs/wallet', {
    packId,
    ...(conversationId ? { conversationId } : {}),
  })
}

export function payLeadPackTransfer(
  method: 'instapay' | 'mobile-wallet',
  body: { packId: number; screenshotKey: string; buyerPhone: string; conversationId?: number },
) {
  return authPost(`/payments/lead-packs/${method}`, body)
}

// ── Vatix Pro ─────────────────────────────────────────────────────────────────

export type ProCycle = 'monthly' | 'yearly'

export interface ProOffer {
  cycle: ProCycle
  price: number
  days: number
  /** Launch price (first month, first N subscribers). */
  launch: boolean
  appleProductId: string | null
}

export interface ProStatus {
  enabled: boolean
  active: boolean
  proUntil: string | null
  autoRenew: boolean
  iap: boolean
  offers: { monthly: ProOffer; yearly: ProOffer }
}

export type SellerTier = 'client' | 'pro' | 'store'

export interface SellerLimits {
  tier: SellerTier | null
  proUntil: string | null
  /** Null for stores (no listing cap). */
  products: { kind: 'active' | 'lifetime'; used: number; cap: number } | null
  offers: { used: number; cap: number } | null
  leads: { freeLeft: number; freePerMonth: number; credits: number } | null
  /** User's next offers/leads renewal: their anchor day at 00:00 Cairo. Optional until /user/limits returns it. */
  resetsAt?: string | null
}

/** Null when signed out, not a client, or on failure. */
export function getProStatus(): Promise<ProStatus | null> {
  return authFetch<ProStatus>('/payments/pro')
}

export function getMyLimits(): Promise<SellerLimits | null> {
  return authFetch<SellerLimits>('/user/limits')
}

/** Public: launch-price seats left (0 = hide the banner). */
export function getProLaunchLeft(): Promise<{ launchLeft: number }> {
  return apiFetch<{ launchLeft: number }>('/pro/launch')
}

export function payProWallet(cycle: ProCycle) {
  return authPost<{ status: 'success'; newBalance: number; paymentId: number; amount: number; proUntil: string }>(
    '/payments/pro/wallet', { cycle },
  )
}

export function payProTransfer(method: 'instapay' | 'mobile-wallet', cycle: ProCycle, screenshotKey: string, buyerPhone: string) {
  return authPost<{ paymentId: number; status: 'pending_verification'; amount: number }>(
    `/payments/pro/${method}`, { cycle, screenshotKey, buyerPhone },
  )
}

export function setProAutoRenew(on: boolean) {
  return authPatch<{ autoRenew: boolean }>('/payments/pro/auto-renew', { on })
}

/** True while `proUntil` is in the future (no grace period). */
export function isProActive(proUntil: string | null | undefined): boolean {
  return !!proUntil && new Date(proUntil).getTime() > Date.now()
}

export function getSiteSettings(): Promise<SiteSettings> {
  return cachedFetch('/site-settings', () => apiFetch('/site-settings'))
}

export interface StorePromotionOffer {
  price: number
  days: number
  appleProductId: string | null
}

export async function getStorePromotionOffer(): Promise<StorePromotionOffer> {
  const s = await getSiteSettings()
  return {
    price: s.storePromotionPrice ?? 500,
    days: s.storePromotionDays ?? 5,
    appleProductId: s.storePromotionAppleProductId ?? null,
  }
}

export interface SiteStats {
  users: number
  stores: number
  products: number
}

export function getSiteStats(): Promise<SiteStats> {
  return cachedFetch('/site-stats', () => apiFetch('/site-stats'))
}

// ── Model price guide ─────────────────────────────────────────────────────────

export interface UsedPriceRange { low: number; high: number; avg: number }

export interface ModelPrice {
  modelId: number
  name: string
  brand: string | null
  /** null = not enough used listings for a range */
  used: UsedPriceRange | null
  /** null = no fresh new-device price */
  newPrice: number | null
  changePct: number | null
  history: { day: string; avg: number }[]
  /** Per-storage used ranges ("256GB"), only where there's enough data */
  variants?: ({ storage: string } & UsedPriceRange)[]
}

export interface ModelPriceList {
  items: ModelPrice[]
  total: number
  page: number
  limit: number
}

export function getModelPrices(
  q: { categoryId?: number; page?: number },
  locale: Locale,
): Promise<ModelPriceList> {
  const qs = new URLSearchParams()
  if (q.categoryId) qs.set('categoryId', String(q.categoryId))
  if (q.page && q.page > 1) qs.set('page', String(q.page))
  const tail = qs.toString()
  return apiFetch<ModelPriceList>(`/model-prices${tail ? `?${tail}` : ''}`, {
    headers: { 'Accept-Language': locale },
  })
}

export interface PriceFeedbackBody {
  kind: 'used' | 'new'
  low: number
  high?: number
  link?: string
  note?: string
  storage?: string
  shownLow?: number
  shownHigh?: number
  shownNew?: number
}

/** "This price looks wrong" — guests allowed; the token is attached when there is one. */
export async function sendModelPriceFeedback(modelId: number, body: PriceFeedbackBody): Promise<void> {
  const token = await getToken()
  await apiFetch<unknown>(`/model-prices/${modelId}/feedback`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    body: JSON.stringify(body),
  })
}

export function searchProductModels(q: string): Promise<ProductModel[]> {
  return apiFetch<ProductModel[]>(`/product-models?q=${encodeURIComponent(q)}&limit=8`)
}

export type PriceVerdict = 'low' | 'ok' | 'high'

export interface ModelPriceHint {
  used: UsedPriceRange | null
  newPrice: number | null
  verdict: PriceVerdict | null
}

export function getModelPrice(modelId: number, locale: Locale): Promise<ModelPrice> {
  return apiFetch<ModelPrice>(`/model-prices/${modelId}`, { headers: { 'Accept-Language': locale } })
}

export function getModelPriceHint(
  modelId: number,
  price: number | null,
  locale: Locale,
): Promise<ModelPriceHint> {
  const qs = price != null && price > 0 ? `?price=${price}` : ''
  return apiFetch<ModelPriceHint>(`/model-prices/${modelId}/hint${qs}`, {
    headers: { 'Accept-Language': locale },
  })
}

/** `/prices/7` — the screen parses the leading id, so a slug suffix is optional. */
export function modelPriceHref(m: { modelId: number }): string {
  return `/prices/${m.modelId}`
}
