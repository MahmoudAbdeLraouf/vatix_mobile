import { useEffect, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { router } from 'expo-router'
import { getModelPrice, modelPriceHref, type ModelPrice } from '@/lib/api'
import { useLocale } from '@/contexts/locale'
import { useTheme } from '@/contexts/theme'
import { fonts, lightColors, darkColors, radius, spacing, type ThemeColors } from '@/constants/theme'
import { NewPriceLine, PriceRangeBar, SavePill } from './PriceRangeBar'
import { PriceFeedback } from './PriceFeedback'
import { savePct } from './format'

/**
 * Product page: used market price for the listing's model, with the listing's own price on the bar.
 * When the listing states a storage size the market has a range for, that size's range is shown.
 * Without a used range it asks the visitor for the price they know instead (same admin queue as the guide page).
 */
export function ModelPriceCard({ modelId, price, storage, fallbackName }: {
  modelId: number
  price?: number | null
  storage?: string | null
  /** Model name for the ask card when the guide fetch fails */
  fallbackName?: string
}) {
  const { locale } = useLocale()
  const ar = locale === 'ar'
  const s = useStyles()
  const [res, setRes] = useState<{ modelId: number; data: ModelPrice | null } | null>(null)
  const [asking, setAsking] = useState(false)

  useEffect(() => {
    let cancelled = false
    getModelPrice(modelId, locale)
      .then(d => { if (!cancelled) setRes({ modelId, data: d }) })
      .catch(() => { if (!cancelled) setRes({ modelId, data: null }) })
    return () => { cancelled = true }
  }, [modelId, locale])

  const m = res?.modelId === modelId ? res.data : null
  const variant = m && storage ? m.variants?.find(v => v.storage === storage) : undefined
  const used = variant ?? m?.used
  // 'auto', not 'right': outside rowAr rows the root is direction:rtl, where RN flips an explicit 'right' to the left edge.
  const dir = { textAlign: 'auto', writingDirection: ar ? 'rtl' : 'ltr' } as const
  // Inside rowAr rows (direction:ltr) an explicit 'right' means right.
  const cell = { textAlign: ar ? 'right' : 'left', writingDirection: ar ? 'rtl' : 'ltr' } as const
  const row = ar ? s.rowAr : null

  if (res?.modelId !== modelId) return null
  if (!m || !used) {
    const base = m?.name ?? fallbackName
    if (!base) return null
    const label = storage ? `${base} ${storage}` : base
    return (
      <View style={s.card}>
        <Text style={[s.title, dir]}>{ar ? 'ساعدنا نكمّل دليل الأسعار' : 'Help us build the price guide'}</Text>
        <Text style={[s.askBody, dir]}>
          {ar
            ? `لسه معندناش سعر استرشادي لـ ${label} المستعمل. تعرف بكام بيتباع؟ قولنا وهنراجعه ونضيفه.`
            : `We don't have a guide price for a used ${label} yet. Know what it sells for? Tell us and we'll review it.`}
        </Text>
        {asking ? (
          <PriceFeedback
            modelId={modelId}
            storage={storage ?? undefined}
            shownNew={m?.newPrice ?? null}
            embedded
            askUsed
            onCancel={() => setAsking(false)}
          />
        ) : (
          <View style={row ?? s.rowLtr}>
            <Pressable style={({ pressed }) => [s.askBtn, pressed && s.pressed]} onPress={() => setAsking(true)}>
              <Text style={s.askBtnText}>{ar ? 'اقترح سعر' : 'Suggest a price'}</Text>
            </Pressable>
          </View>
        )}
      </View>
    )
  }
  const pct = savePct(used, m.newPrice)
  const name = variant ? `${m.name} ${variant.storage}` : m.name
  const href = variant
    ? { pathname: '/prices/[model]', params: { model: String(m.modelId), s: variant.storage } }
    : modelPriceHref(m)

  return (
    <View style={s.card}>
      <View style={[s.hd, row]}>
        <Text style={[s.title, cell]}>{ar ? `سعر ${name} المستعمل في السوق` : `Used ${name} market price`}</Text>
        {pct != null && <SavePill pct={pct} ar={ar} long />}
      </View>
      <Text style={[s.guide, dir]}>{ar ? 'سعر استرشادي' : 'Guide price'}</Text>
      <PriceRangeBar used={used} short ar={ar} me={price} meAlways meLabel={ar ? 'سعر الإعلان' : 'This ad'} />
      <View style={[s.foot, row]}>
        <NewPriceLine newPrice={m.newPrice} ar={ar} />
        <Pressable onPress={() => router.push(href as never)} hitSlop={8} accessibilityRole="link">
          <Text style={s.link}>{ar ? 'دليل الأسعار ←' : 'Price guide →'}</Text>
        </Pressable>
      </View>
    </View>
  )
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  card: {
    padding: spacing.md, gap: spacing.xs, borderRadius: radius.lg,
    backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border,
  },
  rowAr: { direction: 'ltr', flexDirection: 'row-reverse' },
  rowLtr: { direction: 'ltr', flexDirection: 'row' },
  hd: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  title: { flex: 1, fontFamily: fonts.black, fontSize: 14, color: colors.heading },
  guide: { fontFamily: fonts.bold, fontSize: 11.5, color: colors.muted, marginTop: -2 },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm, flexWrap: 'wrap' },
  link: { fontFamily: fonts.black, fontSize: 12.5, color: colors.yt },
  askBody: { fontFamily: fonts.semiBold, fontSize: 12.5, lineHeight: 20, color: colors.muted, marginBottom: spacing.xs },
  askBtn: { backgroundColor: colors.dk, borderRadius: radius.md, paddingHorizontal: 16, paddingVertical: 10 },
  askBtnText: { fontFamily: fonts.black, fontSize: 13.5, color: lightColors.card, textAlign: 'center' },
  pressed: { opacity: 0.7 },
})

const themedStyles = { light: makeStyles(lightColors), dark: makeStyles(darkColors) }
function useStyles() {
  return themedStyles[useTheme().mode]
}
