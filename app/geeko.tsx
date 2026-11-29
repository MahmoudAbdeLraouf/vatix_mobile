import { useCallback, useRef } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native'
import { Stack, useLocalSearchParams } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocale } from '@/contexts/locale'
import { useTheme } from '@/contexts/theme'
import { broHeader } from '@/components/bro/BroStackHeader'
import { GeekoHub } from '@/components/geeko/GeekoHub'
import { darkColors, lightColors, spacing, type ThemeColors } from '@/constants/theme'
import type { TicketKind } from '@/lib/assistant'

type Param = string | string[] | undefined

const first = (v: Param) => (Array.isArray(v) ? v[0] : v)

function parseId(v: Param): number | undefined {
  const s = first(v)
  if (!s || !/^\d+$/.test(s)) return undefined
  const n = Number(s)
  return Number.isSafeInteger(n) && n > 0 ? n : undefined
}

function parseKind(v: Param): TicketKind | undefined {
  const s = first(v)
  return s === 'complaint' || s === 'support' || s === 'suggestion' ? s : undefined
}

function parseEntry(v: Param): string | undefined {
  const s = first(v)
  return s && /^[a-z0-9_]{1,40}$/.test(s) ? s : undefined
}

/** Geeko assistant hub: /geeko?kind=complaint&productId=12&from=/products/12 */
export default function GeekoScreen() {
  const { t } = useLocale()
  const styles = useStyles()
  const params = useLocalSearchParams<{ kind?: string; productId?: string; from?: string; entry?: string }>()
  const scroll = useRef<ScrollView>(null)
  // Wait a frame so the new bubble is laid out before scrolling to it.
  const toEnd = useCallback(() => { requestAnimationFrame(() => scroll.current?.scrollToEnd({ animated: true })) }, [])

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <Stack.Screen options={broHeader(t.assistant.pageTitle)} />
      <KeyboardAvoidingView style={styles.safe} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView ref={scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <GeekoHub
            initialKind={parseKind(params.kind)}
            productId={parseId(params.productId)}
            from={first(params.from)}
            entry={parseEntry(params.entry)}
            onChatGrow={toEnd}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.bg },
    content: { padding: spacing.md, paddingBottom: spacing.lg, gap: spacing.md },
  })

const themedStyles = { light: makeStyles(lightColors), dark: makeStyles(darkColors) }
function useStyles() {
  return themedStyles[useTheme().isDark ? 'dark' : 'light']
}
