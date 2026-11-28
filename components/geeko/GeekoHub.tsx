import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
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
  createTicket,
  getFollowup,
  getMyTickets,
  trackAssistantEvent,
  useAssistantStatus,
  type MyTicket,
  type TicketKind,
} from '@/lib/assistant'

type Step = 'menu' | 'category' | 'text' | 'followup' | 'confirm' | 'done'
type IconName = React.ComponentProps<typeof Ionicons>['name']

interface GeekoHubProps {
  /** Deep link straight into a choice, e.g. /geeko?kind=complaint&productId=12 */
  initialKind?: TicketKind
  productId?: number
  from?: string
  /** Which button/link opened the hub (home_header, requests_card, …). */
  entry?: string
}

const fill = (s: string, vars: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''))

const ICONS: Record<TicketKind | 'search', IconName> = {
  search: 'search',
  support: 'help-buoy-outline',
  complaint: 'alert-circle-outline',
  suggestion: 'bulb-outline',
}

export function GeekoHub({ initialKind, productId, from, entry }: GeekoHubProps) {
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
  const [mine, setMine] = useState<MyTicket[] | null>(null)

  const enabledFor = (k: TicketKind) =>
    !!status && (k === 'complaint' ? status.complaints : k === 'support' ? status.support : status.suggestions)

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
    if (ready && loggedIn && step === 'menu') getMyTickets().then(setMine)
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
  }

  function choose(k: TicketKind) {
    trackAssistantEvent({ event: 'choose', kind: k, entry, contextPath: from })
    reset(); setKind(k); setStep('category')
  }

  async function afterText() {
    if (text.trim().length < 5) { setError(a.textMin); return }
    setError(''); setBusy(true)
    const f = await getFollowup(kind!, category, text.trim())
    setBusy(false)
    if (f.question) { setQuestion(f.question); setChips(f.chips); setStep('followup') }
    else { setQuestion(null); setStep('confirm') }
  }

  async function submit() {
    setBusy(true); setError('')
    try {
      const res = await createTicket({
        kind: kind!, category, text: text.trim(),
        ...(question && answer.trim() ? { followupQuestion: question, followupAnswer: answer.trim() } : {}),
        ...(from ? { contextPath: from.slice(0, 255) } : {}),
        ...(productId ? { productId } : {}),
        ...(entry ? { entry } : {}),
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
    router.push('/bro/new?source=assistant' as never)
  }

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

  const choices: { k: TicketKind | 'search'; title: string; body: string; on: boolean }[] = [
    { k: 'search', title: a.searchTitle, body: a.searchBody, on: status.search && broEnabled },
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
          {choices.map(c => (
            <Pressable
              key={c.k}
              disabled={!c.on}
              onPress={() => (c.k === 'search' ? openSearch() : choose(c.k))}
              style={({ pressed }) => [styles.choice, !c.on && styles.off, pressed && styles.pressed]}
            >
              <View style={styles.choiceIcon}>
                <Ionicons name={ICONS[c.k]} size={22} color={colors.heading} />
              </View>
              <View style={styles.choiceText}>
                <View style={styles.row}>
                  <Text style={[styles.choiceTitle, dir]}>{c.title}</Text>
                  {!c.on && <Text style={styles.soon}>{a.soon}</Text>}
                </View>
                <Text style={[styles.choiceBody, dir]}>{c.body}</Text>
                {c.k === 'support' && c.on && <Text style={[styles.hours, dir]}>{hoursLine}</Text>}
              </View>
            </Pressable>
          ))}

          {broEnabled && (
            <Pressable onPress={() => router.push('/(tabs)/requests')} hitSlop={8}>
              <Text style={[styles.link, dir]}>{a.requestsLink}</Text>
            </Pressable>
          )}

          {loggedIn && mine && (
            <View style={styles.card}>
              <Text style={[styles.h2, dir]}>{a.mineTitle}</Text>
              {mine.length === 0 && <Text style={[styles.muted, dir]}>{a.mineEmpty}</Text>}
              {mine.map(m => (
                <View key={m.id} style={styles.mine}>
                  <View style={styles.mineText}>
                    <Text style={[styles.body, dir]}>
                      <Text style={styles.bold}>#{m.id} · {a.kind[m.kind]}</Text> — {catLabel(m.category)}
                    </Text>
                    <Text style={[styles.muted, dir]} numberOfLines={1}>{m.text}</Text>
                  </View>
                  <Text style={[styles.statusPill, STATUS_TONE[m.status] === 'done' && styles.statusDone]}>
                    {a.status[m.status] ?? m.status}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </>
      )}

      {step !== 'menu' && kind && (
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
              {kind === 'support' && step !== 'done' && (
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
                        onPress={() => { setCategory(c); setStep('text') }}
                        style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
                      >
                        <Text style={styles.chipText}>{catLabel(c)}</Text>
                      </Pressable>
                    ))}
                  </View>
                  <Button label={a.back} variant="ghost" onPress={reset} />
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
                  <Button label={a.back} variant="ghost" onPress={() => setStep('category')} />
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
                  <Text style={[styles.q, dir]}>{a.confirmTitle}</Text>
                  <View style={styles.summary}>
                    <View style={styles.row}><Text style={styles.tag}>{catLabel(category)}</Text></View>
                    <Text style={[styles.body, dir]}>{text.trim()}</Text>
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

              {error ? <Text style={[styles.error, dir]}>{error}</Text> : null}
            </>
          )}
        </View>
      )}
    </View>
  )
}

const STATUS_TONE: Partial<Record<MyTicket['status'], 'done'>> = { answered: 'done', closed: 'done', shipped: 'done' }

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
    off: { opacity: 0.55 },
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
    soon: {
      fontFamily: fonts.bold,
      fontSize: 11,
      color: colors.muted,
      backgroundColor: colors.pressed,
      borderRadius: radius.full,
      paddingHorizontal: 8,
      paddingVertical: 1,
      overflow: 'hidden',
    },
    hours: { fontFamily: fonts.semiBold, fontSize: 12, lineHeight: 20, color: colors.yellowText },
    link: { fontFamily: fonts.bold, fontSize: 14, color: colors.heading, textDecorationLine: 'underline' },
    h2: { fontFamily: fonts.extraBold, fontSize: 16, color: colors.heading },
    kind: { fontFamily: fonts.extraBold, fontSize: 16, color: colors.heading },
    q: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 22, color: colors.text },
    body: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 22, color: colors.text },
    bold: { fontFamily: fonts.bold },
    muted: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 21, color: colors.muted },
    error: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.error },
    mine: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingTop: spacing.sm,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    mineText: { flex: 1, gap: 2 },
    statusPill: {
      fontFamily: fonts.bold,
      fontSize: 11,
      color: colors.yellowText,
      backgroundColor: colors.yellowBg,
      borderRadius: radius.full,
      paddingHorizontal: 10,
      paddingVertical: 2,
      overflow: 'hidden',
    },
    statusDone: { color: colors.green, backgroundColor: colors.greenBg },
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
    summary: {
      gap: spacing.sm,
      padding: spacing.md,
      borderRadius: radius.lg,
      backgroundColor: colors.bg,
    },
  })

const themedStyles = { light: makeStyles(lightColors, false), dark: makeStyles(darkColors, true) }
function useStyles() {
  return themedStyles[useTheme().mode]
}
function useThemeColors() {
  const { mode } = useTheme()
  return { colors: mode === 'dark' ? darkColors : lightColors }
}
