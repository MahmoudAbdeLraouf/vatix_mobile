import { Platform } from 'react-native'
import * as SecureStore from 'expo-secure-store'
import * as Sentry from '@sentry/react-native'
import type { Translations } from '@/lib/i18n'
import { clearApiCache } from '@/lib/api-cache'
import { visitorIdHeader } from '@/lib/visitor-id'

const BASE = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3005'

// Wraps `fetch()` so that native transport failures (offline / DNS / TLS) get
// captured as a Sentry breadcrumb with the iOS/Android-native reason attached,
// then rethrown as an AuthFetchError with our sentinel code so the UI can
// localize instead of leaking `TypeError: Network request failed`. Mirrors
// `apiFetch` in lib/api.ts so both entry points produce comparable telemetry.
async function fetchOrThrowNetwork(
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
    console.log('[auth] NETWORK FAIL', details)
    Sentry.captureMessage('[auth] NETWORK FAIL', {
      level: 'warning',
      tags: { kind: 'network-fail', method },
      extra: details,
    })
    throw new AuthFetchError(AUTH_ERR.NETWORK_ERROR, 0)
  }
}

// Backend `RequestPlatformHeader` decorator expects `ios | android | web | unknown`.
// Platform.OS returns `ios` or `android` on device, so it maps directly.
const CLIENT_PLATFORM = Platform.OS

// Error codes thrown from this module. UI layer should translate via
// authErrorMessage(err, t) since this module has no locale context.
export const AUTH_ERR = {
  UNAUTHORIZED: 'AUTH_UNAUTHORIZED',
  SESSION_EXPIRED: 'AUTH_SESSION_EXPIRED',
  SERVER_ERROR: 'AUTH_SERVER_ERROR',
  NETWORK_ERROR: 'AUTH_NETWORK_ERROR',
  ACCOUNT_DELETE_FAILED: 'AUTH_ACCOUNT_DELETE_FAILED',
  IAP_PRODUCT_UNAVAILABLE: 'IAP_PRODUCT_UNAVAILABLE',
} as const

// React Native fetch throws `TypeError: Network request failed` on offline/DNS/
// TLS failures. Match on the raw message too so the untranslated string never
// reaches the UI even if a call site forgets to rewrap.
const RN_NETWORK_ERROR_MESSAGES = new Set(['Network request failed', 'Network error'])

export function authErrorMessage(err: unknown, t: Translations): string {
  if (!(err instanceof Error)) return t.serverError
  if (RN_NETWORK_ERROR_MESSAGES.has(err.message)) {
    return `${t.networkError} ${t.errorRetryHint}`
  }
  switch (err.message) {
    case AUTH_ERR.UNAUTHORIZED:
      return t.unauthorizedError
    case AUTH_ERR.SESSION_EXPIRED:
      return t.sessionExpiredError
    case AUTH_ERR.SERVER_ERROR:
      return t.serverError
    case AUTH_ERR.NETWORK_ERROR:
      return `${t.networkError} ${t.errorRetryHint}`
    case AUTH_ERR.ACCOUNT_DELETE_FAILED:
      return t.accountDeletionError
    case AUTH_ERR.IAP_PRODUCT_UNAVAILABLE:
    case 'sku-not-found':
      return t.iapProductUnavailable
    // Backend sign-up / OTP errors, raw English or Arabic → current locale.
    case 'Phone number already registered':
      return t.phoneTaken
    case 'رمز التحقق غير صحيح':
      return t.otpCodeInvalid
    case 'انتهت صلاحية رمز التحقق، يرجى طلب رمز جديد':
      return t.otpCodeExpired
    case 'تم تجاوز عدد المحاولات المسموح بها، يرجى طلب رمز جديد':
      return t.otpTooManyAttempts
    // 429 BUYER_DAILY_CHATS_CAP from POST /conversations (paid leads anti-spam).
    case 'وصلت للحد اليومي لمحادثات جديدة، جرّب بكرة':
    case 'BUYER_DAILY_CHATS_CAP':
      return t.leads.dailyCap
    default:
      return err.message || t.serverError
  }
}

const KEY_TOKEN = 'vatix_token'
const KEY_REFRESH = 'vatix_refresh'
const KEY_USER = 'vatix_user'

// AFTER_FIRST_UNLOCK lets background reads succeed once the user has unlocked
// the phone since boot. Without it, reads during background push wake or the
// 12-min silent refresh throw errSecInteractionNotAllowed on locked devices.
const SECURE_WRITE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK,
}

// ─── Session hooks ───────────────────────────────────────────────────────────
// Lets the chat socket and AuthProvider follow the session without auth.ts
// importing them (no cycle). Each registration adds a listener.

type SessionHooks = {
  /** Tokens were written (login or any refresh): lets the chat socket start late. */
  onTokensSaved?: () => void
  /** A refresh succeeded and a fresh access token is stored. */
  onTokenRefreshed?: () => void
  /** The session was wiped (logout / forced logout). */
  onSessionCleared?: () => void
}

const _sessionListeners = new Set<SessionHooks>()

/** Returns an unsubscribe function. */
export function registerSessionHooks(hooks: SessionHooks): () => void {
  _sessionListeners.add(hooks)
  return () => {
    _sessionListeners.delete(hooks)
  }
}

function emitSessionEvent(event: keyof SessionHooks): void {
  for (const hooks of [..._sessionListeners]) {
    try {
      hooks[event]?.()
    } catch {
      // One listener failing must not stop the others.
    }
  }
}

// ─── Token storage ────────────────────────────────────────────────────────────

export async function getToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(KEY_TOKEN)
  } catch {
    return null
  }
}

export async function getRefreshToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(KEY_REFRESH)
  } catch {
    return null
  }
}

export async function saveTokens(accessToken: string, refreshToken: string): Promise<void> {
  await Promise.all([
    SecureStore.setItemAsync(KEY_TOKEN, accessToken, SECURE_WRITE_OPTIONS),
    SecureStore.setItemAsync(KEY_REFRESH, refreshToken, SECURE_WRITE_OPTIONS),
  ])
  emitSessionEvent('onTokensSaved')
}

export async function clearSession(): Promise<void> {
  await Promise.all([
    SecureStore.deleteItemAsync(KEY_TOKEN).catch(() => {}),
    SecureStore.deleteItemAsync(KEY_REFRESH).catch(() => {}),
    SecureStore.deleteItemAsync(KEY_USER).catch(() => {}),
  ])
  // After the wipe, so anything that re-checks the session sees it gone.
  emitSessionEvent('onSessionCleared')
}

export async function isLoggedIn(): Promise<boolean> {
  const [token, refresh] = await Promise.all([getToken(), getRefreshToken()])
  return !!(token || refresh)
}

// ─── User profile storage ─────────────────────────────────────────────────────

export interface StoredUser {
  id: number
  type: string
  phone: string | null
  displayName: string
  isStore: boolean
}

export async function saveSession(
  accessToken: string,
  refreshToken: string,
  user?: {
    id?: number
    type?: string
    phone?: string | null
    storeProfile?: { name: string } | null
    clientProfile?: { firstName?: string; lastName?: string } | null
  } | null,
): Promise<void> {
  await saveTokens(accessToken, refreshToken)
  if (!user) return

  const displayName =
    user.storeProfile?.name ??
    (user.clientProfile?.firstName
      ? `${user.clientProfile.firstName} ${user.clientProfile.lastName ?? ''}`.trim()
      : null) ??
    user.phone ??
    'مستخدم'

  const stored: StoredUser = {
    id: user.id ?? 0,
    type: normalizeUserType(user.type),
    phone: user.phone ?? null,
    displayName,
    isStore: normalizeUserType(user.type) === 'store',
  }
  await SecureStore.setItemAsync(KEY_USER, JSON.stringify(stored), SECURE_WRITE_OPTIONS)
}

// Collapses legacy `store_plus` / `STORE_PLUS` (old stored users and tokens)
// into `store`. Same contract as the website's normalizeUserType.
export function normalizeUserType(t: string | null | undefined): 'admin' | 'client' | 'store' {
  const v = (t ?? '').toLowerCase()
  if (v === 'store' || v === 'store_plus') return 'store'
  if (v === 'admin') return 'admin'
  return 'client'
}

// Normalize a raw SecureStore blob to the current StoredUser shape. Older app
// installs may have written a subset of fields (or fields of unexpected types);
// if we render such a value directly, downstream components crash on the first
// property access. Returns null when essentials (numeric id, non-empty type)
// are missing, so the caller can force a fresh login.
function normalizeStoredUser(raw: unknown): StoredUser | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>

  const id = typeof r.id === 'number' ? r.id : Number(r.id)
  if (!Number.isFinite(id) || id <= 0) return null

  const type = typeof r.type === 'string' && r.type ? r.type : null
  if (!type) return null

  const phone = typeof r.phone === 'string' ? r.phone : null
  const displayName =
    typeof r.displayName === 'string' && r.displayName ? r.displayName : (phone ?? 'مستخدم')
  const normalizedType = normalizeUserType(type)

  return { id, type: normalizedType, phone, displayName, isStore: normalizedType === 'store' }
}

export async function getStoredUser(): Promise<StoredUser | null> {
  let raw: string | null = null
  try {
    raw = await SecureStore.getItemAsync(KEY_USER)
  } catch {
    return null
  }
  if (!raw) return null

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    await SecureStore.deleteItemAsync(KEY_USER).catch(() => {})
    return null
  }

  const normalized = normalizeStoredUser(parsed)
  if (!normalized) {
    await SecureStore.deleteItemAsync(KEY_USER).catch(() => {})
    return null
  }
  return normalized
}

export async function updateStoredDisplayName(displayName: string): Promise<void> {
  const stored = await getStoredUser()
  if (!stored) return
  await SecureStore.setItemAsync(
    KEY_USER,
    JSON.stringify({ ...stored, displayName }),
    SECURE_WRITE_OPTIONS,
  )
}

export async function updateStoredUser(user: {
  id?: number
  type?: string
  phone?: string | null
  storeProfile?: { name?: string } | null
  clientProfile?: { firstName?: string; lastName?: string } | null
} | null): Promise<void> {
  if (!user) return
  const existing = await getStoredUser()
  const displayName =
    user.storeProfile?.name ??
    (user.clientProfile?.firstName
      ? `${user.clientProfile.firstName} ${user.clientProfile.lastName ?? ''}`.trim()
      : null) ??
    user.phone ??
    existing?.displayName ??
    'مستخدم'

  const stored: StoredUser = {
    id: user.id ?? existing?.id ?? 0,
    type: normalizeUserType(user.type ?? existing?.type),
    phone: user.phone ?? existing?.phone ?? null,
    displayName,
    isStore: normalizeUserType(user.type ?? existing?.type) === 'store',
  }
  await SecureStore.setItemAsync(KEY_USER, JSON.stringify(stored), SECURE_WRITE_OPTIONS)
}

// ─── Silent token refresh ─────────────────────────────────────────────────────

// `rejected` = the server refused the refresh token (session is really over).
// `unavailable` = offline / timeout / 5xx — the session may still be valid, so
// callers must NOT log the user out; they surface a network error instead.
type RefreshResult = 'ok' | 'rejected' | 'unavailable'

let _refreshing: Promise<RefreshResult> | null = null

function refreshSession(): Promise<RefreshResult> {
  if (_refreshing) return _refreshing
  _refreshing = _doRefresh().finally(() => {
    _refreshing = null
  })
  return _refreshing
}

export async function refreshAccessToken(): Promise<boolean> {
  return (await refreshSession()) === 'ok'
}

async function _doRefresh(): Promise<RefreshResult> {
  const refreshToken = await getRefreshToken()
  if (!refreshToken) return 'rejected'
  try {
    const res = await fetch(`${BASE}/auth/refresh-token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Client-Platform': CLIENT_PLATFORM,
        ...(await visitorIdHeader()),
      },
      body: JSON.stringify({ refreshToken }),
    })
    if (!res.ok) {
      const transient = res.status >= 500 || res.status === 408 || res.status === 429
      return transient ? 'unavailable' : 'rejected'
    }
    const { accessToken, refreshToken: newRefresh } = (await res.json()) as {
      accessToken: string
      refreshToken: string
    }
    await saveTokens(accessToken, newRefresh)
    emitSessionEvent('onTokenRefreshed')
    return 'ok'
  } catch {
    return 'unavailable'
  }
}

// Returns null only when the session is really gone. Throws NETWORK_ERROR when
// a refresh was needed but the server could not be reached.
async function getValidToken(): Promise<string | null> {
  const t = await getToken()
  if (t) return t
  const result = await refreshSession()
  if (result === 'unavailable') throw new AuthFetchError(AUTH_ERR.NETWORK_ERROR, 0)
  return result === 'ok' ? getToken() : null
}

// Call on a 401. Returns true when a fresh token is saved and the caller may
// retry once. Returns false (after clearing the session) when the server
// rejected the refresh token, or the request already retried once. Throws
// NETWORK_ERROR when the refresh could not reach the server — keep the session.
async function refreshAfter401(alreadyRefreshed: boolean): Promise<boolean> {
  if (!alreadyRefreshed) {
    const result = await refreshSession()
    if (result === 'ok') return true
    if (result === 'unavailable') throw new AuthFetchError(AUTH_ERR.NETWORK_ERROR, 0)
  }
  await clearSession()
  return false
}

// ─── Authenticated fetch helpers ─────────────────────────────────────────────

// Thrown by authFetch on any non-2xx response, network failure, or session
// loss. Callers MUST handle rejections — a silent `?? []` fallback masks real
// backend/subscription problems as "you have no data" and is the exact
// anti-pattern that caused the intermittent "my ads disappeared" bug.
export class AuthFetchError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = 'AuthFetchError'
    this.status = status
  }
}

const AUTH_FETCH_RETRY_DELAY_MS = 500

function isIdempotentMethod(init?: RequestInit): boolean {
  const method = (init?.method ?? 'GET').toUpperCase()
  return method === 'GET'
}

function delayMs(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}

export async function authFetch<T>(path: string, init?: RequestInit): Promise<T | null> {
  return _authFetchImpl<T>(path, init, { networkRetried: false, refreshed: false })
}

async function _authFetchImpl<T>(
  path: string,
  init: RequestInit | undefined,
  state: { networkRetried: boolean; refreshed: boolean },
): Promise<T | null> {
  const token = await getValidToken()
  if (!token) {
    await clearSession()
    throw new AuthFetchError(AUTH_ERR.SESSION_EXPIRED, 401)
  }

  // Authenticated reads are live data (offers, chats, balances): skip the native
  // HTTP cache, which can otherwise replay a stale copy on the next open.
  const noCache = isIdempotentMethod(init)

  let res: Response
  try {
    res = await fetch(`${BASE}${path}`, {
      ...(noCache ? { cache: 'no-store' as RequestCache } : null),
      ...init,
      headers: {
        'Content-Type': 'application/json',
        'X-Client-Platform': CLIENT_PLATFORM,
        Authorization: `Bearer ${token}`,
        ...(noCache ? { 'Cache-Control': 'no-cache', Pragma: 'no-cache' } : null),
        ...(init?.headers as Record<string, string> | undefined),
      },
    })
  } catch (err) {
    // Network / DNS / offline. Retry once for GET after a short backoff — most
    // transient wifi hiccups clear inside 500ms. Never auto-retry mutations:
    // a POST/PATCH/DELETE that "failed" may actually have committed.
    if (!state.networkRetried && isIdempotentMethod(init)) {
      await delayMs(AUTH_FETCH_RETRY_DELAY_MS)
      return _authFetchImpl<T>(path, init, { ...state, networkRetried: true })
    }
    throw new AuthFetchError(AUTH_ERR.NETWORK_ERROR, 0)
  }

  if (res.status === 204) return null

  if (res.status === 401) {
    // Refresh only once per request to avoid loops on server-side revocation.
    if (!(await refreshAfter401(state.refreshed))) {
      throw new AuthFetchError(AUTH_ERR.SESSION_EXPIRED, 401)
    }
    return _authFetchImpl<T>(path, init, { ...state, refreshed: true })
  }

  if (res.status >= 500) {
    if (!state.networkRetried && isIdempotentMethod(init)) {
      await delayMs(AUTH_FETCH_RETRY_DELAY_MS)
      return _authFetchImpl<T>(path, init, { ...state, networkRetried: true })
    }
    throw new AuthFetchError(AUTH_ERR.SERVER_ERROR, res.status)
  }

  if (!res.ok) {
    const data = await res.json().catch(() => ({}) as Record<string, unknown>)
    const rawMessage = (data as { message?: unknown }).message
    const msg = Array.isArray(rawMessage)
      ? rawMessage.join('، ')
      : typeof rawMessage === 'string'
        ? rawMessage
        : `Request failed with ${res.status}`
    throw new AuthFetchError(msg, res.status)
  }

  return res.json() as Promise<T>
}

export async function authPost<T>(path: string, body: unknown, refreshed = false): Promise<T> {
  const token = await getValidToken()
  if (!token) {
    await clearSession()
    throw new Error(AUTH_ERR.UNAUTHORIZED)
  }
  const res = await fetchOrThrowNetwork(`${BASE}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Client-Platform': CLIENT_PLATFORM,
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  }, 'POST')
  if (res.status === 401) {
    if (!(await refreshAfter401(refreshed))) throw new Error(AUTH_ERR.SESSION_EXPIRED)
    return authPost<T>(path, body, true)
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    const msg = Array.isArray(data.message)
      ? data.message.join('، ')
      : (data.message ?? AUTH_ERR.SERVER_ERROR)
    throw new Error(msg)
  }
  clearApiCache()
  return res.json() as Promise<T>
}

export async function authPatch<T>(path: string, body: unknown, refreshed = false): Promise<T> {
  const token = await getValidToken()
  if (!token) {
    await clearSession()
    throw new Error(AUTH_ERR.UNAUTHORIZED)
  }
  const res = await fetchOrThrowNetwork(`${BASE}${path}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'X-Client-Platform': CLIENT_PLATFORM,
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  }, 'PATCH')
  if (res.status === 401) {
    if (!(await refreshAfter401(refreshed))) throw new Error(AUTH_ERR.SESSION_EXPIRED)
    return authPatch<T>(path, body, true)
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    const msg = Array.isArray(data.message)
      ? data.message.join('، ')
      : (data.message ?? AUTH_ERR.SERVER_ERROR)
    throw new Error(msg)
  }
  clearApiCache()
  return res.json() as Promise<T>
}

export async function authDelete(path: string, body?: unknown, refreshed = false): Promise<boolean> {
  const token = await getValidToken()
  if (!token) {
    await clearSession()
    return false
  }
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    'X-Client-Platform': CLIENT_PLATFORM,
  }
  const init: RequestInit = { method: 'DELETE', headers }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    init.body = JSON.stringify(body)
  }
  const res = await fetchOrThrowNetwork(`${BASE}${path}`, init, 'DELETE')
  if (res.status === 401) {
    if (!(await refreshAfter401(refreshed))) return false
    return authDelete(path, body, true)
  }
  const ok = res.ok || res.status === 204
  if (ok) clearApiCache()
  return ok
}

// Same as authDelete but returns the parsed JSON body (or null on failure).
// Use when the DELETE endpoint returns useful data (e.g. refreshed counters).
export async function authDeleteJson<T>(
  path: string,
  body?: unknown,
  refreshed = false,
): Promise<T | null> {
  const token = await getValidToken()
  if (!token) {
    await clearSession()
    return null
  }
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    'X-Client-Platform': CLIENT_PLATFORM,
  }
  const init: RequestInit = { method: 'DELETE', headers }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    init.body = JSON.stringify(body)
  }
  const res = await fetchOrThrowNetwork(`${BASE}${path}`, init, 'DELETE')
  if (res.status === 401) {
    if (!(await refreshAfter401(refreshed))) return null
    return authDeleteJson<T>(path, body, true)
  }
  if (!res.ok && res.status !== 204) return null
  clearApiCache()
  if (res.status === 204) return null
  try {
    return (await res.json()) as T
  } catch {
    return null
  }
}

// ─── Delete account ──────────────────────────────────────────────────────────

export async function deleteAccount(password: string): Promise<void> {
  const token = await getValidToken()
  if (!token) {
    await clearSession()
    throw new Error(AUTH_ERR.SESSION_EXPIRED)
  }
  const res = await fetchOrThrowNetwork(`${BASE}/user/account`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      'X-Client-Platform': CLIENT_PLATFORM,
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ password }),
  }, 'DELETE')
  if (res.status === 204) {
    await clearSession()
    return
  }
  const data = await res.json().catch(() => ({}))
  const msg = Array.isArray(data.message)
    ? data.message.join('، ')
    : (data.message ?? AUTH_ERR.ACCOUNT_DELETE_FAILED)
  throw new Error(msg)
}

// ─── Notification preferences ────────────────────────────────────────────────

export type NotificationPrefKey = 'messages' | 'geeko' | 'listings' | 'follows' | 'tips'
export type NotificationPrefs = Record<NotificationPrefKey, boolean>

export async function getNotificationPrefs(): Promise<NotificationPrefs> {
  const res = await authFetch<NotificationPrefs>('/notifications/preferences')
  if (!res) throw new Error(AUTH_ERR.SERVER_ERROR)
  return res
}

export function updateNotificationPrefs(
  patch: Partial<NotificationPrefs>,
): Promise<NotificationPrefs> {
  return authPatch<NotificationPrefs>('/notifications/preferences', patch)
}

// ─── File upload ─────────────────────────────────────────────────────────────

// Returns null on any failure (callers show a generic upload error). A 401
// refreshes the token and retries once, like the other helpers.
export async function authUploadFile(
  localUri: string,
  mimeType = 'image/jpeg',
  refreshed = false,
): Promise<string | null> {
  const formData = new FormData()
  formData.append('file', {
    uri: localUri,
    type: mimeType,
    name: 'upload.jpg',
  } as unknown as Blob)

  try {
    const token = await getValidToken()
    if (!token) return null
    const res = await fetch(`${BASE}/user/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'X-Client-Platform': CLIENT_PLATFORM },
      body: formData,
    })
    if (res.status === 401) {
      if (!(await refreshAfter401(refreshed))) return null
      return authUploadFile(localUri, mimeType, true)
    }
    if (!res.ok) return null
    const { url } = (await res.json()) as { url: string }
    return url
  } catch {
    return null
  }
}

// ─── Raw request (status + body) ─────────────────────────────────────────────

export interface AuthRawResponse {
  status: number
  body: any
}

// Like authFetch but never throws on non-2xx: returns the status and parsed
// body so callers can read structured error payloads (`code`, `retryAfter`,
// `rowNumber`). Used by the product import flows. Content-Type is only set by
// the caller, so FormData bodies get their multipart boundary from fetch.
// A 401 whose body.code ends in `_RECONNECT_REQUIRED` is a third-party
// (Shopify/EasyOrders) credential failure, not our JWT — return it as-is
// instead of refreshing or clearing the session.
export async function authRawRequest(
  path: string,
  init: RequestInit = {},
  refreshed = false,
): Promise<AuthRawResponse> {
  const token = await getValidToken()
  if (!token) {
    await clearSession()
    throw new AuthFetchError(AUTH_ERR.SESSION_EXPIRED, 401)
  }
  const method = (init.method ?? 'GET').toUpperCase()
  const res = await fetchOrThrowNetwork(`${BASE}${path}`, {
    ...init,
    headers: {
      'X-Client-Platform': CLIENT_PLATFORM,
      Authorization: `Bearer ${token}`,
      ...(init.headers as Record<string, string> | undefined),
    },
  }, method)

  const text = await res.text().catch(() => '')
  let body: any = null
  if (text) {
    try {
      body = JSON.parse(text)
    } catch {
      body = { message: text }
    }
  }

  if (res.status === 401) {
    const code = typeof body?.code === 'string' ? body.code : body?.message?.code
    if (typeof code === 'string' && code.endsWith('_RECONNECT_REQUIRED')) {
      return { status: res.status, body }
    }
    if (!(await refreshAfter401(refreshed))) {
      throw new AuthFetchError(AUTH_ERR.SESSION_EXPIRED, 401)
    }
    return authRawRequest(path, init, true)
  }

  if (res.ok && method !== 'GET') clearApiCache()
  return { status: res.status, body }
}

// Multipart upload to an arbitrary authenticated endpoint.
export function authUploadForm(path: string, formData: FormData): Promise<AuthRawResponse> {
  return authRawRequest(path, { method: 'POST', body: formData })
}

// ─── Share tracking ──────────────────────────────────────────────────────────

export type ShareChannel = 'native' | 'clipboard' | 'qr' | 'social' | 'unknown'

export function logShare(targetType: 'store' | 'product', targetId: number, channel: ShareChannel): void {
  authPost(`/shares/${targetType}/${targetId}`, { channel }).catch(() => {})
}

// ─── User actions (one-off dialogs) ──────────────────────────────────────────

/** Bespoke endpoint for the store-share dialog — kept for parity with website. */
export function markStoreShareDialogSeen(): void {
  authPost('/user/profile/store-share-dialog/seen', {}).catch(() => {})
}

/** Generic tracker — first call inserts; subsequent calls bump seenCount.
 * Guest-safe: silently skips when there's no token instead of clearing the
 * session or throwing. Callers on the guest path should also record locally
 * via lib/rate-app-engagement.ts.
 */
export function markActionSeen(actionKey: string): void {
  void (async () => {
    const token = await getToken()
    if (!token) return
    authPost(`/user/actions/${actionKey}/seen`, {}).catch(() => {})
  })()
}

export function markActionDismissed(actionKey: string): void {
  void (async () => {
    const token = await getToken()
    if (!token) return
    authPost(`/user/actions/${actionKey}/dismiss`, {}).catch(() => {})
  })()
}

// ─── Background proactive refresh ────────────────────────────────────────────

let _refreshInterval: ReturnType<typeof setInterval> | null = null

export function startTokenRefresher(): () => void {
  if (_refreshInterval) clearInterval(_refreshInterval)
  _refreshInterval = setInterval(async () => {
    const refresh = await getRefreshToken()
    if (!refresh) return
    // A rejected refresh token means the session is over: clearing it sends
    // the user to login now rather than on their next tap. Offline keeps it.
    if ((await refreshSession()) === 'rejected') await clearSession()
  }, 12 * 60 * 1000)
  return () => {
    if (_refreshInterval) {
      clearInterval(_refreshInterval)
      _refreshInterval = null
    }
  }
}
