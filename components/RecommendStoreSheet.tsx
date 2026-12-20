import { useMemo, useState } from 'react'
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { useLocale } from '@/contexts/locale'
import { markActionDismissed } from '@/lib/auth'
import { Button } from '@/components/ui/Button'
import { fonts, radius, shadow, spacing, type ThemeColors } from '@/constants/theme'
import { useTheme } from '@/contexts/theme'

interface Props {
  /** Recommendations needed per gift; null hides the count in the copy. */
  required: number | null
  guest: boolean
  onClose: () => void
}

export function RecommendStoreSheet({ required, guest, onClose }: Props) {
  const { locale } = useLocale()
  const ar = locale === 'ar'
  const rowDir = ar ? ({ direction: 'ltr' as const, flexDirection: 'row-reverse' as const }) : null
  const dirStyle = {
    writingDirection: ar ? ('rtl' as const) : ('ltr' as const),
    textAlign: 'auto' as const,
  }
  const insets = useSafeAreaInsets()
  const [busy, setBusy] = useState(false)
  const { colors, isDark } = useTheme()
  const styles = useMemo(() => makeStyles(colors, isDark), [colors, isDark])

  function handleDismiss() {
    if (busy) return
    setBusy(true)
    // Guests are throttled locally by the trigger; only accounts have a server-side cap.
    if (!guest) markActionDismissed('recommend_store_dialog')
    onClose()
  }

  function handleGo() {
    if (busy) return
    setBusy(true)
    onClose()
    if (guest) {
      router.push({ pathname: '/(auth)/login', params: { redirect: '/recommend-store' } } as never)
    } else {
      router.push('/recommend-store' as never)
    }
  }

  const description = required
    ? ar
      ? `رشّح لينا المحلات اللي بتثق فيها، وكل ${required} ترشيحات تاخد هدية من اختيارك.`
      : `Recommend the stores you trust — every ${required} recommendations earn you a gift of your choice.`
    : ar
      ? 'رشّح لينا المحلات اللي بتثق فيها وخد هدية من اختيارك.'
      : 'Recommend the stores you trust and earn a gift of your choice.'

  return (
    <Modal visible transparent animationType="slide" onRequestClose={handleDismiss}>
      <Pressable style={styles.backdrop} onPress={handleDismiss}>
        <Pressable
          style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}
          onPress={e => e.stopPropagation()}
        >
          <View style={[styles.sheetHeader, rowDir]}>
            <Text style={[styles.sheetTitle, dirStyle]} numberOfLines={1}>
              {ar ? '🏪 تعرف محل إلكترونيات كويس؟' : '🏪 Know a good electronics store?'}
            </Text>
            <Pressable onPress={handleDismiss} hitSlop={8} accessibilityLabel={ar ? 'إغلاق' : 'Close'}>
              <Ionicons name="close" size={22} color={colors.white} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.body}>
            <Text style={styles.icon}>🎁</Text>
            <Text style={[styles.description, dirStyle]}>{description}</Text>

            <View style={[styles.actionsRow, rowDir]}>
              <View style={styles.actionCell}>
                <Button
                  label={ar ? 'مش دلوقتي' : 'Not now'}
                  variant="outline"
                  size="lg"
                  onPress={handleDismiss}
                  disabled={busy}
                />
              </View>
              <View style={styles.actionCell}>
                <Button
                  label={guest ? (ar ? 'سجّل وابدأ' : 'Log in to start') : (ar ? 'رشّح دلوقتي' : 'Recommend now')}
                  variant="y"
                  size="lg"
                  onPress={handleGo}
                  disabled={busy}
                />
              </View>
            </View>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  )
}

const makeStyles = (colors: ThemeColors, dark: boolean) => StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.backdrop,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    maxHeight: '92%',
    overflow: 'hidden',
    ...(dark ? null : shadow.sl),
  },
  sheetHeader: {
    backgroundColor: colors.hero,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetTitle: {
    flex: 1,
    fontFamily: fonts.black,
    fontSize: 16,
    color: colors.white,
    marginEnd: spacing.md,
  },
  body: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  icon: {
    fontSize: 44,
    textAlign: 'center',
  },
  description: {
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.text,
    lineHeight: 24,
    textAlign: 'center',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: spacing.sm,
  },
  actionCell: {
    flex: 1,
  },
})
