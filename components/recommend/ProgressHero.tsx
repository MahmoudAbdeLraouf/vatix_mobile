import { StyleSheet, Text, View } from 'react-native'
import { useLocale } from '@/contexts/locale'
import { formatRecommendDate, type RecommendStatus } from '@/lib/recommend'
import { useTheme } from '@/contexts/theme'
import { colors, fonts, radius, spacing } from '@/constants/theme'

export function ProgressHero({ status }: { status: RecommendStatus | null }) {
  const { locale } = useLocale()
  const { colors: theme } = useTheme()
  const ar = locale === 'ar'
  const dirStyle = { textAlign: 'auto' as const, writingDirection: ar ? ('rtl' as const) : ('ltr' as const) }
  const rowDir = ar ? ({ direction: 'ltr' as const, flexDirection: 'row-reverse' as const }) : null

  const periodWord = status?.period.mode === 'month' ? (ar ? 'الشهر' : 'month') : (ar ? 'الأسبوع' : 'week')
  const required = status?.required ?? 0
  const reward = status?.currentReward ?? null
  const filled = reward ? required : Math.min(status?.progress ?? 0, required)
  const remaining = Math.max(required - (status?.progress ?? 0), 0)
  const nextDate = status ? formatRecommendDate(status.period.end, ar) : ''

  let line = ''
  if (status) {
    if (reward?.chosenAt) line = ar ? `خدت هدية ${periodWord} ✔ — الجاية يوم ${nextDate}` : `You got this ${periodWord}'s gift ✔ — next on ${nextDate}`
    else if (reward?.claimable) line = ar ? 'هديتك مستنياك تحت 👇' : 'Your gift is waiting below 👇'
    else if (reward) line = ar ? `الهدية الجاية يوم ${nextDate}` : `Next gift on ${nextDate}`
    else line = ar ? `فاضل ${remaining} وتاخد هديتك 🎁` : `${remaining} more to get your gift 🎁`
  }

  return (
    <View style={[styles.hero, { backgroundColor: theme.hero }]}>
      <Text style={[styles.title, dirStyle]}>
        {ar ? 'تعرف محل إلكترونيات كويس؟' : 'Know a good electronics shop?'}
      </Text>
      <Text style={[styles.sub, dirStyle]}>
        {status && required
          ? ar
            ? `رشّحه لينا، وكل ${required} ترشيحات في ${periodWord} تاخد هدية من اختيارك.`
            : `Recommend it — every ${required} recommendations a ${periodWord} earns a gift of your choice.`
          : ar
            ? 'رشّحه لينا وخد هدية من اختيارك.'
            : 'Recommend it and get a gift of your choice.'}
      </Text>

      {status && required > 0 && (
        <>
          <View style={[styles.bar, rowDir]}>
            {Array.from({ length: required }, (_, i) => (
              <View key={i} style={[styles.seg, i < filled && styles.segOn]} />
            ))}
          </View>
          <View style={[styles.statusRow, rowDir]}>
            <Text style={[styles.statusText, dirStyle]}>{line}</Text>
            <Text style={styles.count}>{`${filled}/${required}`}</Text>
          </View>
        </>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  hero: {
    borderRadius: radius.lg,
    paddingVertical: spacing.lg,
    paddingHorizontal: 20,
    gap: spacing.sm,
  },
  title: { fontFamily: fonts.black, fontSize: 20, color: colors.white },
  sub: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 22, color: 'rgba(255,255,255,0.82)' },
  bar: { flexDirection: 'row', gap: 6, marginTop: spacing.sm },
  seg: { flex: 1, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.18)' },
  segOn: { backgroundColor: colors.y },
  statusRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  statusText: { flex: 1, fontFamily: fonts.bold, fontSize: 13, color: colors.white },
  count: { fontFamily: fonts.black, fontSize: 14, color: colors.y },
})
