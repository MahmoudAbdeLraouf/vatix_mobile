import { useCallback, useEffect, useMemo, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useLocale } from '@/contexts/locale'
import { useTheme } from '@/contexts/theme'
import { Button } from '@/components/ui/Button'
import {
  formatRecommendDate,
  getMyRecommendations,
  rejectReasonText,
  storeStatusText,
  type MyRecommendation,
  type RecommendStoreStatus,
} from '@/lib/recommend'
import { colors as raw, fonts, radius, spacing, type ThemeColors } from '@/constants/theme'

const PILL: Record<RecommendStoreStatus, { bg: string; fg: string }> = {
  new: { bg: raw.g200, fg: raw.g700 },
  contacted: { bg: '#EAF3FF', fg: '#0B4FBF' },
  joined: { bg: '#E7F8EE', fg: '#15803D' },
  rejected: { bg: '#FEF2F2', fg: '#B91C1C' },
}

export function MyRecommendations({ refreshKey }: { refreshKey: number }) {
  const { locale } = useLocale()
  const ar = locale === 'ar'
  const { colors } = useTheme()
  const styles = useMemo(() => makeStyles(colors), [colors])
  const dirStyle = { textAlign: 'auto' as const, writingDirection: ar ? ('rtl' as const) : ('ltr' as const) }
  const rowDir = ar ? ({ direction: 'ltr' as const, flexDirection: 'row-reverse' as const }) : null

  const [items, setItems] = useState<MyRecommendation[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState(false)

  const load = useCallback(async (p: number) => {
    const res = await getMyRecommendations(p)
    if (!res) return
    setItems((prev) => (p === 1 ? res.items : [...prev, ...res.items]))
    setTotal(res.total)
    setPage(p)
  }, [])

  useEffect(() => {
    setError(false)
    load(1).catch(() => setError(true))
  }, [load, refreshKey])

  const more = async () => {
    setLoadingMore(true)
    try {
      await load(page + 1)
    } catch {
      setError(true)
    } finally {
      setLoadingMore(false)
    }
  }

  if (error && items.length === 0) {
    return (
      <View style={styles.card}>
        <Text style={[styles.muted, dirStyle]}>{ar ? 'مقدرناش نحمّل ترشيحاتك.' : "Couldn't load your recommendations."}</Text>
        <Button label={ar ? 'جرّب تاني' : 'Retry'} variant="outline" size="sm" onPress={() => load(1).then(() => setError(false), () => setError(true))} />
      </View>
    )
  }
  if (items.length === 0) return null

  return (
    <View style={styles.card}>
      <Text style={[styles.title, dirStyle]}>{ar ? `ترشيحاتي (${total})` : `My recommendations (${total})`}</Text>
      {items.map((r, i) => (
        <View key={r.id} style={[styles.row, rowDir, i > 0 && styles.rowBorder]}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[styles.name, dirStyle]} numberOfLines={1}>{r.name}</Text>
            <Text style={[styles.muted, dirStyle]}>{formatRecommendDate(r.createdAt, ar)}</Text>
            {!r.counted && <Text style={[styles.muted, dirStyle]}>{rejectReasonText(r.rejectReason, ar)}</Text>}
            {r.pageCheckStatus === 'verified' && <Text style={[styles.muted, dirStyle, { color: '#0B4FBF', fontFamily: fonts.bold }]}>{ar ? 'صفحة متأكدة ✓' : 'Page verified ✓'}</Text>}
          </View>
          <View style={[styles.pill, { backgroundColor: PILL[r.storeStatus].bg }]}>
            <Text style={[styles.pillText, { color: PILL[r.storeStatus].fg }]}>{storeStatusText(r.storeStatus, ar)}</Text>
          </View>
        </View>
      ))}
      {items.length < total && (
        <Button label={ar ? 'اعرض أكتر' : 'Show more'} variant="outline" size="sm" loading={loadingMore} onPress={more} />
      )}
    </View>
  )
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.card,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.md,
      gap: spacing.sm,
    },
    title: { fontFamily: fonts.black, fontSize: 16, color: colors.heading },
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm },
    rowBorder: { borderTopWidth: 1, borderTopColor: colors.border },
    name: { fontFamily: fonts.bold, fontSize: 14, color: colors.text },
    muted: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
    pill: { paddingVertical: 3, paddingHorizontal: 10, borderRadius: 999 },
    pillText: { fontFamily: fonts.bold, fontSize: 11 },
  })
