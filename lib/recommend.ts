// Store recommendations ("رشّح محل") API client. Types mirror vatix_backend/src/store-recommendations.
// Users recommend real electronics shops; reaching the period quota unlocks one gift.

import { authFetch, authRawRequest, getToken } from './auth'
import { apiFetch } from './api'

// ─── Types ───────────────────────────────────────────────────────────────────

export type RecommendGiftType = 'new_post' | 'promotion' | 'offers' | 'leads' | 'urgent'
export type RecommendKnowFrom = 'bought' | 'nearby' | 'online' | 'friend' | 'other'
export type RecommendRejectReason = 'already_on_vatix' | 'own_store' | 'admin_rejected' | 'page_pending' | 'page_rejected'
/** Result of the automatic Facebook page check on the recommended store. */
export type PageCheckStatus = 'verified' | 'pending' | 'unreachable' | 'mismatch' | 'not_electronics'
export type GiftUnavailableReason = 'disabled' | 'clients_only' | 'leads_monthly' | 'no_eligible_request'
/** `reason` on a 400/429 from create or claim. */
export type RecommendErrorReason =
  | 'invalid_page' | 'invalid_phone' | 'page_required' | 'page_mismatch' | 'not_electronics' | 'store_not_found' | 'invalid_location' | 'district_required' | 'invalid_category' | 'duplicate' | 'daily_limit'
  | 'no_reward' | 'request_required' | 'no_eligible_request' | 'own_store' | GiftUnavailableReason

export const KNOW_FROM_OPTIONS: RecommendKnowFrom[] = ['bought', 'nearby', 'online', 'friend', 'other']
export const MAX_RECOMMEND_BRANCHES = 5

export interface RecommendGift {
  type: RecommendGiftType
  /** Days for promotion/urgent, count for offers/leads, 1 for new_post. */
  amount: number
  available: boolean
  reason: GiftUnavailableReason | null
}

export interface RecommendReward {
  id: number
  periodKey: string
  unlockedAt: string
  expiresAt: string
  chosenAt: string | null
  giftType: RecommendGiftType | null
  cancelledAt: string | null
  claimable: boolean
}

export interface RecommendEligibleRequest {
  id: number
  modelText: string
  boardExpiresAt: string
  promotedUntil: string | null
}

export interface RecommendStatus {
  enabled: boolean
  period: { mode: 'week' | 'month'; key: string; start: string; end: string }
  required: number
  /** Counted recommendations in the current period. */
  progress: number
  currentReward: RecommendReward | null
  claimableRewards: RecommendReward[]
  gifts: RecommendGift[]
  /** Buyer requests that can take the urgent gift. */
  eligibleRequests: RecommendEligibleRequest[]
}

export interface RecommendBranchInput {
  locationId: number
  /** Free text when the user's district isn't listed («منطقتي مش موجودة»). */
  otherArea?: string
  mapUrl?: string
}

export interface RecommendInput {
  /** Card mode: recommending an existing directory store — only the page link is sent. */
  directoryStoreId?: number
  name?: string
  pageUrl: string
  phone?: string
  branches?: RecommendBranchInput[]
  /** Active top-level category ids; at least one, no upper limit. */
  categoryIds?: number[]
  knowFrom?: RecommendKnowFrom
  comment?: string
  /** Where the form was opened from, for directory funnel stats. */
  source?: RecommendSource
}

export type RecommendSource = 'directory' | 'directory_empty'

export type DirectoryHeat = 'cold' | 'warm' | 'hot'

export interface DirectoryProductThumb { id: number; image: string | null; price: number }

export interface DirectoryLinkedStore {
  userId: number
  slug: string | null
  name: string | null
  logo: string | null
  productCount: number
  /** Up to 3 newest active products (J1 thumbnails). */
  latestProducts: DirectoryProductThumb[]
}

/** Public «دليل المحلات» card — a recommended store, joined or still waiting. */
export interface DirectoryCard {
  id: number
  name: string
  /** Logo uploaded with a recommendation (pending cards); joined cards use `store.logo`. */
  logo: string | null
  areas: { locationId: number; name: string | null }[]
  categories: { id: number; name: string | null }[]
  recommendCount: number
  interestCount: number
  /** Latest public comment; `moreComments` counts the rest. */
  comment: string | null
  moreComments: number
  isOnVatix: boolean
  store: DirectoryLinkedStore | null
  /** Current user tapped «عايز أشوف منتجاته» (false for guests). */
  interested: boolean
  /** Current user already recommended this shop. */
  recommended: boolean
  /** Computed by the backend from the milestone settings — never derive it here. */
  heat: DirectoryHeat
  /** Meter target; null once past the last milestone (meter shows full). */
  nextMilestone: number | null
  /** Imported from an expired Vatix store. */
  isFormer: boolean
  isPromoted: boolean
  storeVerified: boolean
  joinedAt: string | null
  interestAtJoin: number | null
  isNew: boolean
}

export interface DirectoryComment { firstName: string | null; text: string }

export interface DirectoryDetail extends DirectoryCard {
  commentItems: DirectoryComment[]
}

export interface DirectoryPage extends Paginated<DirectoryCard> {
  /** Rows matching the same filters with heat 'hot'. */
  hotCount: number
  milestones: number[]
}

export interface DirectoryInterestResult {
  interested: boolean
  interestCount: number
  /** This user's position («تمام، إنت رقم N!»); null on an old backend. */
  rank: number | null
  heat: DirectoryHeat
  nextMilestone: number | null
}

export interface DirectoryClaim {
  id: number
  name: string
  logo: string | null
  interestCount: number
  recommendCount: number
  viewCount30d: number | null
  isFormer: boolean
  isOnVatix: boolean
  /** Masked login phone (`010•••••234`), former stores only. */
  loginPhoneHint: string | null
}

export interface DirectoryQuery {
  q?: string
  locationId?: number
  categoryId?: number
  page?: number
  limit?: number
}

export const DIRECTORY_PAGE_SIZE = 20

export interface RecommendResult {
  id: number
  counted: boolean
  /** How many users have recommended this store so far, including this one. */
  recommenderNumber: number
  rejectReason: RecommendRejectReason | null
  rewardUnlocked: boolean
  status: RecommendStatus
  pageCheckStatus: PageCheckStatus | null
  /** Counts only once the store's Facebook page is verified. */
  pagePending: boolean
}

export type RecommendStoreStatus = 'new' | 'contacted' | 'joined' | 'rejected'

export interface MyRecommendation {
  id: number
  name: string
  pageUrl: string | null
  phone: string | null
  logo: string | null
  categoryIds: number[]
  storeStatus: RecommendStoreStatus
  periodKey: string
  counted: boolean
  rejectReason: RecommendRejectReason | null
  pageCheckStatus: PageCheckStatus | null
  createdAt: string
}

export interface Paginated<T> {
  items: T[]
  total: number
  page: number
  limit: number
}

export interface ClaimResult {
  reward: RecommendReward
  gift: { type: RecommendGiftType; amount: number }
}

// ─── Calls ───────────────────────────────────────────────────────────────────

export interface PagePreview { ok: boolean; platform: string | null; title: string | null }

/** Real Facebook page name, fetched while the form is filled (also warms the submit check). */
export function previewPage(pageUrl: string) {
  return recommendPost<PagePreview>('/store-recommendations/page-preview', { pageUrl })
}

export function getRecommendStatus() {
  return authFetch<RecommendStatus>('/store-recommendations/status')
}

export function submitRecommendation(body: RecommendInput) {
  return recommendPost<RecommendResult>('/store-recommendations', body)
}

export function getMyRecommendations(page = 1) {
  return authFetch<Paginated<MyRecommendation>>(`/store-recommendations/mine?page=${page}`)
}

export function claimRecommendReward(giftType: RecommendGiftType, requestId?: number) {
  return recommendPost<ClaimResult>('/store-recommendations/claim', requestId ? { giftType, requestId } : { giftType })
}

export function directoryQueryString(p: DirectoryQuery): string {
  const parts: string[] = []
  const q = p.q?.trim()
  if (q) parts.push(`q=${encodeURIComponent(q)}`)
  if (p.locationId) parts.push(`locationId=${p.locationId}`)
  if (p.categoryId) parts.push(`categoryId=${p.categoryId}`)
  if (p.page && p.page > 1) parts.push(`page=${p.page}`)
  parts.push(`limit=${p.limit ?? DIRECTORY_PAGE_SIZE}`)
  return parts.join('&')
}

export const num = (v: unknown, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d)
export const numOrNull = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null)
const HEATS: DirectoryHeat[] = ['cold', 'warm', 'hot']

/** Fills v2 fields an older backend doesn't send, so a new OTA never crashes on the old API. */
export function normalizeDirectoryCard(raw: any): DirectoryCard {
  const store = raw?.store
    ? {
        userId: num(raw.store.userId),
        slug: raw.store.slug ?? null,
        name: raw.store.name ?? null,
        logo: raw.store.logo ?? null,
        productCount: num(raw.store.productCount),
        latestProducts: Array.isArray(raw.store.latestProducts)
          ? raw.store.latestProducts.slice(0, 3).map((p: any) => ({ id: num(p?.id), image: p?.image ?? null, price: num(p?.price) }))
          : [],
      }
    : null
  return {
    id: num(raw?.id),
    name: String(raw?.name ?? ''),
    logo: raw?.logo ?? null,
    areas: Array.isArray(raw?.areas) ? raw.areas : [],
    categories: Array.isArray(raw?.categories) ? raw.categories : [],
    recommendCount: num(raw?.recommendCount),
    interestCount: num(raw?.interestCount),
    comment: raw?.comment ?? null,
    moreComments: num(raw?.moreComments),
    isOnVatix: !!raw?.isOnVatix,
    store,
    interested: !!raw?.interested,
    recommended: !!raw?.recommended,
    heat: HEATS.includes(raw?.heat) ? raw.heat : 'cold',
    nextMilestone: numOrNull(raw?.nextMilestone),
    isFormer: !!raw?.isFormer,
    isPromoted: !!raw?.isPromoted,
    storeVerified: !!raw?.storeVerified,
    joinedAt: raw?.joinedAt ?? null,
    interestAtJoin: numOrNull(raw?.interestAtJoin),
    isNew: !!raw?.isNew,
  }
}

export async function directoryGet<T>(path: string, locale: string): Promise<T> {
  const headers = { 'Accept-Language': locale }
  if (!(await getToken())) return apiFetch<T>(path, { headers })
  const res = await authFetch<T>(path, { headers })
  if (!res) throw new Error('Empty directory response')
  return res
}

/** Public list; signed-in users get their `interested` flags filled in. Throws on failure. */
export async function getStoreDirectory(p: DirectoryQuery, locale: string): Promise<DirectoryPage> {
  const res = await directoryGet<any>(`/store-directory?${directoryQueryString(p)}`, locale)
  const items = Array.isArray(res?.items) ? res.items.map(normalizeDirectoryCard) : []
  return {
    items,
    total: num(res?.total, items.length),
    page: num(res?.page, p.page ?? 1),
    limit: num(res?.limit, p.limit ?? DIRECTORY_PAGE_SIZE),
    hotCount: num(res?.hotCount),
    milestones: Array.isArray(res?.milestones) ? res.milestones.filter((m: unknown) => typeof m === 'number') : [],
  }
}

// ─── Browse (stores tab: joined stores + pending directory cards) ───────────

/** A Vatix store in the browse list. `id` is the store's userId (store page + chat recipient). */
export interface BrowseStore {
  id: number
  slug: string | null
  name: string
  logo: string | null
  cover: string | null
  isPromoted: boolean
  storeVerified: boolean
  productCount: number
  latestProducts: DirectoryProductThumb[]
  areas: { locationId: number; name: string | null }[]
  categories: { id: number; name: string | null }[]
  isNew: boolean
  interestAtJoin: number | null
  /** Users who recommended this store (summed over its directory rows). */
  recommendCount: number
}

export type BrowseItem = { kind: 'store'; store: BrowseStore } | { kind: 'pending'; card: DirectoryCard }
export type BrowseInclude = 'joined' | 'pending' | 'all'

export interface BrowsePage extends Paginated<BrowseItem> {
  joinedTotal: number
  pendingTotal: number
  milestones: number[]
}

export interface BrowseQuery { q: string; categoryIds: number[]; locationIds: number[] }

export interface BrowseFacets {
  categories: { id: number; count: number }[]
  locations: { id: number; count: number }[]
}

export const BROWSE_PAGE_SIZE = 24

export function browseQueryString(query: BrowseQuery, include?: BrowseInclude, page = 1, limit: number | null = BROWSE_PAGE_SIZE): string {
  const parts: string[] = []
  const q = query.q.trim()
  if (q) parts.push(`q=${encodeURIComponent(q)}`)
  if (query.categoryIds.length) parts.push(`categoryIds=${query.categoryIds.join(',')}`)
  if (query.locationIds.length) parts.push(`locationIds=${query.locationIds.join(',')}`)
  if (include) parts.push(`include=${include}`)
  if (page > 1) parts.push(`page=${page}`)
  if (limit) parts.push(`limit=${limit}`)
  return parts.join('&')
}

function normalizeBrowseStore(raw: any): BrowseStore {
  return {
    id: num(Number(raw?.id)),
    slug: raw?.slug ?? null,
    name: String(raw?.name ?? ''),
    logo: raw?.logo ?? null,
    cover: raw?.cover ?? null,
    isPromoted: !!raw?.isPromoted,
    storeVerified: !!raw?.storeVerified,
    productCount: num(raw?.productCount),
    latestProducts: Array.isArray(raw?.latestProducts)
      ? raw.latestProducts.slice(0, 3).map((p: any) => ({ id: num(p?.id), image: p?.image ?? null, price: num(Number(p?.price)) }))
      : [],
    areas: Array.isArray(raw?.areas) ? raw.areas : [],
    categories: Array.isArray(raw?.categories) ? raw.categories : [],
    isNew: !!raw?.isNew,
    interestAtJoin: numOrNull(raw?.interestAtJoin),
    recommendCount: num(raw?.recommendCount),
  }
}

/** One page of one kind (or both). Signed-in users get `interested` flags on pending cards. Throws on failure. */
export async function getBrowse(query: BrowseQuery, include: BrowseInclude, page: number, locale: string): Promise<BrowsePage> {
  const res = await directoryGet<any>(`/stores/browse?${browseQueryString(query, include, page)}`, locale)
  const items: BrowseItem[] = []
  for (const i of Array.isArray(res?.items) ? res.items : []) {
    if (i?.kind === 'store' && i.store) items.push({ kind: 'store', store: normalizeBrowseStore(i.store) })
    else if (i?.kind === 'pending' && i.card) items.push({ kind: 'pending', card: normalizeDirectoryCard(i.card) })
  }
  return {
    items,
    total: num(res?.total, items.length),
    page: num(res?.page, page),
    limit: num(res?.limit, BROWSE_PAGE_SIZE),
    joinedTotal: num(res?.joinedTotal, items.filter((i) => i.kind === 'store').length),
    pendingTotal: num(res?.pendingTotal, items.filter((i) => i.kind === 'pending').length),
    milestones: Array.isArray(res?.milestones) ? res.milestones.filter((m: unknown) => typeof m === 'number') : [],
  }
}

/** Option counts for the filters. Optional — null hides the counts. */
export async function getBrowseFacets(query: BrowseQuery, locale: string): Promise<BrowseFacets | null> {
  try {
    const res = await apiFetch<Partial<BrowseFacets>>(`/stores/browse/facets?${browseQueryString(query, undefined, 1, null)}`, {
      headers: { 'Accept-Language': locale },
    })
    return {
      categories: Array.isArray(res?.categories) ? res.categories : [],
      locations: Array.isArray(res?.locations) ? res.locations : [],
    }
  } catch {
    return null
  }
}

/** One `b` after every `every` items of `a`; leftovers of either go at the end. */
export function interleave<A, B>(a: A[], b: B[], every: number): (A | B)[] {
  const step = Math.max(1, Math.floor(every) || 1)
  const out: (A | B)[] = []
  let j = 0
  a.forEach((x, i) => {
    out.push(x)
    if ((i + 1) % step === 0 && j < b.length) out.push(b[j++])
  })
  return out.concat(b.slice(j))
}

/** One shop with its public comments (first names only). Old backend → `comments: string[]` only. */
export async function getDirectoryStore(id: number, locale: string): Promise<DirectoryDetail> {
  const res = await directoryGet<any>(`/store-directory/${id}`, locale)
  const items: DirectoryComment[] = Array.isArray(res?.commentItems)
    ? res.commentItems.filter((c: any) => typeof c?.text === 'string').map((c: any) => ({ firstName: c.firstName ?? null, text: c.text }))
    : Array.isArray(res?.comments)
      ? res.comments.filter((c: unknown) => typeof c === 'string').map((text: string) => ({ firstName: null, text }))
      : []
  return { ...normalizeDirectoryCard(res), commentItems: items }
}

export async function getDirectoryClaim(id: number): Promise<DirectoryClaim> {
  const res = await apiFetch<any>(`/store-directory/${id}/claim`)
  return {
    id: num(res?.id, id),
    name: String(res?.name ?? ''),
    logo: res?.logo ?? null,
    interestCount: num(res?.interestCount),
    recommendCount: num(res?.recommendCount),
    viewCount30d: numOrNull(res?.viewCount30d),
    isFormer: !!res?.isFormer,
    isOnVatix: !!res?.isOnVatix,
    loginPhoneHint: typeof res?.loginPhoneHint === 'string' ? res.loginPhoneHint : null,
  }
}

export async function markDirectoryInterest(id: number): Promise<DirectoryInterestResult> {
  const res = await recommendPost<any>(`/store-directory/${id}/interest`, {})
  return {
    interested: res?.interested !== false,
    interestCount: num(res?.interestCount),
    rank: numOrNull(res?.rank),
    heat: HEATS.includes(res?.heat) ? res.heat : 'cold',
    nextMilestone: numOrNull(res?.nextMilestone),
  }
}

// ─── Recommend a store already on Vatix ──────────────────────────────────────

export type VatixStoreRecommendSource = 'store_page' | 'product_page' | 'chat'

export interface VatixStoreRecommendSummary {
  /** storeRecommendEnabled — hide everything when false. */
  enabled: boolean
  count: number
  recommendedByMe: boolean
  /** Viewer owns the store: show the count, no button. */
  isOwn: boolean
}

function normalizeVatixSummary(r: any): VatixStoreRecommendSummary {
  return { enabled: !!r?.enabled, count: num(r?.count), recommendedByMe: !!r?.recommendedByMe, isOwn: !!r?.isOwn }
}

/** Public; signed-in users get `recommendedByMe` / `isOwn` filled in. */
export async function getVatixStoreRecommendations(storeUserId: number, locale: string): Promise<VatixStoreRecommendSummary> {
  return normalizeVatixSummary(await directoryGet<any>(`/store-recommendations/vatix-stores/${storeUserId}`, locale))
}

export async function recommendVatixStore(storeUserId: number, source: VatixStoreRecommendSource): Promise<VatixStoreRecommendSummary> {
  return normalizeVatixSummary(await recommendPost<any>(`/store-recommendations/vatix-stores/${storeUserId}`, { source }))
}

/** «ده مش محلي» on the claim screen — flags the row for admin review. */
export function markNotMine(id: number) {
  return recommendPost<{ ok: boolean }>(`/store-directory/${id}/not-mine`, {})
}

// authPost drops the error body; create/claim errors carry `reason`, so keep it on the thrown error.
async function recommendPost<T>(path: string, body: unknown): Promise<T> {
  const res = await authRawRequest(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (res.status >= 400) {
    const msg = res.body?.message
    const message = Array.isArray(msg) ? msg.join(', ') : typeof msg === 'string' ? msg : 'Request failed'
    throw Object.assign(new Error(message), { status: res.status, body: res.body })
  }
  return res.body as T
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

export type PagePlatform = 'facebook' | 'instagram' | 'tiktok'

/** Platform of a pasted page link, for the input icon. Backend `normalize.parsePageUrl` is the source of truth. */
export function detectPlatform(url: string): PagePlatform | null {
  const u = url.trim().toLowerCase()
  if (!u) return null
  if (/(^|\.|\/)(facebook\.com|fb\.com|fb\.me|m\.me)(\/|$)/.test(u)) return 'facebook'
  if (/(^|\.|\/)(instagram\.com|instagr\.am)(\/|$)/.test(u)) return 'instagram'
  if (/(^|\.|\/)tiktok\.com(\/|$)/.test(u)) return 'tiktok'
  return null
}

/** Egyptian phone in local form (`01…` mobile or `0…` landline), digits only. */
export function normalizeEgPhone(raw: string): string {
  let d = raw.replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 0x0660)).replace(/\D+/g, '')
  if (d.startsWith('0020')) d = '0' + d.slice(4)
  else if (d.startsWith('20') && d.length === 12) d = '0' + d.slice(2)
  return d
}

export function isValidEgPhone(raw: string): boolean {
  const d = normalizeEgPhone(raw)
  return /^01[0125]\d{8}$/.test(d) || /^0[2-9]\d{7,8}$/.test(d)
}

export const GIFT_ICON: Record<RecommendGiftType, string> = {
  new_post: '📝',
  promotion: '🚀',
  offers: '🤝',
  leads: '🎯',
  urgent: '⚡',
}

export function giftLabel(g: Pick<RecommendGift, 'type' | 'amount'>, ar: boolean): string {
  switch (g.type) {
    case 'new_post': return ar ? 'بوست جديد' : 'New post'
    case 'promotion': return ar ? (g.amount === 1 ? 'ترويج يوم' : `ترويج ${g.amount} أيام`) : `${g.amount}-day promotion`
    case 'offers': return ar ? `${g.amount} عرض` : `${g.amount} offers`
    case 'leads': return ar ? `${g.amount} ليدز` : `${g.amount} leads`
    case 'urgent': return ar ? `مستعجل ${g.amount} أيام` : `Urgent ${g.amount} days`
  }
}

export function giftUnavailableText(reason: GiftUnavailableReason | null | undefined, ar: boolean): string {
  switch (reason) {
    case 'clients_only': return ar ? 'للعملاء بس' : 'Clients only'
    case 'no_eligible_request': return ar ? 'محتاج طلب شغّال في Vatix Bro' : 'Needs an active Bro request'
    case 'leads_monthly': return ar ? 'مرة واحدة في الشهر' : 'Once a month'
    default: return ar ? 'مش متاحة دلوقتي' : 'Not available now'
  }
}

/** Message for a failed create/claim, from the error `body.reason`; falls back to the server message. */
export function recommendErrorText(err: unknown, ar: boolean): string {
  const e = err as { message?: string; body?: { reason?: RecommendErrorReason } }
  switch (e?.body?.reason) {
    case 'invalid_page': return ar ? 'لينك الصفحة مش مظبوط — حط لينك فيسبوك أو إنستجرام أو تيك توك' : 'Page link is invalid — use a Facebook, Instagram or TikTok link'
    case 'invalid_phone': return ar ? 'رقم التليفون مش مظبوط' : 'Phone number is invalid'
    case 'page_required': return ar ? 'اكتب رابط صفحة الفيسبوك بتاعة المحل' : "Add the store's Facebook page link"
    // The server message names the real page, so prefer it.
    case 'page_mismatch': return e.message || (ar ? 'ده مش نفس المحل' : "That's not the same store")
    case 'not_electronics': return e.message || (ar ? 'الصفحة دي مش لمحل إلكترونيات' : "This page isn't an electronics store")
    case 'store_not_found': return ar ? 'المحل ده مش موجود' : "This store doesn't exist"
    case 'invalid_location': return ar ? 'اختار منطقة الفرع' : 'Pick the branch area'
    case 'district_required': return ar ? 'اختار الحي لكل فرع' : 'Pick the district of each branch'
    case 'invalid_category': return ar ? 'اختار المحل بيبيع إيه' : 'Pick what the store sells'
    case 'own_store': return ar ? 'مينفعش ترشّح محلك' : "You can't recommend your own store"
    case 'duplicate': return ar ? 'إنت رشّحت المحل ده قبل كده' : 'You already recommended this store'
    case 'daily_limit': return ar ? 'وصلت حد الترشيحات النهارده، كمّل بكرة' : "You've hit today's limit — continue tomorrow"
    case 'no_reward': return ar ? 'مفيش هدية متاحة دلوقتي' : 'No gift available right now'
    case 'request_required': return ar ? 'اختار الطلب اللي هيبقى مستعجل' : 'Pick the request to mark urgent'
    case 'no_eligible_request': return ar ? 'الطلب ده مينفعش يبقى مستعجل' : "This request can't be marked urgent"
    case 'disabled':
    case 'clients_only':
    case 'leads_monthly': return giftUnavailableText(e.body!.reason as GiftUnavailableReason, ar)
    default: return e?.message || (ar ? 'حصل خطأ، جرّب تاني' : 'Something went wrong, try again')
  }
}

export function knowFromLabel(k: RecommendKnowFrom, ar: boolean): string {
  switch (k) {
    case 'bought': return ar ? 'اشتريت منه' : 'I bought there'
    case 'nearby': return ar ? 'جنبي' : 'Near me'
    case 'online': return ar ? 'شفته أونلاين' : 'Saw it online'
    case 'friend': return ar ? 'صاحبي رشّحه' : 'A friend told me'
    case 'other': return ar ? 'حاجة تانية' : 'Other'
  }
}

export function rejectReasonText(r: RecommendRejectReason | null | undefined, ar: boolean): string {
  switch (r) {
    case 'already_on_vatix': return ar ? 'المحل ده موجود على فاتكس أصلًا 👍' : 'This store is already on Vatix 👍'
    case 'own_store': return ar ? 'مينفعش ترشّح محلك' : "You can't recommend your own store"
    case 'admin_rejected': return ar ? 'الترشيح ده اترفض' : 'This recommendation was rejected'
    case 'page_pending': return ar ? 'بنراجع صفحة المحل، هيتحسب أول ما نتأكد' : "We're checking the store page; it counts once verified"
    case 'page_rejected': return ar ? 'صفحة الفيسبوك مش للمحل ده' : "The Facebook page doesn't match this store"
    default: return ar ? 'الترشيح ده مش محسوب' : "This recommendation didn't count"
  }
}

export function storeStatusText(s: RecommendStoreStatus, ar: boolean): string {
  switch (s) {
    case 'new': return ar ? 'جديد' : 'New'
    case 'contacted': return ar ? 'كلمناه' : 'Contacted'
    case 'joined': return ar ? 'انضم لفاتكس 🎉' : 'Joined Vatix 🎉'
    case 'rejected': return ar ? 'مش مناسب' : 'Not a fit'
  }
}

export function formatRecommendDate(iso: string, ar: boolean): string {
  return new Date(iso).toLocaleDateString(ar ? 'ar-EG' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Cairo' })
}
