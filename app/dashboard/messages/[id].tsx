import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  Image,
  Keyboard,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import * as StoreReview from 'expo-store-review'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { DashboardLayout } from '@/components/DashboardLayout'
import { RecommendVatixStore } from '@/components/RecommendVatixStore'
import { ProBolt } from '@/components/ProBolt'
import { ErrorState } from '@/components/ui/ErrorState'
import { useLocale } from '@/contexts/locale'
import { useAuth } from '@/contexts/auth'
import { useShowProPick } from '@/hooks/useProStatus'
import { getLeadsMe, getSiteSettings, imgUrl, requestUrgent, unlockLead, type SiteSettings } from '@/lib/api'
import { authFetch, authPatch, authPost } from '@/lib/auth'
import { BroAvatar, BroBadge } from '@/components/bro/BroAvatar'
import { MessageBubble } from '@/components/chat/MessageBubble'
import { Composer } from '@/components/chat/Composer'
import { ImageTray } from '@/components/chat/ImageTray'
import { useImageTray } from '@/components/chat/useImageTray'
import type { RecordedVoice } from '@/components/chat/voiceComponents'
import { QuickReplies } from '@/components/chat/QuickReplies'
import { getChatSocket, useChatEvents, useFallbackPoll, useSocketStatus } from '@/lib/chatSocket'
import { mergeMessages } from '@/lib/chat/merge'
import { shouldShowChips } from '@/lib/chat/rules'
import { makeImageDraft } from '@/lib/chat/images'
import { uploadAttachment } from '@/lib/chat/upload'
import { makeVoiceDraft, voiceMessageBody, voiceUploadFields, withUploadedVoice } from '@/lib/chat/waveform'
import {
  DEFAULT_QUICK_REPLIES,
  firstServerId,
  lastServerId,
  makeTextDraft,
  resolveQuickReplies,
  setLocalState,
  uuidv4,
} from '@/lib/chat/thread'
import type { ChatConversation, ChatMessage, LocalMessage, LocalUpload, QuickReply, TypingKind } from '@/lib/chat/types'
import { fonts, radius, shadow, spacing, type ThemeColors } from '@/constants/theme'
import { useTheme } from '@/contexts/theme'

const PAGE_SIZE = 30
/** Socket-down fallback cadence (the socket carries live traffic; no polling while it is up). */
const FALLBACK_POLL_MS = 15_000
const READ_DEBOUNCE_MS = 1_000
/** Re-send `typing on` this often while keystrokes continue (server throttles to 2 s). */
const TYPING_RESEND_MS = 3_000
/** Stop advertising typing after this long without a keystroke. */
const TYPING_IDLE_MS = 5_000
/** Drop the peer's typing line if no refresh/stop arrives (lost `on:false`). */
const PEER_TYPING_TTL_MS = 6_000
/** Bound on forward pages fetched per catch-up. */
const CATCH_UP_MAX_PAGES = 5

type ThreadPage = { conversation: ChatConversation; messages: ChatMessage[]; hasMore: boolean }

function dateLabel(iso: string, ar: boolean): string {
  if (!iso) return ''
  const d = new Date(iso)
  const now = new Date()
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  const y = new Date(now)
  y.setDate(now.getDate() - 1)
  const isYesterday =
    d.getFullYear() === y.getFullYear() &&
    d.getMonth() === y.getMonth() &&
    d.getDate() === y.getDate()
  if (sameDay) return ar ? 'اليوم' : 'Today'
  if (isYesterday) return ar ? 'الأمس' : 'Yesterday'
  const locale = ar ? 'ar-EG' : 'en-US'
  return d.toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' })
}

function dateKey(iso: string): string {
  const d = new Date(iso)
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
}

type Row =
  | { kind: 'separator'; id: string; label: string }
  | { kind: 'message'; id: string; message: LocalMessage }

/** Image send body; the server field is `content` (the caption), never `body`. */
function imageBody(caption: string, attachmentIds: number[], clientMsgId: string) {
  return { type: 'image', content: caption.trim() || undefined, attachmentIds, clientMsgId }
}

export default function ConversationScreen() {
  const { t, locale } = useLocale()
  const ar = locale === 'ar'
  // LocaleProvider applies `direction: 'rtl'` at the tree root. Under inherited
  // RTL, `textAlign: 'right'` and `flexDirection: 'row-reverse'` resolve visually
  // BACKWARDS (double-flip). `rowDir` forces LTR + reversed row so the first
  // child anchors to the physical right. `colDir` restores RTL context inside
  // those rows so nested text uses `textAlign: 'auto'` = start alignment.
  const rowDir = ar
    ? { direction: 'ltr' as const, flexDirection: 'row-reverse' as const }
    : null
  const colDir = ar ? { direction: 'rtl' as const } : null
  const dirStyle = {
    writingDirection: ar ? ('rtl' as const) : ('ltr' as const),
    textAlign: 'auto' as const,
  }
  const { user } = useAuth()
  const showPro = useShowProPick()
  const me = user?.id ?? 0
  const { id } = useLocalSearchParams<{ id: string }>()
  const conversationId = Number(id) || 0
  const insets = useSafeAreaInsets()
  const { colors, isDark } = useTheme()
  const styles = useMemo(() => makeStyles(colors, isDark), [colors, isDark])
  // Focus via expo-router (no direct @react-navigation import): true while this screen is on top.
  const [isFocused, setIsFocused] = useState(true)
  useFocusEffect(
    useCallback(() => {
      setIsFocused(true)
      return () => setIsFocused(false)
    }, []),
  )
  const { connected } = useSocketStatus()

  const [conversation, setConversation] = useState<ChatConversation | null>(null)
  const [messages, setMessages] = useState<LocalMessage[]>([])
  const [hasMore, setHasMore] = useState(false)
  const [loadingOlder, setLoadingOlder] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [text, setText] = useState('')
  const [quickReplies, setQuickReplies] = useState<QuickReply[]>(DEFAULT_QUICK_REPLIES)
  const [otherTyping, setOtherTyping] = useState<TypingKind | null>(null)
  const [online, setOnline] = useState(false)
  const [keyboardOpen, setKeyboardOpen] = useState(false)
  // Paid leads: unlock in flight, and the one-line result shown after an unlock.
  const [unlocking, setUnlocking] = useState(false)
  const [urgentBusy, setUrgentBusy] = useState(false)
  const [urgentNotice, setUrgentNotice] = useState<string | null>(null)
  const [urgentDueAt, setUrgentDueAt] = useState<number | null>(null)
  const [leadNotice, setLeadNotice] = useState<{ text: string; error: boolean } | null>(null)

  const listRef = useRef<FlatList<Row>>(null)
  const composerRef = useRef<TextInput>(null)
  const scrollYRef = useRef(0)
  const messagesRef = useRef<LocalMessage[]>([])
  const tempIdRef = useRef(-1)
  const loadingOlderRef = useRef(false)
  const catchingUpRef = useRef(false)
  // A catch-up was skipped while unfocused (its GET would mark the thread read server-side).
  const pendingCatchUpRef = useRef(false)
  const settingsRef = useRef<SiteSettings | null>(null)
  const focusedRef = useRef(isFocused)
  const readTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const peerTypingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const typingOnRef = useRef(false)
  const lastTypingEmitRef = useRef(0)
  const typingIdleRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => { messagesRef.current = messages }, [messages])
  useEffect(() => { focusedRef.current = isFocused }, [isFocused])

  const other = conversation?.otherUser ?? null
  const otherId = other?.id ?? 0
  const otherIsBro = other?.isBro ?? false

  // ── Read state ────────────────────────────────────────────────────────────
  // Debounced so a burst of incoming messages costs one PATCH; skipped when the
  // screen is not focused (the message stays unread until the user is back).
  const scheduleRead = useCallback(() => {
    if (!conversationId) return
    if (readTimerRef.current) clearTimeout(readTimerRef.current)
    readTimerRef.current = setTimeout(() => {
      readTimerRef.current = null
      if (!focusedRef.current) return
      authPatch<{ success: boolean }>(`/conversations/${conversationId}/read`, {}).catch(() => {})
    }, READ_DEBOUNCE_MS)
  }, [conversationId])

  useEffect(() => {
    if (isFocused) scheduleRead()
  }, [isFocused, scheduleRead])

  // ── Loading ───────────────────────────────────────────────────────────────
  const load = useCallback(async () => {
    if (!conversationId) return
    setLoadError(false)
    try {
      const data = await authFetch<ThreadPage>(`/conversations/${conversationId}/messages?limit=${PAGE_SIZE}`)
      if (data) {
        setConversation(data.conversation)
        setHasMore(!!data.hasMore)
        // Keep this thread's still-pending bubbles (a reload must not eat an unsent message).
        setMessages((prev) =>
          mergeMessages(prev.filter((m) => m.conversationId === conversationId), data.messages ?? []),
        )
      }
    } catch {
      setLoadError(true)
    }
  }, [conversationId])

  useEffect(() => {
    setLoading(true)
    load().finally(() => setLoading(false))
  }, [load])

  const retryLoad = useCallback(() => {
    setLoading(true)
    load().finally(() => setLoading(false))
  }, [load])

  useEffect(() => {
    getSiteSettings()
      .then((s) => {
        settingsRef.current = s
        setQuickReplies(resolveQuickReplies(s.chatQuickReplies))
      })
      .catch(() => setQuickReplies(DEFAULT_QUICK_REPLIES))
  }, [])

  // Inverted list: the "end" is the top, i.e. the oldest loaded message.
  const loadOlder = useCallback(async () => {
    if (!conversationId || !hasMore || loadingOlderRef.current) return
    const before = firstServerId(messagesRef.current)
    if (!before) return
    loadingOlderRef.current = true
    setLoadingOlder(true)
    try {
      const data = await authFetch<ThreadPage>(
        `/conversations/${conversationId}/messages?beforeId=${before}&limit=${PAGE_SIZE}`,
      )
      if (data) {
        setHasMore(!!data.hasMore)
        setMessages((prev) => mergeMessages(prev, data.messages ?? []))
      }
    } catch {
      // silent: the next scroll to the top tries again
    } finally {
      loadingOlderRef.current = false
      setLoadingOlder(false)
    }
  }, [conversationId, hasMore])

  // Forward catch-up after a socket gap (and after a Bro answer): page `afterId`
  // until the server has nothing newer.
  // The GET marks messages read and clears notifications, so it only runs while focused;
  // otherwise it is deferred and run once when the screen regains focus.
  const catchUp = useCallback(async () => {
    if (!conversationId) return
    if (!focusedRef.current) {
      pendingCatchUpRef.current = true
      return
    }
    if (catchingUpRef.current) return
    catchingUpRef.current = true
    try {
      for (let i = 0; i < CATCH_UP_MAX_PAGES; i++) {
        if (!focusedRef.current) {
          pendingCatchUpRef.current = true
          break
        }
        const after = lastServerId(messagesRef.current)
        const data = await authFetch<ThreadPage>(
          after
            ? `/conversations/${conversationId}/messages?afterId=${after}`
            : `/conversations/${conversationId}/messages?limit=${PAGE_SIZE}`,
        )
        if (!data) break
        const incoming = data.messages ?? []
        if (!after) setHasMore(!!data.hasMore)
        if (incoming.length) {
          messagesRef.current = mergeMessages(messagesRef.current, incoming)
          setMessages((prev) => mergeMessages(prev, incoming))
          if (incoming.some((m) => m.senderId !== me)) scheduleRead()
        }
        // Without a cursor the page is the newest one and `hasMore` means "older exist".
        if (!after || !data.hasMore || incoming.length === 0) break
      }
    } catch {
      // silent: the fallback poll or next reconnect retries
    } finally {
      catchingUpRef.current = false
    }
  }, [conversationId, me, scheduleRead])

  useFallbackPoll(() => { void catchUp() }, FALLBACK_POLL_MS)

  // Run exactly one deferred catch-up when focus returns (nothing extra if none was skipped).
  useEffect(() => {
    if (!isFocused || !pendingCatchUpRef.current) return
    pendingCatchUpRef.current = false
    void catchUp()
  }, [isFocused, catchUp])

  // ── Realtime ──────────────────────────────────────────────────────────────
  const clearPeerTyping = useCallback(() => {
    if (peerTypingTimerRef.current) clearTimeout(peerTypingTimerRef.current)
    peerTypingTimerRef.current = null
    setOtherTyping(null)
  }, [])

  useChatEvents({
    'message:new': ({ message }) => {
      if (message.conversationId !== conversationId) return
      setMessages((prev) => mergeMessages(prev, [message]))
      if (message.senderId !== me) {
        clearPeerTyping()
        if (focusedRef.current) scheduleRead()
      }
    },
    typing: (e) => {
      if (e.conversationId !== conversationId || e.userId !== otherId) return
      if (!e.on) {
        clearPeerTyping()
        return
      }
      setOtherTyping(e.kind)
      if (peerTypingTimerRef.current) clearTimeout(peerTypingTimerRef.current)
      peerTypingTimerRef.current = setTimeout(() => {
        peerTypingTimerRef.current = null
        setOtherTyping(null)
      }, PEER_TYPING_TTL_MS)
    },
    presence: (e) => {
      if (e.userId === otherId) setOnline(e.online)
    },
  })

  // The server forgets presence rooms on reconnect, so watch again on every connect.
  useEffect(() => {
    if (!connected) {
      setOnline(false)
      return
    }
    if (!otherId || otherIsBro) return
    getChatSocket()?.emit('presence:watch', { userId: otherId })
  }, [connected, otherId, otherIsBro])

  // ── Typing (outgoing) ─────────────────────────────────────────────────────
  const emitTyping = useCallback(
    (on: boolean, kind: TypingKind = 'text') => {
      if (!conversationId || otherIsBro) return
      getChatSocket()?.emit('typing', { conversationId, kind, on })
    },
    [conversationId, otherIsBro],
  )

  const stopTyping = useCallback(() => {
    if (typingIdleRef.current) clearTimeout(typingIdleRef.current)
    typingIdleRef.current = null
    if (!typingOnRef.current) return
    typingOnRef.current = false
    emitTyping(false)
  }, [emitTyping])

  const onChangeText = useCallback(
    (v: string) => {
      setText(v)
      if (!v.trim()) {
        stopTyping()
        return
      }
      const now = Date.now()
      if (!typingOnRef.current || now - lastTypingEmitRef.current >= TYPING_RESEND_MS) {
        typingOnRef.current = true
        lastTypingEmitRef.current = now
        emitTyping(true)
      }
      if (typingIdleRef.current) clearTimeout(typingIdleRef.current)
      typingIdleRef.current = setTimeout(stopTyping, TYPING_IDLE_MS)
    },
    [emitTyping, stopTyping],
  )

  useEffect(() => {
    if (!isFocused) stopTyping()
  }, [isFocused, stopTyping])

  // "Recording a voice note..." for the peer: re-sent while the mic is held (the server
  // throttles, and the peer drops the line after PEER_TYPING_TTL_MS without a refresh).
  const voiceTypingRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const onVoiceActive = useCallback(
    (active: boolean) => {
      if (voiceTypingRef.current) clearInterval(voiceTypingRef.current)
      voiceTypingRef.current = null
      if (active) {
        stopTyping()
        emitTyping(true, 'voice')
        voiceTypingRef.current = setInterval(() => emitTyping(true, 'voice'), TYPING_RESEND_MS)
      } else {
        emitTyping(false, 'voice')
      }
    },
    [emitTyping, stopTyping],
  )
  useEffect(
    () => () => {
      if (voiceTypingRef.current) clearInterval(voiceTypingRef.current)
    },
    [],
  )
  // Belt and braces with the recorder's own cancel-on-blur: never keep advertising "recording"
  // from a screen that is no longer on top.
  useEffect(() => {
    if (!isFocused && voiceTypingRef.current) onVoiceActive(false)
  }, [isFocused, onVoiceActive])

  // Unmount: stop advertising typing and drop pending timers.
  const stopTypingRef = useRef(stopTyping)
  useEffect(() => { stopTypingRef.current = stopTyping }, [stopTyping])
  useEffect(
    () => () => {
      stopTypingRef.current()
      if (readTimerRef.current) clearTimeout(readTimerRef.current)
      if (peerTypingTimerRef.current) clearTimeout(peerTypingTimerRef.current)
    },
    [],
  )

  // ── Sending (optimistic) ──────────────────────────────────────────────────
  const post = useCallback(
    (tempId: number, body: Record<string, unknown>) => {
      authPost<ChatMessage>(`/conversations/${conversationId}/messages`, body)
        .then((msg) => setMessages((prev) => mergeMessages(prev, [msg])))
        .catch(() => setMessages((prev) => setLocalState(prev, tempId, 'failed')))
    },
    [conversationId],
  )

  const sendText = useCallback(
    (raw: string) => {
      const content = raw.trim()
      if (!content || !me || !conversationId) return
      stopTyping()
      const clientMsgId = uuidv4()
      const tempId = tempIdRef.current--
      const draft = makeTextDraft({
        tempId,
        conversationId,
        senderId: me,
        text: content,
        clientMsgId,
        now: new Date().toISOString(),
      })
      setMessages((prev) => [...prev, draft])
      listRef.current?.scrollToOffset({ offset: 0, animated: true })
      post(tempId, { type: 'text', content, clientMsgId })
    },
    [me, conversationId, post, stopTyping],
  )

  // Images: the tray only allows send once every upload is done, so the ids are final here.
  const tray = useImageTray(conversationId)
  const takeImages = tray.take
  const sendImages = useCallback(() => {
    if (!me || !conversationId) return
    const taken = takeImages()
    if (!taken) return
    const clientMsgId = uuidv4()
    const tempId = tempIdRef.current--
    const draft = makeImageDraft({
      tempId,
      conversationId,
      senderId: me,
      caption: taken.caption,
      attachments: taken.attachments,
      localFiles: taken.localFiles,
      clientMsgId,
      now: new Date().toISOString(),
    })
    setMessages((prev) => [...prev, draft])
    listRef.current?.scrollToOffset({ offset: 0, animated: true })
    post(tempId, imageBody(taken.caption, taken.attachments.map((a) => a.id), clientMsgId))
  }, [me, conversationId, takeImages, post])

  // Voice: upload first (progress is just the sending clock), then POST by attachment id. The id is
  // kept on the bubble once uploaded, so a retry after a failed POST does not upload twice.
  const deliverVoice = useCallback(
    async (tempId: number, clientMsgId: string, file: LocalUpload, uploadedId: number | null) => {
      try {
        let attachmentId = uploadedId
        if (attachmentId === null) {
          const attachment = await uploadAttachment(
            conversationId,
            file.uri,
            file.mime,
            voiceUploadFields(file.durationMs ?? 0, file.waveform ?? []),
          )
          attachmentId = attachment.id
          setMessages((prev) => withUploadedVoice(prev, tempId, attachment))
        }
        post(tempId, voiceMessageBody(attachmentId, clientMsgId))
      } catch {
        setMessages((prev) => setLocalState(prev, tempId, 'failed'))
      }
    },
    [conversationId, post],
  )

  const sendVoice = useCallback(
    (v: RecordedVoice) => {
      if (!me || !conversationId) return
      const clientMsgId = uuidv4()
      const tempId = tempIdRef.current--
      const file: LocalUpload = {
        uri: v.uri,
        mime: v.mime,
        kind: 'voice',
        durationMs: v.durationMs,
        waveform: v.waveform,
      }
      const draft = makeVoiceDraft({
        tempId,
        conversationId,
        senderId: me,
        localFile: file,
        clientMsgId,
        now: new Date().toISOString(),
      })
      setMessages((prev) => [...prev, draft])
      listRef.current?.scrollToOffset({ offset: 0, animated: true })
      void deliverVoice(tempId, clientMsgId, file, null)
    },
    [me, conversationId, deliverVoice],
  )

  const handleSend = useCallback(() => {
    const content = text
    setText('')
    sendText(content)
  }, [text, sendText])

  // Retry re-sends the same bubble with the same clientMsgId, so the server
  // de-duplicates if the first attempt actually landed.
  const retry = useCallback(
    (m: LocalMessage) => {
      if (m.id >= 0 || !m.clientMsgId) return
      setMessages((prev) => setLocalState(prev, m.id, 'sending'))
      if (m.type === 'voice') {
        const file = m.localFiles?.find((f) => f.kind === 'voice')
        const uploaded = m.attachments?.[0]?.id ?? null
        if (file || uploaded !== null) {
          void deliverVoice(m.id, m.clientMsgId, file ?? { uri: '', mime: 'audio/mp4', kind: 'voice' }, uploaded)
        } else {
          setMessages((prev) => setLocalState(prev, m.id, 'failed'))
        }
        return
      }
      post(
        m.id,
        m.type === 'image'
          ? imageBody(m.caption ?? '', (m.attachments ?? []).map((a) => a.id), m.clientMsgId)
          : { type: 'text', content: m.content, clientMsgId: m.clientMsgId },
      )
    },
    [post, deliverVoice],
  )

  // ── Paid leads ────────────────────────────────────────────────────────────
  const openBuyLeads = useCallback(() => {
    router.push(`/dashboard/buy-leads?conversationId=${conversationId}`)
  }, [conversationId])

  const onUnlock = useCallback(async () => {
    if (!conversationId || unlocking) return
    setUnlocking(true)
    setLeadNotice(null)
    try {
      const res = await unlockLead(conversationId)
      if (res.ok) {
        const lead = res.lead
        if (lead?.unlockSource === 'free') {
          const stats = await getLeadsMe().catch(() => null)
          const total = stats?.freePerMonth ?? settingsRef.current?.freeLeadsPerMonth ?? 0
          setLeadNotice({
            text: t.leads.openedFree.replace('{left}', String(lead.freeLeft ?? 0)).replace('{total}', String(total)),
            error: false,
          })
        } else if (lead?.unlockSource === 'credit') {
          setLeadNotice({ text: t.leads.openedCredit.replace('{n}', String(lead.creditsLeft ?? 0)), error: false })
        }
        if (lead) setConversation((c) => (c ? { ...c, lead } : c))
        await load()
      } else if (res.noCredits) {
        openBuyLeads()
      } else {
        setLeadNotice({ text: res.message || t.leads.unlockFailed, error: true })
      }
    } catch {
      setLeadNotice({ text: t.leads.unlockFailed, error: true })
    } finally {
      setUnlocking(false)
    }
  }, [conversationId, unlocking, load, openBuyLeads, t])

  // ── Buyer "I'm in a hurry": Geeko nudges a seller who hasn't replied ─────
  const urgent = conversation?.urgent ?? null
  const urgentAt = urgent?.availableAt ? new Date(urgent.availableAt).getTime() : null
  useEffect(() => {
    if (!urgentAt || urgent?.requested) return
    const wait = Math.max(0, urgentAt - Date.now())
    const id = setTimeout(() => setUrgentDueAt(urgentAt), Math.min(wait + 500, 2_147_000_000))
    return () => clearTimeout(id)
  }, [urgentAt, urgent?.requested])
  const lastMsg = messages[messages.length - 1]
  const showUrgent = !!me && !loading && !!urgent && !urgent.requested && urgentAt !== null
    && urgentDueAt === urgentAt && (!lastMsg || lastMsg.senderId === me)
  const onUrgent = useCallback(async () => {
    if (!conversationId || urgentBusy) return
    setUrgentBusy(true)
    try {
      const res = await requestUrgent(conversationId)
      if (res.ok || res.already) {
        const next = res.urgent ?? { available: false, availableAt: null, requested: true }
        setConversation((c) => (c ? { ...c, urgent: next } : c))
        setUrgentNotice(t.chat.urgentSent)
      } else setUrgentNotice(t.chat.urgentFailed)
    } catch {
      setUrgentNotice(t.chat.urgentFailed)
    } finally {
      setUrgentBusy(false)
    }
  }, [conversationId, urgentBusy, t])

  // The "opened free / with a credit" line fades out on its own.
  useEffect(() => {
    if (!leadNotice || leadNotice.error) return
    const timer = setTimeout(() => setLeadNotice(null), 8_000)
    return () => clearTimeout(timer)
  }, [leadNotice])

  const openStore = useCallback(() => {
    try {
      const s = settingsRef.current
      const url = StoreReview.storeUrl() ?? (Platform.OS === 'ios' ? s?.iosStoreUrl : s?.androidStoreUrl)
      if (url) Linking.openURL(url).catch(() => {})
    } catch {
      // silent: nothing actionable
    }
  }, [])

  const onBroAnswered = useCallback(() => { void catchUp() }, [catchUp])

  // ── Keyboard / Bro form ───────────────────────────────────────────────────
  // A FlatList doesn't scroll a focused field into view, so a Bro form input
  // can end up hidden. The list is inverted: offset 0 is the bottom and a larger
  // offset moves content down, so the delta is applied with the opposite sign.
  const revealFocusedInput = useCallback(() => {
    const input = TextInput.State.currentlyFocusedInput()
    const list = listRef.current?.getNativeScrollRef() as View | null | undefined
    if (!input || !list || input === composerRef.current) return
    list.measureInWindow((_lx, listY, _lw, listH) => {
      input.measureInWindow((_x, y, _w, h) => {
        const margin = spacing.lg
        if (y >= listY + margin && y + h <= listY + listH - margin) return
        listRef.current?.scrollToOffset({
          offset: Math.max(0, scrollYRef.current - (y - listY - margin)),
          animated: true,
        })
      })
    })
  }, [])

  useEffect(() => {
    const subs = [Keyboard.addListener('keyboardDidShow', revealFocusedInput)]
    // iOS only: Android's adjustPan has already placed the bar by the time
    // keyboardDidShow fires, so shrinking its padding then drops the input
    // under the keyboard.
    if (Platform.OS === 'ios') {
      subs.push(
        Keyboard.addListener('keyboardWillShow', () => setKeyboardOpen(true)),
        Keyboard.addListener('keyboardWillHide', () => setKeyboardOpen(false)),
      )
    }
    return () => subs.forEach((s) => s.remove())
  }, [revealFocusedInput])

  // ── Derived ───────────────────────────────────────────────────────────────
  const product = conversation?.product ?? null
  const productImg = imgUrl(product?.image)
  const otherName = otherIsBro ? t.bro.name : (other?.displayName ?? t.messages)
  const otherIsStore = other?.isStore ?? false
  const otherLogo = imgUrl(other?.logo)
  const subline = otherTyping
    ? otherTyping === 'voice'
      ? t.chat.recordingVoice
      : t.chat.typing
    : online
      ? t.chat.online
      : otherIsStore
        ? t.store
        : t.user
  const sublineLive = !!otherTyping || online
  const lead = conversation?.lead ?? null
  const locked = lead?.status === 'locked'
  // Bro's details form takes text input itself; composer text is ignored by Bro until it's submitted.
  const broFormOpen = !!messages[messages.length - 1]?.meta?.bro?.actions?.includes('details')
  const showChips =
    !!conversation && !!me && !broFormOpen && shouldShowChips({ me, conversation, messageCount: messages.length })

  // Rows are built oldest -> newest (each date separator before its day), then
  // reversed for the inverted list so the newest message sits at the bottom.
  const rows: Row[] = useMemo(() => {
    const out: Row[] = []
    let lastDay = ''
    for (const m of messages) {
      const k = dateKey(m.createdAt)
      if (k !== lastDay) {
        out.push({ kind: 'separator', id: `sep-${k}`, label: dateLabel(m.createdAt, ar) })
        lastDay = k
      }
      // Key by clientMsgId when present so the optimistic bubble keeps its row once confirmed.
      out.push({ kind: 'message', id: m.clientMsgId ? `c-${m.clientMsgId}` : `m-${m.id}`, message: m })
    }
    return out.reverse()
  }, [messages, ar])

  const renderItem = useCallback(
    ({ item }: { item: Row }) => {
      if (item.kind === 'separator') {
        return (
          <View style={styles.dateSepWrap}>
            <View style={styles.dateSepLine} />
            <Text style={styles.dateSepText}>{item.label}</Text>
            <View style={styles.dateSepLine} />
          </View>
        )
      }
      return (
        <MessageBubble
          message={item.message}
          mine={item.message.senderId === me}
          onRetry={retry}
          onBroAnswered={onBroAnswered}
          onOpenStore={openStore}
        />
      )
    },
    [styles, me, retry, onBroAnswered, openStore],
  )

  const header = (
    <>
        <View style={[styles.headerRow, rowDir]}>
          {otherIsBro ? (
            <BroAvatar size={44} radius={14} />
          ) : (
          <View style={styles.headerAvatarWrap}>
            <View
              style={[
                styles.headerAvatar,
                otherIsStore ? styles.headerAvatarStore : styles.headerAvatarUser,
              ]}
            >
              {otherLogo ? (
                <Image source={{ uri: otherLogo }} style={styles.headerAvatarImg} />
              ) : (
                <Text style={styles.headerAvatarInitial}>
                  {(otherName || '?').trim().charAt(0).toUpperCase()}
                </Text>
              )}
            </View>
            <View
              style={[
                styles.headerTypeBadge,
                ar ? { left: -2 } : { right: -2 },
                otherIsStore ? styles.headerTypeBadgeStore : styles.headerTypeBadgeUser,
              ]}
            >
              <Ionicons
                name={otherIsStore ? 'storefront' : 'person'}
                size={9}
                color={otherIsStore ? colors.dk : colors.white}
              />
            </View>
          </View>
          )}

          <View style={[styles.headerText, colDir]}>
            <Text
              numberOfLines={1}
              style={[styles.headerName, dirStyle]}
            >
              {otherName}
            </Text>
            {otherIsBro ? (
              <View style={styles.headerBadgeWrap}>
                <BroBadge label={t.bro.badge} />
              </View>
            ) : (
              <Text
                numberOfLines={1}
                style={[styles.headerRole, sublineLive && styles.headerRoleLive, dirStyle]}
              >
                {subline}
              </Text>
            )}
          </View>
          {otherIsStore && !otherIsBro && otherId > 0 && (
            <RecommendVatixStore storeId={otherId} source="chat" variant="compact" style={{ marginStart: 'auto' }} />
          )}
        </View>

        {/* Product context card */}
        {product ? (
          <View style={styles.productBarWrap}>
            <Pressable
              onPress={() => router.push(`/products/${product.id}`)}
              style={({ pressed }) => [
                styles.productBar,
                rowDir,
                pressed && styles.productBarPressed,
              ]}
            >
              {productImg ? (
                <Image source={{ uri: productImg }} style={styles.productImg} />
              ) : (
                <View style={styles.productImgFallback}>
                  <Ionicons name="cube-outline" size={20} color={colors.yd} />
                </View>
              )}
              <View style={[styles.productMeta, colDir]}>
                <Text style={[styles.productLabel, dirStyle]}>
                  {t.aboutProduct}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[styles.productTitle, dirStyle]}
                >
                  {product.title}
                </Text>
              </View>
              <View style={styles.viewBtn}>
                <Ionicons
                  name={ar ? 'chevron-back' : 'chevron-forward'}
                  size={16}
                  color={colors.dk}
                />
              </View>
            </Pressable>
          </View>
        ) : null}

        {leadNotice ? (
          <View style={[styles.leadNotice, leadNotice.error && styles.leadNoticeError]}>
            <Text style={[styles.leadNoticeText, leadNotice.error && styles.leadNoticeTextError, dirStyle]}>
              {leadNotice.text}
            </Text>
          </View>
        ) : null}
    </>
  )

  const emptyView = (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons name="chatbubbles-outline" size={30} color={colors.yd} />
      </View>
      <Text style={styles.emptyTitle}>{t.startConversation}</Text>
      <Text style={styles.emptyText}>
        {ar ? 'اكتب أول رسالة لبدء المحادثة' : 'Send your first message to start the conversation'}
      </Text>
    </View>
  )

  return (
    <DashboardLayout title={otherName} scroll={false} contentPadding={false}>
      {header}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.y} size="large" />
        </View>
      ) : loadError ? (
        <ErrorState kind="network" onRetry={retryLoad} style={styles.flex} />
      ) : rows.length === 0 ? (
        // Rendered outside the list: an inverted list would draw its empty view upside down.
        emptyView
      ) : (
        <FlatList
          ref={listRef}
          inverted
          data={rows}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          onEndReached={() => { void loadOlder() }}
          onEndReachedThreshold={0.3}
          ListFooterComponent={
            loadingOlder ? <ActivityIndicator color={colors.y} style={styles.olderSpinner} /> : null
          }
          onScroll={(e) => {
            scrollYRef.current = e.nativeEvent.contentOffset.y
          }}
          scrollEventThrottle={16}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        />
      )}

      <View
        style={[
          styles.inputBarWrap,
          {
            // On iOS the keyboard covers the home-indicator inset, so it drops
            // while open; DashboardLayout's KeyboardAvoidingView lifts the bar.
            // Android lifts it via adjustPan and keeps the padding unchanged.
            paddingBottom: keyboardOpen ? spacing.sm : Math.max(insets.bottom, spacing.sm),
          },
        ]}
      >
        {locked ? (
          // Locked lead: no composer until the seller unlocks the chat.
          <View style={styles.lockBanner}>
            <Text style={[styles.lockTitle, dirStyle]}>🔥 {t.leads.bannerTitle}</Text>
            <Text style={[styles.lockSub, dirStyle]}>
              {(lead?.freeLeft ?? 0) > 0
                ? t.leads.bannerFree.replace('{n}', String(lead?.freeLeft ?? 0))
                : t.leads.bannerCredits.replace('{n}', String(lead?.creditsLeft ?? 0))}
            </Text>
            <Pressable
              onPress={() => { void onUnlock() }}
              disabled={unlocking}
              accessibilityRole="button"
              style={({ pressed }) => [styles.unlockBtn, (pressed || unlocking) && styles.pressedDim]}
            >
              {unlocking ? <ActivityIndicator color={colors.dk} size="small" /> : null}
              <Text style={styles.unlockBtnText}>{unlocking ? t.leads.unlocking : t.leads.unlock}</Text>
            </Pressable>
            <Pressable onPress={openBuyLeads} accessibilityRole="link" hitSlop={8}>
              <Text style={styles.buyPackLink}>{t.leads.buyPack}</Text>
            </Pressable>
            {showPro ? (
              <Pressable onPress={() => router.push('/dashboard/pro')} accessibilityRole="link" hitSlop={8}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <ProBolt size={13} color="#B4380B" />
                  <Text style={[styles.buyPackLink, styles.proLink]}>{t.leads.orPro}</Text>
                </View>
              </Pressable>
            ) : null}
          </View>
        ) : broFormOpen ? (
          <Text style={styles.broFormHint}>{t.bro.formComposerHint}</Text>
        ) : tray.open ? (
          <ImageTray tray={tray} onSend={sendImages} />
        ) : (
          <>
            {showUrgent ? (
              <Pressable
                onPress={() => { void onUrgent() }}
                disabled={urgentBusy}
                accessibilityRole="button"
                style={({ pressed }) => [styles.unlockBtn, styles.urgentBtn, (pressed || urgentBusy) && styles.pressedDim]}
              >
                {urgentBusy ? <ActivityIndicator color={colors.dk} size="small" /> : null}
                <Text style={[styles.unlockBtnText, styles.urgentBtnText]}>{urgentBusy ? t.chat.urgentSending : t.chat.urgentButton}</Text>
              </Pressable>
            ) : null}
            {urgentNotice ? <Text style={styles.broFormHint}>{urgentNotice}</Text> : null}
            {showChips ? <QuickReplies items={quickReplies} onPick={sendText} /> : null}
            <Composer
              ref={composerRef}
              value={text}
              onChangeText={onChangeText}
              onSend={handleSend}
              onBlur={stopTyping}
              onAttach={tray.openPicker}
              onVoice={sendVoice}
              onVoiceActive={onVoiceActive}
            />
          </>
        )}
      </View>
    </DashboardLayout>
  )
}

const makeStyles = (colors: ThemeColors, dark = false) =>
  StyleSheet.create({
  flex: { flex: 1 },
  leadNotice: {
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: dark ? 'rgba(34,197,94,0.15)' : '#ECFDF3',
  },
  leadNoticeError: { backgroundColor: dark ? 'rgba(239,68,68,0.15)' : '#FEF2F2' },
  leadNoticeText: { fontFamily: fonts.semiBold, fontSize: 13, color: dark ? '#86EFAC' : '#166534' },
  leadNoticeTextError: { color: colors.red },
  lockBanner: {
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  lockTitle: { fontFamily: fonts.bold, fontSize: 14, color: colors.text, textAlign: 'center' },
  lockSub: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted, textAlign: 'center' },
  unlockBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    alignSelf: 'stretch',
    marginTop: 4,
    paddingVertical: 12,
    borderRadius: radius.md,
    backgroundColor: colors.y,
  },
  unlockBtnText: { fontFamily: fonts.bold, fontSize: 15, color: colors.dk },
  pressedDim: { opacity: 0.7 },
  urgentBtn: { marginHorizontal: spacing.md, marginBottom: spacing.xs, paddingVertical: 10 },
  urgentBtnText: { fontSize: 14 },
  proLink: { color: '#B4380B', paddingTop: 0 },
  buyPackLink: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.yd, textDecorationLine: 'underline', paddingVertical: 4 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    backgroundColor: colors.card,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  headerAvatarWrap: {
    width: 44,
    height: 44,
    position: 'relative',
  },
  headerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  headerAvatarStore: {
    backgroundColor: colors.yellowBg,
    borderWidth: 2,
    borderColor: colors.y,
  },
  headerAvatarUser: {
    backgroundColor: colors.placeholder,
    borderWidth: 2,
    borderColor: colors.border,
  },
  headerAvatarImg: { width: '100%', height: '100%', resizeMode: 'cover' },
  headerAvatarInitial: {
    fontFamily: fonts.black,
    fontSize: 18,
    lineHeight: 22,
    color: colors.heading,
  },
  headerTypeBadge: {
    position: 'absolute',
    bottom: -2,
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.card,
  },
  headerTypeBadgeStore: {
    backgroundColor: colors.y,
  },
  headerTypeBadgeUser: {
    backgroundColor: colors.fab,
  },
  headerText: {
    flexShrink: 1,
    minWidth: 0,
  },
  headerName: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.heading,
  },
  headerBadgeWrap: {
    marginTop: 2,
    alignItems: 'flex-start',
  },
  headerRole: {
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.muted,
    marginTop: 1,
  },

  productBarWrap: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    backgroundColor: colors.card,
  },
  productBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    backgroundColor: colors.yellowBg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.y,
    ...(dark ? null : shadow.ss),
  },
  productBarPressed: {
    opacity: 0.85,
  },
  productImg: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    resizeMode: 'cover',
    borderWidth: 1,
    borderColor: colors.y,
  },
  productImgFallback: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.y,
    alignItems: 'center',
    justifyContent: 'center',
  },
  productMeta: { flex: 1, minWidth: 0 },
  productLabel: {
    fontFamily: fonts.semiBold,
    fontSize: 10,
    color: colors.yd,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  productTitle: {
    fontFamily: fonts.bold,
    fontSize: 13,
    color: colors.heading,
    marginTop: 2,
  },
  viewBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.y,
    alignItems: 'center',
    justifyContent: 'center',
  },

  list: {
    padding: spacing.md,
    gap: spacing.xs,
    flexGrow: 1,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
    paddingHorizontal: spacing.lg,
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.yellowBg,
    borderWidth: 1.5,
    borderColor: colors.y,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  emptyTitle: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.heading,
    textAlign: 'center',
    marginBottom: 6,
  },
  emptyText: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.muted,
    textAlign: 'center',
    lineHeight: 18,
  },

  dateSepWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginVertical: spacing.md,
  },
  dateSepLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
  dateSepText: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
    color: colors.muted,
  },

  headerRoleLive: {
    fontFamily: fonts.semiBold,
    color: colors.green,
  },
  olderSpinner: {
    marginVertical: spacing.md,
  },

  inputBarWrap: {
    backgroundColor: colors.card,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    ...(dark ? null : shadow.sm),
  },
  broFormHint: {
    fontFamily: fonts.semiBold,
    fontSize: 13,
    color: colors.muted,
    textAlign: 'center',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
  },
})
