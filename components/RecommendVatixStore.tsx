import React, { useEffect, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native'
import { useAuth } from '@/contexts/auth'
import { useLocale } from '@/contexts/locale'
import { useLoginGate } from '@/contexts/loginGate'
import { colors, fonts, radius, spacing } from '@/constants/theme'
import {
  getVatixStoreRecommendations,
  recommendErrorText,
  recommendVatixStore,
  type VatixStoreRecommendSource,
  type VatixStoreRecommendSummary,
} from '@/lib/recommend'

interface Props {
  /** Store user id. */
  storeId: number
  source: VatixStoreRecommendSource
  /** block = boxed card, compact = small inline (chat header), dark = on a navy surface. */
  variant?: 'block' | 'compact' | 'dark'
  /** Applied to the outer wrapper — use for spacing so nothing renders when hidden. */
  style?: ViewStyle
  /** Compact variant sitting on a navy background. */
  onDark?: boolean
}

function countText(n: number, own: boolean, ar: boolean): string {
  if (own) {
    if (n === 0) return ar ? 'لسه محدش رشّح محلك' : 'No recommendations yet'
    return ar ? `${n} رشّحوا محلك` : `${n} recommended your store`
  }
  if (n === 0) return ar ? 'كن أول واحد يرشّحه' : 'Be the first to recommend'
  return ar ? `رشّحه ${n} شخص` : `Recommended by ${n}`
}

/** Recommend count + button for a store already on Vatix. Hidden when the feature flag is off. */
export function RecommendVatixStore({ storeId, source, variant = 'block', style, onDark = false }: Props) {
  const { isAuthenticated } = useAuth()
  const { locale, isRtl } = useLocale()
  const { requireLogin } = useLoginGate()
  const ar = locale === 'ar'
  const [s, setS] = useState<VatixStoreRecommendSummary | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    // Peripheral widget: on failure just stay hidden.
    getVatixStoreRecommendations(storeId, locale)
      .then(r => { if (alive) setS(r) })
      .catch(() => {})
    return () => { alive = false }
  }, [storeId, locale, isAuthenticated])

  if (!s?.enabled) return null

  const onRecommend = async () => {
    if (!requireLogin()) return
    if (busy || s.recommendedByMe) return
    setBusy(true)
    setError(null)
    try {
      const r = await recommendVatixStore(storeId, source)
      setS(prev => ({ ...(prev ?? s), ...r, enabled: true, recommendedByMe: true }))
    } catch (err) {
      if ((err as { body?: { reason?: string } })?.body?.reason === 'duplicate') {
        setS(prev => (prev ? { ...prev, recommendedByMe: true } : prev))
      } else setError(recommendErrorText(err, ar))
    } finally {
      setBusy(false)
    }
  }

  const dark = variant === 'dark' || onDark
  const done = s.recommendedByMe
  const label = done ? (ar ? '✓ رشّحته' : '✓ Recommended') : (ar ? '👍 رشّح المحل' : '👍 Recommend')
  const textAlign = isRtl ? 'right' : 'left'

  const button = !s.isOwn && (
    <Pressable
      onPress={onRecommend}
      disabled={busy || done}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.btn,
        variant === 'compact' && styles.btnCompact,
        done ? (dark ? styles.btnDoneDark : styles.btnDone) : dark ? styles.btnYellow : styles.btnNavy,
        pressed && { opacity: 0.85 },
      ]}
    >
      {busy ? (
        <ActivityIndicator size="small" color={dark && !done ? colors.dk : colors.white} />
      ) : (
        <Text
          style={[
            styles.btnText,
            variant === 'compact' && styles.btnTextCompact,
            { color: done ? (dark ? colors.white : colors.dk) : dark ? colors.dk : colors.white },
          ]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  )

  if (variant === 'compact') {
    return (
      <View style={[styles.compactRow, style]}>
        <Text style={[styles.compactCount, { color: dark ? 'rgba(255,255,255,0.75)' : colors.g500 }]}>
          👍 {s.count}
        </Text>
        {button}
        {!!error && <Text style={styles.compactError} numberOfLines={1}>{error}</Text>}
      </View>
    )
  }

  return (
    <View style={[styles.block, dark ? styles.blockDark : styles.blockLight, style]}>
      <View style={styles.blockText}>
        <Text style={[styles.count, { color: dark ? colors.white : colors.dk, textAlign }]}>
          👍 {countText(s.count, s.isOwn, ar)}
        </Text>
        {s.isOwn && !dark && (
          <Text style={[styles.hint, { textAlign }]}>
            {ar ? 'الترشيحات بتبان للزوار على صفحة محلك ومنتجاتك' : 'Shown to visitors on your store and product pages'}
          </Text>
        )}
        {!!error && <Text style={[styles.error, { textAlign }]}>{error}</Text>}
      </View>
      {button}
    </View>
  )
}

const styles = StyleSheet.create({
  block: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  blockLight: {
    backgroundColor: colors.yl,
    borderWidth: 1,
    borderColor: colors.y,
  },
  blockDark: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  blockText: { flex: 1, minWidth: 0 },
  count: { fontFamily: fonts.extraBold, fontSize: 13 },
  hint: { fontFamily: fonts.regular, fontSize: 11, color: colors.g500, marginTop: 2 },
  error: { fontFamily: fonts.semiBold, fontSize: 11, color: colors.red, marginTop: 2 },
  btn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 96,
  },
  btnCompact: { paddingHorizontal: 10, paddingVertical: 5, minWidth: 0 },
  btnNavy: { backgroundColor: colors.dk },
  btnYellow: { backgroundColor: colors.y },
  btnDone: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.g300 },
  btnDoneDark: { backgroundColor: 'transparent', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' },
  btnText: { fontFamily: fonts.bold, fontSize: 13 },
  btnTextCompact: { fontSize: 11 },
  compactRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 0 },
  compactCount: { fontFamily: fonts.bold, fontSize: 11 },
  compactError: { fontFamily: fonts.semiBold, fontSize: 10, color: colors.red, maxWidth: 120 },
})
