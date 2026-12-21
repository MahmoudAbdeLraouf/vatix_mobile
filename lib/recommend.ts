// Store recommendations ("رشّح محل") API client. Types mirror vatix_backend/src/store-recommendations.
// Users recommend real electronics shops; reaching the period quota unlocks one gift.

import { authFetch, authRawRequest, authUploadForm, getToken } from './auth'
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
  | 'no_reward' | 'request_required' | 'no_eligible_request' | GiftUnavailableReason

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
  /** URL returned by `uploadRecommendLogo` (optional, full form only). */
  logoUrl?: string
  branches?: RecommendBranchInput[]
  /** Active top-level category ids; at least one, no upper limit. */
  categoryIds?: number[]
  knowFrom?: RecommendKnowFrom
  comment?: string
  /** Where the form was opened from, for directory funnel stats. */
  source?: RecommendSource
}

export type RecommendSource = 'directory' | 'directory_empty'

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
  store: { userId: number; slug: string | null; name: string | null; logo: string | null; productCount: number } | null
  /** Whether the current user asked to be told when it joins (false for guests). */
  interested: boolean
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

/** Public list; signed-in users get their `interested` flags filled in. Throws on failure. */
export async function getStoreDirectory(p: DirectoryQuery, locale: string): Promise<Paginated<DirectoryCard>> {
  const path = `/store-directory?${directoryQueryString(p)}`
  const headers = { 'Accept-Language': locale }
  if (!(await getToken())) return apiFetch<Paginated<DirectoryCard>>(path, { headers })
  const res = await authFetch<Paginated<DirectoryCard>>(path, { headers })
  if (!res) throw new Error('Empty directory response')
  return res
}

export function markDirectoryInterest(id: number) {
  return recommendPost<{ interested: boolean; interestCount: number }>(`/store-directory/${id}/interest`, {})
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

/** Uploads the optional store logo; returns its public URL, or null on failure. */
export async function uploadRecommendLogo(uri: string, mimeType: string): Promise<string | null> {
  const form = new FormData()
  // React Native FormData accepts { uri, name, type } file objects.
  form.append('file', { uri, name: uri.split('/').pop() ?? 'logo.jpg', type: mimeType } as unknown as Blob)
  const res = await authUploadForm('/store-recommendations/logo', form)
  return res.status >= 200 && res.status < 300 && typeof res.body?.url === 'string' ? res.body.url : null
}
