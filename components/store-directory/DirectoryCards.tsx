import { useEffect, useMemo, useRef, useState } from 'react'
import { AccessibilityInfo, ActivityIndicator, Alert, Animated, Image, Pressable, StyleSheet, Text, View } from 'react-native'
import { router } from 'expo-router'
import { useLocale } from '@/contexts/locale'
import { useLoginGate } from '@/contexts/loginGate'
import { useTheme } from '@/contexts/theme'
import { authErrorMessage, authPost } from '@/lib/auth'
import { imgUrl, type ConversationListItem } from '@/lib/api'
import type { DirectoryCard, DirectoryHeat } from '@/lib/recommend'
import { VerifiedSeal } from '@/components/VerifiedBadge'
import { fonts, type ThemeColors } from '@/constants/theme'
import {
  GREEN, GREEN_BG, HEAT_STYLE, METER_FILL, formatPrice, initials, joinedBadges, metaLine, meterPct, recommendRoute,
  type DirectoryFilter,
} from './shared'

export const VERIFIED = { bg: '#EAF3FF', fg: '#0B4FBF', border: '#BCD6FF' }
const JOINED_BORDER = '#bfe5cc'
const FORMER = { bg: '#EEF1F7', fg: '#45577d' }
const PROMO_FG = '#8a6200'
const JOIN_METER = '#2fb463'

export function useCardStyles() {
  const { colors } = useTheme()
  const { locale } = useLocale()
  const ar = locale === 'ar'
  const styles = useMemo(() => makeStyles(colors), [colors])
  const dirStyle = { textAlign: 'auto' as const, writingDirection: ar ? ('rtl' as const) : ('ltr' as const) }
  const rowDir = ar ? { direction: 'ltr' as const, flexDirection: 'row-reverse' as const } : null
  return { colors, styles, ar, dirStyle, rowDir }
}

// ─── Small pieces ────────────────────────────────────────────────────────────

export function Pill({ bg, fg, border, label }: { bg: string; fg: string; border?: string; label: string }) {
  const { styles } = useCardStyles()
  return (
    <View style={[styles.pill, { backgroundColor: bg, borderColor: border ?? bg }]}>
      <Text style={[styles.pillText, { color: fg }]}>{label}</Text>
    </View>
  )
}

export function HeatPill({ heat }: { heat: DirectoryHeat }) {
  const { ar } = useCardStyles()
  if (heat === 'cold') return null
  const s = HEAT_STYLE[heat]
  const label = heat === 'hot'
    ? (ar ? '🔥🔥 عليه طلب جامد' : '🔥🔥 In high demand')
    : (ar ? '🔥 عليه طلب' : '🔥 In demand')
  return <Pill bg={s.bg} fg={s.fg} border={s.border} label={label} />
}

export function RecommendCountPill({ count }: { count: number }) {
  const { colors, ar } = useCardStyles()
  if (count <= 0) return null
  return <Pill bg={colors.yl} fg={colors.dk} label={ar ? `⭐ ${count} رشّحوه` : `⭐ ${count} recommended`} />
}

export function VerifiedPill() {
  const { styles, ar, rowDir } = useCardStyles()
  return (
    <View style={[styles.pill, styles.pillRow, rowDir, { backgroundColor: VERIFIED.bg, borderColor: VERIFIED.border }]}>
      <VerifiedSeal size={13} />
      <Text style={[styles.pillText, { color: VERIFIED.fg }]}>{ar ? 'موثّق' : 'Verified'}</Text>
    </View>
  )
}

export function PromotedPill() {
  const { colors, ar } = useCardStyles()
  return <Pill bg={colors.yl} fg={PROMO_FG} border={colors.y} label={ar ? '👑 متجر مميز' : '👑 Featured store'} />
}

export function MeterBar({ pct, fill }: { pct: number; fill: string }) {
  const { styles } = useCardStyles()
  return (
    <View style={styles.track}>
      <View style={[styles.fill, { width: `${pct}%`, backgroundColor: fill }]} />
    </View>
  )
}

/** «N عايزين يشوفوا منتجاته» — or «كن أول واحد», never «0». */
export function interestLabel(n: number, former: boolean, ar: boolean): { count: string | null; rest: string } {
  if (n <= 0) return { count: null, rest: ar ? 'كن أول واحد' : 'Be the first' }
  if (!ar) return { count: String(n), rest: former ? (n === 1 ? 'wants it back' : 'want it back') : (n === 1 ? 'wants to see its products' : 'want to see its products') }
  const rest = former ? (n === 1 ? 'عايز يرجع' : 'عايزين يرجع') : (n === 1 ? 'عايز يشوف منتجاته' : 'عايزين يشوفوا منتجاته')
  return { count: String(n), rest }
}

export function DemandMeter({ card, mine }: { card: DirectoryCard; mine: boolean }) {
  const { colors, styles, ar, rowDir, dirStyle } = useCardStyles()
  const label = interestLabel(card.interestCount, card.isFormer, ar)
  return (
    <View style={styles.meter}>
      <MeterBar pct={meterPct(card.interestCount, card.nextMilestone)} fill={METER_FILL[card.heat]} />
      <View style={[styles.meterRow, rowDir]}>
        <Text style={[styles.meterText, dirStyle, styles.flex]} numberOfLines={1}>
          {label.count != null && <Text style={{ fontFamily: fonts.extraBold, color: colors.dk }}>{label.count} </Text>}
          {label.rest}
          {mine && card.interestCount > 0 && (
            <Text style={{ color: GREEN, fontFamily: fonts.bold }}>{ar ? ' · منهم إنت' : ' · incl. you'}</Text>
          )}
        </Text>
        {card.nextMilestone != null && (
          <Text style={styles.meterText}>{ar ? `الهدف ${card.nextMilestone}` : `Goal ${card.nextMilestone}`}</Text>
        )}
      </View>
    </View>
  )
}

export function CommentLine({ card }: { card: DirectoryCard }) {
  const { colors, styles, ar, rowDir, dirStyle } = useCardStyles()
  if (!card.comment) return null
  return (
    <View style={[styles.comment, rowDir]}>
      <Text style={[styles.commentText, dirStyle, styles.flexShrink]} numberOfLines={1}>«{card.comment}»</Text>
      {card.moreComments > 0 && (
        <Text style={[styles.commentText, { color: colors.g500 }]}>
          {ar ? ` · +${card.moreComments} كمان` : ` · +${card.moreComments} more`}
        </Text>
      )}
    </View>
  )
}

export type LogoVariant = 'pending' | 'former' | 'joined'

export function StoreLogo({ name, logo, variant, size = 44 }: { name: string; logo: string | null; variant: LogoVariant; size?: number }) {
  const { colors, styles } = useCardStyles()
  const box = { width: size, height: size, borderRadius: Math.round(size * 0.27) }
  const fade = variant === 'former' ? { opacity: 0.75 } : null
  const uri = imgUrl(logo, { w: Math.round(size * 3) })
  if (uri) return <Image source={{ uri }} style={[box, styles.logoImg, fade]} />
  const bg = variant === 'joined' ? colors.dk : variant === 'former' ? FORMER.bg : '#f1f3f6'
  const fg = variant === 'joined' ? colors.y : variant === 'former' ? FORMER.fg : '#6b7489'
  return (
    <View style={[box, styles.logoBox, { backgroundColor: bg }, fade]}>
      <Text style={[styles.logoText, { color: fg, fontSize: Math.round(size * 0.34) }]}>{initials(name)}</Text>
    </View>
  )
}

function Head({ card, name, logo, variant, seal }: { card: DirectoryCard; name: string; logo: string | null; variant: LogoVariant; seal?: boolean }) {
  const { styles, rowDir, dirStyle } = useCardStyles()
  const meta = metaLine(card)
  return (
    <View style={[styles.head, rowDir]}>
      <StoreLogo name={name} logo={logo} variant={variant} />
      <View style={styles.flex}>
        <View style={[styles.nameRow, rowDir]}>
          <Text style={[styles.name, dirStyle, styles.flexShrink]} numberOfLines={1}>{name}</Text>
          {seal && <VerifiedSeal size={16} />}
        </View>
        {!!meta && <Text style={[styles.meta, dirStyle]} numberOfLines={1}>{meta}</Text>}
      </View>
    </View>
  )
}

// ─── Pending (P1–P5, P7 former) ──────────────────────────────────────────────

interface PendingProps {
  card: DirectoryCard
  filter: DirectoryFilter
  recommendOn: boolean
  busy: boolean
  error: string | null
  onInterest: (card: DirectoryCard) => void
}

export function PendingCard({ card, filter, recommendOn, busy, error, onInterest }: PendingProps) {
  const { colors, styles, ar, rowDir, dirStyle } = useCardStyles()

  // Prefer a filter area the store actually has, else its first one.
  const locationId = card.areas.find((a) => a.locationId === filter.locationId)?.locationId ?? card.areas[0]?.locationId
  const categoryId = card.categories.find((c) => c.id === filter.categoryId)?.id ?? card.categories[0]?.id
  const former = card.isFormer
  const heatBorder = card.heat === 'hot' ? styles.cardHot : card.heat === 'warm' ? styles.cardWarm : null

  return (
    <Pressable
      onPress={() => router.push(`/store-directory/${card.id}` as never)}
      style={({ pressed }) => [styles.card, heatBorder, pressed && styles.pressedCard]}
    >
      <Head card={card} name={card.name} logo={card.logo} variant={former ? 'former' : 'pending'} />
      <View style={[styles.pills, rowDir]}>
        {former && <Pill bg={FORMER.bg} fg={FORMER.fg} label={ar ? '↩︎ كان على فاتكس' : '↩︎ Was on Vatix'} />}
        <HeatPill heat={card.heat} />
        <RecommendCountPill count={card.recommendCount} />
      </View>
      <DemandMeter card={card} mine={card.interested} />
      <CommentLine card={card} />
      <View style={[styles.actions, rowDir]}>
        {card.interested ? (
          <View style={[styles.btn, styles.btnDone]}>
            <Text style={[styles.btnText, { color: GREEN }]}>
              {former ? (ar ? '✓ طلبت يرجع' : '✓ You asked for it back') : (ar ? '✓ طلبت تشوف منتجاته' : '✓ You asked to see it')}
            </Text>
          </View>
        ) : (
          <Pressable
            onPress={() => onInterest(card)}
            disabled={busy}
            style={({ pressed }) => [styles.btn, styles.btnYellow, busy && styles.busy, pressed && styles.pressed]}
          >
            {busy ? (
              <ActivityIndicator size="small" color={colors.dk} />
            ) : (
              <Text style={[styles.btnText, { color: colors.dk }]}>
                {former ? (ar ? '👀 عايز يرجع' : '👀 I want it back') : (ar ? '👀 عايز أشوف منتجاته' : '👀 I want to see its products')}
              </Text>
            )}
          </Pressable>
        )}
        {recommendOn && (card.recommended ? (
          <View style={[styles.btn, styles.btnSmall, styles.btnDone]}>
            <Text style={[styles.btnText, { color: GREEN }]}>{ar ? '✓ رشّحته' : '✓ Recommended'}</Text>
          </View>
        ) : (
          <Pressable
            onPress={() => router.push(recommendRoute({ directoryStoreId: card.id, name: card.name, locationId, categoryId, src: 'directory' }))}
            style={({ pressed }) => [styles.btn, styles.btnSmall, styles.btnOutline, pressed && styles.pressed]}
          >
            <Text style={[styles.btnText, { color: colors.heading }]}>{ar ? '👍 رشّحه' : '👍 Recommend'}</Text>
          </Pressable>
        ))}
      </View>
      {!!error && <Text style={[styles.error, dirStyle]}>{error}</Text>}
      {card.interested ? (
        <Text style={[styles.notifyLine, dirStyle]}>
          {ar ? '🔔 هنبلّغك أول ما المحل يفتح على فاتكس' : "🔔 We'll tell you as soon as it opens on Vatix"}
        </Text>
      ) : (
        <Pressable onPress={() => router.push(`/store-directory/${card.id}/claim` as never)} hitSlop={6} style={styles.ownerLink}>
          <Text style={styles.ownerText}>
            {former
              ? (ar ? 'ده محلك؟ رجّع محلك في دقيقة ←' : 'Your store? Bring it back in a minute →')
              : (ar ? 'ده محلك؟ افتحه على فاتكس' : 'Is this your store? Open it on Vatix')}
          </Text>
        </Pressable>
      )}
    </Pressable>
  )
}

// ─── Joined (J1–J4) ──────────────────────────────────────────────────────────

export function JoinedCard({ card }: { card: DirectoryCard }) {
  const { colors, styles, ar, rowDir, dirStyle } = useCardStyles()
  const { t } = useLocale()
  const { requireLogin } = useLoginGate()
  const [chatting, setChatting] = useState(false)
  const store = card.store!
  const name = store.name || card.name
  const badges = joinedBadges(card)
  const promoted = badges.includes('promoted')
  const verified = badges.includes('verified')
  const isNew = badges.includes('new')
  const thumbs = store.latestProducts.length >= 3 ? store.latestProducts.slice(0, 3) : []

  const startChat = async () => {
    if (!requireLogin() || chatting) return
    setChatting(true)
    try {
      const conv = await authPost<ConversationListItem>('/conversations', { recipientId: store.userId })
      router.push(`/dashboard/messages/${conv.id}`)
    } catch (e: unknown) {
      Alert.alert(t.startChat, authErrorMessage(e, t))
    } finally {
      setChatting(false)
    }
  }

  return (
    <Pressable
      onPress={() => router.push(`/store-directory/${card.id}` as never)}
      style={({ pressed }) => [styles.card, promoted ? styles.cardPromoted : styles.cardJoined, pressed && styles.pressedCard]}
    >
      {isNew && (
        <View style={[styles.ribbon, ar ? { right: 0, borderTopLeftRadius: 8, borderBottomLeftRadius: 8 } : { left: 0, borderTopRightRadius: 8, borderBottomRightRadius: 8 }]}>
          <Text style={styles.ribbonText}>{ar ? 'جديد' : 'New'}</Text>
        </View>
      )}
      <View style={isNew ? (ar ? { paddingLeft: 44 } : { paddingRight: 44 }) : null}>
        <Head card={card} name={name} logo={store.logo} variant="joined" seal={verified} />
      </View>
      <View style={[styles.pills, rowDir]}>
        {promoted && <PromotedPill />}
        {verified ? <VerifiedPill /> : (
          <Pill bg={GREEN_BG} fg={GREEN} border={JOINED_BORDER} label={ar ? '✔ على فاتكس' : '✔ On Vatix'} />
        )}
        {store.productCount > 0 && (
          <Pill bg={colors.g100} fg={colors.g700} label={ar ? `📦 ${store.productCount} منتج` : `📦 ${store.productCount} products`} />
        )}
        {!promoted && <RecommendCountPill count={card.recommendCount} />}
      </View>
      {card.isNew && (card.interestAtJoin ?? 0) > 0 && (
        <View style={styles.joinBox}>
          <Text style={[styles.joinTitle, dirStyle]}>
            {card.isFormer
              ? (ar ? `✨ رجع بفضل ${card.interestAtJoin}` : `✨ Back thanks to ${card.interestAtJoin}`)
              : (ar ? `✨ انضم بفضل ${card.interestAtJoin}` : `✨ Joined thanks to ${card.interestAtJoin}`)}
          </Text>
          <MeterBar pct={100} fill={JOIN_METER} />
          <Text style={[styles.meterText, dirStyle]}>
            {ar ? `${card.interestAtJoin} طلبوا، والمحل وصل ✔` : `${card.interestAtJoin} asked, and the store arrived ✔`}
          </Text>
        </View>
      )}
      {thumbs.length > 0 ? (
        <View style={[styles.thumbs, rowDir]}>
          {thumbs.map((p) => {
            const uri = imgUrl(p.image, { w: 240 })
            const price = formatPrice(p.price, ar)
            return (
              <Pressable key={p.id} onPress={() => router.push(`/products/${p.id}`)} style={({ pressed }) => [styles.thumb, pressed && styles.pressed]}>
                {uri ? <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
                {price && (
                  <View style={[styles.price, ar ? { right: 4 } : { left: 4 }]}>
                    <Text style={styles.priceText}>{price}</Text>
                  </View>
                )}
              </Pressable>
            )
          })}
        </View>
      ) : (
        <CommentLine card={card} />
      )}
      <View style={[styles.actions, rowDir]}>
        <Pressable
          onPress={() => router.push(`/store/${store.userId}`)}
          style={({ pressed }) => [styles.btn, styles.btnDark, pressed && styles.pressed]}
        >
          <Text style={[styles.btnText, styles.btnTextLight]}>{ar ? '🏪 افتح المحل' : '🏪 Open store'}</Text>
        </Pressable>
        <Pressable
          onPress={startChat}
          disabled={chatting}
          style={({ pressed }) => [styles.btn, styles.btnSmall, styles.btnOutline, pressed && styles.pressed]}
        >
          {chatting ? (
            <ActivityIndicator size="small" color={colors.heading} />
          ) : (
            <Text style={[styles.btnText, { color: colors.heading }]}>{ar ? '💬 شات' : '💬 Chat'}</Text>
          )}
        </Pressable>
      </View>
    </Pressable>
  )
}

// ─── Skeleton ────────────────────────────────────────────────────────────────

export function SkeletonCard() {
  const { colors, styles, rowDir } = useCardStyles()
  const pulse = useRef(new Animated.Value(1)).current
  const [reduce, setReduce] = useState(true)

  useEffect(() => {
    let alive = true
    AccessibilityInfo.isReduceMotionEnabled().then((r) => alive && setReduce(r))
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (r) => setReduce(r))
    return () => { alive = false; sub.remove() }
  }, [])

  useEffect(() => {
    if (reduce) { pulse.setValue(1); return }
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 0.45, duration: 700, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
    ]))
    loop.start()
    return () => loop.stop()
  }, [reduce, pulse])

  const bone = { backgroundColor: colors.g200, borderRadius: 6 }
  return (
    <Animated.View style={[styles.card, { opacity: pulse }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={[styles.head, rowDir]}>
        <View style={[bone, { width: 44, height: 44, borderRadius: 12 }]} />
        <View style={[styles.flex, { gap: 6 }]}>
          <View style={[bone, { width: '55%', height: 13 }]} />
          <View style={[bone, { width: '35%', height: 10 }]} />
        </View>
      </View>
      <View style={[bone, { width: '40%', height: 18, borderRadius: 30 }]} />
      <View style={[bone, { height: 7, borderRadius: 9 }]} />
      <View style={[bone, { height: 36, borderRadius: 11 }]} />
    </Animated.View>
  )
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
    gap: 9,
    overflow: 'hidden',
  },
  cardHot: {
    borderColor: HEAT_STYLE.hot.border,
    shadowColor: '#C8261B', shadowOpacity: 0.12, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 3,
  },
  cardWarm: { borderColor: HEAT_STYLE.warm.border },
  cardJoined: { borderColor: JOINED_BORDER },
  cardPromoted: {
    borderColor: colors.y,
    shadowColor: colors.y, shadowOpacity: 0.25, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 3,
  },
  pressedCard: { opacity: 0.94 },
  flex: { flex: 1, minWidth: 0 },
  flexShrink: { flexShrink: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  logoImg: { backgroundColor: colors.g100 },
  logoBox: { alignItems: 'center', justifyContent: 'center' },
  logoText: { fontFamily: fonts.extraBold },
  name: { fontFamily: fonts.extraBold, fontSize: 15, color: colors.heading },
  meta: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  pill: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 30, borderWidth: 1 },
  pillRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  pillText: { fontFamily: fonts.bold, fontSize: 12 },
  meter: { gap: 5 },
  track: { height: 7, borderRadius: 9, backgroundColor: colors.g200, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 9 },
  meterRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  meterText: { fontFamily: fonts.bold, fontSize: 11.5, color: colors.g500 },
  comment: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.yl, borderRadius: 8, paddingVertical: 6, paddingHorizontal: 9,
    borderStartWidth: 3, borderColor: colors.y,
  },
  commentText: { fontFamily: fonts.regular, fontSize: 12.5, color: colors.g700 },
  actions: { flexDirection: 'row', gap: 8 },
  btn: {
    flex: 1,
    minHeight: 36,
    borderRadius: 11,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnSmall: { flex: 0, paddingHorizontal: 14 },
  btnDark: { backgroundColor: colors.dk },
  btnOutline: { backgroundColor: colors.card, borderWidth: 1.5, borderColor: colors.border },
  btnYellow: { backgroundColor: colors.y },
  btnDone: { backgroundColor: GREEN_BG, borderWidth: 1, borderColor: JOINED_BORDER },
  btnText: { fontFamily: fonts.bold, fontSize: 13 },
  btnTextLight: { color: colors.white },
  busy: { opacity: 0.6 },
  pressed: { opacity: 0.85 },
  error: { fontFamily: fonts.regular, fontSize: 12, color: colors.red },
  notifyLine: { fontFamily: fonts.bold, fontSize: 12, color: GREEN },
  ownerLink: { alignSelf: 'center' },
  ownerText: { fontFamily: fonts.regular, fontSize: 12, color: colors.g500, textDecorationLine: 'underline' },
  ribbon: { position: 'absolute', top: 10, backgroundColor: GREEN, paddingHorizontal: 9, paddingVertical: 3, zIndex: 2 },
  ribbonText: { fontFamily: fonts.extraBold, fontSize: 10.5, color: '#fff' },
  joinBox: { gap: 5, backgroundColor: GREEN_BG, borderRadius: 10, padding: 9 },
  joinTitle: { fontFamily: fonts.extraBold, fontSize: 13, color: GREEN },
  thumbs: { flexDirection: 'row', gap: 6 },
  thumb: { flex: 1, aspectRatio: 1, borderRadius: 10, backgroundColor: colors.g100, overflow: 'hidden' },
  price: { position: 'absolute', bottom: 4, backgroundColor: 'rgba(6,43,91,.85)', borderRadius: 6, paddingHorizontal: 5, paddingVertical: 1 },
  priceText: { fontFamily: fonts.extraBold, fontSize: 10.5, color: '#fff' },
})
