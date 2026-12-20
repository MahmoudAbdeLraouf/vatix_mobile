import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { router, useLocalSearchParams } from 'expo-router'
import { useLocale } from '@/contexts/locale'
import { useAuth } from '@/contexts/auth'
import { useTheme } from '@/contexts/theme'
import { Button } from '@/components/ui/Button'
import type { SelectOption } from '@/components/ui/SearchableSelect'
import { ProgressHero } from '@/components/recommend/ProgressHero'
import { GiftPicker } from '@/components/recommend/GiftPicker'
import { RecommendForm, type RecommendPrefill } from '@/components/recommend/RecommendForm'
import { MyRecommendations } from '@/components/recommend/MyRecommendations'
import { ResultModal } from '@/components/recommend/ResultModal'
import { getCategories, getLocations, getSiteSettings, localeName } from '@/lib/api'
import { getRecommendStatus, type RecommendResult, type RecommendStatus } from '@/lib/recommend'
import { fonts, radius, spacing, type ThemeColors } from '@/constants/theme'

type Phase = 'loading' | 'guest' | 'disabled' | 'error' | 'ready'

type PrefillParams = { name?: string; locationId?: string; categoryId?: string; comment?: string; src?: string }

const positiveId = (v?: string) => {
  const n = Number(v)
  return Number.isInteger(n) && n > 0 ? n : undefined
}

/** Prefill from the store directory deep link; anything unexpected is dropped. */
function readPrefill(p: PrefillParams): RecommendPrefill {
  const src = p.src === 'directory' || p.src === 'directory_empty' ? p.src : undefined
  return {
    name: p.name?.trim().slice(0, 100) || undefined,
    locationId: positiveId(p.locationId),
    categoryId: positiveId(p.categoryId),
    comment: p.comment?.trim().slice(0, 300) || undefined,
    source: src,
  }
}

/** Keeps the incoming params on the login redirect so the prefill survives sign-in. */
function redirectWithParams(p: PrefillParams): string {
  const qs = (Object.keys(p) as (keyof PrefillParams)[])
    .filter((k) => typeof p[k] === 'string' && p[k])
    .map((k) => `${k}=${encodeURIComponent(p[k] as string)}`)
    .join('&')
  return qs ? `/recommend-store?${qs}` : '/recommend-store'
}

export default function RecommendStoreScreen() {
  const { locale } = useLocale()
  const ar = locale === 'ar'
  const { isAuthenticated, loading: authLoading } = useAuth()
  const { colors } = useTheme()
  const styles = useMemo(() => makeStyles(colors), [colors])
  const dirStyle = { textAlign: 'auto' as const, writingDirection: ar ? ('rtl' as const) : ('ltr' as const) }
  const rowDir = ar ? ({ direction: 'ltr' as const, flexDirection: 'row-reverse' as const }) : null

  const [phase, setPhase] = useState<Phase>('loading')
  const [status, setStatus] = useState<RecommendStatus | null>(null)
  const [categoryOptions, setCategoryOptions] = useState<SelectOption[]>([])
  const [locationOptions, setLocationOptions] = useState<SelectOption[]>([])
  const [result, setResult] = useState<RecommendResult | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const [directoryOn, setDirectoryOn] = useState(false)

  const params = useLocalSearchParams<PrefillParams>()
  const rawPrefill = useMemo(() => readPrefill(params), [params.name, params.locationId, params.categoryId, params.comment, params.src]) // eslint-disable-line react-hooks/exhaustive-deps
  // Ids the form can't show (inactive, sub-category) would submit invisibly — drop them.
  const prefill = useMemo<RecommendPrefill>(() => ({
    ...rawPrefill,
    locationId: locationOptions.some((o) => o.value === String(rawPrefill.locationId)) ? rawPrefill.locationId : undefined,
    categoryId: categoryOptions.some((o) => o.value === String(rawPrefill.categoryId)) ? rawPrefill.categoryId : undefined,
  }), [rawPrefill, locationOptions, categoryOptions])

  const scrollRef = useRef<ScrollView>(null)
  const giftY = useRef<number | null>(null)
  const pendingGiftScroll = useRef(false)

  const load = useCallback(async () => {
    setPhase('loading')
    try {
      const [s, cats, locs] = await Promise.all([getRecommendStatus(), getCategories(), getLocations()])
      if (!s) { setPhase('error'); return }
      if (!s.enabled) { setPhase('disabled'); return }
      setStatus(s)
      setCategoryOptions(
        cats
          .filter((c) => c.isActive && !c.parentId)
          .map((c) => ({ value: String(c.id), label: localeName(c.translations, locale) })),
      )
      setLocationOptions(
        locs
          .filter((l) => l.isActive)
          .map((l) => ({ value: String(l.id), label: localeName(l.translations, locale) })),
      )
      setPhase('ready')
    } catch {
      setPhase('error')
    }
  }, [locale])

  useEffect(() => {
    getSiteSettings()
      .then((s) => setDirectoryOn(!!s.storeDirectoryEnabled))
      // Optional link to the directory; hidden if settings can't load.
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (authLoading) return
    if (!isAuthenticated) { setPhase('guest'); return }
    load()
  }, [authLoading, isAuthenticated, load])

  // Background refresh after submit/claim — keeps the current screen on failure.
  const reloadStatus = useCallback(async () => {
    try {
      const s = await getRecommendStatus()
      if (s) setStatus(s)
    } catch {
      // Status stays as last loaded; the next action or a revisit refetches it.
    }
  }, [])

  const handleSubmitted = (r: RecommendResult) => {
    setResult(r)
    setStatus(r.status)
    setRefreshKey((k) => k + 1)
  }

  const handleClaimed = () => {
    reloadStatus()
    setRefreshKey((k) => k + 1)
  }

  const handleResultClose = () => {
    const unlocked = result?.rewardUnlocked
    setResult(null)
    if (!unlocked) return
    if (giftY.current != null) scrollRef.current?.scrollTo({ y: giftY.current, animated: true })
    else pendingGiftScroll.current = true
  }

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/dashboard' as never))
  const goHome = () => router.replace('/(tabs)/home' as never)
  const goLogin = () =>
    router.push({ pathname: '/(auth)/login', params: { redirect: redirectWithParams(params) } } as never)
  const goDirectory = () => router.push('/store-directory' as never)

  const directoryLink = directoryOn ? (
    <Pressable onPress={goDirectory} hitSlop={6} style={styles.dirLink}>
      <Text style={[styles.dirLinkText, styles.center]}>
        {ar ? 'شوف المحلات اللي اترشّحت ←' : 'See recommended stores →'}
      </Text>
    </Pressable>
  ) : null

  const renderMessage = (icon: keyof typeof Ionicons.glyphMap, title: string, sub: string, action: React.ReactNode) => (
    <View style={styles.message}>
      <Ionicons name={icon} size={44} color={colors.muted} />
      <Text style={[styles.messageTitle, dirStyle, styles.center]}>{title}</Text>
      <Text style={[styles.messageSub, dirStyle, styles.center]}>{sub}</Text>
      {action}
    </View>
  )

  let body: React.ReactNode
  if (phase === 'loading') {
    body = (
      <View style={styles.loader}>
        <ActivityIndicator color={colors.text} />
      </View>
    )
  } else if (phase === 'guest') {
    body = (
      <ScrollView contentContainerStyle={styles.scroll}>
        <ProgressHero status={null} />
        {directoryLink}
        {renderMessage(
          'storefront-outline',
          ar ? 'رشّح محل وخد هدية 🎁' : 'Recommend a store, get a gift 🎁',
          ar
            ? 'سجّل دخولك عشان ترشّح المحلات اللي بتثق فيها وتاخد هداياك.'
            : 'Log in to recommend the stores you trust and collect your gifts.',
          <Button label={ar ? 'سجّل وابدأ' : 'Log in to start'} variant="y" size="lg" fullWidth onPress={goLogin} />,
        )}
      </ScrollView>
    )
  } else if (phase === 'disabled') {
    body = renderMessage(
      'time-outline',
      ar ? 'رشّح محل مش متاحة دلوقتي' : 'Store recommendations are not available right now',
      ar ? 'ارجع تاني قريب.' : 'Check back soon.',
      <Button label={ar ? 'الرئيسية' : 'Home'} variant="outline" size="md" onPress={goHome} />,
    )
  } else if (phase === 'error') {
    body = renderMessage(
      'alert-circle-outline',
      ar ? 'حصل خطأ' : 'Something went wrong',
      ar ? 'جرّب تحدّث الصفحة.' : 'Try refreshing the page.',
      <View style={[styles.messageActions, rowDir]}>
        <Button label={ar ? 'الرئيسية' : 'Home'} variant="outline" size="md" onPress={goHome} />
        <Button label={ar ? 'حاول تاني' : 'Retry'} variant="y" size="md" onPress={load} />
      </View>,
    )
  } else if (status) {
    body = (
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <ProgressHero status={status} />
        {directoryLink}
        <View
          onLayout={(e) => {
            giftY.current = e.nativeEvent.layout.y
            if (pendingGiftScroll.current && e.nativeEvent.layout.height > 0) {
              pendingGiftScroll.current = false
              scrollRef.current?.scrollTo({ y: e.nativeEvent.layout.y, animated: true })
            }
          }}
        >
          <GiftPicker status={status} onClaimed={handleClaimed} />
        </View>
        <RecommendForm
          categoryOptions={categoryOptions}
          locationOptions={locationOptions}
          onSubmitted={handleSubmitted}
          prefill={prefill}
        />
        <MyRecommendations refreshKey={refreshKey} />
      </ScrollView>
    )
  }

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <View style={[styles.header, rowDir]}>
        <Pressable onPress={goBack} hitSlop={8} style={styles.headerBtn} accessibilityLabel={ar ? 'رجوع' : 'Back'}>
          <Ionicons name={ar ? 'chevron-forward' : 'chevron-back'} size={22} color={colors.heading} />
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {ar ? 'رشّح محل' : 'Recommend a store'}
        </Text>
        <View style={styles.headerBtn} />
      </View>
      {body}
      <ResultModal result={result} onClose={handleResultClose} />
    </SafeAreaView>
  )
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.heading,
  },
  scroll: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xxl },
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
  messageSub: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 22, color: colors.muted, marginBottom: spacing.sm },
  messageActions: { flexDirection: 'row', gap: 10 },
  center: { textAlign: 'center' },
  dirLink: { alignSelf: 'center', paddingVertical: 2 },
  dirLinkText: { fontFamily: fonts.bold, fontSize: 13.5, color: colors.heading, textDecorationLine: 'underline' },
})
