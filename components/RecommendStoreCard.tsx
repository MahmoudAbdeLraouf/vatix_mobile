// Dashboard card for «رشّح محل»: progress toward the next gift, or a nudge to pick
// an unlocked one. Hidden when the feature is off or the status can't load.
import React, { useCallback, useMemo, useState } from 'react'
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native'
import { router, useFocusEffect } from 'expo-router'
import { fonts, type ThemeColors } from '@/constants/theme'
import { useTheme } from '@/contexts/theme'
import { useLocale } from '@/contexts/locale'
import { Button } from '@/components/ui/Button'
import { getRecommendStatus, type RecommendStatus } from '@/lib/recommend'
import { fmt } from '@/lib/storeValue'

const openRecommend = () => router.push('/recommend-store' as never)

export function RecommendStoreCard({ style }: { style?: StyleProp<ViewStyle> }) {
  const [status, setStatus] = useState<RecommendStatus | null>(null)
  const { locale } = useLocale()
  const { colors, isDark } = useTheme()
  const styles = useMemo(() => makeStyles(colors, isDark), [colors, isDark])

  useFocusEffect(
    useCallback(() => {
      let cancelled = false
      getRecommendStatus()
        .then((s) => { if (!cancelled) setStatus(s) })
        // Optional promo card: on failure keep the last status (or stay hidden).
        .catch(() => {})
      return () => { cancelled = true }
    }, []),
  )

  if (!status?.enabled || !status.required) return null

  const ar = locale === 'ar'
  const tx = (a: string, e: string) => (ar ? a : e)
  const n = (x: number) => fmt(x, locale)
  const rowDir = ar ? { direction: 'ltr' as const, flexDirection: 'row-reverse' as const } : null
  const dirStyle = { writingDirection: ar ? ('rtl' as const) : ('ltr' as const), textAlign: 'auto' as const }

  const { required } = status
  const progress = Math.min(status.progress, required)
  const claimable = status.claimableRewards.length > 0
  const rewardTaken = !claimable && !!status.currentReward
  const left = required - progress
  const periodWord = status.period.mode === 'week' ? tx('الأسبوع', 'this week') : tx('الشهر', 'this month')

  const line = claimable
    ? tx('هديتك جاهزة — اختارها دلوقتي 🎉', 'Your gift is ready — pick it now 🎉')
    : rewardTaken
      ? tx(`خدت هدية ${periodWord} ✔`, `You got your gift ${periodWord} ✔`)
      : tx(`فاضل ${n(left)} ترشيحات وتاخد هدية 🎁`, `${left} more recommendations to earn a gift 🎁`)

  const pct = rewardTaken ? 100 : (progress / required) * 100

  return (
    <View style={[styles.card, claimable && styles.claimable, style]}>
      <View style={[styles.row, rowDir]}>
        <Text style={styles.bigIcon}>🏪</Text>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[styles.title, dirStyle]}>{tx('رشّح محل وخد هدية', 'Recommend a store, get a gift')}</Text>
          <Text style={[styles.body, dirStyle]}>{line}</Text>
        </View>
      </View>

      {!claimable && (
        <View style={[styles.row, rowDir]}>
          <View style={styles.bar}>
            <View style={[styles.barFill, { width: `${pct}%` }, ar && styles.barFillRtl]} />
          </View>
          <Text style={styles.count}>
            {n(rewardTaken ? required : progress)}/{n(required)}
          </Text>
        </View>
      )}

      <Button
        label={claimable ? tx('اختار هديتك', 'Pick your gift') : tx('رشّح محل', 'Recommend a store')}
        variant={claimable ? 'y' : 'outline'}
        size="sm"
        onPress={openRecommend}
      />
    </View>
  )
}

function makeStyles(c: ThemeColors, isDark: boolean) {
  return StyleSheet.create({
    card: { borderRadius: 18, padding: 14, gap: 10, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
    claimable: { borderWidth: 1.5, borderColor: c.y },
    row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    bigIcon: { fontSize: 28 },
    title: { fontFamily: fonts.black, fontSize: 15, color: c.heading },
    body: { fontFamily: fonts.semiBold, fontSize: 12.5, lineHeight: 20, color: isDark ? c.muted : c.g600 },
    bar: { flex: 1, height: 6, borderRadius: 99, backgroundColor: isDark ? c.border : c.g200, overflow: 'hidden' },
    barFill: { height: '100%', borderRadius: 99, backgroundColor: c.y },
    barFillRtl: { alignSelf: 'flex-end' },
    count: { fontFamily: fonts.black, fontSize: 13, color: c.heading },
  })
}
