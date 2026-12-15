// Vatix Bro (buyer concierge) API client. Types mirror vatix_backend/src/bro.
// Dates arrive as ISO strings over JSON; MySQL decimals may arrive as strings.

import { apiFetch, type VerificationCheck } from '@/lib/api'
import {
  authDelete,
  authDeleteJson,
  authFetch,
  authPatch,
  authPost,
  authRawRequest,
  authUploadForm,
  isLoggedIn,
} from '@/lib/auth'

// ─── Types ───────────────────────────────────────────────────────────────────

export type BroWant = 'cheaper' | 'better_condition' | 'with_box'
export type BroRequestSource = 'product' | 'product_sold' | 'search' | 'home' | 'nav' | 'assistant'
export type BroRequestStatus = 'searching' | 'done' | 'expired' | 'cancelled' | 'found'
export type BroInquiryStatus =
  | 'queued'
  | 'sent'
  | 'available'
  | 'sold'
  | 'wrong_model'
  | 'free_text'
  | 'no_reply'
  | 'skipped'
export type BroScratches = 'none' | 'minor' | 'repaired'
export type BroStep = 'ask' | 'form' | 'thanks' | 'sold_confirm' | 'price_update'

/** A buyer's request (backend `BuyerRequest` entity). */
export interface BroRequest {
  id: number
  buyerId: number
  categoryId: number
  brandId: number | null
  modelText: string
  storage: string | null
  /** Catalog model; urgent needs one (backend `canPromote`). */
  productModelId?: number | null
  locationId: number | null
  budgetMin: number | string | null
  budgetMax: number | string | null
  wants: BroWant[]
  sourceProductId: number | null
  source: BroRequestSource
  status: BroRequestStatus
  platform: 'web' | 'mobile' | null
  appPlatform: 'web' | 'ios' | 'android' | null
  expiresAt: string
  /** When the request leaves the offers board (can outlive `expiresAt`). */
  boardExpiresAt: string
  /** Present on some responses only. */
  offerCount?: number
  /** Available offers the buyer hasn't seen yet. */
  newOfferCount?: number
  /** Urgent (paid promotion) is active. Owner view only. */
  isPromoted?: boolean
  promotedUntil?: string | null
  /** Show the "make it urgent" nudge card (low-offer request, not dismissed). */
  promoNudgeVisible?: boolean
  createdAt: string
  updatedAt: string
}

/** A seller-confirmed match, as shown to the buyer. */
export interface BroMatchView {
  inquiryId: number
  product: {
    id: number
    title: string
    price: number
    image: string | null
    condition: string | null
    locationName: string | null
  }
  latestPrice: number | null
  priceDrop: number | null
  checkArea: string | null
  scratches: BroScratches | null
  hasBox: boolean | null
  hasInvoice: boolean | null
  hasWarranty: boolean | null
  warrantyNote: string | null
  sellerNote: string | null
  answeredAt: string
  isCheapest: boolean
  seller: {
    id: number
    displayName: string
    isStore: boolean
    logo: string | null
    /** Non-empty means the store is verified. */
    verificationChecks?: VerificationCheck[]
  }
}

export interface BroRequestView {
  request: BroRequest
  counts: { asked: number; available: number; sold: number; pending: number }
  matches: BroMatchView[]
  soldCount: number
  offers: BroOfferView[]
  offerCount: number
  boardExpiresAt: string
  onBoard: boolean
}

export type BroOfferSource = 'product' | 'scratch' | 'saved'

/** A seller offer as shown to the buyer (backend `BroOfferView`). */
export interface BroOfferView {
  offerId: number
  source: BroOfferSource
  title: string
  price: number
  image: string | null
  images: string[]
  locationName: string | null
  scratches: BroScratches | null
  hasBox: boolean
  hasInvoice: boolean
  hasWarranty: boolean
  warrantyNote: string | null
  sellerNote: string | null
  seller: {
    name: string
    type: 'client' | 'store'
    storeVerified?: boolean
    verificationChecks?: VerificationCheck[]
  }
  available: boolean
  /** Bro also confirmed this same seller + product: one card, not two. */
  viaBro: boolean
  createdAt: string
}

/** Content a seller offers; shared by saved offers and posted offers. */
export interface OfferContent {
  title: string
  price: number
  locationId?: number | null
  scratches?: BroScratches | null
  hasBox?: boolean
  hasInvoice?: boolean
  hasWarranty?: boolean
  warrantyNote?: string | null
  sellerNote?: string | null
  images?: string[]
  productId?: number | null
}

/** Stored offer status; `closed`/`unavailable` are derived (see `MyOfferState`). */
export type BroOfferStatus = 'active' | 'withdrawn'
export type MyOfferState = 'active' | 'closed' | 'unavailable' | 'withdrawn'

/** Backend `BroOffer` entity row. */
export interface BroOffer {
  id: number
  requestId: number
  sellerId: number
  source: BroOfferSource
  productId: number | null
  savedOfferId: number | null
  title: string
  price: number | string
  locationId: number | null
  scratches: BroScratches | null
  hasBox: boolean
  hasInvoice: boolean
  hasWarranty: boolean
  warrantyNote: string | null
  sellerNote: string | null
  images: string[]
  status: BroOfferStatus
  withdrawnAt: string | null
  buyerConnectedAt: string | null
  createdAt: string
  updatedAt: string
}

/** A seller's own offer with derived state and a slim request summary. */
export type MyOfferItem = Omit<BroOffer, 'request'> & {
  state: MyOfferState
  conversationId: number | null
  request: {
    id: number
    modelText: string
    storage: string | null
    locationName: string | null
  }
}

/** A seller's reusable offer template (`available` is false when its product is gone). */
export interface BroSavedOffer {
  id: number
  sellerId: number
  productId: number | null
  title: string
  price: number | string
  locationId: number | null
  scratches: BroScratches | null
  hasBox: boolean
  hasInvoice: boolean
  hasWarranty: boolean
  warrantyNote: string | null
  sellerNote: string | null
  images: string[]
  createdAt: string
  updatedAt: string
  available: boolean
}

/** A request on the public offers board (no buyer identity). */
export interface BroBoardItem {
  id: number
  modelText: string
  storage: string | null
  categoryName: string | null
  brandName: string | null
  locationName: string | null
  budgetMin: number | null
  budgetMax: number | null
  wants: BroWant[]
  offerCount: number
  /** Bro is still actively searching this request. */
  broSearching: boolean
  createdAt: string
  boardExpiresAt: string
  isMine: boolean
  myOffer: { id: number; status: BroOfferStatus } | null
  /** Why this request fits the signed-in seller (null for guests / no fit). */
  matchReason?: BoardMatchReason | null
  /** The seller's own listing or saved offer that best fits this request. */
  matched?: BroBoardMatched | null
  /** Urgent request: pinned first on the board. */
  isPromoted?: boolean
  /** The viewer has an active listing for this exact model. */
  hasMyModel?: boolean
}

export type BudgetFit = 'in' | 'near' | 'over'
export type OptionReason = 'model' | 'brand' | 'category' | 'other'

/** Mirrors the backend: within max, within max + 10%, or over. */
export function budgetFitOf(price: number, budgetMax: number | null | undefined): BudgetFit | null {
  if (budgetMax == null || !(budgetMax > 0) || !(price > 0)) return null
  if (price <= budgetMax) return 'in'
  return price <= budgetMax * 1.1 ? 'near' : 'over'
}

export type BoardMatchReason = 'product' | 'saved' | 'category' | 'brand'

export interface BroBoardMatched {
  kind: 'product' | 'saved'
  id: number
  title: string
  price: number
  image: string | null
  budgetFit: BudgetFit | null
}

/** The seller's 🎯 interests. `isManual` false means inferred from activity. */
export interface MatchPrefs {
  categoryIds: number[]
  brandIds: number[]
  isManual: boolean
  sources: { products: number; offers: number; saved: number }
}

export interface OfferOptionProduct {
  id: number
  title: string
  price: number
  image: string | null
  reason: OptionReason
  budgetFit: BudgetFit | null
}

export interface OfferOptionSaved extends OfferOptionProduct {
  available: boolean
  linkedSold: boolean
}

/** Ranked listings + saved offers for one request, with the best pick first. */
export interface OfferOptions {
  suggested: { source: 'product' | 'saved' | 'scratch'; productId?: number; savedOfferId?: number }
  products: OfferOptionProduct[]
  saved: OfferOptionSaved[]
  productTotal: number
}

export interface BroBoardCounts {
  all: number
  noOffers: number
  mine: number
}

export interface BroBoardPage {
  items: BroBoardItem[]
  total: number
  page: number
  limit: number
  /** Tab counts; signed-in viewers only. */
  counts?: BroBoardCounts
}

/** True only for a live offer. A withdrawn offer does not block sending a new one. */
export function hasActiveOffer(item: Pick<BroBoardItem, 'myOffer'>): boolean {
  return !!item.myOffer && item.myOffer.status !== 'withdrawn'
}

/** Monthly offer usage. `cap` is null for stores (unlimited). */
export interface BroUsage {
  yearMonth: string
  /** ISO instant of the user's next anchor day at 00:00 Cairo (signup/downgrade/Pro date), not the 1st. */
  resetsAt: string
  /** `purchased` is the bought-offer balance (never expires; free offers are spent first). */
  offers: { used: number; cap: number | null; purchased: number }
}

export interface CreateBroOfferBody extends OfferContent {
  source: BroOfferSource
  savedOfferId?: number
  saveAsTemplate?: boolean
  /** Also list the offer as a product (only honoured when the offer has no product). */
  saveAsProduct?: boolean
}

/** The created offer plus the outcome of the optional save-as-product step. */
export interface CreateBroOfferResult extends BroOffer {
  productCreated?: boolean
  createdProductId?: number
  /** `cap`: the client hit the lifetime product cap; the offer was still sent. */
  productSkippedReason?: 'cap' | 'error'
  productCap?: number
  canUpgradeToStore?: boolean
}

export interface BroBoardQuery {
  categoryId?: number | null
  brandId?: number | null
  locationId?: number | null
  page?: number
  sort?: 'newest' | 'budget'
  /** `mine`: only requests that fit the viewer's 🎯 interests. */
  match?: 'mine'
  noOffers?: boolean
  /** Only urgent (paid) requests. */
  promoted?: boolean
}

/** Error thrown by offer calls; carries the HTTP status and parsed body (e.g. cap details). */
export type BroApiError = Error & { status?: number; body?: Record<string, unknown> }

/** What the seller answer page needs. Carries nothing about the buyer. */
export interface BroSellerView {
  inquiryId: number
  conversationId: number | null
  status: BroInquiryStatus
  area: string
  product: {
    id: number
    slug: string | null
    title: string
    price: number
    image: string | null
  } | null
  facts: {
    latestPrice: number | null
    checkArea: string | null
    scratches: BroScratches | null
    hasBox: boolean | null
    hasInvoice: boolean | null
    hasWarranty: boolean | null
    warrantyNote: string | null
    sellerNote: string | null
  }
  freeText: string | null
  answeredAt: string | null
}

/** Structured payload on Vatix Bro system chat messages (`Message.meta`). */
export interface BroMessageMeta {
  bro: { inquiryId: number; step: BroStep; actions: string[] }
}

export interface CreateBroRequestBody {
  categoryId: number
  brandId?: number
  modelText: string
  storage?: string
  locationId: number
  budgetMin?: number
  budgetMax?: number
  wants?: BroWant[]
  sourceProductId?: number
  /** Catalog model the buyer picked from the suggestion chips. */
  productModelId?: number
  source: BroRequestSource
}

export interface BroDetailsBody {
  latestPrice: number
  checkArea: string
  scratches: BroScratches
  hasBox: boolean
  hasInvoice: boolean
  hasWarranty: boolean
  warrantyNote?: string
  sellerNote?: string
}

export interface BroCreateResult {
  request: BroRequest
  candidateCount: number
}

// ─── Public ──────────────────────────────────────────────────────────────────

/** Whether Bro entry points should be shown. Throws on failure (no fake "disabled"). */
export function getBroStatus(): Promise<{ enabled: boolean }> {
  return apiFetch<{ enabled: boolean }>('/bro/status')
}

/** The urgent-request offer. `eligible` is only true for a signed-in buyer who can buy it. */
export interface RequestPromotionInfo {
  enabled: boolean
  price: number
  days: number
  /** iOS consumable SKU; null hides Apple IAP. */
  appleProductId: string | null
  eligible: boolean
}

export interface BroStatus {
  enabled: boolean
  requestPromotion?: RequestPromotionInfo
}

/** Signed-in status: adds the viewer's urgent-request eligibility. `null` when signed out or the call failed. */
export async function getBroStatusAuthed(): Promise<BroStatus | null> {
  if (!(await isLoggedIn())) return null
  return authFetch<BroStatus>('/bro/status')
}

export interface RequestPromotionWalletResult {
  status: 'success'
  newBalance: number
  paymentId: number
  amount: number
  type: 'promotion_request'
  promotedUntil: string
}

export interface RequestPromotionPendingResult {
  paymentId: number
  status: 'pending_verification'
  amount: number
  type: 'promotion_request'
}

/** Makes the request urgent from the wallet. Throws with the backend message (balance, ineligible). */
export function payRequestPromotionWallet(id: number): Promise<RequestPromotionWalletResult> {
  return broRaw<RequestPromotionWalletResult>(`/bro/requests/${id}/promotion/wallet`, 'POST', {})
}

/** InstaPay / mobile-wallet transfer: goes to admin review. */
export function payRequestPromotionScreenshot(
  id: number,
  method: 'instapay' | 'mobile-wallet',
  screenshotKey: string,
  buyerPhone: string,
): Promise<RequestPromotionPendingResult> {
  return broRaw<RequestPromotionPendingResult>(`/bro/requests/${id}/promotion/${method}`, 'POST', {
    screenshotKey,
    buyerPhone,
  })
}

/** Hides the urgent nudge card for this request. Best effort. */
export async function dismissPromoNudge(id: number): Promise<void> {
  await authPost<unknown>(`/bro/requests/${id}/promotion/nudge-dismiss`, {}).catch(() => undefined)
}

export interface BroModelSuggestion {
  id: number | null
  name: string
}

/** Model autocomplete for a brand, with catalog ids. */
export async function getModelSuggestions(brandId: number, q: string): Promise<BroModelSuggestion[]> {
  const params = new URLSearchParams({ brandId: String(brandId), q, withIds: '1' })
  const items = await apiFetch<(string | BroModelSuggestion)[]>(`/bro/model-suggestions?${params}`)
  // An older backend ignores withIds and returns names only.
  return (Array.isArray(items) ? items : []).map(x => (typeof x === 'string' ? { id: null, name: x } : x))
}

// ─── Buyer (authenticated) ───────────────────────────────────────────────────

/** Throws an Error carrying the backend message (limits, Bro disabled, search down). */
export function createBroRequest(body: CreateBroRequestBody): Promise<BroCreateResult> {
  return authPost<BroCreateResult>('/bro/requests', body)
}

/** `null` means the call failed (not "no requests"). */
export function listBroRequests(): Promise<BroRequest[] | null> {
  return authFetch<BroRequest[]>('/bro/requests')
}

/** `null` means not found or the call failed. */
export function getBroRequest(id: number): Promise<BroRequestView | null> {
  return authFetch<BroRequestView>(`/bro/requests/${id}`)
}

export function cancelBroRequest(id: number): Promise<BroRequest> {
  return authPost<BroRequest>(`/bro/requests/${id}/cancel`, {})
}

/** Buyer found a device elsewhere: ends the search (idempotent if already found). */
export function foundBroRequest(id: number): Promise<BroRequest> {
  return authPost<BroRequest>(`/bro/requests/${id}/found`, {})
}

/** Re-runs a search; optional overrides widen it (another area, no budget). */
export function rerunBroRequest(
  id: number,
  overrides?: { locationId?: number; clearBudget?: boolean },
): Promise<BroCreateResult> {
  return authPost<BroCreateResult>(`/bro/requests/${id}/rerun`, overrides ?? {})
}

/** Opens (or reuses) the buyer-seller chat for a confirmed match. */
export function connectBroInquiry(id: number): Promise<{ conversationId: number }> {
  return authPost<{ conversationId: number }>(`/bro/inquiries/${id}/connect`, {})
}

/** Opens (or reuses) the buyer-seller chat for a seller offer. */
export function connectBroOffer(id: number): Promise<{ conversationId: number }> {
  return authPost<{ conversationId: number }>(`/bro/offers/${id}/connect`, {})
}

// ─── Offers board ────────────────────────────────────────────────────────────

function broError(status: number, body: unknown, fallback: string): BroApiError {
  const data = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>
  const raw = data.message
  const msg = Array.isArray(raw) ? raw.join('، ') : typeof raw === 'string' ? raw : fallback
  return Object.assign(new Error(msg), { status, body: data })
}

/** JSON call that keeps the HTTP status + body on failure (authPost drops them). */
async function broRaw<T>(path: string, method: string, body?: unknown): Promise<T> {
  const res = await authRawRequest(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (res.status < 200 || res.status >= 300) throw broError(res.status, res.body, 'Request failed')
  return res.body as T
}

/** Public board; signed-in callers also get `isMine` / `myOffer`. A 404 means Bro is off. */
export async function getBroBoard(q: BroBoardQuery = {}): Promise<BroBoardPage> {
  const params = new URLSearchParams()
  if (q.categoryId != null) params.set('categoryId', String(q.categoryId))
  if (q.brandId != null) params.set('brandId', String(q.brandId))
  if (q.locationId != null) params.set('locationId', String(q.locationId))
  if (q.page != null) params.set('page', String(q.page))
  if (q.sort && q.sort !== 'newest') params.set('sort', q.sort)
  if (q.match) params.set('match', q.match)
  if (q.noOffers) params.set('noOffers', 'true')
  if (q.promoted) params.set('promoted', 'true')
  const qs = params.toString()
  const path = `/bro/board${qs ? `?${qs}` : ''}`
  if (await isLoggedIn()) {
    const res = await authFetch<BroBoardPage>(path)
    if (!res) throw new Error('تعذّر تحميل الطلبات')
    return res
  }
  return apiFetch<BroBoardPage>(path)
}

/** `null` means the call failed. */
export async function getMatchPrefs(): Promise<MatchPrefs | null> {
  try {
    return await authFetch<MatchPrefs>('/bro/me/match-prefs')
  } catch {
    return null
  }
}

/** Throws a `BroApiError` on failure. */
export function saveMatchPrefs(body: { categoryIds: number[]; brandIds: number[] }): Promise<MatchPrefs> {
  return broRaw<MatchPrefs>('/bro/me/match-prefs', 'PUT', body)
}

/** Drops the manual prefs; returns the inferred ones. `null` means the call failed. */
export async function resetMatchPrefs(): Promise<MatchPrefs | null> {
  try {
    return await authDeleteJson<MatchPrefs>('/bro/me/match-prefs')
  } catch {
    return null
  }
}

/** `null` means the call failed. */
export async function getOfferOptions(requestId: number): Promise<OfferOptions | null> {
  try {
    return await authFetch<OfferOptions>(`/bro/board/${requestId}/offer-options`)
  } catch {
    return null
  }
}

/** `null` means not found or the call failed. */
export function getBroBoardItem(id: number): Promise<BroBoardItem | null> {
  return authFetch<BroBoardItem>(`/bro/board/${id}`)
}

/** `null` means the call failed. */
export function getBroUsage(): Promise<BroUsage | null> {
  return authFetch<BroUsage>('/bro/usage')
}

/** Throws a `BroApiError`: 429 `BRO_CLIENT_OFFER_CAP` (body has cap/used/purchased/resetsAt), 409 `BRO_OFFER_EXISTS`. */
export function createBroOffer(requestId: number, body: CreateBroOfferBody): Promise<CreateBroOfferResult> {
  return broRaw<CreateBroOfferResult>(`/bro/board/${requestId}/offers`, 'POST', body)
}

export function withdrawBroOffer(id: number): Promise<BroOffer> {
  return authPost<BroOffer>(`/bro/offers/${id}/withdraw`, {})
}

export type MyOfferCounts = Record<'all' | 'active' | 'connected' | 'closed', number>

export interface MyOffersPage {
  items: MyOfferItem[]
  total: number
  /** Per-tab totals across all pages. */
  counts?: MyOfferCounts
  /** Open requests near the seller, for the browse prompt. */
  nearbyOpenCount?: number | null
}

/** `null` means the call failed. */
export function listMyBroOffers(page = 1): Promise<MyOffersPage | null> {
  return authFetch<MyOffersPage>(`/bro/my-offers?page=${page}`)
}

/** Marks the request's offers as seen by the buyer (clears the new-offers badge). */
export function markBroRequestSeen(id: number) {
  return authPost(`/bro/requests/${id}/seen`, {})
}

export interface PickedImage {
  uri: string
  mimeType?: string | null
  fileName?: string | null
}

/** Uploads up to 5 offer photos; returns their stored paths. */
export async function uploadBroOfferImages(images: PickedImage[]): Promise<string[]> {
  const form = new FormData()
  images.forEach((img, i) => {
    form.append('images', {
      uri: img.uri,
      name: img.fileName ?? `photo-${i}.jpg`,
      type: img.mimeType ?? 'image/jpeg',
    } as unknown as Blob)
  })
  const res = await authUploadForm('/bro/offer-images', form)
  if (res.status < 200 || res.status >= 300) throw broError(res.status, res.body, 'تعذّر رفع الصور')
  return res.body as string[]
}

// ─── Saved offers ────────────────────────────────────────────────────────────

/** `null` means the call failed. */
export function listSavedBroOffers(): Promise<BroSavedOffer[] | null> {
  return authFetch<BroSavedOffer[]>('/bro/saved-offers')
}

export function createSavedBroOffer(body: OfferContent): Promise<BroSavedOffer> {
  return authPost<BroSavedOffer>('/bro/saved-offers', body)
}

export function updateSavedBroOffer(id: number, body: Partial<OfferContent>): Promise<BroSavedOffer> {
  return authPatch<BroSavedOffer>(`/bro/saved-offers/${id}`, body)
}

export async function deleteSavedBroOffer(id: number): Promise<void> {
  const ok = await authDelete(`/bro/saved-offers/${id}`)
  if (!ok) throw new Error('تعذّر حذف العرض المحفوظ')
}

// ─── Seller (authenticated; ownership enforced server-side) ──────────────────

/** `null` means not found / not yours / the call failed. */
export function getBroSellerView(id: number): Promise<BroSellerView | null> {
  return authFetch<BroSellerView>(`/bro/inquiries/${id}/seller`)
}

export function answerBroAvailability(
  id: number,
  available: boolean,
  source?: 'push_action',
): Promise<{ ok: boolean }> {
  return authPost<{ ok: boolean }>(`/bro/inquiries/${id}/availability`, source ? { available, source } : { available })
}

/** Seller says the listing is a different model than the one the buyer asked for. */
export function answerBroWrongModel(id: number): Promise<{ ok: boolean }> {
  return authPost<{ ok: boolean }>(`/bro/inquiries/${id}/wrong-model`, {})
}

export function submitBroDetails(id: number, body: BroDetailsBody): Promise<{ ok: boolean }> {
  return authPost<{ ok: boolean }>(`/bro/inquiries/${id}/details`, body)
}

export function submitBroFreeText(id: number, text: string): Promise<{ ok: boolean }> {
  return authPost<{ ok: boolean }>(`/bro/inquiries/${id}/free-text`, { text })
}

/** Marks the listing sold (offline channel). */
export function broMarkSold(id: number): Promise<{ ok: boolean }> {
  return authPost<{ ok: boolean }>(`/bro/inquiries/${id}/mark-sold`, {})
}

/** Sets the listing price to the price the seller just quoted. */
export function broUpdatePrice(id: number): Promise<{ ok: boolean }> {
  return authPost<{ ok: boolean }>(`/bro/inquiries/${id}/update-price`, {})
}

/** Opt out of (true) or back into (false) Bro messages. Throws if the call fails. */
export async function setBroOptOut(optedOut: boolean): Promise<{ ok: boolean }> {
  if (optedOut) return authPost<{ ok: boolean }>('/bro/opt-out', {})
  const ok = await authDelete('/bro/opt-out')
  if (!ok) throw new Error('تعذّر تحديث الإعدادات')
  return { ok: true }
}
