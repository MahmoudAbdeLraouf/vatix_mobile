import { useCallback, useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useLocalSearchParams } from 'expo-router'
import { useLocale } from '@/contexts/locale'
import { useTheme } from '@/contexts/theme'
import { AppTopBar } from '@/components/DashboardLayout'
import { DemandMeter, HeatPill, Pill, RecommendCountPill, StoreLogo } from '@/components/store-directory/DirectoryCards'
import { InterestSheet, useAutoInterest, useDirectoryInterest } from '@/components/store-directory/InterestSheet'
import { GREEN, GREEN_BG, metaLine, recommendRoute, shareDirectoryStore } from '@/components/store-directory/shared'
import { ApiError, getSiteSettings } from '@/lib/api'
import { getDirectoryStore, type DirectoryCard, type DirectoryDetail } from '@/lib/recommend'
import { fonts, radius, spacing, type ThemeColors } from '@/constants/theme'

type Phase = 'loading' | 'missing' | 'error' | 'ready'

/** One directory store — mirrors the website's /stores/recommended/[id]. */
export default function DirectoryStoreScreen() {
  const { id: idParam, interest: interestParam } = useLocalSearchParams<{ id: string; interest?: string }>()
  const id = Number(idParam)
  const { locale } = useLocale()
  const ar = locale === 'ar'
  const { colors } = useTheme()
  const styles = useMemo(() => makeStyles(colors), [colors])
  const dirStyle = { textAlign: 'auto' as const, writingDirection: ar ? ('rtl' as const) : ('ltr' as const) }
  const rowDir = ar ? { direction: 'ltr' as const, flexDirection: 'row-reverse' as const } : null

  const [phase, setPhase] = useState<Phase>('loading')
  const [detail, setDetail] = useState<DirectoryDetail | null>(null)
  const [recommendOn, setRecommendOn] = useState(false)

  const load = useCallback(async () => {
    if (!Number.isInteger(id) || id <= 0) { setPhase('missing'); return }
    setPhase('loading')
    try {
      const [s, d] = await Promise.all([getSiteSettings(), getDirectoryStore(id, locale)])
      if (!s.storeDirectoryEnabled) { setPhase('missing'); return }
      setRecommendOn(!!s.storeRecommendEnabled)
      setDetail(d)
      setPhase('ready')
    } catch (err) {
      setPhase(err instanceof ApiError && err.status === 404 ? 'missing' : 'error')
    }
  }, [id, locale])

  useEffect(() => { load() }, [load])

  // A joined store has its real storefront — send people there.
  const joinedUserId = detail?.isOnVatix && detail.store ? detail.store.userId : null
  useEffect(() => {
    if (joinedUserId != null) router.replace(`/store/${joinedUserId}` as never)
  }, [joinedUserId])

  const patchCard = useCallback((_: number, patch: Partial<DirectoryCard>) => {
    setDetail((d) => (d ? { ...d, ...patch } : d))
  }, [])
  const interest = useDirectoryInterest({ patchCard, redirectFor: (c) => `/store-directory/${c.id}?interest=1`, ar })
  useAutoInterest(interestParam, phase === 'ready' ? detail : null, interest.run)

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/store-directory' as never))
  const header = <AppTopBar title={detail?.name || (ar ? 'محل مرشّح' : 'Recommended store')} onBack={goBack} />

  if (phase !== 'ready' || !detail || joinedUserId != null) {
    return (
      <SafeAreaView edges={['top']} style={styles.safe}>
        {header}
        <View style={styles.body}>
          {phase === 'loading' || joinedUserId != null ? (
            <View style={styles.loader}><ActivityIndicator color={colors.y} /></View>
          ) : (
            <View style={styles.message}>
              <Text style={[styles.messageTitle, styles.center]}>
                {phase === 'missing'
                  ? (ar ? 'المحل ده مش موجود' : 'This store isn’t here')
                  : (ar ? 'معرفناش نجيب المحل دلوقتي' : 'We couldn’t load this store right now')}
              </Text>
              {phase === 'error' ? (
                <Pressable onPress={load} style={({ pressed }) => [styles.retry, pressed && styles.pressed]}>
                  <Text style={styles.retryText}>{ar ? '↻ جرّب تاني' : '↻ Try again'}</Text>
                </Pressable>
              ) : (
                <Pressable onPress={() => router.replace('/store-directory' as never)} hitSlop={6}>
                  <Text style={styles.link}>{ar ? 'كل المحلات المرشّحة' : 'All recommended stores'}</Text>
                </Pressable>
              )}
            </View>
          )}
        </View>
      </SafeAreaView>
    )
  }

  const d = detail
  const former = d.isFormer
  const busy = !!interest.busy[d.id]
  const error = interest.errors[d.id]
  const meta = metaLine(d)
  const n = d.interestCount
  const headline = n > 0
    ? (former
      ? (ar ? `${n} ${n === 1 ? 'عايز' : 'عايزين'} المحل يرجع على فاتكس` : `${n} want this store back on Vatix`)
      : (ar ? `${n} ${n === 1 ? 'عايز يشوف' : 'عايزين يشوفوا'} منتجاته على فاتكس` : `${n} want to see its products on Vatix`))
    : (ar ? 'كن أول واحد يطلب يشوف منتجاته' : 'Be the first to ask for its products')

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      {header}
      <ScrollView style={styles.body} contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <View style={[styles.head, rowDir]}>
            <StoreLogo name={d.name} logo={d.logo} variant={former ? 'former' : 'pending'} size={60} />
            <View style={styles.flex}>
              <Text style={[styles.name, dirStyle]} numberOfLines={2}>{d.name}</Text>
              {!!meta && <Text style={[styles.meta, dirStyle]} numberOfLines={2}>{meta}</Text>}
            </View>
          </View>
          <View style={[styles.pills, rowDir]}>
            {former && <Pill bg="#EEF1F7" fg="#45577d" label={ar ? '↩︎ كان على فاتكس' : '↩︎ Was on Vatix'} />}
            <HeatPill heat={d.heat} />
            <RecommendCountPill count={d.recommendCount} />
          </View>
          <Text style={[styles.headline, dirStyle]}>{headline}</Text>
          <DemandMeter card={d} mine={d.interested} />

          {d.interested ? (
            <View style={[styles.btn, styles.btnDone]}>
              <Text style={[styles.btnText, { color: GREEN }]}>
                {former ? (ar ? '✓ طلبت يرجع' : '✓ You asked for it back') : (ar ? '✓ طلبت تشوف منتجاته' : '✓ You asked to see it')}
              </Text>
            </View>
          ) : (
            <Pressable
              onPress={() => interest.run(d)}
              disabled={busy}
              style={({ pressed }) => [styles.btn, styles.btnYellow, busy && styles.busy, pressed && styles.pressed]}
            >
              {busy ? <ActivityIndicator size="small" color={colors.dk} /> : (
                <Text style={[styles.btnText, { color: colors.dk }]}>
                  {former ? (ar ? '👀 عايز يرجع' : '👀 I want it back') : (ar ? '👀 عايز أشوف منتجاته' : '👀 I want to see its products')}
                </Text>
              )}
            </Pressable>
          )}
          {!!error && <Text style={[styles.error, dirStyle]}>{error}</Text>}
          {d.interested && (
            <Text style={[styles.notifyLine, dirStyle]}>
              {ar ? '🔔 هنبلّغك أول ما المحل يفتح على فاتكس' : "🔔 We'll tell you as soon as it opens on Vatix"}
            </Text>
          )}

          <View style={[styles.row, rowDir]}>
            {recommendOn && (d.recommended ? (
              <View style={[styles.btn, styles.btnDone, styles.flex]}>
                <Text style={[styles.btnText, { color: GREEN }]}>{ar ? '✓ رشّحته' : '✓ Recommended'}</Text>
              </View>
            ) : (
              <Pressable
                onPress={() => router.push(recommendRoute({
                  directoryStoreId: d.id,
                  name: d.name,
                  locationId: d.areas[0]?.locationId,
                  categoryId: d.categories[0]?.id,
                  src: 'directory',
                }))}
                style={({ pressed }) => [styles.btn, styles.btnOutline, styles.flex, pressed && styles.pressed]}
              >
                <Text style={[styles.btnText, { color: colors.heading }]}>{ar ? '👍 رشّحه' : '👍 Recommend'}</Text>
              </Pressable>
            ))}
            <Pressable
              onPress={() => { void shareDirectoryStore(d.id, d.name, ar) }}
              style={({ pressed }) => [styles.btn, styles.btnOutline, styles.flex, pressed && styles.pressed]}
            >
              <Text style={[styles.btnText, { color: colors.heading }]}>{ar ? '📤 شارك' : '📤 Share'}</Text>
            </Pressable>
          </View>
        </View>

        {d.commentItems.length > 0 && (
          <View style={styles.card}>
            <Text style={[styles.section, dirStyle]}>{ar ? 'الناس قالت إيه' : 'What people said'}</Text>
            {d.commentItems.map((c, i) => (
              <View key={i} style={styles.comment}>
                <Text style={[styles.commentText, dirStyle]}>
                  {c.firstName ? <Text style={styles.commentName}>{c.firstName}: </Text> : null}
                  «{c.text}»
                </Text>
              </View>
            ))}
          </View>
        )}

        <Pressable
          onPress={() => router.push(`/store-directory/${d.id}/claim` as never)}
          style={({ pressed }) => [styles.owner, pressed && styles.pressed]}
        >
          <Text style={[styles.ownerTitle, dirStyle]}>
            {ar ? 'ده محلك؟' : 'Is this your store?'}
            {n > 0 && (ar ? ` ${n} ${n === 1 ? 'واحد مستنيك' : 'واحد مستنيينك'}.` : ` ${n} people are waiting for you.`)}
          </Text>
          <Text style={[styles.ownerCta, dirStyle]}>
            {former ? (ar ? 'رجّع محلك في دقيقة ←' : 'Bring it back in a minute →') : (ar ? 'افتح محلك مجاناً ←' : 'Open your store for free →')}
          </Text>
        </Pressable>
      </ScrollView>
      <InterestSheet state={interest.sheet} onClose={interest.closeSheet} />
    </SafeAreaView>
  )
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.hero },
  body: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.md, paddingBottom: 48, gap: 12 },
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  message: {
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
    margin: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  messageTitle: { fontFamily: fonts.black, fontSize: 17, color: colors.heading },
  center: { textAlign: 'center' },
  link: { fontFamily: fonts.bold, fontSize: 13, color: colors.heading, textDecorationLine: 'underline' },
  retry: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 12, backgroundColor: colors.dk },
  retryText: { fontFamily: fonts.bold, fontSize: 14, color: colors.white },
  card: { backgroundColor: colors.card, borderRadius: 16, padding: spacing.md, borderWidth: 1.5, borderColor: colors.border, gap: 12 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1, minWidth: 0 },
  name: { fontFamily: fonts.black, fontSize: 19, color: colors.heading },
  meta: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted, marginTop: 2 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  headline: { fontFamily: fonts.extraBold, fontSize: 15, color: colors.dk },
  row: { flexDirection: 'row', gap: 8 },
  btn: { minHeight: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  btnYellow: { backgroundColor: colors.y },
  btnOutline: { backgroundColor: colors.card, borderWidth: 1.5, borderColor: colors.border },
  btnDone: { backgroundColor: GREEN_BG, borderWidth: 1, borderColor: '#bfe5cc' },
  btnText: { fontFamily: fonts.bold, fontSize: 14, textAlign: 'center' },
  busy: { opacity: 0.6 },
  pressed: { opacity: 0.85 },
  error: { fontFamily: fonts.regular, fontSize: 12, color: colors.red },
  notifyLine: { fontFamily: fonts.bold, fontSize: 12, color: GREEN },
  section: { fontFamily: fonts.extraBold, fontSize: 15, color: colors.heading },
  comment: { backgroundColor: colors.g100, borderRadius: 10, padding: 10 },
  commentText: { fontFamily: fonts.regular, fontSize: 13, color: colors.g700 },
  commentName: { fontFamily: fonts.bold, color: colors.heading },
  owner: { backgroundColor: colors.dk, borderRadius: 16, padding: spacing.md, gap: 6 },
  ownerTitle: { fontFamily: fonts.extraBold, fontSize: 15, color: colors.white },
  ownerCta: { fontFamily: fonts.black, fontSize: 15, color: colors.y },
})
