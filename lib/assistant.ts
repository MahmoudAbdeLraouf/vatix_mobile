// Geeko assistant hub (complaints / support / suggestions) API client.
// Types mirror vatix_backend/src/assistant; behaviour mirrors vatix_website/lib/assistant.ts.

import { useEffect, useState } from 'react'
import { Platform } from 'react-native'
import { authFetch, authPost, getToken, isLoggedIn } from './auth'
import { visitorIdHeader } from './visitor-id'
import type { ModelPrice, Product } from './api'

const BASE = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3005'

export type TicketKind = 'complaint' | 'suggestion' | 'support'
export type TicketStatus = 'open' | 'answered' | 'closed' | 'new' | 'reviewing' | 'shipped' | 'wont_do'

export interface AssistantStatus {
  enabled: boolean
  fab: boolean
  search: boolean
  /** "How much is X?" answered from the model price guide. */
  price: boolean
  support: boolean
  suggestions: boolean
  complaints: boolean
  supportHours: { from: number; to: number; timezone: string; open: boolean }
  categories: Record<TicketKind, string[]>
}

export interface FollowupResult {
  question: string | null
  chips: string[]
}

export interface CreateTicketInput {
  kind: TicketKind
  category: string
  text: string
  followupQuestion?: string
  followupAnswer?: string
  contextPath?: string
  productId?: number
  /** Which button/link opened the hub (home_header, requests_card, …). */
  entry?: string
  /** Geeko's own answer the user saw before choosing to escalate. */
  aiAnswer?: string
  /** Product or store link naming the seller (seller complaints opened outside a product page). */
  sellerLink?: string
}

/** Complaint categories that must name a seller (product page or pasted link). */
export const SELLER_COMPLAINT_CATEGORIES = ['scam_or_fraud', 'fake_listing', 'seller_behavior']

export interface SellerLookup {
  sellerId: number
  sellerName: string
  productId: number | null
  productTitle: string | null
}

/** Resolve a pasted product/store link to its seller; throws with the server message when not found. */
export function sellerLookup(link: string): Promise<SellerLookup> {
  return authPost<SellerLookup>('/assistant/seller-lookup', { link: link.trim() })
}

export interface MyTicket {
  id: number
  kind: TicketKind
  category: string
  text: string
  status: TicketStatus
  createdAt: string
  lastReplyAt: string | null
  closedAt: string | null
  /** Team replied since the user last opened it. */
  hasNewReply: boolean
}

export interface TicketMessage {
  id: number
  author: 'team' | 'user'
  text: string
  createdAt: string
}

export interface MyTicketDetail extends Omit<MyTicket, 'hasNewReply'> {
  sellerLink: string | null
  productId: number | null
  /** Older replies that only went to the Geeko chat, before replies were stored here. */
  repliedInChat: boolean
  messages: TicketMessage[]
}

const OFF: AssistantStatus = {
  enabled: false, fab: false, search: false, price: false, support: false, suggestions: false, complaints: false,
  supportHours: { from: 10, to: 22, timezone: 'Africa/Cairo', open: false },
  categories: { complaint: [], suggestion: [], support: [] },
}

export async function getAssistantStatus(): Promise<AssistantStatus> {
  try {
    const res = await fetch(`${BASE}/assistant/status`, { headers: { 'X-Client-Platform': Platform.OS } })
    if (!res.ok) return OFF
    return (await res.json()) as AssistantStatus
  } catch {
    return OFF
  }
}

/** Guest POST (suggestions only): identified by the visitor id. */
async function guestPost<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Client-Platform': Platform.OS, ...(await visitorIdHeader()) },
    body: JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const msg = Array.isArray(data.message) ? data.message.join('، ') : (data.message ?? 'خطأ في الخادم')
    throw Object.assign(new Error(msg), { status: res.status })
  }
  return data as T
}

async function post<T>(path: string, body: unknown): Promise<T> {
  return (await isLoggedIn()) ? authPost<T>(path, body) : guestPost<T>(path, body)
}

/** One optional AI follow-up question; resolves to no question on any failure. */
export async function getFollowup(kind: TicketKind, category: string, text: string): Promise<FollowupResult> {
  try {
    return await post<FollowupResult>('/assistant/followup', { kind, category, text })
  } catch {
    return { question: null, chips: [] }
  }
}

export interface AnswerResult {
  answer: string | null
  confident: boolean
  supportHours: AssistantStatus['supportHours']
}

export interface ChatTurn {
  role: 'user' | 'assistant'
  text: string
}

/** Geeko answers a support question from the user's own account facts; null on any failure. `history` = earlier turns. */
export async function askGeeko(
  category: string, text: string, entry?: string, contextPath?: string, history: ChatTurn[] = [],
): Promise<AnswerResult | null> {
  try {
    return await authPost<AnswerResult>('/assistant/answer', {
      category, text,
      ...(history.length ? { history: history.slice(-20) } : {}),
      ...(entry ? { entry } : {}),
      ...(contextPath ? { contextPath: contextPath.slice(0, 255) } : {}),
    })
  } catch {
    return null
  }
}

export interface SearchResult {
  q: string
  minPrice: number | null
  maxPrice: number | null
  reply: string
  items: Product[]
  total: number
  /** Used/new price for the matched model; null when unmatched or no range */
  modelPrice?: ModelPrice | null
}

/** Free-text device search over live listings; null on failure. */
export async function searchGeeko(text: string, entry?: string): Promise<SearchResult | null> {
  try {
    const res = await fetch(`${BASE}/assistant/search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Client-Platform': Platform.OS, ...(await visitorIdHeader()) },
      body: JSON.stringify({ text, ...(entry ? { entry } : {}) }),
    })
    if (!res.ok) return null
    return (await res.json()) as SearchResult
  } catch {
    return null
  }
}

export interface PriceAnswerPrice {
  modelId: number
  name: string
  brand: string | null
  used: { low: number; high: number; avg: number } | null
  variants: { storage: string; low: number; high: number; avg: number }[]
  newPrice: number | null
  changePct: number | null
}

export interface PriceAnswer {
  answer: string
  price: PriceAnswerPrice | null
  /** The storage variant the answer used, when the question named one. */
  storage: string | null
  /** Close models when the question was ambiguous; tapping one re-asks with its modelId. */
  candidates: { modelId: number; name: string }[]
}

export interface PriceInput {
  text: string
  modelId?: number
  storage?: string
  locale?: 'ar' | 'en'
  entry?: string
}

/** Device price from the model price guide; null on failure. Guests allowed. */
export async function askPrice(input: PriceInput): Promise<PriceAnswer | null> {
  try {
    const token = await getToken()
    const res = await fetch(`${BASE}/assistant/price`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Client-Platform': Platform.OS,
        ...(await visitorIdHeader()),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(input),
    })
    if (!res.ok) return null
    return (await res.json()) as PriceAnswer
  } catch {
    return null
  }
}

export function createTicket(input: CreateTicketInput): Promise<{ id: number; kind: TicketKind; status: TicketStatus }> {
  return post('/assistant/tickets', input)
}

export type AssistantEvent =
  | { event: 'open'; entry?: string; contextPath?: string }
  | { event: 'choose'; kind: TicketKind | 'search' | 'price'; entry?: string; contextPath?: string }
  | { event: 'answered' | 'resolved'; kind?: TicketKind | 'search' | 'price'; entry?: string; contextPath?: string }

/** Fire-and-forget usage event (hub opened / choice tapped); never throws. */
export function trackAssistantEvent(e: AssistantEvent): void {
  void (async () => {
    const token = await getToken()
    await fetch(`${BASE}/assistant/events`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Client-Platform': Platform.OS,
        ...(await visitorIdHeader()),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ ...e, ...(e.contextPath ? { contextPath: e.contextPath.slice(0, 255) } : {}) }),
    })
  })().catch(() => {})
}

export async function getMyTickets(): Promise<MyTicket[]> {
  try {
    return (await authFetch<MyTicket[]>('/assistant/tickets/mine')) ?? []
  } catch {
    return []
  }
}

/** `null` means the list failed to load (not "no tickets"). */
export async function loadMyTickets(): Promise<MyTicket[] | null> {
  try {
    return (await authFetch<MyTicket[]>('/assistant/tickets/mine')) ?? null
  } catch {
    return null
  }
}

/** Opening a ticket marks its team reply as seen. `null` on failure or not found. */
export async function getMyTicket(id: number): Promise<MyTicketDetail | null> {
  try {
    return await authFetch<MyTicketDetail>(`/assistant/tickets/mine/${id}`)
  } catch {
    return null
  }
}

export function replyMyTicket(id: number, message: string): Promise<MyTicketDetail> {
  return authPost<MyTicketDetail>(`/assistant/tickets/mine/${id}/reply`, { message })
}

export function closeMyTicket(id: number): Promise<MyTicketDetail> {
  return authPost<MyTicketDetail>(`/assistant/tickets/mine/${id}/close`, {})
}

/** Tickets with a team reply the user hasn't opened; 0 for guests or on failure. */
export async function getSupportUnreadCount(): Promise<number> {
  try {
    if (!(await isLoggedIn())) return 0
    return (await authFetch<{ count: number }>('/assistant/tickets/mine/unread-count'))?.count ?? 0
  } catch {
    return 0
  }
}

// Shared across the tab title, header icons, entry card and hub. Re-fetched after a minute so
// flipping the flags in admin reaches open apps without a restart.
const STATUS_TTL_MS = 60_000
let statusCache: { promise: Promise<AssistantStatus>; at: number } | null = null

export function loadAssistantStatus(): Promise<AssistantStatus> {
  if (statusCache && Date.now() - statusCache.at < STATUS_TTL_MS) return statusCache.promise
  statusCache = { promise: getAssistantStatus(), at: Date.now() }
  return statusCache.promise
}

/** null until loaded; entry points render nothing unless `status?.enabled`. */
export function useAssistantStatus(): AssistantStatus | null {
  const [status, setStatus] = useState<AssistantStatus | null>(null)
  useEffect(() => {
    let cancelled = false
    loadAssistantStatus().then(s => { if (!cancelled) setStatus(s) })
    return () => { cancelled = true }
  }, [])
  return status
}

// ─── Ask-sellers chat (Geeko builds a Bro request turn by turn) ─────────────

export type RequestDraftField = 'modelText' | 'categoryId' | 'locationId' | 'budget'

export interface RequestDraft {
  modelText?: string
  categoryId?: number
  brandId?: number
  locationId?: number
  storage?: string
  budgetMin?: number
  budgetMax?: number
}

export interface RequestDraftInput {
  draft?: RequestDraft
  text?: string
  field?: RequestDraftField
  /** Chip value: a category/location id, or "skip". */
  value?: string
  asked?: RequestDraftField[]
  locale?: 'ar' | 'en'
}

export interface RequestDraftResult {
  draft: RequestDraft
  labels: { category: string | null; brand: string | null; location: string | null }
  field: RequestDraftField | null
  question: string | null
  chips: { label: string; value: string }[]
  asked: RequestDraftField[]
  ready: boolean
}

/** One turn of the chat request: merges the answer, returns the next missing question. */
export function requestDraft(input: RequestDraftInput): Promise<RequestDraftResult> {
  return authPost<RequestDraftResult>('/assistant/request/draft', input)
}
