import { useCallback, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Stack, router, useFocusEffect } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocale } from '@/contexts/locale'
import { useTheme } from '@/contexts/theme'
import { broHeader } from '@/components/bro/BroStackHeader'
import { Button } from '@/components/ui/Button'
import { darkColors, fonts, lightColors, radius, shadow, spacing, type ThemeColors } from '@/constants/theme'
import { loadMyTickets, type MyTicket } from '@/lib/assistant'

const fill = (s: string, vars: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''))

const DONE = new Set(['answered', 'closed', 'shipped'])

/** Support history: every complaint / help request / suggestion the user sent, unread replies first. */
export default function SupportMessagesScreen() {
  const { t, locale } = useLocale()
  const { colors } = useTheme()
  const styles = useStyles()
  const a = t.assistant
  const dir = { writingDirection: locale === 'ar' ? 'rtl' : 'ltr', textAlign: 'auto' } as const
  // undefined = loading, null = failed
  const [list, setList] = useState<MyTicket[] | null | undefined>(undefined)

  const load = useCallback(() => { loadMyTickets().then(setList) }, [])
  // Re-read on focus so a reply opened in the detail screen drops its "new" dot.
  useFocusEffect(load)

  const date = (s: string) =>
    new Date(s).toLocaleDateString(locale === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short' })
  const newCount = list?.filter(m => m.hasNewReply).length ?? 0

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <Stack.Screen options={broHeader(a.msgTitle)} />
      <ScrollView contentContainerStyle={styles.content}>
        {list && list.length > 0 && (
          <Text style={[styles.muted, dir]}>
            {fill(a.msgCount, { n: list.length })}
            {newCount > 0 && <Text style={styles.newTxt}> · {fill(a.msgNewCount, { n: newCount })}</Text>}
          </Text>
        )}

        {list === undefined && (
          <View style={styles.card}><ActivityIndicator color={colors.muted} /></View>
        )}

        {list === null && (
          <View style={styles.card}>
            <Text style={[styles.error, dir]}>{a.msgLoadFailed}</Text>
            <Button label={a.msgRetry} onPress={() => { setList(undefined); load() }} />
          </View>
        )}

        {list && list.length === 0 && (
          <View style={[styles.card, styles.empty]}>
            <Text style={styles.h2}>{a.msgEmpty}</Text>
            <Text style={[styles.muted, { textAlign: 'center' }]}>{a.msgEmptyBody}</Text>
            <Button label={a.msgAsk} onPress={() => router.replace('/geeko?entry=app_messages' as never)} />
          </View>
        )}

        {list && list.length > 0 && (
          <View style={styles.list}>
            {list.map((m, i) => (
              <Pressable
                key={m.id}
                onPress={() => router.push(`/geeko/messages/${m.id}` as never)}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.row,
                  i > 0 && styles.rowDivider,
                  m.hasNewReply && styles.rowNew,
                  pressed && { backgroundColor: colors.pressed },
                ]}
              >
                {m.hasNewReply && <View style={styles.dot} accessibilityLabel={a.msgNewReply} />}
                <View style={styles.main}>
                  <Text style={[styles.text, m.hasNewReply && styles.bold, dir]} numberOfLines={1}>{m.text}</Text>
                  <Text style={[styles.muted, dir]} numberOfLines={1}>
                    {a.kind[m.kind]} · #{m.id} · {date(m.lastReplyAt ?? m.createdAt)}
                    {m.hasNewReply && <Text style={styles.newTxt}> · {a.msgNewReply}</Text>}
                  </Text>
                </View>
                <Text style={[styles.pill, DONE.has(m.status) && styles.pillDone]}>{a.status[m.status] ?? m.status}</Text>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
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
    empty: { alignItems: 'center', paddingVertical: spacing.lg },
    list: {
      backgroundColor: colors.card,
      borderRadius: radius.xl,
      overflow: 'hidden',
      ...(dark ? { borderWidth: 1, borderColor: colors.border } : shadow.ss),
    },
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md },
    rowDivider: { borderTopWidth: 1, borderTopColor: colors.border },
    rowNew: { backgroundColor: colors.yellowBg },
    dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.red },
    main: { flex: 1, gap: 2 },
    h2: { fontFamily: fonts.extraBold, fontSize: 16, color: colors.heading },
    text: { fontFamily: fonts.semiBold, fontSize: 14, lineHeight: 22, color: colors.text },
    bold: { fontFamily: fonts.extraBold, color: colors.heading },
    muted: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 20, color: colors.muted },
    newTxt: { fontFamily: fonts.bold, color: colors.yellowText },
    error: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.error },
    pill: {
      fontFamily: fonts.bold,
      fontSize: 11,
      color: colors.yellowText,
      backgroundColor: colors.yellowBg,
      borderRadius: radius.full,
      paddingHorizontal: 10,
      paddingVertical: 2,
      overflow: 'hidden',
    },
    pillDone: { color: colors.green, backgroundColor: colors.greenBg },
  })

const themedStyles = { light: makeStyles(lightColors, false), dark: makeStyles(darkColors, true) }
function useStyles() {
  return themedStyles[useTheme().isDark ? 'dark' : 'light']
}
