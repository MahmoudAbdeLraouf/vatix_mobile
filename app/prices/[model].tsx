import { useEffect, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Stack, router, useLocalSearchParams } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import Svg, { Path } from 'react-native-svg'
import { getModelPrice, type ModelPrice } from '@/lib/api'
import { useLocale } from '@/contexts/locale'
import { useTheme } from '@/contexts/theme'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { PriceRangeBar, SavePill } from '@/components/model-price/PriceRangeBar'
import { PriceFeedback } from '@/components/model-price/PriceFeedback'
import { fmtKRange, fmtPrice, ltr, savePct } from '@/components/model-price/format'
import { darkColors, fonts, lightColors, radius, shadow, spacing, type ThemeColors } from '@/constants/theme'

const CHART_W = 320
const CHART_H = 90

/** Model price page (M1 + M2): new vs used price, 90-day trend, full used range. */
export default function ModelPriceScreen() {
  const { model, s: storageParam } = useLocalSearchParams<{ model: string; s?: string }>()
  // Accepts "7" or a slugged "7-iphone-15".
  const modelId = parseInt(String(model ?? ''), 10)
  const { locale } = useLocale()
  const ar = locale === 'ar'
  const { colors, mode } = useTheme()
  const s = themedStyles[mode]
  const [state, setState] = useState<{ id: number; data: ModelPrice | null } | null>(null)

  useEffect(() => {
    if (!Number.isFinite(modelId)) return
    let cancelled = false
    getModelPrice(modelId, locale)
      .then(d => { if (!cancelled) setState({ id: modelId, data: d }) })
      .catch(() => { if (!cancelled) setState({ id: modelId, data: null }) })
    return () => { cancelled = true }
  }, [modelId, locale])

  // 'auto', not 'right': the screen root is direction:rtl, where RN flips an explicit 'right' to the left edge.
  const dir = { textAlign: 'auto', writingDirection: ar ? 'rtl' : 'ltr' } as const
  const row = ar ? s.rowAr : null
  const loading = Number.isFinite(modelId) && state?.id !== modelId
  const m = state?.id === modelId ? state.data : null
  const egp = ar ? 'ج' : 'EGP'

  const header = (
    <Stack.Screen
      options={{
        headerShown: true,
        title: ar ? 'دليل الأسعار' : 'Price guide',
        headerStyle: { backgroundColor: colors.card },
        headerTitleStyle: { fontFamily: fonts.black, color: colors.heading },
        headerTintColor: colors.heading,
      }}
    />
  )

  if (loading) {
    return (
      <SafeAreaView edges={['bottom']} style={[s.screen, s.center]}>
        {header}
        <ActivityIndicator color={colors.heading} />
      </SafeAreaView>
    )
  }

  if (!m || (!m.used && !m.newPrice)) {
    return (
      <SafeAreaView edges={['bottom']} style={s.screen}>
        {header}
        <EmptyState
          title={ar ? 'مفيش سعر للموديل ده دلوقتي' : 'No price for this model yet'}
          subtitle={ar ? 'جرّب تدوّر على الإعلانات بنفسك' : 'Try browsing the listings instead'}
          actionLabel={ar ? 'شوف الإعلانات' : 'Browse listings'}
          onAction={() => router.push({ pathname: '/(tabs)/products', params: m ? { search: m.name } : {} } as never)}
        />
      </SafeAreaView>
    )
  }

  // ?s=512GB picks one storage variant; otherwise the all-sizes range.
  const variants = m.variants ?? []
  const variant = storageParam ? variants.find(v => v.storage === storageParam) : undefined
  const used = variant ?? m.used
  const pct = savePct(used, m.newPrice)
  const saving = used && m.newPrice && m.newPrice > used.avg ? m.newPrice - used.avg : null

  return (
    <SafeAreaView edges={['bottom']} style={s.screen}>
      {header}
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" automaticallyAdjustKeyboardInsets>
        <View style={s.hero}>
          <Text style={[s.heroTitle, dir]}>{ar ? `سعر ${m.name}` : `${m.name} price`}</Text>
          <Text style={[s.heroSub, dir]}>{ar ? 'في مصر النهارده' : 'in Egypt today'}</Text>
        </View>

        {variants.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[s.chips, row]}>
            <Pressable style={[s.chip, !variant && s.chipOn]} onPress={() => router.setParams({ s: undefined })}>
              <Text style={[s.chipText, !variant && s.chipTextOn]}>{ar ? 'كل المساحات' : 'All sizes'}</Text>
            </Pressable>
            {variants.map(v => {
              const on = variant?.storage === v.storage
              return (
                <Pressable key={v.storage} style={[s.chip, on && s.chipOn]} onPress={() => router.setParams({ s: v.storage })}>
                  <Text style={[s.chipText, on && s.chipTextOn]}>{v.storage}</Text>
                </Pressable>
              )
            })}
          </ScrollView>
        )}

        {/* New */}
        {m.newPrice ? (
        <View style={s.card}>
          <View style={[s.strip, s.stripNew]} />
          <View style={[s.cardHd, row]}>
            <Text style={[s.label, s.labelNew]}>● {ar ? 'جديد — أرخص سعر' : 'New — lowest price'}</Text>
            {m.changePct != null && m.changePct !== 0 ? (
              <Text style={[s.change, m.changePct < 0 ? s.down : s.up]}>
                {m.changePct < 0 ? '▼' : '▲'} {ltr(`${Math.abs(m.changePct)}%`)}
              </Text>
            ) : null}
          </View>
          <Text style={[s.big, dir]}>
            {fmtPrice(m.newPrice)} <Text style={s.unit}>{egp}</Text>
          </Text>
          <Text style={[s.note, dir]}>{ar ? 'أقل سعر للجديد في مصر' : 'Lowest new price in Egypt'}</Text>
        </View>
        ) : null}

        {/* Used */}
        {used && (
          <View style={s.card}>
            <View style={[s.strip, s.stripUsed]} />
            <View style={[s.cardHd, row]}>
              <Text style={[s.label, s.labelUsed]}>● {ar ? 'مستعمل — في السوق' : 'Used — on the market'}</Text>
              {pct != null && <SavePill pct={pct} ar={ar} />}
            </View>
            <Text style={[s.big, s.bigUsed, dir]}>
              {fmtKRange(used)} <Text style={s.unit}>{egp}</Text>
            </Text>
            <Text style={[s.note, dir]}>{ar ? 'المتوسط' : 'Average'} {ltr(`${fmtPrice(used.avg)} ${egp}`)}</Text>
          </View>
        )}

        {/* New or used? — only meaningful with a new price */}
        {used && m.newPrice ? (
          <View style={s.card}>
            <Text style={[s.h2, dir]}>{ar ? 'جديد ولا مستعمل؟' : 'New or used?'}</Text>
            <View style={[s.cmp, row]}>
              <Text style={s.cmpK}>{ar ? 'جديد' : 'New'}</Text>
              <Text style={s.cmpV}>{ltr(`${fmtPrice(m.newPrice)} ${egp}`)}</Text>
            </View>
            <View style={[s.cmp, row]}>
              <Text style={[s.cmpK, s.labelUsed]}>{ar ? 'مستعمل' : 'Used'}</Text>
              <Text style={[s.cmpV, s.labelUsed]}>{ltr(`${fmtPrice(used.avg)} ${egp}`)}</Text>
            </View>
            {saving ? (
              <View style={s.saveBox}>
                <Text style={[s.saveText, dir]}>
                  {ar ? `بتوفّر حوالي ${fmtPrice(saving)} ج` : `You save about ${fmtPrice(saving)} EGP`}
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}

        {/* 90-day trend */}
        {m.history.length >= 2 && (
          <View style={s.card}>
            <Text style={[s.h2, dir]}>{ar ? 'آخر 90 يوم' : 'Last 90 days'}</Text>
            <TrendChart history={m.history} color={colors.heading} />
          </View>
        )}

        {/* Full range */}
        {used && (
          <View style={s.card}>
            <Text style={[s.h2, dir]}>
              {ar ? 'المستعمل بيتباع بكام؟' : 'What used sells for'}
              {variant ? <Text style={s.h2Sub}> · {variant.storage}</Text> : null}
            </Text>
            <PriceRangeBar used={used} ar={ar} />
          </View>
        )}

        <PriceFeedback
          key={variant?.storage ?? ''}
          modelId={m.modelId}
          storage={variant?.storage}
          shownLow={used?.low}
          shownHigh={used?.high}
          shownNew={m.newPrice}
        />
      </ScrollView>

      <View style={[s.sticky, row]}>
        <View style={s.flex}>
          <Button
            label={ar ? 'شوف الإعلانات ›' : 'See listings ›'}
            variant="dk"
            size="md"
            onPress={() => router.push({ pathname: '/(tabs)/products', params: { search: m.name } } as never)}
          />
        </View>
        <View style={s.flex}>
          <Button label={ar ? '+ بيع جهازك' : '+ Sell yours'} variant="y" size="md" onPress={() => router.push('/products/add' as never)} />
        </View>
      </View>
    </SafeAreaView>
  )
}

/** Simple line of daily averages; oldest on the left in both locales, like any chart. */
function TrendChart({ history, color }: { history: { day: string; avg: number }[]; color: string }) {
  const vals = history.map(h => h.avg)
  const min = Math.min(...vals)
  const max = Math.max(...vals)
  const span = max - min || 1
  const pad = 6
  const d = vals
    .map((v, i) => {
      const x = pad + (i / (vals.length - 1)) * (CHART_W - pad * 2)
      const y = pad + (1 - (v - min) / span) * (CHART_H - pad * 2)
      return `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
  return (
    <Svg width="100%" height={CHART_H} viewBox={`0 0 ${CHART_W} ${CHART_H}`} preserveAspectRatio="none">
      <Path d={d} stroke={color} strokeWidth={2.5} fill="none" strokeLinejoin="round" strokeLinecap="round" />
    </Svg>
  )
}

const makeStyles = (colors: ThemeColors, dark = false) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  center: { alignItems: 'center', justifyContent: 'center' },
  content: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xl * 2 },
  rowAr: { direction: 'ltr', flexDirection: 'row-reverse' },
  flex: { flex: 1 },
  hero: { backgroundColor: colors.hero, borderRadius: radius.xl, padding: spacing.lg },
  heroTitle: { fontFamily: fonts.black, fontSize: 22, lineHeight: 34, color: lightColors.card },
  heroSub: { fontFamily: fonts.bold, fontSize: 15, color: '#DEE2E8' },
  card: {
    backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, gap: spacing.xs,
    ...(dark ? { borderWidth: 1, borderColor: colors.border } : shadow.ss),
  },
  // Inner strip instead of borderTop, which pokes out past the rounded corners.
  strip: {
    position: 'absolute', top: 0, left: 0, right: 0, height: 4,
    borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg,
  },
  stripNew: { backgroundColor: colors.dk },
  stripUsed: { backgroundColor: colors.y },
  cardHd: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  label: { fontFamily: fonts.black, fontSize: 12.5 },
  labelNew: { color: colors.heading },
  labelUsed: { color: colors.yd },
  change: { fontFamily: fonts.black, fontSize: 12 },
  down: { color: colors.green },
  up: { color: '#B45309' },
  big: { fontFamily: fonts.black, fontSize: 28, lineHeight: 42, color: colors.heading },
  bigUsed: { color: colors.yd },
  unit: { fontFamily: fonts.bold, fontSize: 15, color: colors.muted },
  note: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.muted },
  h2: { fontFamily: fonts.black, fontSize: 15, color: colors.heading, marginBottom: spacing.xs },
  h2Sub: { fontFamily: fonts.bold, fontSize: 14, color: colors.muted },
  chips: { flexDirection: 'row', gap: spacing.xs, flexGrow: 1 },
  chip: {
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: radius.full,
    backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border,
  },
  chipOn: { backgroundColor: colors.dk, borderColor: colors.dk },
  chipText: { fontFamily: fonts.bold, fontSize: 13, color: colors.text },
  chipTextOn: { color: lightColors.card },
  cmp: {
    flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  cmpK: { fontFamily: fonts.bold, fontSize: 13.5, color: colors.text },
  cmpV: { fontFamily: fonts.black, fontSize: 14, color: colors.heading },
  saveBox: { marginTop: spacing.sm, backgroundColor: colors.greenBg, borderRadius: radius.md, padding: spacing.sm },
  saveText: { fontFamily: fonts.black, fontSize: 13.5, color: '#0B7A59' },
  sticky: {
    flexDirection: 'row', gap: spacing.sm, padding: spacing.md,
    backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.border,
  },
})

const themedStyles = { light: makeStyles(lightColors), dark: makeStyles(darkColors, true) }
