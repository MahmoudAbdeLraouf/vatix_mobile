import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Animated, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useAuth } from '@/contexts/auth'
import { useLocale } from '@/contexts/locale'
import { useTheme } from '@/contexts/theme'
import { BroAvatar } from '@/components/bro/BroAvatar'
import { useBroEnabled } from '@/components/bro/BroEntryCard'
import { Button } from '@/components/ui/Button'
import { darkColors, fonts, lightColors, radius, shadow, spacing, type ThemeColors } from '@/constants/theme'
import {
  SELLER_COMPLAINT_CATEGORIES,
  askGeeko,
  askPrice,
  createTicket,
  getFollowup,
  getSupportUnreadCount,
  requestDraft,
  sellerLookup,
  trackAssistantEvent,
  useAssistantStatus,
  type ChatTurn,
  type PriceAnswer,
  type RequestDraftInput,
  type RequestDraftResult,
  type SellerLookup,
  type TicketKind,
} from '@/lib/assistant'
import { createBroRequest } from '@/lib/bro'
import { modelPriceHref } from '@/lib/api'
import { fmtKRange } from '@/components/model-price/format'
import { NewPriceLine } from '@/components/model-price/PriceRangeBar'

type Step = 'menu' | 'category' | 'seller' | 'text' | 'aiAnswer' | 'followup' | 'confirm' | 'done' | 'search' | 'price'
type IconName = React.ComponentProps<typeof Ionicons>['name']

interface GeekoHubProps {
  /** Deep link straight into a choice, e.g. /geeko?kind=complaint&productId=12 */
  initialKind?: TicketKind
  productId?: number
  from?: string
  /** Which button/link opened the hub (home_header, requests_card, …). */
  entry?: string
  /** The support chat grew — the screen scrolls to the newest message. */
  onChatGrow?: () => void
}

/** Three bouncing dots while Geeko is answering. */
function TypingDots({ color, label }: { color: string; label: string }) {
  const dots = useRef([0, 1, 2].map(() => new Animated.Value(0.3))).current
  useEffect(() => {
    const loops = dots.map((v, i) => Animated.loop(Animated.sequence([
      Animated.delay(i * 150),
      Animated.timing(v, { toValue: 1, duration: 300, useNativeDriver: true }),
      Animated.timing(v, { toValue: 0.3, duration: 300, useNativeDriver: true }),
      Animated.delay((2 - i) * 150 + 200),
    ])))
    loops.forEach(l => l.start())
    return () => loops.forEach(l => l.stop())
  }, [dots])
  return (
    <View accessibilityLabel={label} accessibilityLiveRegion="polite" style={{ flexDirection: 'row', gap: 4, paddingVertical: 6 }}>
      {dots.map((v, i) => (
        <Animated.View
          key={i}
          style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: color, opacity: v,
            transform: [{ translateY: v.interpolate({ inputRange: [0.3, 1], outputRange: [0, -3] }) }] }}
        />
      ))}
    </View>
  )
}

const fill = (s: string, vars: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''))

const ICONS: Record<TicketKind | 'search' | 'price', IconName> = {
  search: 'search',
  price: 'pricetag-outline',
  support: 'help-buoy-outline',
  complaint: 'alert-circle-outline',
  suggestion: 'bulb-outline',
}

export function GeekoHub({ initialKind, productId, from, entry, onChatGrow }: GeekoHubProps) {
  const { t, locale } = useLocale()
  const a = t.assistant
  const styles = useStyles()
  const { colors } = useThemeColors()
  const status = useAssistantStatus()
  const broEnabled = useBroEnabled()
  const { isAuthenticated: loggedIn, loading } = useAuth()
  const ready = !loading
  const dir = { writingDirection: locale === 'ar' ? 'rtl' : 'ltr', textAlign: 'auto' } as const

  const [step, setStep] = useState<Step>('menu')
  const [kind, setKind] = useState<TicketKind | null>(null)
  const [category, setCategory] = useState('')
  const [text, setText] = useState('')
  const [question, setQuestion] = useState<string | null>(null)
  const [chips, setChips] = useState<string[]>([])
  const [answer, setAnswer] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [ticketId, setTicketId] = useState<number | null>(null)
  const [newReplies, setNewReplies] = useState(0)
  // Support chat with Geeko: every turn after the first question; empty = Geeko hasn't answered.
  const [chat, setChat] = useState<ChatTurn[]>([])
  const [reply, setReply] = useState('')
  // Ask-sellers chat: null = not started; reqDone = created request.
  const [req, setReq] = useState<RequestDraftResult | null>(null)
  const [reqAnswer, setReqAnswer] = useState('')
  const [reqDone, setReqDone] = useState<{ id: number; count: number } | null>(null)
  // Seller complaints opened outside a product page: the pasted link and the seller it resolved to.
  const [sellerLink, setSellerLink] = useState('')
  const [seller, setSeller] = useState<SellerLookup | null>(null)
  // Price question: the typed device and Geeko's answer from the price guide.
  const [priceText, setPriceText] = useState('')
  const [priceRes, setPriceRes] = useState<PriceAnswer | null>(null)

  const enabledFor = (k: TicketKind) =>
    !!status && (k === 'complaint' ? status.complaints : k === 'support' ? status.support : status.suggestions)

  useEffect(() => {
    if (step === 'aiAnswer') onChatGrow?.()
  }, [chat, busy, step, onChatGrow])

  const opened = useRef(false)
  useEffect(() => {
    if (opened.current || !status?.enabled) return
    opened.current = true
    trackAssistantEvent({ event: 'open', entry, contextPath: from })
  }, [status, entry, from])

  useEffect(() => {
    if (initialKind && status && enabledFor(initialKind) && step === 'menu') choose(initialKind)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialKind, status])

  useEffect(() => {
    if (ready && loggedIn && step === 'menu') getSupportUnreadCount().then(setNewReplies)
  }, [ready, loggedIn, step])

  if (!status) {
    return (
      <View style={styles.card}>
        <ActivityIndicator color={colors.muted} />
      </View>
    )
  }
  if (!status.enabled) {
    return (
      <View style={styles.card}>
        <Text style={[styles.muted, dir]}>{a.off}</Text>
      </View>
    )
  }

  function reset() {
    setStep('menu'); setKind(null); setCategory(''); setText(''); setQuestion(null)
    setChips([]); setAnswer(''); setError(''); setTicketId(null)
    setChat([]); setReply('')
    setReq(null); setReqAnswer(''); setReqDone(null)
    setSellerLink(''); setSeller(null)
    setPriceText(''); setPriceRes(null)
  }

  /** Seller complaints need to know who the seller is — from the product page, else a pasted link. */
  const needsSeller = (c: string) => kind === 'complaint' && !productId && SELLER_COMPLAINT_CATEGORIES.includes(c)

  async function findSeller() {
    const link = sellerLink.trim()
    if (link.length < 3) { setError(a.sellerLinkMin); return }
    setError(''); setBusy(true); setSeller(null)
    try {
      setSeller(await sellerLookup(link))
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : a.errorGeneric)
    } finally {
      setBusy(false)
    }
  }

  function choose(k: TicketKind) {
    trackAssistantEvent({ event: 'choose', kind: k, entry, contextPath: from })
    reset(); setKind(k); setStep('category')
  }

  async function afterText() {
    if (text.trim().length < 5) { setError(a.textMin); return }
    setError(''); setBusy(true)
    // Support: Geeko answers from the account first; the team is an optional next step.
    // The chat opens right away with the user's message and Geeko typing.
    if (kind === 'support') {
      const first: ChatTurn = { role: 'user', text: text.trim() }
      setChat([first]); setStep('aiAnswer')
      const res = await askGeeko(category, text.trim(), entry, from)
      if (res?.answer) {
        setChat([first, { role: 'assistant', text: res.answer }])
        trackAssistantEvent({ event: 'answered', kind: 'support', entry, contextPath: from })
        setBusy(false)
        return
      }
      setChat([])
    }
    const f = await getFollowup(kind!, category, text.trim())
    setBusy(false)
    if (f.question) { setQuestion(f.question); setChips(f.chips); setStep('followup') }
    else { setQuestion(null); setStep('confirm') }
  }

  async function sendReply() {
    const msg = reply.trim()
    if (!msg || busy) return
    const history = chat
    const mine: ChatTurn = { role: 'user', text: msg }
    setError(''); setBusy(true); setReply('')
    setChat([...history, mine])
    const res = await askGeeko(category, msg, entry, from, history)
    setBusy(false)
    if (!res?.answer) { setChat(history); setReply(msg); setError(a.aiFail); return }
    setChat([...history, mine, { role: 'assistant', text: res.answer }])
  }

  /** The chat so far, for the team when the user escalates. */
  const transcript = chat.map(t => `${t.role === 'user' ? a.aiYou : a.aiBot}: ${t.text}`).join('\n\n').slice(-3000)

  async function submit() {
    setBusy(true); setError('')
    try {
      const res = await createTicket({
        kind: kind!, category, text: text.trim(),
        ...(question && answer.trim() ? { followupQuestion: question, followupAnswer: answer.trim() } : {}),
        ...(from ? { contextPath: from.slice(0, 255) } : {}),
        ...(productId ? { productId } : {}),
        ...(!productId && seller && needsSeller(category) ? { sellerLink: sellerLink.trim().slice(0, 300) } : {}),
        ...(entry ? { entry } : {}),
        ...(chat.length ? { aiAnswer: transcript } : {}),
      })
      setTicketId(res.id); setStep('done')
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : a.errorGeneric)
    } finally {
      setBusy(false)
    }
  }

  function openSearch() {
    trackAssistantEvent({ event: 'choose', kind: 'search', entry, contextPath: from })
    reset(); setStep('search'); startRequest()
  }

  function openPrice() {
    trackAssistantEvent({ event: 'choose', kind: 'price', entry, contextPath: from })
    reset(); setStep('price')
  }

  /** Ask the price guide; a candidate chip passes its modelId (and name when the box is empty). */
  async function askPriceFor(modelId?: number, name?: string) {
    let q = priceText.trim()
    if (q.length < 2 && name) q = name
    if (q.length < 2) return
    setError(''); setBusy(true)
    const r = await askPrice({
      text: q.slice(0, 200), ...(modelId ? { modelId } : {}), locale, ...(entry ? { entry } : {}),
    })
    setBusy(false)
    if (!r) { setError(a.errorGeneric); return }
    setPriceRes(r)
    trackAssistantEvent({ event: 'answered', kind: 'price', entry, contextPath: from })
  }

  async function draftTurn(input: Omit<RequestDraftInput, 'locale'>) {
    setError(''); setBusy(true)
    try {
      const r = await requestDraft({ ...input, locale })
      setReq(r); setReqAnswer('')
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : a.errorGeneric)
    } finally {
      setBusy(false)
    }
  }

  /** "I'm looking for a device": straight into the ask-sellers chat — Geeko asks only for what's missing. */
  function startRequest() {
    if (loggedIn) draftTurn({ draft: {} })
  }

  function answerReq(value?: string) {
    if (!req?.field || busy) return
    const t = reqAnswer.trim()
    if (!value && !t) return
    draftTurn({ draft: req.draft, field: req.field, asked: req.asked, ...(value ? { value } : { text: t.slice(0, 300) }) })
  }

  async function sendRequest() {
    const d = req?.draft
    if (!d?.modelText || !d.categoryId || !d.locationId) return
    setError(''); setBusy(true)
    try {
      const res = await createBroRequest({
        modelText: d.modelText, categoryId: d.categoryId, locationId: d.locationId,
        ...(d.brandId ? { brandId: d.brandId } : {}),
        ...(d.storage ? { storage: d.storage } : {}),
        ...(d.budgetMin != null ? { budgetMin: d.budgetMin } : {}),
        ...(d.budgetMax != null ? { budgetMax: d.budgetMax } : {}),
        source: 'assistant',
      })
      setReqDone({ id: res.request.id, count: res.candidateCount })
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : a.errorGeneric)
    } finally {
      setBusy(false)
    }
  }

  const money = (n: number) => `${n.toLocaleString()} ${locale === 'ar' ? 'جنيه' : 'EGP'}`
  const budgetLine = (d: RequestDraftResult['draft']) =>
    d.budgetMin != null && d.budgetMax != null ? `${money(d.budgetMin)} – ${money(d.budgetMax)}`
      : d.budgetMax != null ? `≤ ${money(d.budgetMax)}`
      : d.budgetMin != null ? `≥ ${money(d.budgetMin)}` : a.reqAny

  function goLogin() {
    const qs = new URLSearchParams({
      ...(kind ? { kind } : {}), ...(entry ? { entry } : {}),
      ...(from ? { from } : {}), ...(productId ? { productId: String(productId) } : {}),
    }).toString()
    router.push({ pathname: '/(auth)/login', params: { redirect: `/geeko${qs ? `?${qs}` : ''}` } })
  }

  const hours = status.supportHours
  const hoursLine = fill(a.supportHours, { from: `${hours.from}:00`, to: `${hours.to}:00` })
  const needsLogin = kind !== null && kind !== 'suggestion' && ready && !loggedIn
  const catLabel = (c: string) => a.cat[c] ?? c

  const choices: { k: TicketKind | 'search' | 'price'; title: string; body: string; on: boolean }[] = [
    { k: 'search', title: a.searchTitle, body: a.searchBody, on: status.search && broEnabled },
    { k: 'price', title: a.priceTitle, body: a.priceBody, on: status.price },
    { k: 'support', title: a.supportTitle, body: a.supportBody, on: status.support },
    { k: 'complaint', title: a.complaintTitle, body: a.complaintBody, on: status.complaints },
    { k: 'suggestion', title: a.suggestionTitle, body: a.suggestionBody, on: status.suggestions },
  ]

  return (
    <View style={styles.wrap}>
      <View style={styles.hero}>
        <BroAvatar size={52} />
        <View style={styles.heroText}>
          <Text style={[styles.heroTitle, dir]}>{a.pageTitle}</Text>
          <Text style={[styles.heroHint, dir]}>{a.hello}</Text>
        </View>
      </View>

      {step === 'menu' && (
        <>
          {choices.filter(c => c.on).map(c => (
            <Pressable
              key={c.k}
              onPress={() => (c.k === 'search' ? openSearch() : c.k === 'price' ? openPrice() : choose(c.k))}
              style={({ pressed }) => [styles.choice, pressed && styles.pressed]}
            >
              <View style={styles.choiceIcon}>
                <Ionicons name={ICONS[c.k]} size={22} color={colors.heading} />
              </View>
              <View style={styles.choiceText}>
                <Text style={[styles.choiceTitle, dir]}>{c.title}</Text>
                <Text style={[styles.choiceBody, dir]}>{c.body}</Text>
              </View>
            </Pressable>
          ))}

          {broEnabled && (
            <Pressable onPress={() => router.push('/(tabs)/requests')} hitSlop={8}>
              <Text style={[styles.link, dir]}>{a.requestsLink}</Text>
            </Pressable>
          )}

          {loggedIn && (
            <Pressable
              onPress={() => router.push('/geeko/messages' as never)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.card, styles.mine, pressed && { opacity: 0.85 }]}
            >
              <Ionicons name="chatbubbles-outline" size={22} color={colors.heading} />
              <View style={styles.mineText}>
                <Text style={[styles.h2, dir]}>{a.msgLink}</Text>
                <Text style={[styles.muted, dir]}>{newReplies > 0 ? fill(a.msgNewCount, { n: newReplies }) : a.helpRowSub}</Text>
              </View>
              {newReplies > 0 && <Text style={styles.badge}>{newReplies}</Text>}
              <Ionicons name={locale === 'ar' ? 'chevron-back' : 'chevron-forward'} size={18} color={colors.muted} />
            </Pressable>
          )}
        </>
      )}

      {step !== 'menu' && step !== 'search' && kind && (
        <View style={styles.card}>
          <Text style={[styles.kind, dir]}>{a.kind[kind]}</Text>

          {needsLogin ? (
            <>
              <Text style={[styles.body, dir]}>{a.loginNeeded}</Text>
              <Button label={a.loginBtn} onPress={goLogin} />
              <Button label={a.back} variant="ghost" onPress={reset} />
            </>
          ) : (
            <>
              {kind === 'support' && step === 'confirm' && (
                <Text style={[styles.hours, dir]}>
                  {hoursLine}{!hours.open ? ` — ${a.supportClosed}` : ''}
                </Text>
              )}

              {step === 'category' && (
                <>
                  <Text style={[styles.q, dir]}>{a.pickCategory}</Text>
                  <View style={styles.chips}>
                    {status.categories[kind].map(c => (
                      <Pressable
                        key={c}
                        onPress={() => { setCategory(c); setError(''); setStep(needsSeller(c) ? 'seller' : 'text') }}
                        style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
                      >
                        <Text style={styles.chipText}>{catLabel(c)}</Text>
                      </Pressable>
                    ))}
                  </View>
                  <Button label={a.back} variant="ghost" onPress={reset} />
                </>
              )}

              {step === 'seller' && (
                <>
                  <View style={styles.bot}>
                    <BroAvatar size={28} />
                    <Text style={[styles.bubble, dir]}>{a.sellerAsk}</Text>
                  </View>
                  {seller ? (
                    <>
                      <Text style={[styles.q, dir]}>{a.sellerConfirm}</Text>
                      <View style={styles.summary}>
                        <Text style={[styles.body, dir]}><Text style={styles.bold}>{a.sellerName}:</Text> {seller.sellerName}</Text>
                        {seller.productTitle ? (
                          <Text style={[styles.body, dir]}><Text style={styles.bold}>{a.sellerProduct}:</Text> {seller.productTitle}</Text>
                        ) : null}
                      </View>
                      <Button label={a.sellerYes} onPress={() => setStep('text')} />
                      <Button label={a.sellerChange} variant="ghost" onPress={() => { setSeller(null); setSellerLink('') }} />
                    </>
                  ) : (
                    <>
                      <TextInput
                        style={[styles.input, { textAlign: 'left', writingDirection: 'ltr' }]}
                        maxLength={300}
                        placeholder={a.sellerLinkPh}
                        placeholderTextColor={colors.subtle}
                        value={sellerLink}
                        onChangeText={setSellerLink}
                        onSubmitEditing={findSeller}
                        keyboardType="url"
                        autoCapitalize="none"
                        autoCorrect={false}
                        autoFocus
                      />
                      <Text style={[styles.note, dir]}>{a.sellerHint}</Text>
                      <Button label={busy ? a.thinking : a.next} loading={busy} disabled={!sellerLink.trim()} onPress={findSeller} />
                      <Button label={a.back} variant="ghost" disabled={busy} onPress={() => { setError(''); setStep('category') }} />
                    </>
                  )}
                </>
              )}

              {step === 'text' && (
                <>
                  <View style={styles.row}>
                    <Text style={[styles.q, dir]}>{a.writeText}</Text>
                    <Text style={styles.tag}>{catLabel(category)}</Text>
                  </View>
                  <TextInput
                    style={[styles.input, styles.textarea, dir]}
                    multiline
                    maxLength={2000}
                    placeholder={a.textPh}
                    placeholderTextColor={colors.subtle}
                    value={text}
                    onChangeText={setText}
                    autoFocus
                    textAlignVertical="top"
                  />
                  <Button label={busy ? a.thinking : a.next} loading={busy} onPress={afterText} />
                  <Button label={a.back} variant="ghost" onPress={() => setStep(needsSeller(category) ? 'seller' : 'category')} />
                </>
              )}

              {step === 'aiAnswer' && (
                <>
                  <View style={styles.thread}>
                    {chat.map((t, i) => t.role === 'assistant' ? (
                      <View key={i} style={styles.bot}>
                        <BroAvatar size={28} />
                        <Text selectable style={[styles.bubble, styles.ai, dir]}>{t.text}</Text>
                      </View>
                    ) : (
                      <Text key={i} selectable style={[styles.bubble, styles.me, dir]}>{t.text}</Text>
                    ))}
                    {busy && (
                      <View style={styles.bot}>
                        <BroAvatar size={28} />
                        <View style={[styles.bubble, styles.ai]}>
                          <TypingDots color={colors.muted} label={a.thinking} />
                        </View>
                      </View>
                    )}
                  </View>
                  <Text style={[styles.note, dir]}>{a.aiNote}</Text>
                  <View style={styles.composer}>
                    <TextInput
                      style={[styles.composerInput, dir]}
                      multiline
                      maxLength={2000}
                      placeholder={a.aiReplyPh}
                      placeholderTextColor={colors.subtle}
                      value={reply}
                      onChangeText={setReply}
                    />
                    <Pressable
                      onPress={sendReply}
                      disabled={busy || !reply.trim()}
                      accessibilityRole="button"
                      accessibilityLabel={a.aiReply}
                      hitSlop={6}
                      style={({ pressed }) => [styles.send, (busy || !reply.trim()) && styles.sendOff, pressed && { opacity: 0.8 }]}
                    >
                      <Ionicons name="send" size={17} color={colors.dk} style={{ transform: [{ scaleX: locale === 'ar' ? -1 : 1 }] }} />
                    </Pressable>
                  </View>
                  {!!error && <Text style={[styles.error, dir]}>{error}</Text>}
                  <View style={styles.chatFoot}>
                    <Pressable
                      disabled={busy}
                      onPress={() => { trackAssistantEvent({ event: 'resolved', kind: 'support', entry, contextPath: from }); reset() }}
                      style={[styles.pill, styles.pillOk, busy && styles.sendOff]}
                    >
                      <Text style={[styles.pillText, { color: colors.green }]}>{a.aiResolved}</Text>
                    </Pressable>
                    <Pressable disabled={busy} onPress={() => setStep('confirm')} style={[styles.pill, busy && styles.sendOff]}>
                      <Text style={styles.pillText}>{a.aiEscalate}</Text>
                    </Pressable>
                  </View>
                </>
              )}

              {step === 'followup' && question && (
                <>
                  <View style={styles.bot}>
                    <BroAvatar size={28} />
                    <Text style={[styles.bubble, dir]}>{question}</Text>
                  </View>
                  {chips.length > 0 && (
                    <View style={styles.chips}>
                      {chips.map(c => (
                        <Pressable
                          key={c}
                          onPress={() => setAnswer(c)}
                          style={({ pressed }) => [styles.chip, answer === c && styles.chipOn, pressed && styles.pressed]}
                        >
                          <Text style={[styles.chipText, answer === c && styles.chipTextOn]}>{c}</Text>
                        </Pressable>
                      ))}
                    </View>
                  )}
                  <TextInput
                    style={[styles.input, dir]}
                    maxLength={500}
                    placeholder={a.answerPh}
                    placeholderTextColor={colors.subtle}
                    value={answer}
                    onChangeText={setAnswer}
                  />
                  <Button label={a.next} onPress={() => setStep('confirm')} />
                  <Button label={a.skip} variant="ghost" onPress={() => { setAnswer(''); setStep('confirm') }} />
                </>
              )}

              {step === 'confirm' && (
                <>
                  <Text style={[styles.q, dir]}>{chat.length ? a.escalateTitle : a.confirmTitle}</Text>
                  <View style={styles.summary}>
                    <View style={styles.row}><Text style={styles.tag}>{catLabel(category)}</Text></View>
                    <Text style={[styles.body, dir]}>{text.trim()}</Text>
                    {seller && needsSeller(category) ? (
                      <Text style={[styles.muted, dir]}>
                        {a.sellerName}: <Text style={styles.bold}>{seller.sellerName}</Text>{seller.productTitle ? ` — ${seller.productTitle}` : ''}
                      </Text>
                    ) : null}
                    {question && answer.trim() ? (
                      <Text style={[styles.muted, dir]}>
                        {question} — <Text style={styles.bold}>{answer.trim()}</Text>
                      </Text>
                    ) : null}
                  </View>
                  <Button label={busy ? a.sending : a.send} loading={busy} onPress={submit} />
                  <Button label={a.edit} variant="ghost" disabled={busy} onPress={() => setStep('text')} />
                </>
              )}

              {step === 'done' && (
                <>
                  <Text style={[styles.h2, dir]}>{a.doneTitle}</Text>
                  <Text style={[styles.body, dir]}>
                    {kind === 'suggestion' ? a.doneSuggestion : fill(a.doneTicket, { id: ticketId ?? '' })}
                  </Text>
                  <Button label={a.doneAgain} onPress={reset} />
                </>
              )}

              {error && step !== 'aiAnswer' ? <Text style={[styles.error, dir]}>{error}</Text> : null}
            </>
          )}
        </View>
      )}

      {step === 'search' && (
        <View style={styles.card}>
          <Text style={[styles.kind, dir]}>{a.reqTitle}</Text>
          {!loggedIn ? (
            <>
              <Text style={[styles.body, dir]}>{a.reqLogin}</Text>
              <Button label={a.loginBtn} onPress={goLogin} />
              <Button label={a.back} variant="ghost" onPress={reset} />
            </>
          ) : reqDone ? (
            <>
              <Text style={[styles.h2, dir]}>{a.reqDoneTitle}</Text>
              <Text style={[styles.body, dir]}>{fill(a.reqDone, { n: reqDone.count })}</Text>
              <Button label={a.reqView} onPress={() => router.push(`/bro/requests/${reqDone.id}?upsell=1` as never)} />
              <Button label={a.doneAgain} variant="ghost" onPress={reset} />
            </>
          ) : !req ? (
            busy ? <Text style={[styles.muted, dir]}>{a.reqStart}</Text> : (
              <Button label={a.back} variant="ghost" onPress={reset} />
            )
          ) : req.ready ? (
            <>
              <Text style={[styles.q, dir]}>{a.reqConfirmTitle}</Text>
              <View style={styles.summary}>
                <Text style={[styles.body, dir]}>
                  <Text style={styles.bold}>{a.reqDevice}: </Text>
                  {req.draft.modelText}
                  {req.labels.brand && !req.draft.modelText?.toLowerCase().includes(req.labels.brand.toLowerCase()) ? ` (${req.labels.brand})` : ''}
                </Text>
                <Text style={[styles.body, dir]}><Text style={styles.bold}>{a.reqCategory}: </Text>{req.labels.category ?? a.reqAny}</Text>
                {req.draft.storage ? (
                  <Text style={[styles.body, dir]}><Text style={styles.bold}>{a.reqStorage}: </Text>{req.draft.storage}</Text>
                ) : null}
                <Text style={[styles.body, dir]}><Text style={styles.bold}>{a.reqArea}: </Text>{req.labels.location ?? a.reqAny}</Text>
                <Text style={[styles.body, dir]}><Text style={styles.bold}>{a.reqBudget}: </Text>{budgetLine(req.draft)}</Text>
              </View>
              <Button label={busy ? a.sending : a.reqSend} loading={busy} onPress={sendRequest} />
              <Button label={a.back} variant="ghost" disabled={busy} onPress={reset} />
            </>
          ) : (
            <>
              <View style={styles.bot}>
                <BroAvatar size={28} />
                <Text style={[styles.bubble, dir]}>{req.question}</Text>
              </View>
              {req.chips.length > 0 && (
                <View style={styles.chips}>
                  {req.chips.map(c => (
                    <Pressable
                      key={c.value}
                      disabled={busy}
                      onPress={() => answerReq(c.value)}
                      style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
                    >
                      <Text style={styles.chipText}>{c.label}</Text>
                    </Pressable>
                  ))}
                </View>
              )}
              <TextInput
                style={[styles.input, dir]}
                maxLength={300}
                placeholder={a.reqAnswerPh}
                placeholderTextColor={colors.subtle}
                value={reqAnswer}
                onChangeText={setReqAnswer}
                onSubmitEditing={() => answerReq()}
                returnKeyType="send"
              />
              <Button label={busy ? a.thinking : a.next} loading={busy} disabled={!reqAnswer.trim()} onPress={() => answerReq()} />
              <Button label={a.back} variant="ghost" disabled={busy} onPress={reset} />
            </>
          )}
          {error ? <Text style={[styles.error, dir]}>{error}</Text> : null}
        </View>
      )}

      {step === 'price' && (
        <View style={styles.card}>
          <Text style={[styles.kind, dir]}>{a.priceTitle}</Text>
          <View style={styles.bot}>
            <BroAvatar size={28} />
            <Text style={[styles.bubble, dir]}>{priceRes?.answer ?? a.priceBody}</Text>
          </View>
          {priceRes?.price ? (() => {
            const p = priceRes.price
            const v = priceRes.storage ? p.variants.find(x => x.storage === priceRes.storage) : undefined
            const range = v ?? p.used
            const cur = locale === 'ar' ? 'ج' : 'EGP'
            return (
              <View style={styles.summary}>
                <Text style={[styles.muted, dir]}>{a.priceLabel}</Text>
                <Text style={[styles.body, styles.bold, dir]}>{p.name}{v ? ` · ${v.storage}` : ''}</Text>
                {range ? (
                  <>
                    <Text style={[styles.body, dir]}>
                      <Text style={styles.bold}>{a.priceUsed}: </Text>{fmtKRange(range)} {cur}
                    </Text>
                    <Text style={[styles.body, dir]}>
                      <Text style={styles.bold}>{a.priceAvg}: </Text>{money(range.avg)}
                    </Text>
                  </>
                ) : null}
                <NewPriceLine newPrice={p.newPrice} ar={locale === 'ar'} />
                <Pressable onPress={() => router.push(modelPriceHref({ modelId: p.modelId }) as never)}>
                  <Text style={[styles.link, dir]}>{a.priceGuideLink}</Text>
                </Pressable>
              </View>
            )
          })() : null}
          {priceRes && priceRes.candidates.length > 0 && (
            <>
              <Text style={[styles.muted, dir]}>{a.priceCandidates}</Text>
              <View style={styles.chips}>
                {priceRes.candidates.map(c => (
                  <Pressable
                    key={c.modelId}
                    disabled={busy}
                    onPress={() => { setPriceText(c.name); askPriceFor(c.modelId, c.name) }}
                    style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
                  >
                    <Text style={styles.chipText}>{c.name}</Text>
                  </Pressable>
                ))}
              </View>
            </>
          )}
          <TextInput
            style={[styles.input, dir]}
            maxLength={200}
            placeholder={a.pricePh}
            placeholderTextColor={colors.subtle}
            value={priceText}
            onChangeText={setPriceText}
            onSubmitEditing={() => askPriceFor()}
            returnKeyType="send"
          />
          <Button
            label={busy ? a.thinking : priceRes ? a.priceAgain : a.priceAsk}
            loading={busy}
            disabled={priceText.trim().length < 2}
            onPress={() => askPriceFor()}
          />
          <Button label={a.back} variant="ghost" disabled={busy} onPress={reset} />
          {error ? <Text style={[styles.error, dir]}>{error}</Text> : null}
        </View>
      )}
    </View>
  )
}


const makeStyles = (colors: ThemeColors, dark: boolean) =>
  StyleSheet.create({
    wrap: { gap: spacing.md },
    hero: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      backgroundColor: colors.hero,
      borderRadius: radius.xl,
      padding: spacing.md,
      ...(dark ? { borderWidth: 1, borderColor: colors.border } : shadow.ss),
    },
    heroText: { flex: 1, gap: 2 },
    heroTitle: { fontFamily: fonts.extraBold, fontSize: 16, lineHeight: 26, color: lightColors.card },
    heroHint: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 21, color: '#DEE2E8' },
    card: {
      backgroundColor: colors.card,
      borderRadius: radius.xl,
      padding: spacing.md,
      gap: spacing.md,
      ...(dark ? { borderWidth: 1, borderColor: colors.border } : shadow.ss),
    },
    choice: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: spacing.md,
      backgroundColor: colors.card,
      borderRadius: radius.xl,
      padding: spacing.md,
      ...(dark ? { borderWidth: 1, borderColor: colors.border } : shadow.ss),
    },
    pressed: { opacity: 0.7 },
    choiceIcon: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.yellowBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    choiceText: { flex: 1, gap: 4 },
    choiceTitle: { flexShrink: 1, fontFamily: fonts.extraBold, fontSize: 15, lineHeight: 24, color: colors.heading },
    choiceBody: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 21, color: colors.muted },
    row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.sm },
    hours: { fontFamily: fonts.semiBold, fontSize: 12, lineHeight: 20, color: colors.yellowText },
    link: { fontFamily: fonts.bold, fontSize: 14, color: colors.heading, textDecorationLine: 'underline' },
    h2: { fontFamily: fonts.extraBold, fontSize: 16, color: colors.heading },
    kind: { fontFamily: fonts.extraBold, fontSize: 16, color: colors.heading },
    q: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 22, color: colors.text },
    body: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 22, color: colors.text },
    bold: { fontFamily: fonts.bold },
    muted: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 21, color: colors.muted },
    error: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.error },
    mine: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    mineText: { flex: 1, gap: 2 },
    badge: {
      minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, overflow: 'hidden',
      backgroundColor: colors.red, color: '#fff', textAlign: 'center', lineHeight: 22,
      fontFamily: fonts.bold, fontSize: 12,
    },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    chip: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.full,
      paddingHorizontal: 14,
      paddingVertical: 7,
      backgroundColor: colors.inputBg,
    },
    chipOn: { borderColor: colors.y, backgroundColor: colors.yellowBg },
    chipText: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.text },
    chipTextOn: { color: colors.yellowText },
    tag: {
      fontFamily: fonts.bold,
      fontSize: 12,
      color: colors.catText,
      backgroundColor: colors.catBg,
      borderRadius: radius.full,
      paddingHorizontal: 10,
      paddingVertical: 2,
      overflow: 'hidden',
    },
    input: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      backgroundColor: colors.inputBg,
      paddingHorizontal: spacing.md,
      paddingVertical: 10,
      fontFamily: fonts.regular,
      fontSize: 14,
      color: colors.text,
    },
    textarea: { minHeight: 120 },
    bot: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
    bubble: {
      flex: 1,
      fontFamily: fonts.regular,
      fontSize: 14,
      lineHeight: 22,
      color: colors.text,
      backgroundColor: colors.pressed,
      borderRadius: radius.lg,
      padding: spacing.sm + 2,
      overflow: 'hidden',
    },
    me: {
      flex: 0, alignSelf: 'flex-end', maxWidth: '80%', backgroundColor: colors.y, color: colors.dk,
      borderTopEndRadius: 4,
    },
    ai: {
      flex: 0, flexShrink: 1, backgroundColor: colors.card, borderTopStartRadius: 4,
      borderWidth: 1, borderColor: colors.border,
    },
    thread: { gap: spacing.sm + 2, padding: spacing.sm + 2, borderRadius: radius.lg, backgroundColor: colors.bg },
    note: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted, textAlign: 'center' },
    composer: {
      flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm,
      borderWidth: 1.5, borderColor: colors.border, borderRadius: 22,
      paddingVertical: 5, paddingStart: spacing.md, paddingEnd: 5, backgroundColor: colors.inputBg,
    },
    composerInput: {
      flex: 1, maxHeight: 120, paddingVertical: 8,
      fontFamily: fonts.regular, fontSize: 14, color: colors.text,
    },
    send: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.y, alignItems: 'center', justifyContent: 'center' },
    sendOff: { opacity: 0.4 },
    chatFoot: {
      flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.sm,
      paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border,
    },
    pill: {
      borderWidth: 1.5, borderColor: colors.border, borderRadius: 999,
      paddingVertical: 7, paddingHorizontal: spacing.md, backgroundColor: colors.card,
    },
    pillOk: { borderColor: colors.green, backgroundColor: colors.greenBg },
    pillText: { fontFamily: fonts.bold, fontSize: 13, color: colors.text },
    summary: {
      gap: spacing.sm,
      padding: spacing.md,
      borderRadius: radius.lg,
      backgroundColor: colors.bg,
    },
    result: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingTop: spacing.sm,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    resultText: { flex: 1, gap: 2 },
    thumb: { width: 56, height: 56, borderRadius: radius.md, backgroundColor: colors.pressed },
    price: { fontFamily: fonts.bold, fontSize: 13, color: colors.heading },
  })

const themedStyles = { light: makeStyles(lightColors, false), dark: makeStyles(darkColors, true) }
function useStyles() {
  return themedStyles[useTheme().mode]
}
function useThemeColors() {
  const { mode } = useTheme()
  return { colors: mode === 'dark' ? darkColors : lightColors }
}
