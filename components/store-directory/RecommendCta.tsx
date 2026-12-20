import { useMemo } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { router } from 'expo-router'
import { useLocale } from '@/contexts/locale'
import { useTheme } from '@/contexts/theme'
import { GIFT_ICON, giftLabel, type RecommendStatus } from '@/lib/recommend'
import { fonts, type ThemeColors } from '@/constants/theme'
import { GREEN, GREEN_BG, recommendRoute, type DirectoryFilter } from './shared'

interface CtaProps {
  /** Null for guests (or before it loads). */
  status: RecommendStatus | null
  required: number | null
  filter: DirectoryFilter
}

type Mode = 'claim' | 'again' | 'progress'

function ctaState({ status, required, filter }: CtaProps, ar: boolean) {
  const mode: Mode = status?.claimableRewards.length ? 'claim' : status?.currentReward ? 'again' : 'progress'
  const progress = Math.min(status?.progress ?? 0, required ?? 0)
  const count = required ? ` ${progress}/${required}` : ''
  const label = mode === 'claim'
    ? (ar ? '🎁 هديتك جاهزة، اختارها' : '🎁 Your gift is ready — pick it')
    : mode === 'again'
      ? (ar ? '⭐ رشّح محل كمان' : '⭐ Recommend another store')
      : (ar ? `⭐ رشّح محل وخد هدية${count}` : `⭐ Recommend a store, get a gift${count}`)
  // Claiming happens on the recommend screen; the form route carries the filter context.
  const go = () =>
    router.push(mode === 'claim'
      ? ('/recommend-store' as never)
      : recommendRoute({ locationId: filter.locationId, categoryId: filter.categoryId, src: 'directory' }))
  return { mode, progress, label, go }
}

function useCtaStyles() {
  const { colors } = useTheme()
  const { locale } = useLocale()
  const ar = locale === 'ar'
  const styles = useMemo(() => makeStyles(colors), [colors])
  const dirStyle = { textAlign: 'auto' as const, writingDirection: ar ? ('rtl' as const) : ('ltr' as const) }
  const rowDir = ar ? { direction: 'ltr' as const, flexDirection: 'row-reverse' as const } : null
  return { styles, ar, dirStyle, rowDir }
}

export function RecommendBanner(props: CtaProps) {
  const { styles, ar, dirStyle, rowDir } = useCtaStyles()
  const { status, required } = props
  const { mode, progress, label, go } = ctaState(props, ar)
  const gifts = (status?.gifts ?? []).filter((g) => g.available).slice(0, 4)
  const pct = required ? Math.round((progress / required) * 100) : 0
  return (
    <Pressable
      onPress={go}
      style={({ pressed }) => [styles.banner, mode === 'claim' && styles.bannerClaim, pressed && styles.pressed]}
    >
      <View style={[styles.bannerRow, rowDir]}>
        <Text style={[styles.bannerLabel, dirStyle]}>{label}</Text>
        <Text style={[styles.arrow, mode === 'claim' && styles.arrowClaim]}>{ar ? '←' : '→'}</Text>
      </View>
      {mode === 'progress' && required ? (
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${pct}%` }, ar && styles.fillRtl]} />
        </View>
      ) : null}
      {mode !== 'claim' && gifts.length > 0 && (
        <View style={[styles.gifts, rowDir]}>
          {gifts.map((g) => (
            <View key={g.type} style={styles.gift}>
              <Text style={styles.giftText}>{GIFT_ICON[g.type]} {giftLabel(g, ar)}</Text>
            </View>
          ))}
        </View>
      )}
    </Pressable>
  )
}

/** In-list card after the 3rd result. */
export function RecommendInlineCard(props: CtaProps) {
  const { styles, ar, dirStyle, rowDir } = useCtaStyles()
  const { mode, label, go } = ctaState(props, ar)
  return (
    <Pressable
      onPress={go}
      style={({ pressed }) => [styles.inline, rowDir, mode === 'claim' && styles.inlineClaim, pressed && styles.pressed]}
    >
      <View style={styles.inlineText}>
        <Text style={[styles.inlineLabel, dirStyle, mode === 'claim' && { color: GREEN }]}>{label}</Text>
        {mode !== 'claim' && (
          <Text style={[styles.inlineSub, dirStyle]}>
            {ar ? 'تعرف محل كويس مش هنا؟ رشّحه وساعد غيرك يلاقيه' : 'Know a good store that isn’t here? Recommend it'}
          </Text>
        )}
      </View>
      <View style={styles.goBtn}>
        <Text style={styles.goText}>{ar ? 'يلا' : 'Go'}</Text>
      </View>
    </Pressable>
  )
}

/** Floating pill shown while neither the banner nor the in-list card is on screen. */
export function RecommendPill(props: CtaProps) {
  const { styles, ar } = useCtaStyles()
  const { mode, label, go } = ctaState(props, ar)
  return (
    <View pointerEvents="box-none" style={styles.pillWrap}>
      <Pressable
        onPress={go}
        style={({ pressed }) => [styles.pill, mode === 'claim' && styles.bannerClaim, pressed && styles.pressed]}
      >
        <Text style={styles.pillText} numberOfLines={1}>{label}</Text>
      </Pressable>
    </View>
  )
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  banner: { borderRadius: 16, padding: 12, backgroundColor: colors.dk },
  bannerClaim: { backgroundColor: GREEN },
  bannerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  bannerLabel: { flex: 1, fontFamily: fonts.extraBold, fontSize: 14, color: colors.white },
  arrow: { fontFamily: fonts.bold, fontSize: 13, color: colors.y },
  arrowClaim: { color: colors.white },
  track: { height: 6, borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.18)', marginTop: 9, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.y, borderRadius: 6 },
  fillRtl: { alignSelf: 'flex-end' },
  gifts: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 9 },
  gift: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 30, backgroundColor: 'rgba(255,255,255,0.12)' },
  giftText: { fontFamily: fonts.bold, fontSize: 12, color: colors.white },
  inline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 16,
    padding: 12,
    backgroundColor: '#fff7dc',
    borderWidth: 1.5,
    borderColor: '#f5e3a6',
  },
  inlineClaim: { backgroundColor: GREEN_BG, borderColor: '#bfe5cd' },
  inlineText: { flex: 1 },
  inlineLabel: { fontFamily: fonts.extraBold, fontSize: 14, color: colors.dk },
  inlineSub: { fontFamily: fonts.regular, fontSize: 12, color: colors.g600, marginTop: 2 },
  goBtn: { backgroundColor: colors.y, borderRadius: 11, paddingHorizontal: 14, minHeight: 36, justifyContent: 'center' },
  goText: { fontFamily: fonts.bold, fontSize: 13, color: colors.dk },
  pillWrap: { position: 'absolute', left: 0, right: 0, bottom: 20, alignItems: 'center' },
  pill: {
    paddingVertical: 11,
    paddingHorizontal: 18,
    borderRadius: 30,
    backgroundColor: colors.dk,
    shadowColor: '#1A2540',
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  pillText: { fontFamily: fonts.extraBold, fontSize: 14, color: colors.white },
  pressed: { opacity: 0.9 },
})
