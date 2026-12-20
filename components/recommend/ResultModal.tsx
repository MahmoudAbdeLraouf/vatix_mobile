import { useMemo } from 'react'
import { Modal, Pressable, StyleSheet, Text } from 'react-native'
import { useLocale } from '@/contexts/locale'
import { useTheme } from '@/contexts/theme'
import { Button } from '@/components/ui/Button'
import { rejectReasonText, type RecommendResult } from '@/lib/recommend'
import { fonts, radius, spacing, type ThemeColors } from '@/constants/theme'

export function ResultModal({ result, onClose }: { result: RecommendResult | null; onClose: () => void }) {
  const { locale } = useLocale()
  const ar = locale === 'ar'
  const { colors } = useTheme()
  const styles = useMemo(() => makeStyles(colors), [colors])

  if (!result) return null
  const { status } = result
  const remaining = Math.max(status.required - status.progress, 0)

  let emoji = '🙏'
  let title = ar ? 'شكرًا على الترشيح!' : 'Thanks for the recommendation!'
  let body = status.currentReward
    ? ar ? 'هنراجع المحل ونكلمه قريب.' : "We'll review the store and contact it soon."
    : ar ? `فاضل ${remaining} وتاخد هديتك 🎁` : `${remaining} more to get your gift 🎁`
  if (!result.counted) {
    emoji = result.pagePending ? '⏳' : 'ℹ️'
    title = ar ? 'الترشيح وصل' : 'Recommendation received'
    body = rejectReasonText(result.rejectReason, ar)
  } else if (result.rewardUnlocked) {
    emoji = '🎉'
    title = ar ? `كمّلت ${status.required} ترشيحات!` : `You reached ${status.required} recommendations!`
    body = ar ? 'هديتك جاهزة — اختارها دلوقتي.' : 'Your gift is ready — pick it now.'
  }

  return (
    <Modal transparent animationType="fade" visible onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.box} onPress={(e) => e.stopPropagation()}>
          <Text style={styles.emoji}>{emoji}</Text>
          <Text style={styles.title}>{title}</Text>
          {!!body && <Text style={styles.body}>{body}</Text>}
          {result.counted && result.recommenderNumber > 1 && (
            <Text style={styles.number}>
              {ar ? `إنت رقم ${result.recommenderNumber} يرشّح المحل ده 👏` : `You're #${result.recommenderNumber} to recommend this store 👏`}
            </Text>
          )}
          <Button
            label={result.rewardUnlocked ? (ar ? 'اختار هديتك' : 'Pick your gift') : ar ? 'تمام' : 'OK'}
            onPress={onClose}
            style={{ marginTop: spacing.sm }}
          />
        </Pressable>
      </Pressable>
    </Modal>
  )
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: colors.backdrop, alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
    box: {
      width: '100%',
      maxWidth: 380,
      backgroundColor: colors.card,
      borderRadius: radius.xl,
      padding: spacing.lg,
      alignItems: 'center',
      gap: spacing.sm,
    },
    emoji: { fontSize: 40 },
    title: { fontFamily: fonts.black, fontSize: 18, color: colors.heading, textAlign: 'center' },
    body: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 22, color: colors.text, textAlign: 'center' },
    number: { fontFamily: fonts.bold, fontSize: 13, color: colors.muted, textAlign: 'center' },
  })
