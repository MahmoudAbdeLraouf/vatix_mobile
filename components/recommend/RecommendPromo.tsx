// «رشّح محل» promo cards outside the store directory: grid card, yellow strip, Bro request strip,
// and the stores-page ghost card. One shared state: settings gate, the user's period progress,
// and a 3-day ✕ dismiss that hides every placement at once.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { router, useFocusEffect } from 'expo-router'
import * as SecureStore from 'expo-secure-store'
import { useAuth } from '@/contexts/auth'
import { useLocale } from '@/contexts/locale'
import { useTheme } from '@/contexts/theme'
import { useSiteSettings } from '@/hooks/useSiteSettings'
import { getRecommendStatus, type RecommendStatus } from '@/lib/recommend'
import { trackRecommend, type RecommendPlace } from '@/lib/analytics'
import { recommendRoute } from '@/components/store-directory/shared'
import { fonts, type ThemeColors } from '@/constants/theme'

export type { RecommendPlace }

const NAVY = '#1A2540'
const DISMISS_KEY = 'recommend_promo_dismissed_until'
const DISMISS_MS = 3 * 24 * 60 * 60 * 1000
const STATUS_TTL_MS = 30_000

// ─── Dismiss (shared across mounted screens) ────────────────────────────────

let dismissedUntil: number | undefined
let dismissLoad: Promise<void> | null = null
const dismissListeners = new Set<() => void>()

function loadDismiss() {
  dismissLoad ??= SecureStore.getItemAsync(DISMISS_KEY)
    .then((v) => { dismissedUntil = Number(v) || 0 })
    .catch(() => { dismissedUntil = 0 })
    .finally(() => dismissListeners.forEach((l) => l()))
  return dismissLoad
}

function dismissForAll() {
  dismissedUntil = Date.now() + DISMISS_MS
  SecureStore.setItemAsync(DISMISS_KEY, String(dismissedUntil)).catch(() => {})
  dismissListeners.forEach((l) => l())
}

function useDismissed() {
  const [, bump] = useState(0)
  useEffect(() => {
    const l = () => bump((n) => n + 1)
    dismissListeners.add(l)
    void loadDismiss()
    return () => { dismissListeners.delete(l) }
  }, [])
  // Unknown until SecureStore answers — treat as dismissed so the card never flashes.
  return dismissedUntil === undefined || dismissedUntil > Date.now()
}

// ─── Status cache ───────────────────────────────────────────────────────────

let statusCache: { userId: number; at: number; status: RecommendStatus | null } | null = null

function useRecommendStatus(userId: number | null) {
  const [status, setStatus] = useState<RecommendStatus | null | undefined>(() =>
    userId && statusCache?.userId === userId ? statusCache.status : undefined,
  )
  useFocusEffect(
    useCallback(() => {
      if (!userId) return
      if (statusCache?.userId === userId && Date.now() - statusCache.at < STATUS_TTL_MS) {
        setStatus(statusCache.status)
        return
      }
      let live = true
      getRecommendStatus()
        .then((s) => {
          statusCache = { userId, at: Date.now(), status: s }
          if (live) setStatus(s)
        })
        .catch(() => { if (live) setStatus((prev) => prev ?? null) })
      return () => { live = false }
    }, [userId]),
  )
  return userId ? status : undefined
}

// ─── Shared hook ────────────────────────────────────────────────────────────

type PromoState =
  | { kind: 'guest' }
  | { kind: 'progress'; progress: number; required: number }
  | { kind: 'claim'; required: number }

export function useRecommendPromo(place: RecommendPlace, enabled = true) {
  const settings = useSiteSettings()
  const { user, loading } = useAuth()
  const dismissed = useDismissed()
  const status = useRecommendStatus(user?.id ?? null)

  let state: PromoState | null = null
  const storeBlocked = !!user?.isStore && place !== 'stores'
  if (enabled && settings?.storeRecommendEnabled && !dismissed && !loading && !storeBlocked) {
    if (!user) state = { kind: 'guest' }
    else if (status && status.enabled) {
      if (status.claimableRewards.length > 0) state = { kind: 'claim', required: status.required }
      // Gift already taken this period → hidden until the next one.
      else if (!status.currentReward) {
        state = { kind: 'progress', progress: Math.min(status.progress, status.required), required: status.required }
      }
    }
  }

  const viewed = useRef(false)
  useEffect(() => {
    if (state && !viewed.current) {
      viewed.current = true
      trackRecommend('view', place)
    }
  }, [state, place])

  const open = useCallback(() => {
    trackRecommend('click', place)
    router.push(place === 'stores' && state?.kind !== 'claim'
      ? recommendRoute({ src: 'directory' })
      : ('/recommend-store' as never))
  }, [place, state?.kind])

  const dismiss = useCallback(() => {
    trackRecommend('dismiss', place)
    dismissForAll()
  }, [place])

  return { state, open, dismiss }
}

function progressLine(state: PromoState, ar: boolean, long: boolean) {
  if (state.kind === 'guest') return ar ? 'سجّل دخول وابدأ ترشّح.' : 'Sign in and start recommending.'
  if (state.kind === 'claim') {
    return ar ? `كمّلت ${state.required} ترشيحات` : `You made ${state.required} recommendations`
  }
  const left = state.required - state.progress
  const tail = long ? (ar ? ' وتاخد هديتك' : ' to get your gift') : ''
  if (state.progress === 0) {
    return ar ? `${state.required} ترشيحات وتاخد هدية` : `${state.required} recommendations get you a gift`
  }
  if (left === 1) return ar ? `فاضلك ترشيح واحد${tail}` : `One more recommendation${tail}`
  if (left === 2) return ar ? `فاضلك ترشيحين${tail}` : `Two more recommendations${tail}`
  return ar ? `فاضلك ${left} ترشيحات${tail}` : `${left} more recommendations${tail}`
}

function useLook() {
  const { colors } = useTheme()
  const { locale } = useLocale()
  const ar = locale === 'ar'
  const styles = useMemo(() => makeStyles(colors), [colors])
  const dirStyle = { textAlign: 'auto' as const, writingDirection: ar ? ('rtl' as const) : ('ltr' as const) }
  const rowDir = ar ? { direction: 'ltr' as const, flexDirection: 'row-reverse' as const } : null
  return { styles, ar, dirStyle, rowDir }
}

/** Segmented bar; past 10 steps it collapses to one continuous bar. */
function Segments({ progress, required, mini, dark }: { progress: number; required: number; mini?: boolean; dark?: boolean }) {
  const { styles, ar, rowDir } = useLook()
  const off = mini && !dark ? styles.segOffMini : styles.segOff
  if (required > 10) {
    const pct = Math.round((progress / required) * 100)
    return (
      <View style={[mini ? styles.segsMini : styles.segs]}>
        <View style={[styles.seg, mini && styles.segThin, dark && styles.segHair, off, { overflow: 'hidden' }]}>
          <View style={[styles.segFill, { width: `${pct}%` }, ar && { alignSelf: 'flex-end' }]} />
        </View>
      </View>
    )
  }
  return (
    <View style={[mini ? styles.segsMini : styles.segs, rowDir]}>
      {Array.from({ length: required }, (_, i) => (
        <View key={i} style={[styles.seg, mini && styles.segThin, dark && styles.segHair, i < progress ? styles.segOn : off]} />
      ))}
    </View>
  )
}

function CloseX({ onPress, light }: { onPress: () => void; light?: boolean }) {
  const { styles, ar } = useLook()
  return (
    <Pressable
      onPress={onPress}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={ar ? 'إخفاء' : 'Hide'}
      style={[light ? styles.xLight : styles.xStrip, ar ? { left: light ? 0 : -8 } : { right: light ? 0 : -8 }]}
    >
      <Text style={light ? styles.xLightText : styles.xStripText}>✕</Text>
    </Pressable>
  )
}

// ─── Grid card (/products after the 8th result) ─────────────────────────────

export function RecommendGridCard() {
  const { styles, ar, dirStyle, rowDir } = useLook()
  const { state, open, dismiss } = useRecommendPromo('grid')
  if (!state) return null
  const claim = state.kind === 'claim'
  const sub = state.kind === 'progress'
    ? progressLine(state, ar, false)
    : claim
      ? (ar ? `كمّلت ${state.required} من ${state.required}` : `${state.required} of ${state.required} done`)
      : progressLine(state, ar, false)
  return (
    <Pressable
      onPress={open}
      accessibilityRole="button"
      style={({ pressed }) => [styles.slim, rowDir, claim && styles.gridClaim, pressed && styles.pressed]}
    >
      <View style={styles.slimGlow} pointerEvents="none" />
      <View style={styles.slimTile}>
        <Text style={styles.slimTileText}>{claim ? '🎉' : '🎁'}</Text>
      </View>
      <View style={styles.stripText}>
        <Text style={[styles.slimTitle, dirStyle]} numberOfLines={1}>
          {claim ? (ar ? 'هديتك جاهزة! ' : 'Your gift is ready! ') : (ar ? 'تعرف محل كويس؟ ' : 'Know a good store? ')}
          <Text style={styles.slimEm}>
            {claim ? (ar ? 'اختارها' : 'Pick it') : (ar ? 'رشّحه وخد هدية' : 'Get a gift')}
          </Text>
        </Text>
        {state.kind === 'progress' && (
          <View style={styles.slimSegs}>
            <Segments progress={state.progress} required={state.required} mini dark />
          </View>
        )}
        <Text style={[styles.slimSub, dirStyle]} numberOfLines={1}>{sub}</Text>
      </View>
      <View style={styles.slimGo}>
        <Text style={styles.slimGoText}>
          {claim ? (ar ? 'اختار هديتك' : 'Pick gift') : (ar ? 'رشّح' : 'Recommend')}
        </Text>
      </View>
      <CloseX onPress={dismiss} light />
    </Pressable>
  )
}

// ─── Yellow strip (PDP under the seller box, empty search) ──────────────────

export function RecommendStrip({ place, title }: { place: 'pdp' | 'empty'; title: { ar: string; en: string } }) {
  const { styles, ar, dirStyle, rowDir } = useLook()
  const { state, open, dismiss } = useRecommendPromo(place)
  if (!state) return null
  const claim = state.kind === 'claim'
  const sub = claim || state.kind === 'guest' || state.progress === 0
    ? (claim ? progressLine(state, ar, false) : ar ? 'رشّحه وخد هدية' : 'Recommend it, get a gift')
    : progressLine(state, ar, true)
  return (
    <View style={[styles.strip, rowDir, claim && styles.stripClaim]}>
      <View style={styles.stripIcon}>
        <Text style={styles.stripIconText}>{claim ? '🎉' : '🎁'}</Text>
      </View>
      <View style={styles.stripText}>
        <Text style={[styles.stripTitle, dirStyle]}>
          {claim ? (ar ? 'هديتك جاهزة!' : 'Your gift is ready!') : ar ? title.ar : title.en}
        </Text>
        <Text style={[styles.stripSub, dirStyle]}>{sub}</Text>
        {state.kind === 'progress' && state.progress > 0 && (
          <View style={[styles.miniWrap, ar ? styles.selfEnd : styles.selfStart]}>
            <Segments progress={state.progress} required={state.required} mini />
          </View>
        )}
      </View>
      <Pressable onPress={open} style={({ pressed }) => [styles.stripGo, claim && styles.stripGoClaim, pressed && styles.pressed]}>
        <Text style={[styles.stripGoText, claim && styles.stripGoClaimText]}>
          {claim ? (ar ? 'اختار هديتك' : 'Pick your gift') : (ar ? 'رشّح' : 'Recommend')}
        </Text>
      </Pressable>
      <CloseX onPress={dismiss} />
    </View>
  )
}

// ─── Bro request strip (while waiting for the first offer) ──────────────────

export function RecommendRequestStrip({ model }: { model: string }) {
  const { styles, ar, dirStyle, rowDir } = useLook()
  const { state, open, dismiss } = useRecommendPromo('request')
  if (!state) return null
  const claim = state.kind === 'claim'
  return (
    <View style={[styles.request, claim && styles.gridClaim]}>
      <View style={styles.glow} pointerEvents="none" />
      <CloseX onPress={dismiss} light />
      <View style={[styles.requestRow, rowDir]}>
        <View style={styles.giftTileSm}>
          <Text style={styles.giftTileSmText}>{claim ? '🎉' : '🎁'}</Text>
        </View>
        <View style={styles.requestText}>
          {claim ? (
            <Text style={[styles.requestTitle, dirStyle]}>{ar ? 'هديتك جاهزة!' : 'Your gift is ready!'}</Text>
          ) : (
            <Text style={[styles.requestTitle, dirStyle]}>
              {ar ? 'تعرف محل عنده ' : 'Know a store that has '}
              <Text style={styles.requestEm}>{model}</Text>
              {ar ? '؟' : '?'}
            </Text>
          )}
          <Text style={[styles.requestSub, dirStyle]}>
            {claim
              ? progressLine(state, ar, false)
              : state.kind === 'guest'
                ? progressLine(state, ar, false)
                : ar ? 'رشّحه وخد هدية' : 'Recommend it, get a gift'}
          </Text>
        </View>
      </View>
      {state.kind !== 'guest' && (
        <Segments progress={claim ? state.required : state.progress} required={state.required} />
      )}
      <Pressable onPress={open} style={({ pressed }) => [styles.btn, styles.requestBtn, pressed && styles.pressed]}>
        <Text style={styles.btnText}>
          {claim ? (ar ? 'اختار هديتك' : 'Pick your gift') : (ar ? '🎁 رشّح محل' : '🎁 Recommend a store')}
        </Text>
      </Pressable>
    </View>
  )
}

// ─── Stores page: ghost card + sample cards ─────────────────────────────────

const SAMPLES = [
  {
    initial: { ar: 'ح', en: 'H' },
    color: '#E8590C',
    name: { ar: 'الحرمين للإلكترونيات', en: 'El Haramein Electronics' },
    area: { ar: 'المعادي · إلكترونيات', en: 'Maadi · Electronics' },
    count: 12,
    countLabel: { ar: 'شخص رشّحه', en: 'people recommended it' },
    quote: { ar: '«أمين جدًا وأسعاره كويسة»', en: '“Very honest, fair prices”' },
  },
  {
    initial: { ar: 'ت', en: 'T' },
    color: '#0CA678',
    name: { ar: 'تك زون', en: 'Tech Zone' },
    area: { ar: 'الدقي · لابتوب وكمبيوتر', en: 'Dokki · Laptops & PCs' },
    count: 7,
    countLabel: { ar: 'أشخاص رشّحوه', en: 'people recommended it' },
    quote: { ar: '«اشتريت منه لابتوب وكان زي ما قال بالظبط»', en: '“Bought a laptop, exactly as described”' },
  },
]

export function RecommendStoresGhost() {
  const { styles, ar, dirStyle, rowDir } = useLook()
  const { state, open, dismiss } = useRecommendPromo('stores')
  if (!state) return null
  const claim = state.kind === 'claim'
  const l = (s: { ar: string; en: string }) => (ar ? s.ar : s.en)
  return (
    <View style={styles.storesStack}>
      <View style={[styles.ghost, claim && styles.ghostClaim]}>
        <CloseX onPress={dismiss} />
        <View style={styles.plus}>
          <Text style={styles.plusText}>{claim ? '🎉' : '+'}</Text>
        </View>
        <Text style={styles.ghostTitle}>
          {claim ? (ar ? 'هديتك جاهزة!' : 'Your gift is ready!') : (ar ? 'محلك المفضّل مش هنا؟' : 'Your favorite store isn’t here?')}
        </Text>
        <Text style={styles.ghostSub}>
          {claim
            ? progressLine(state, ar, false)
            : ar ? 'رشّحه وخلّيه يظهر هنا، وخد هدية' : 'Recommend it so it shows up here, and get a gift'}
        </Text>
        {state.kind === 'progress' && state.progress > 0 && (
          <View style={styles.ghostProg}>
            <Segments progress={state.progress} required={state.required} mini />
            <Text style={styles.ghostProgText}>{progressLine(state, ar, false)}</Text>
          </View>
        )}
        <Pressable onPress={open} style={({ pressed }) => [styles.btn, styles.ghostBtn, pressed && styles.pressed]}>
          <Text style={styles.btnText}>
            {claim ? (ar ? 'اختار هديتك' : 'Pick your gift') : (ar ? '🎁 رشّح محل' : '🎁 Recommend a store')}
          </Text>
        </Pressable>
      </View>
      {!claim && SAMPLES.map((s) => (
        <View key={s.count} style={styles.sample}>
          <View style={[styles.sampleTag, ar ? { left: 9 } : { right: 9 }]}>
            <Text style={styles.sampleTagText}>{ar ? 'مثال' : 'Example'}</Text>
          </View>
          <View style={[styles.sampleRow, rowDir]}>
            <View style={[styles.avatar, { backgroundColor: s.color }]}>
              <Text style={styles.avatarText}>{l(s.initial)}</Text>
            </View>
            <View style={styles.sampleInfo}>
              <Text style={[styles.sampleName, dirStyle]}>{l(s.name)}</Text>
              <Text style={[styles.sampleArea, dirStyle]}>{l(s.area)}</Text>
            </View>
          </View>
          <View style={[styles.sampleBig, rowDir]}>
            <Text style={styles.sampleCount}>{s.count}</Text>
            <Text style={styles.sampleCountLabel}>{l(s.countLabel)}</Text>
          </View>
          <Text style={[styles.sampleQuote, dirStyle]}>{l(s.quote)}</Text>
        </View>
      ))}
    </View>
  )
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  pressed: { opacity: 0.9 },
  selfStart: { alignSelf: 'flex-start' },
  selfEnd: { alignSelf: 'flex-end' },

  // Navy surfaces
  slim: {
    flexDirection: 'row', alignItems: 'center', gap: 11, borderRadius: 14, overflow: 'hidden',
    paddingVertical: 11, paddingHorizontal: 12, backgroundColor: NAVY, marginTop: 16,
  },
  gridClaim: { borderWidth: 2, borderColor: colors.y },
  slimGlow: {
    position: 'absolute', width: 140, height: 140, borderRadius: 70,
    backgroundColor: 'rgba(245,184,0,0.14)', bottom: -80, left: -50,
  },
  slimTile: {
    width: 40, height: 40, borderRadius: 12, backgroundColor: colors.y,
    alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-6deg' }],
  },
  slimTileText: { fontSize: 20 },
  slimTitle: { fontFamily: fonts.extraBold, fontSize: 13.5, color: colors.white },
  slimEm: { color: colors.y },
  slimSegs: { marginTop: 5, marginBottom: 3 },
  slimSub: { fontFamily: fonts.bold, fontSize: 11, color: 'rgba(255,255,255,0.75)' },
  slimGo: { backgroundColor: colors.y, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 13 },
  slimGoText: { fontFamily: fonts.extraBold, fontSize: 12.5, color: NAVY },
  glow: {
    position: 'absolute', width: 220, height: 220, borderRadius: 110,
    backgroundColor: 'rgba(245,184,0,0.14)', bottom: -110, left: -80,
  },
  segs: { flexDirection: 'row', gap: 5, marginTop: 4, marginBottom: 6 },
  segsMini: { flexDirection: 'row', gap: 3 },
  seg: { flex: 1, height: 7, borderRadius: 9 },
  segThin: { height: 5 },
  segHair: { height: 4 },
  segOn: { backgroundColor: colors.y },
  segOff: { backgroundColor: 'rgba(255,255,255,0.18)' },
  segOffMini: { backgroundColor: '#f3e3a6' },
  segFill: { height: '100%', backgroundColor: colors.y, borderRadius: 9 },
  btn: {
    height: 38, borderRadius: 11, backgroundColor: colors.y,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16,
  },
  btnText: { fontFamily: fonts.extraBold, fontSize: 13.5, color: NAVY },
  xLight: {
    position: 'absolute', top: 0, zIndex: 2, width: 22, height: 22, borderBottomEndRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center',
  },
  xLightText: { fontSize: 9, color: '#c8d3e6' },

  // Yellow strip
  strip: {
    flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 14,
    paddingVertical: 11, paddingHorizontal: 13, backgroundColor: '#fffbea',
    borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#f5cf4d',
  },
  stripClaim: { borderStyle: 'solid', borderColor: colors.y, backgroundColor: '#fff8d6' },
  stripIcon: {
    width: 38, height: 38, borderRadius: 11, backgroundColor: colors.y,
    alignItems: 'center', justifyContent: 'center',
  },
  stripIconText: { fontSize: 19 },
  stripText: { flex: 1, minWidth: 0 },
  stripTitle: { fontFamily: fonts.extraBold, fontSize: 13.5, color: NAVY },
  stripSub: { fontFamily: fonts.regular, fontSize: 12, color: colors.g600 },
  miniWrap: { width: 120, marginTop: 5 },
  stripGo: { backgroundColor: NAVY, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 14 },
  stripGoClaim: { backgroundColor: colors.y },
  stripGoText: { fontFamily: fonts.extraBold, fontSize: 12.5, color: colors.white },
  stripGoClaimText: { color: NAVY },
  xStrip: {
    position: 'absolute', top: -8, zIndex: 2, width: 20, height: 20, borderRadius: 10,
    backgroundColor: colors.white, borderWidth: 1, borderColor: colors.g300,
    alignItems: 'center', justifyContent: 'center',
  },
  xStripText: { fontSize: 10, color: colors.g600 },

  // Bro request strip
  request: { borderRadius: 14, padding: 14, backgroundColor: NAVY, overflow: 'hidden', gap: 10 },
  requestRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  giftTileSm: {
    width: 44, height: 44, borderRadius: 13, backgroundColor: colors.y,
    alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-6deg' }],
  },
  giftTileSmText: { fontSize: 21 },
  requestText: { flex: 1, minWidth: 0 },
  requestTitle: { fontFamily: fonts.extraBold, fontSize: 14.5, color: colors.white },
  requestEm: { color: colors.y },
  requestSub: { fontFamily: fonts.regular, fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
  requestBtn: { alignSelf: 'stretch' },

  // Stores ghost + samples
  storesStack: { gap: 10 },
  ghost: {
    borderRadius: 14, padding: 16, borderWidth: 2, borderStyle: 'dashed', borderColor: '#f5cf4d',
    backgroundColor: colors.card, alignItems: 'center', gap: 6,
  },
  ghostClaim: { borderStyle: 'solid', borderColor: colors.y },
  plus: {
    width: 46, height: 46, borderRadius: 23, backgroundColor: colors.y,
    alignItems: 'center', justifyContent: 'center',
  },
  plusText: { fontFamily: fonts.extraBold, fontSize: 26, color: NAVY, lineHeight: 32 },
  ghostTitle: { fontFamily: fonts.extraBold, fontSize: 15, color: colors.heading, textAlign: 'center' },
  ghostSub: { fontFamily: fonts.regular, fontSize: 12.5, color: colors.muted, textAlign: 'center' },
  ghostProg: { width: 140, gap: 4, alignItems: 'stretch' },
  ghostProgText: { fontFamily: fonts.bold, fontSize: 11.5, color: colors.muted, textAlign: 'center' },
  ghostBtn: { alignSelf: 'stretch', marginTop: 4 },
  sample: {
    borderRadius: 14, padding: 13, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card,
  },
  sampleTag: {
    position: 'absolute', top: 9, zIndex: 1, paddingHorizontal: 8, paddingVertical: 1,
    borderRadius: 99, backgroundColor: colors.g200,
  },
  sampleTagText: { fontFamily: fonts.bold, fontSize: 10, color: colors.g600 },
  sampleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: fonts.extraBold, fontSize: 17, color: colors.white },
  sampleInfo: { flex: 1, minWidth: 0 },
  sampleName: { fontFamily: fonts.extraBold, fontSize: 14, color: colors.text },
  sampleArea: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  sampleBig: { flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: 10, marginBottom: 4 },
  sampleCount: { fontFamily: fonts.extraBold, fontSize: 28, color: colors.heading },
  sampleCountLabel: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.muted },
  sampleQuote: {
    fontFamily: fonts.regular, fontSize: 12, color: colors.text, backgroundColor: colors.bg,
    borderRadius: 10, paddingVertical: 7, paddingHorizontal: 10, overflow: 'hidden',
  },
})
