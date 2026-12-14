import React, { useMemo, useRef } from 'react'
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View, type ImageSourcePropType } from 'react-native'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useAuth } from '@/contexts/auth'
import { useLocale } from '@/contexts/locale'
import { useTheme } from '@/contexts/theme'
import { useBroEnabled } from '@/components/bro/BroEntryCard'
import { VerifiedSeal } from '@/components/VerifiedBadge'
import { fmtKRange } from '@/components/model-price/format'
import { useMyStoreApplication } from '@/hooks/useMyStoreApplication'
import type { ModelPrice } from '@/lib/api'
import { toArDigits, useStoreValueParams } from '@/lib/storeValue'
import { formatGiftDays } from '@/lib/promoGift'
import { darkColors, fonts, lightColors, radius, spacing, type ThemeColors } from '@/constants/theme'

const CARD_W = 252
const PHOTO_H = 104
const INTERVAL = CARD_W + spacing.md
// The rail loops: the cards are rendered COPIES times and the scroller is re-centred on
// the middle copy after every scroll, so swiping past the last card lands on the first.
// Five copies leave two full sets of room on each side for a hard fling.
const COPIES = 5
const MID = Math.floor(COPIES / 2)

type Pill = 'st' | 'live' | 'grn' | 'vf' | 'ylw'

interface Service {
  id: 'buy' | 'request' | 'price' | 'store' | 'promote'
  img: ImageSourcePropType
  pill: Pill
  pillText: string
  title: string
  sub: string
  onPress: () => void
}

const IMG = {
  buy: require('@/assets/home/svc-buy-sell.jpg'),
  request: require('@/assets/home/svc-request.jpg'),
  price: require('@/assets/home/svc-price-guide.jpg'),
  store: require('@/assets/home/svc-store.jpg'),
}

/**
 * The Vatix pillars under the header, same art and copy as the website's service cards.
 * Stores get "promote your store" first instead of "open your store".
 */
export function ServiceRail({ guidePhones }: { guidePhones: ModelPrice[] }) {
  const { locale, isRtl } = useLocale()
  const { user } = useAuth()
  const broEnabled = useBroEnabled()
  // A client who already applied to become a store isn't pitched "open your store" again.
  const { open: applied, loaded: appLoaded } = useMyStoreApplication()
  const { mode } = useTheme()
  const s = themedStyles[mode]
  const ar = locale === 'ar'
  const L = (a: string, e: string) => (ar ? a : e)
  const sample = guidePhones.find(m => m.used)?.used
  const { promoDays } = useStoreValueParams()
  const promoDur = ar ? toArDigits(formatGiftDays(promoDays, 'ar')) : formatGiftDays(promoDays, 'en')

  const cards = useMemo(() => {
    const buy: Service = {
      id: 'buy', img: IMG.buy, pill: 'st',
      pillText: L('من فرد أو متجر', 'From a user or a store'),
      title: L('اشتري وبيع', 'Buy & sell'),
      sub: L('آلاف الإعلانات — وبيع جهازك مجاناً', 'Thousands of listings — sell free'),
      onPress: () => router.push('/(tabs)/products' as never),
    }
    const request: Service = {
      id: 'request', img: IMG.request, pill: 'live',
      pillText: L('مباشر', 'Live'),
      title: L('اطلب جهاز', 'Request a device'),
      sub: L('قول عايز إيه والبياعين يعرضوا', 'Say what you want, sellers offer'),
      // /bro/new sends guests to login itself and keeps their draft.
      onPress: () => router.push({ pathname: '/bro/new', params: { source: 'home_card' } } as never),
    }
    const price: Service = {
      id: 'price', img: IMG.price, pill: 'grn',
      pillText: sample ? fmtKRange(sample) : '42K – 56K',
      title: L('دليل الأسعار', 'Price guide'),
      sub: L('السعر العادل لكل موديل', 'The fair price for every model'),
      onPress: () => router.navigate('/prices' as never),
    }
    const store: Service = {
      id: 'store', img: IMG.store, pill: 'vf',
      pillText: L('متجر موثّق', 'Verified store'),
      title: L('افتح متجرك', 'Open your store'),
      sub: L('إعلانات بلا حد وصفحة باسمك', 'Unlimited listings, your own page'),
      onPress: () => {
        if (!user) router.push('/(auth)/register')
        else router.push({ pathname: '/dashboard/subscription', params: { upgrade: 'store' } } as never)
      },
    }
    const promote: Service = {
      id: 'promote', img: IMG.store, pill: 'ylw',
      pillText: L(`${promoDur} في الأول`, `${promoDur} on top`),
      title: L('ميّز متجرك', 'Promote your store'),
      sub: L(`متجرك أول القائمة ${promoDur}`, `Your store on top for ${promoDur}`),
      onPress: () => router.push('/dashboard/promote-store' as never),
    }
    const list = user?.isStore
      ? [promote, request, price, buy]
      : [buy, request, price, ...(applied || !appLoaded ? [] : [store])]
    return list.filter(c => broEnabled || c.id !== 'request')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ar, user, broEnabled, applied, appLoaded, sample?.low, sample?.high, promoDur])

  // The pill sits top-left in both languages (the store photo's sign is on the right).
  // Cards carry their own direction, so physical left is `end` in RTL and `start` in LTR.
  const pillPos = isRtl ? { end: 8 } : { start: 8 }
  // Arabic starts from the right: the LTR scroller is mirrored (FlatList's `inverted`
  // trick) and each card is mirrored back, so card 1 sits on the right and you swipe
  // left-to-right for the next one.
  const flip = isRtl ? { transform: [{ scaleX: -1 }] } : null
  const cardDir = { direction: isRtl ? 'rtl' : 'ltr' } as const
  const textDir = { textAlign: 'auto', writingDirection: isRtl ? 'rtl' : 'ltr' } as const

  const ref = useRef<ScrollView>(null)
  const setW = cards.length * INTERVAL
  const loops = Array.from({ length: COPIES }, (_, i) => i)
  const centre = (x: number) => {
    const target = MID * setW + (((x - MID * setW) % setW) + setW) % setW
    if (Math.abs(target - x) > 1) ref.current?.scrollTo({ x: target, animated: false })
  }
  // Jump to the middle copy once per card set (auth, Bro flag, store application load).
  // `contentOffset` is iOS-only, so Android needs the scrollTo after content is laid out.
  const centredFor = useRef(0)
  const onContentSize = (w: number) => {
    if (centredFor.current === setW || w < COPIES * setW) return
    centredFor.current = setW
    ref.current?.scrollTo({ x: MID * setW, animated: false })
  }

  // ScrollView + map instead of FlatList to avoid Android RTL ANR: horizontal
  // FlatList's batched item mount fires repeated onContentSizeChange, and each
  // one recurses through ReactHorizontalScrollView.adjustPositionForContentChangeRTL
  // → scrollTo → new layout → another content-size change. See Sentry
  // VATIX-MOBILE-33. The scroller itself is pinned LTR (cards restore their own
  // direction) and mirrored with `flip` in Arabic, so RN never runs its RTL path;
  // onContentSizeChange only scrolls once per card set, so it can't loop.
  return (
    <View style={s.section}>
      <ScrollView
        ref={ref}
        horizontal
        style={[{ direction: 'ltr' }, flip]}
        contentOffset={{ x: MID * setW, y: 0 }}
        onContentSizeChange={onContentSize}
        onMomentumScrollEnd={e => centre(e.nativeEvent.contentOffset.x)}
        contentContainerStyle={s.list}
        showsHorizontalScrollIndicator={false}
        snapToInterval={INTERVAL}
        decelerationRate="fast"
      >
        {loops.flatMap(loop => cards.map(c => {
          const primary = c === cards[0]
          return (
            <TouchableOpacity
              key={`${loop}-${c.id}`}
              style={[s.card, primary && s.cardPrimary, cardDir, flip]}
              activeOpacity={0.85}
              onPress={c.onPress}
            >
              <View style={s.photo}>
                <Image source={c.img} style={s.img} resizeMode="cover" />
                <View style={[s.pill, pillPos, s[c.pill]]}>
                  {c.pill === 'st' && <Ionicons name="person" size={11} color={lightColors.y} />}
                  {c.pill === 'live' && <View style={s.liveDot} />}
                  {c.pill === 'vf' && <VerifiedSeal size={13} />}
                  <Text style={[s.pillText, s[`${c.pill}Text`]]}>{c.pillText}</Text>
                </View>
              </View>
              <View style={s.body}>
                <View style={s.flex}>
                  <Text style={[s.title, textDir]} numberOfLines={1}>{c.title}</Text>
                  <Text style={[s.sub, textDir]} numberOfLines={1}>{c.sub}</Text>
                </View>
                <View style={[s.go, primary && s.goPrimary]}>
                  <Ionicons
                    name={isRtl ? 'arrow-back' : 'arrow-forward'}
                    size={16}
                    color={primary ? lightColors.dk : s.title.color as string}
                  />
                </View>
              </View>
            </TouchableOpacity>
          )
        }))}
      </ScrollView>
    </View>
  )
}

const makeStyles = (colors: ThemeColors, dark: boolean) => StyleSheet.create({
  section: { marginTop: spacing.lg - spacing.md },
  // Vertical padding keeps the card shadows/borders from being clipped by the scroller.
  list: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.md },
  card: {
    width: CARD_W,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: dark ? colors.border : lightColors.g200,
    backgroundColor: colors.card,
    overflow: 'hidden',
  },
  cardPrimary: { borderWidth: 2, borderColor: colors.y },
  photo: { height: PHOTO_H, backgroundColor: colors.y },
  img: { width: '100%', height: '100%' },
  pill: {
    position: 'absolute',
    top: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  pillText: { fontFamily: fonts.black, fontSize: 11 },
  st: { backgroundColor: lightColors.dk },
  stText: { color: '#fff' },
  live: { backgroundColor: '#fff' },
  liveText: { color: lightColors.dk },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: lightColors.red },
  grn: { backgroundColor: '#fff' },
  grnText: { color: lightColors.green },
  vf: { backgroundColor: '#EAF3FF', borderColor: '#BCD6FF' },
  vfText: { color: '#0B4FBF' },
  ylw: { backgroundColor: lightColors.y },
  ylwText: { color: lightColors.dk },
  body: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 9,
    paddingHorizontal: 12,
    paddingBottom: 11,
  },
  flex: { flex: 1 },
  title: { fontFamily: fonts.black, fontSize: 15.5, lineHeight: 24, color: colors.heading },
  sub: { fontFamily: fonts.semiBold, fontSize: 11.5, lineHeight: 17, color: colors.muted },
  go: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: dark ? 'rgba(255,255,255,0.08)' : lightColors.g100,
  },
  goPrimary: { backgroundColor: colors.y },
})

const themedStyles = { light: makeStyles(lightColors, false), dark: makeStyles(darkColors, true) }
