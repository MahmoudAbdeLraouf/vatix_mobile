import { useEffect, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { getModelPriceHint, type ModelPriceHint } from '@/lib/api'
import { useLocale } from '@/contexts/locale'
import { useTheme } from '@/contexts/theme'
import { fonts, lightColors, darkColors, radius, spacing, type ThemeColors } from '@/constants/theme'
import { NewPriceLine, PriceRangeBar } from './PriceRangeBar'
import { fmtPrice } from './format'

/**
 * Add-product price step: the used market range for the picked model and how the
 * typed price compares. Advisory only — it never blocks publishing.
 */
export function PriceHintCard({ modelId, modelName, price, onUsePrice }: {
  modelId: number
  modelName: string
  price: string
  onUsePrice: (v: string) => void
}) {
  const { locale } = useLocale()
  const ar = locale === 'ar'
  const s = useStyles()
  // Keyed by model so a stale hint never shows after the seller switches model.
  const [res, setRes] = useState<{ modelId: number; data: ModelPriceHint | null } | null>(null)
  const num = Number(price)
  const me = Number.isFinite(num) && num > 0 ? num : null

  useEffect(() => {
    if (!modelId) return
    let cancelled = false
    const timer = setTimeout(() => {
      getModelPriceHint(modelId, me, locale)
        .then(d => { if (!cancelled) setRes({ modelId, data: d }) })
        .catch(() => { if (!cancelled) setRes({ modelId, data: null }) })
    }, 400)
    return () => { cancelled = true; clearTimeout(timer) }
  }, [modelId, me, locale])

  const hint = res?.modelId === modelId ? res.data : null
  if (!modelId || !hint?.used) return null
  const { used, newPrice, verdict } = hint
  const overPct = me != null ? Math.round((me / used.avg - 1) * 100) : 0
  // 'auto', not 'right': outside rowAr rows the root is direction:rtl, where RN flips an explicit 'right' to the left edge.
  const dir = { textAlign: 'auto', writingDirection: ar ? 'rtl' : 'ltr' } as const
  // Inside rowAr rows (direction:ltr) an explicit 'right' means right.
  const cell = { textAlign: ar ? 'right' : 'left', writingDirection: ar ? 'rtl' : 'ltr' } as const
  const row = ar ? s.rowAr : null

  return (
    <View style={s.card}>
      <View style={[s.hd, row]}>
        <View style={s.ic}><Text style={s.icText}>V</Text></View>
        <View style={s.flex}>
          <Text style={[s.title, cell]}>{ar ? `سعر ${modelName}` : `${modelName} price`}</Text>
          <Text style={[s.sub, cell]}>{ar ? 'سعر المستعمل في السوق دلوقتي' : 'Used market price right now'}</Text>
        </View>
      </View>

      <PriceRangeBar used={used} me={me} ar={ar} />

      {verdict === 'ok' && (
        <View style={[s.verdict, s.vOk, row]}>
          <Text style={[s.vIc, s.vOkText]}>✓</Text>
          <Text style={[s.vText, s.vOkText, cell]}>
            {ar ? 'سعرك مناسب للسوق — هيتباع بسرعة غالبًا' : 'Your price fits the market — likely to sell fast'}
          </Text>
        </View>
      )}
      {verdict === 'high' && (
        <View style={[s.verdict, s.vHigh, row]}>
          <Text style={[s.vIc, s.vHighText]}>↑</Text>
          <Text style={[s.vText, s.vHighText, cell]}>
            {ar ? `سعرك أعلى من السوق بـ ${overPct}% — ممكن ياخد وقت` : `Your price is ${overPct}% above market — may take a while`}
          </Text>
        </View>
      )}
      {verdict === 'low' && (
        <View style={[s.verdict, s.vLow, row]}>
          <Text style={[s.vIc, s.vLowText]}>↓</Text>
          <Text style={[s.vText, s.vLowText, cell]}>
            {ar ? `سعرك أقل من السوق — متأكد؟ ممكن تزوّد لحد ${fmtPrice(used.high)}` : `Below market — sure? You could ask up to ${fmtPrice(used.high)}`}
          </Text>
        </View>
      )}

      {me !== used.avg && (
        <Pressable
          onPress={() => onUsePrice(String(used.avg))}
          style={({ pressed }) => [s.use, pressed && { opacity: 0.8 }]}
          accessibilityRole="button"
        >
          <Text style={s.useText}>
            {ar ? `استخدم ${fmtPrice(used.avg)} (المتوسط)` : `Use ${fmtPrice(used.avg)} (average)`}
          </Text>
        </Pressable>
      )}

      <View style={s.foot}>
        <NewPriceLine newPrice={newPrice} ar={ar} />
        <Text style={[s.note, dir]}>{ar ? 'أو كمّل بسعرك عادي — القرار ليك' : 'Or keep your own price — your call'}</Text>
      </View>
    </View>
  )
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  card: {
    marginTop: spacing.sm, padding: spacing.md, gap: spacing.sm, borderRadius: radius.md,
    backgroundColor: colors.yellowBg, borderWidth: 1, borderColor: colors.y,
  },
  rowAr: { direction: 'ltr', flexDirection: 'row-reverse' },
  hd: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1 },
  ic: { width: 30, height: 30, borderRadius: 8, backgroundColor: colors.dk, alignItems: 'center', justifyContent: 'center' },
  icText: { fontFamily: fonts.black, fontSize: 15, color: colors.y },
  title: { fontFamily: fonts.black, fontSize: 14, color: colors.heading },
  sub: { fontFamily: fonts.semiBold, fontSize: 11.5, color: colors.muted },
  verdict: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, padding: spacing.sm, borderRadius: radius.sm, borderWidth: 1 },
  vIc: { fontFamily: fonts.black, fontSize: 13 },
  vText: { flex: 1, fontFamily: fonts.bold, fontSize: 12.5, lineHeight: 20 },
  vOk: { backgroundColor: colors.greenBg, borderColor: colors.green },
  vOkText: { color: '#0B7A59' },
  // Soft orange, never red — a high price is a hint, not an error.
  vHigh: { backgroundColor: colors.orangeBg, borderColor: '#F59E0B' },
  vHighText: { color: '#B45309' },
  vLow: { backgroundColor: colors.card, borderColor: colors.border },
  vLowText: { color: colors.text },
  use: { alignSelf: 'stretch', alignItems: 'center', paddingVertical: 9, borderRadius: radius.sm, backgroundColor: colors.y },
  useText: { fontFamily: fonts.black, fontSize: 13, color: colors.dk },
  foot: { gap: 4 },
  note: { fontFamily: fonts.bold, fontSize: 11.5, color: colors.muted },
})

const themedStyles = { light: makeStyles(lightColors), dark: makeStyles(darkColors) }
function useStyles() {
  return themedStyles[useTheme().mode]
}
