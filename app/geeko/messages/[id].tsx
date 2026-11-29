import { useCallback, useRef, useState } from 'react'
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native'
import { Stack, router, useFocusEffect, useLocalSearchParams } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useLocale } from '@/contexts/locale'
import { useTheme } from '@/contexts/theme'
import { broHeader } from '@/components/bro/BroStackHeader'
import { BroAvatar } from '@/components/bro/BroAvatar'
import { Button } from '@/components/ui/Button'
import { darkColors, fonts, lightColors, radius, shadow, spacing, type ThemeColors } from '@/constants/theme'
import { closeMyTicket, getMyTicket, replyMyTicket, type MyTicketDetail } from '@/lib/assistant'

const DONE = new Set(['answered', 'closed', 'shipped'])

/** One support ticket: the user's message, team replies, and a composer to answer back. */
export default function SupportMessageScreen() {
  const { id: rawId } = useLocalSearchParams<{ id: string }>()
  const id = Number(Array.isArray(rawId) ? rawId[0] : rawId)
  const { t, locale } = useLocale()
  const { colors } = useTheme()
  const styles = useStyles()
  const a = t.assistant
  const dir = { writingDirection: locale === 'ar' ? 'rtl' : 'ltr', textAlign: 'auto' } as const
  const inputRef = useRef<TextInput>(null)
  const scrollRef = useRef<ScrollView>(null)

  // undefined = loading, null = not found / failed
  const [tk, setTk] = useState<MyTicketDetail | null | undefined>(undefined)
  const [reply, setReply] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // Opening the ticket marks it seen on the server, so this also clears the unread dot.
  useFocusEffect(useCallback(() => {
    if (!Number.isFinite(id) || id <= 0) { setTk(null); return }
    getMyTicket(id).then(setTk)
  }, [id]))

  const date = (s: string) =>
    new Date(s).toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-GB', {
      day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
    })

  const run = async (fn: () => Promise<MyTicketDetail>) => {
    setBusy(true)
    setError('')
    try {
      setTk(await fn())
      return true
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : a.errorGeneric)
      return false
    } finally {
      setBusy(false)
    }
  }

  const send = async () => {
    const text = reply.trim()
    if (text.length < 2 || !tk) return
    if (await run(() => replyMyTicket(tk.id, text))) {
      setReply('')
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50)
    }
  }

  if (tk === undefined || tk === null) {
    return (
      <SafeAreaView style={styles.safe} edges={['bottom']}>
        <Stack.Screen options={broHeader(a.msgTitle)} />
        <View style={styles.content}>
          <View style={[styles.card, styles.center]}>
            {tk === undefined ? (
              <ActivityIndicator color={colors.muted} />
            ) : (
              <>
                <Text style={styles.h2}>{a.msgNotFound}</Text>
                <Button label={a.msgAll} variant="outline" onPress={() => router.replace('/geeko/messages' as never)} />
              </>
            )}
          </View>
        </View>
      </SafeAreaView>
    )
  }

  const suggestion = tk.kind === 'suggestion'
  const closed = tk.status === 'closed'
  const teamReplied = tk.repliedInChat || tk.messages.some(m => m.author === 'team')
  const steps = [
    { label: a.stepSent, done: true },
    { label: a.stepReplied, done: teamReplied || closed },
    { label: a.stepClosed, done: closed },
  ]
  const canSend = !busy && reply.trim().length >= 2

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <Stack.Screen options={broHeader(a.kind[tk.kind])} />
      <KeyboardAvoidingView style={styles.safe} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
        <ScrollView ref={scrollRef} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            <View style={styles.headRow}>
              <Text style={[styles.muted, dir]}>{a.kind[tk.kind]} · #{tk.id} · {date(tk.createdAt)}</Text>
              <Text style={[styles.statusPill, DONE.has(tk.status) && styles.statusDone]}>{a.status[tk.status] ?? tk.status}</Text>
            </View>

            {!suggestion && (
              <View style={styles.steps}>
                {steps.map((s, i) => (
                  <View key={s.label} style={styles.step}>
                    <View style={[styles.stepDot, s.done && styles.stepDotDone]}>
                      {s.done ? <Ionicons name="checkmark" size={13} color="#fff" /> : <Text style={styles.stepNum}>{i + 1}</Text>}
                    </View>
                    <Text style={[styles.stepLabel, s.done && styles.stepLabelDone]}>{s.label}</Text>
                  </View>
                ))}
              </View>
            )}

            <View style={styles.thread}>
              <View style={[styles.bubble, styles.bubbleYou]}>
                <Text style={[styles.meta, dir]}>{a.msgYou} · {date(tk.createdAt)}</Text>
                <Text style={[styles.body, dir]}>{tk.text}</Text>
              </View>
              {tk.messages.map(m => m.author === 'team' ? (
                <View key={m.id} style={styles.teamRow}>
                  <BroAvatar size={28} radius={14} />
                  <View style={[styles.bubble, styles.bubbleTeam]}>
                    <Text style={[styles.meta, styles.metaTeam, dir]}>{a.msgTeam} · {date(m.createdAt)}</Text>
                    <Text style={[styles.body, dir]}>{m.text}</Text>
                  </View>
                </View>
              ) : (
                <View key={m.id} style={[styles.bubble, styles.bubbleYou]}>
                  <Text style={[styles.meta, dir]}>{a.msgYou} · {date(m.createdAt)}</Text>
                  <Text style={[styles.body, dir]}>{m.text}</Text>
                </View>
              ))}
            </View>

            {tk.repliedInChat && (
              <Text style={[styles.note, dir]}>
                {a.msgInChat}{' '}
                <Text style={styles.link} onPress={() => router.push('/geeko' as never)}>{a.msgAsk}</Text>
              </Text>
            )}
            {suggestion && <Text style={[styles.note, dir]}>{a.msgSuggestion}</Text>}
            {!suggestion && !closed && !teamReplied && <Text style={[styles.note, dir]}>{a.msgWaiting}</Text>}
            {!suggestion && closed && <Text style={[styles.note, dir]}>{a.msgClosed}</Text>}

            {!suggestion && !closed && teamReplied && (
              <View style={styles.actions}>
                <Pressable
                  disabled={busy}
                  onPress={() => run(() => closeMyTicket(tk.id))}
                  style={[styles.pill, styles.pillOk, busy && styles.off]}
                >
                  <Text style={[styles.pillText, { color: colors.green }]}>{a.msgClose}</Text>
                </Pressable>
                <Pressable disabled={busy} onPress={() => inputRef.current?.focus()} style={[styles.pill, busy && styles.off]}>
                  <Text style={styles.pillText}>{a.msgNeedMore}</Text>
                </Pressable>
              </View>
            )}

            {!suggestion && (
              <View style={styles.composer}>
                <TextInput
                  ref={inputRef}
                  style={[styles.composerInput, dir]}
                  multiline
                  maxLength={2000}
                  placeholder={a.msgReplyPh}
                  placeholderTextColor={colors.subtle}
                  value={reply}
                  onChangeText={setReply}
                />
                <Pressable
                  onPress={send}
                  disabled={!canSend}
                  accessibilityRole="button"
                  accessibilityLabel={a.msgSend}
                  hitSlop={6}
                  style={({ pressed }) => [styles.send, !canSend && styles.off, pressed && { opacity: 0.8 }]}
                >
                  {busy ? (
                    <ActivityIndicator size="small" color={colors.dk} />
                  ) : (
                    <Ionicons name="send" size={17} color={colors.dk} style={{ transform: [{ scaleX: locale === 'ar' ? -1 : 1 }] }} />
                  )}
                </Pressable>
              </View>
            )}
            {!!error && <Text style={[styles.error, dir]}>{error}</Text>}
          </View>

          <Text style={[styles.link, styles.all]} onPress={() => router.back()}>{a.msgAll}</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const makeStyles = (colors: ThemeColors, dark: boolean) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.bg },
    content: { padding: spacing.md, paddingBottom: spacing.lg, gap: spacing.md },
    card: {
      backgroundColor: colors.card,
      borderRadius: radius.xl,
      padding: spacing.md,
      gap: spacing.md,
      ...(dark ? { borderWidth: 1, borderColor: colors.border } : shadow.ss),
    },
    center: { alignItems: 'center', paddingVertical: spacing.lg },
    headRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
    h2: { fontFamily: fonts.extraBold, fontSize: 16, color: colors.heading, textAlign: 'center' },
    muted: { flexShrink: 1, fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
    statusPill: {
      fontFamily: fonts.bold, fontSize: 11, color: colors.yellowText, backgroundColor: colors.yellowBg,
      borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 2, overflow: 'hidden',
    },
    statusDone: { color: colors.green, backgroundColor: colors.greenBg },
    steps: { flexDirection: 'row', justifyContent: 'space-between' },
    step: { flex: 1, alignItems: 'center', gap: 4 },
    stepDot: {
      width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
      borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.card,
    },
    stepDotDone: { borderColor: colors.green, backgroundColor: colors.green },
    stepNum: { fontFamily: fonts.bold, fontSize: 11, color: colors.muted },
    stepLabel: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.muted },
    stepLabelDone: { color: colors.heading },
    thread: { gap: spacing.sm + 2, padding: spacing.sm + 2, borderRadius: radius.lg, backgroundColor: colors.bg },
    teamRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
    bubble: { maxWidth: '88%', borderRadius: 16, paddingVertical: 8, paddingHorizontal: 12, gap: 2 },
    bubbleYou: { alignSelf: 'flex-end', backgroundColor: colors.yellowBg, borderTopEndRadius: 4 },
    bubbleTeam: { flexShrink: 1, backgroundColor: colors.card, borderTopStartRadius: 4, borderWidth: 1, borderColor: colors.border },
    meta: { fontFamily: fonts.semiBold, fontSize: 11, color: colors.muted },
    metaTeam: { color: colors.heading },
    body: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 22, color: colors.text },
    note: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 20, color: colors.muted, textAlign: 'center' },
    link: { fontFamily: fonts.bold, color: colors.heading, textDecorationLine: 'underline' },
    all: { fontSize: 13, textAlign: 'center' },
    actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.sm },
    pill: {
      borderWidth: 1.5, borderColor: colors.border, borderRadius: 999,
      paddingVertical: 7, paddingHorizontal: spacing.md, backgroundColor: colors.card,
    },
    pillOk: { borderColor: colors.green, backgroundColor: colors.greenBg },
    pillText: { fontFamily: fonts.bold, fontSize: 13, color: colors.text },
    composer: {
      flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm,
      borderWidth: 1.5, borderColor: colors.border, borderRadius: 22,
      paddingVertical: 5, paddingStart: spacing.md, paddingEnd: 5, backgroundColor: colors.inputBg,
    },
    composerInput: { flex: 1, maxHeight: 120, paddingVertical: 8, fontFamily: fonts.regular, fontSize: 14, color: colors.text },
    send: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.y, alignItems: 'center', justifyContent: 'center' },
    off: { opacity: 0.4 },
    error: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.error },
  })

const themedStyles = { light: makeStyles(lightColors, false), dark: makeStyles(darkColors, true) }
function useStyles() {
  return themedStyles[useTheme().isDark ? 'dark' : 'light']
}
