// Dashboard card for Pro clients: usage counters, a 3-day expiry warning, and a
// "Pro ended" card for two weeks after it lapses (no grace period).
// Mirrors the website components/pro-dashboard-card.tsx.
import React, { useMemo } from 'react'
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native'
import { router } from 'expo-router'
import { fonts, type ThemeColors } from '@/constants/theme'
import { useTheme } from '@/contexts/theme'
import { useLocale } from '@/contexts/locale'
import { Button } from '@/components/ui/Button'
import { ProBolt } from '@/components/ProBolt'
import { useMyLimits } from '@/hooks/useMyLimits'
import { useProStatus } from '@/hooks/useProStatus'
import { fmt } from '@/lib/storeValue'

const DAY = 86_400_000
const WARN_DAYS = 3
const ENDED_SHOW_DAYS = 14

const openPro = () => router.push('/dashboard/pro')

export function ProDashboardCard({ style }: { style?: StyleProp<ViewStyle> }) {
  const status = useProStatus()
  const { limits, isPro } = useMyLimits()
  const { locale } = useLocale()
  const { colors, isDark } = useTheme()
  const styles = useMemo(() => makeStyles(colors, isDark), [colors, isDark])
  if (!status?.enabled || !status.proUntil) return null

  const ar = locale === 'ar'
  const tx = (a: string, e: string) => (ar ? a : e)
  const n = (x: number) => fmt(x, locale)
  const rowDir = ar ? { direction: 'ltr' as const, flexDirection: 'row-reverse' as const } : null
  const dirStyle = { writingDirection: ar ? ('rtl' as const) : ('ltr' as const), textAlign: 'auto' as const }

  const left = new Date(status.proUntil).getTime() - Date.now()
  const date = new Date(status.proUntil).toLocaleDateString(ar ? 'ar-EG' : 'en-GB', { year: 'numeric', month: 'long', day: 'numeric' })

  if (!status.active && !isPro) {
    if (-left > ENDED_SHOW_DAYS * DAY) return null
    return (
      <View style={[styles.card, styles.ended, style]}>
        <View style={[styles.row, rowDir]}>
          <Text style={styles.bigIcon}>⏳</Text>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, dirStyle]}>{tx('اشتراك برو خلص', 'Your Pro plan has ended')}</Text>
            <Text style={[styles.body, dirStyle]}>
              {tx(
                `خلص يوم ${date}. رجعت لحدود الحساب العادي — جدّد عشان ترجع إعلاناتك الزيادة والعروض والمشترين.`,
                `It ended on ${date}. You're back on the regular limits — renew to get your extra listings, offers and buyers back.`,
              )}
            </Text>
          </View>
        </View>
        <Button label={tx('جدّد برو', 'Renew Pro')} size="sm" onPress={openPro} />
      </View>
    )
  }

  const daysLeft = Math.max(1, Math.ceil(left / DAY))
  const warn = left <= WARN_DAYS * DAY && !status.autoRenew
  const counters = [
    limits?.products && { icon: '📋', label: tx('إعلانات شغالة', 'Active listings'), used: limits.products.used, cap: limits.products.cap },
    limits?.offers && { icon: '🙋', label: tx('عروض الشهر ده', 'Offers this month'), used: limits.offers.used, cap: limits.offers.cap },
    limits?.leads && {
      icon: '🔓',
      label: tx('مشترين الشهر ده', 'Buyers this month'),
      used: limits.leads.freePerMonth - limits.leads.freeLeft,
      cap: limits.leads.freePerMonth,
    },
  ].filter(Boolean) as { icon: string; label: string; used: number; cap: number }[]

  return (
    <View style={[styles.card, styles.active, style]}>
      <View style={[styles.row, styles.between, rowDir]}>
        <View style={[styles.row, rowDir]}>
          <View style={[styles.chip, styles.row, rowDir, { gap: 4 }]}>
            <ProBolt size={13} color="#C98F00" />
            <Text style={styles.chipText}>{tx('برو', 'Pro')}</Text>
          </View>
          <Text style={styles.until}>{tx(`لحد ${date}`, `Until ${date}`)}</Text>
        </View>
        <Pressable onPress={openPro} hitSlop={8} accessibilityRole="link">
          <Text style={styles.manage}>{tx('إدارة الاشتراك', 'Manage plan')}</Text>
        </Pressable>
      </View>

      {counters.map((c) => {
        const full = c.used >= c.cap
        const pct = Math.min(100, c.cap ? (c.used / c.cap) * 100 : 0)
        return (
          <View key={c.label} style={styles.counter}>
            <View style={[styles.row, styles.between, rowDir]}>
              <Text style={[styles.counterLabel, dirStyle]}>
                {c.icon} {c.label}
              </Text>
              <Text style={styles.counterNum}>
                {n(c.used)} <Text style={styles.counterCap}>/ {n(c.cap)}</Text>
              </Text>
            </View>
            <View style={styles.bar}>
              <View style={[styles.barFill, { width: `${pct}%`, backgroundColor: full ? '#E4572E' : colors.y }, ar && styles.barFillRtl]} />
            </View>
          </View>
        )
      })}

      {warn && (
        <View style={[styles.warn, rowDir]}>
          <Text style={[styles.warnText, dirStyle]}>
            ⏰{' '}
            {ar
              ? `باقي ${n(daysLeft)} ${daysLeft === 1 ? 'يوم' : daysLeft === 2 ? 'يومين' : 'أيام'} على برو`
              : `${daysLeft} day${daysLeft === 1 ? '' : 's'} of Pro left`}
          </Text>
          <Button label={tx('جدّد دلوقتي', 'Renew now')} size="sm" fullWidth={false} onPress={openPro} />
        </View>
      )}
    </View>
  )
}

function makeStyles(c: ThemeColors, isDark: boolean) {
  return StyleSheet.create({
    card: { borderRadius: 18, padding: 14, gap: 10, borderWidth: 1.5 },
    active: { borderColor: '#E9C46A', backgroundColor: c.card },
    ended: { borderColor: '#F3B4A0', backgroundColor: isDark ? 'rgba(228,87,46,0.12)' : '#FFF6F2' },
    row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    between: { justifyContent: 'space-between' },
    bigIcon: { fontSize: 28 },
    title: { fontFamily: fonts.black, fontSize: 15, color: c.heading },
    body: { fontFamily: fonts.semiBold, fontSize: 12.5, lineHeight: 20, color: isDark ? c.muted : c.g600 },
    chip: {
      backgroundColor: '#FFF7E0',
      borderWidth: 1,
      borderColor: '#E9C46A',
      borderRadius: 999,
      paddingHorizontal: 12,
      paddingVertical: 2,
    },
    chipText: { color: '#8A5A00', fontFamily: fonts.black, fontSize: 13 },
    until: { fontFamily: fonts.bold, fontSize: 12.5, color: isDark ? c.muted : c.g600 },
    manage: { fontFamily: fonts.extraBold, fontSize: 12.5, color: c.heading, textDecorationLine: 'underline' },
    counter: { backgroundColor: isDark ? c.placeholder : c.g100, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, gap: 6 },
    counterLabel: { fontFamily: fonts.bold, fontSize: 12, color: c.muted },
    counterNum: { fontFamily: fonts.black, fontSize: 16, color: c.heading },
    counterCap: { fontFamily: fonts.bold, fontSize: 12, color: c.muted },
    bar: { height: 5, borderRadius: 99, backgroundColor: isDark ? c.border : c.g200, overflow: 'hidden' },
    barFill: { height: '100%', borderRadius: 99 },
    barFillRtl: { alignSelf: 'flex-end' },
    warn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
      padding: 10,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: '#F3B4A0',
      backgroundColor: isDark ? 'rgba(228,87,46,0.12)' : '#FFF6F2',
    },
    warnText: { flex: 1, fontFamily: fonts.extraBold, fontSize: 12.5, color: isDark ? '#F3A27F' : '#B4380B' },
  })
}
