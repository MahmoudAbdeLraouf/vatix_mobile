import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ViewToken,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { router, useLocalSearchParams } from 'expo-router'
import { useLocale } from '@/contexts/locale'
import { useAuth } from '@/contexts/auth'
import { useTheme } from '@/contexts/theme'
import { AppTopBar } from '@/components/DashboardLayout'
import { SearchableSelect, type SelectOption } from '@/components/ui/SearchableSelect'
import { JoinedCard, PendingCard, SkeletonCard } from '@/components/store-directory/DirectoryCards'
import { InterestSheet, useAutoInterest, useDirectoryInterest } from '@/components/store-directory/InterestSheet'
import { RecommendBanner, RecommendInlineCard, RecommendPill } from '@/components/store-directory/RecommendCta'
import { EmptyRecommend } from '@/components/store-directory/EmptyRecommend'
import type { DirectoryFilter } from '@/components/store-directory/shared'
import { getCategories, getLocations, getSiteSettings, localeName } from '@/lib/api'
import {
  DIRECTORY_PAGE_SIZE,
  getRecommendStatus,
  getStoreDirectory,
  type DirectoryCard,
  type RecommendStatus,
} from '@/lib/recommend'
import { fonts, radius, spacing, type ThemeColors } from '@/constants/theme'

type Phase = 'loading' | 'off' | 'error' | 'ready'

/** «محلات رشّحها الناس» — the public store directory (mirrors the website's /stores/directory). */
export default function StoreDirectoryScreen() {
  const { locale } = useLocale()
  const ar = locale === 'ar'
  const { colors } = useTheme()
  const { isAuthenticated, loading: authLoading } = useAuth()
  const styles = useMemo(() => makeStyles(colors), [colors])
  const { interest: interestParam } = useLocalSearchParams<{ interest?: string }>()
  const dirStyle = { textAlign: 'auto' as const, writingDirection: ar ? ('rtl' as const) : ('ltr' as const) }
  const rowDir = ar ? { direction: 'ltr' as const, flexDirection: 'row-reverse' as const } : null

  const [phase, setPhase] = useState<Phase>('loading')
  const [recommendOn, setRecommendOn] = useState(false)
  const [settingsRequired, setSettingsRequired] = useState<number | null>(null)
  const [categories, setCategories] = useState<SelectOption[]>([])
  const [areas, setAreas] = useState<SelectOption[]>([])
  const [status, setStatus] = useState<RecommendStatus | null>(null)

  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<DirectoryFilter>({ q: '' })

  const [items, setItems] = useState<DirectoryCard[]>([])
  const [total, setTotal] = useState(0)
  const [hotCount, setHotCount] = useState(0)
  const [page, setPage] = useState(1)
  const [listLoading, setListLoading] = useState(true)
  const [listError, setListError] = useState(false)
  const [moreLoading, setMoreLoading] = useState(false)
  const [moreError, setMoreError] = useState(false)
  const requestId = useRef(0)

  const loadMeta = useCallback(async () => {
    setPhase('loading')
    try {
      const [s, cats, locs] = await Promise.all([getSiteSettings(), getCategories(), getLocations()])
      if (!s.storeDirectoryEnabled) { setPhase('off'); return }
      setRecommendOn(!!s.storeRecommendEnabled)
      setSettingsRequired(s.storeRecommendRequired ?? null)
      setCategories(
        cats
          .filter((c) => c.isActive && !c.parentId)
          .map((c) => ({ value: String(c.id), label: localeName(c.translations, locale) })),
      )
      setAreas(
        locs
          .filter((l) => l.isActive)
          .map((l) => ({ value: String(l.id), label: localeName(l.translations, locale) })),
      )
      setPhase('ready')
    } catch {
      setPhase('error')
    }
  }, [locale])

  useEffect(() => { loadMeta() }, [loadMeta])

  // Status only feeds the CTA copy/progress; without it the CTA shows its plain form.
  useEffect(() => {
    if (phase !== 'ready' || !recommendOn || authLoading || !isAuthenticated) { setStatus(null); return }
    let alive = true
    getRecommendStatus()
      .then((s) => { if (alive) setStatus(s) })
      .catch(() => { if (alive) setStatus(null) })
    return () => { alive = false }
  }, [phase, recommendOn, authLoading, isAuthenticated])

  const fetchPage = useCallback(async (p: number) => {
    const id = ++requestId.current
    if (p === 1) { setListLoading(true); setListError(false) } else { setMoreLoading(true); setMoreError(false) }
    try {
      const res = await getStoreDirectory(
        { q: filter.q || undefined, locationId: filter.locationId, categoryId: filter.categoryId, page: p, limit: DIRECTORY_PAGE_SIZE },
        locale,
      )
      if (id !== requestId.current) return
      setTotal(res.total)
      if (p === 1) setHotCount(res.hotCount)
      setPage(p)
      setItems((prev) => {
        if (p === 1) return res.items
        const seen = new Set(prev.map((c) => c.id))
        return [...prev, ...res.items.filter((c) => !seen.has(c.id))]
      })
    } catch {
      if (id !== requestId.current) return
      if (p === 1) setListError(true)
      else setMoreError(true)
    } finally {
      if (id === requestId.current) { setListLoading(false); setMoreLoading(false) }
    }
  }, [filter, locale])

  useEffect(() => {
    if (phase !== 'ready' || authLoading) return
    fetchPage(1)
  }, [phase, authLoading, isAuthenticated, fetchPage])

  const hasMore = items.length < total
  const loadMore = () => {
    if (listLoading || moreLoading || moreError || !hasMore) return
    fetchPage(page + 1)
  }

  const patchCard = useCallback((id: number, patch: Partial<DirectoryCard>) =>
    setItems((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c))), [])

  const interest = useDirectoryInterest({
    patchCard,
    redirectFor: (card) => `/store-directory?interest=${card.id}`,
    ar,
  })
  // Back from login: run the interest for the card it was started on, once it's in the list.
  const autoCard = interestParam ? items.find((c) => c.id === Number(interestParam)) ?? null : null
  useAutoInterest(interestParam, autoCard, interest.run)

  const submitSearch = () => setFilter((f) => ({ ...f, q: query.trim() }))
  const setArea = (v: string) => setFilter((f) => ({ ...f, locationId: v ? Number(v) : undefined }))
  const setCategory = (id?: number) => setFilter((f) => ({ ...f, categoryId: id }))

  const areaName = areas.find((a) => a.value === String(filter.locationId))?.label ?? null
  const categoryName = categories.find((c) => c.value === String(filter.categoryId))?.label ?? null
  const required = status?.required ?? settingsRequired
  const cta = { status, required, filter }

  const showCta = recommendOn && items.length > 0
  const inlineAt = Math.min(2, items.length - 1)

  // Pill only while neither the banner (list header) nor the in-list card is on screen.
  const [bannerVisible, setBannerVisible] = useState(true)
  const [inlineVisible, setInlineVisible] = useState(false)
  const bannerBottom = useRef(0)
  const inlineIndex = useRef(inlineAt)
  inlineIndex.current = inlineAt
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) =>
    setBannerVisible(e.nativeEvent.contentOffset.y < bannerBottom.current)
  const onViewable = useRef(({ viewableItems }: { viewableItems: ViewToken[] }) =>
    setInlineVisible(viewableItems.some((v) => v.index === inlineIndex.current)),
  ).current
  const showPill = showCta && !bannerVisible && !inlineVisible

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/stores' as never))

  const header = <AppTopBar title={ar ? 'محلات رشّحها الناس' : 'Stores people recommend'} onBack={goBack} />

  if (phase !== 'ready') {
    return (
      <SafeAreaView edges={['top']} style={styles.safe}>
        {header}
        <View style={styles.body}>
          {phase === 'loading' ? (
            <View style={styles.loader}><ActivityIndicator color={colors.y} /></View>
          ) : phase === 'error' ? (
            <View style={styles.message}>
              <Text style={[styles.messageTitle, styles.center]}>
                {ar ? 'معرفناش نجيب المحلات دلوقتي' : 'We couldn’t load the stores right now'}
              </Text>
              <Pressable onPress={loadMeta} style={({ pressed }) => [styles.retry, pressed && { opacity: 0.85 }]}>
                <Text style={styles.retryText}>{ar ? '↻ جرّب تاني' : '↻ Try again'}</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.message}>
              <Text style={[styles.messageTitle, styles.center]}>
                {ar ? 'دليل المحلات مش متاح دلوقتي' : 'The store directory isn’t available right now'}
              </Text>
              <Pressable onPress={() => router.replace('/(tabs)/stores' as never)} hitSlop={6}>
                <Text style={styles.link}>{ar ? 'كل محلات فاتكس' : 'All Vatix stores'}</Text>
              </Pressable>
            </View>
          )}
        </View>
      </SafeAreaView>
    )
  }

  const countLine = [
    ar ? `${total} محل` : `${total} ${total === 1 ? 'store' : 'stores'}`,
    hotCount > 0 ? (ar ? `${hotCount} عليهم طلب جامد` : `${hotCount} in high demand`) : null,
    categoryName,
    areaName,
  ].filter(Boolean).join(' · ')
  const clearFilter = () => { setQuery(''); setFilter({ q: '' }) }

  const chip = (key: string, label: string, active: boolean, onPress: () => void) => (
    <Pressable key={key} onPress={onPress} style={[styles.chip, active && styles.chipActive]}>
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  )

  const listHeader = (
    <View style={styles.top}>
      <Pressable onPress={() => router.push('/(tabs)/stores' as never)} hitSlop={6} style={ar ? styles.alignEnd : styles.alignStart}>
        <Text style={styles.link}>{ar ? 'كل محلات فاتكس' : 'All Vatix stores'}</Text>
      </Pressable>
      <View style={[styles.search, rowDir]}>
        <Ionicons name="search" size={18} color={colors.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={submitSearch}
          returnKeyType="search"
          placeholder={ar ? 'دوّر باسم محل أو حاجة زي صيانة، تقسيط…' : 'Search a store name or e.g. repairs, installments…'}
          placeholderTextColor={colors.subtle}
          style={[styles.searchInput, dirStyle]}
        />
        {!!query && (
          <Pressable onPress={() => { setQuery(''); setFilter((f) => ({ ...f, q: '' })) }} hitSlop={8}>
            <Ionicons name="close-circle" size={18} color={colors.muted} />
          </Pressable>
        )}
      </View>
      <SearchableSelect
        options={[{ value: '', label: ar ? '📍 كل المناطق' : '📍 All areas' }, ...areas]}
        value={filter.locationId ? String(filter.locationId) : ''}
        onChange={setArea}
        placeholder={ar ? '📍 كل المناطق' : '📍 All areas'}
      />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.chips, rowDir]}>
        {chip('all', ar ? 'الكل' : 'All', !filter.categoryId, () => setCategory(undefined))}
        {categories.map((c) => chip(c.value, c.label, filter.categoryId === Number(c.value), () => setCategory(Number(c.value))))}
      </ScrollView>
      {!listLoading && !listError && <Text style={[styles.count, dirStyle]}>{countLine}</Text>}
      {showCta && (
        <View onLayout={(e) => { bannerBottom.current = e.nativeEvent.layout.y + e.nativeEvent.layout.height }}>
          <RecommendBanner {...cta} />
        </View>
      )}
    </View>
  )

  const listEmpty = listLoading ? (
    <View style={styles.item}>{[0, 1, 2, 3].map((i) => <SkeletonCard key={i} />)}</View>
  ) : listError ? (
    <View style={styles.message}>
      <Text style={[styles.messageTitle, styles.center]}>
        {ar ? 'معرفناش نجيب المحلات دلوقتي' : 'We couldn’t load the stores right now'}
      </Text>
      <Pressable onPress={() => fetchPage(1)} style={({ pressed }) => [styles.retry, pressed && { opacity: 0.85 }]}>
        <Text style={styles.retryText}>{ar ? '↻ جرّب تاني' : '↻ Try again'}</Text>
      </Pressable>
    </View>
  ) : (
    <EmptyRecommend filter={filter} areaName={areaName} categoryName={categoryName} recommendOn={recommendOn} onClearFilter={clearFilter} />
  )

  const listFooter = moreLoading ? (
    <View style={styles.loaderInline}><ActivityIndicator color={colors.y} /></View>
  ) : moreError ? (
    <Pressable onPress={() => fetchPage(page + 1)} style={styles.moreError}>
      <Text style={[styles.moreErrorText, styles.center]}>{ar ? 'معرفناش نحمّل الباقي، جرّب تاني' : 'Couldn’t load more, try again'}</Text>
    </Pressable>
  ) : null

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      {header}
      <View style={styles.body}>
        <FlatList
          data={listLoading || listError ? [] : items}
          keyExtractor={(c) => String(c.id)}
          renderItem={({ item, index }) => (
            <View style={styles.item}>
              {item.isOnVatix && item.store ? (
                <JoinedCard card={item} />
              ) : (
                <PendingCard
                  card={item}
                  filter={filter}
                  recommendOn={recommendOn}
                  busy={!!interest.busy[item.id]}
                  error={interest.errors[item.id] ?? null}
                  onInterest={interest.run}
                />
              )}
              {showCta && index === inlineAt && <RecommendInlineCard {...cta} />}
            </View>
          )}
          ListHeaderComponent={listHeader}
          ListEmptyComponent={listEmpty}
          ListFooterComponent={listFooter}
          onEndReached={loadMore}
          onEndReachedThreshold={0.5}
          onScroll={onScroll}
          scrollEventThrottle={100}
          onViewableItemsChanged={onViewable}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.list}
        />
        {showPill && <RecommendPill {...cta} />}
      </View>
      <InterestSheet state={interest.sheet} onClose={interest.closeSheet} />
    </SafeAreaView>
  )
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.hero },
  body: { flex: 1, backgroundColor: colors.bg },
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loaderInline: { paddingVertical: spacing.lg, alignItems: 'center' },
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
  list: { padding: spacing.md, paddingBottom: 96, gap: 12 },
  top: { gap: 10, marginBottom: 2 },
  alignEnd: { alignSelf: 'flex-end' },
  alignStart: { alignSelf: 'flex-start' },
  link: { fontFamily: fonts.bold, fontSize: 13, color: colors.heading, textDecorationLine: 'underline' },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    minHeight: 46,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.inputBg,
  },
  searchInput: { flex: 1, paddingVertical: 10, fontFamily: fonts.regular, fontSize: 14, color: colors.text },
  chips: { gap: 8, paddingVertical: 2 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 30,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  chipActive: { backgroundColor: colors.dk, borderColor: colors.dk },
  chipText: { fontFamily: fonts.bold, fontSize: 13, color: colors.text },
  chipTextActive: { color: colors.white },
  count: { fontFamily: fonts.bold, fontSize: 13, color: colors.muted },
  item: { gap: 12 },
  moreError: { paddingVertical: spacing.md },
  retry: { minHeight: 44, paddingHorizontal: 20, borderRadius: 12, backgroundColor: colors.y, alignItems: 'center', justifyContent: 'center' },
  retryText: { fontFamily: fonts.extraBold, fontSize: 14, color: colors.dk },
  moreErrorText: { fontFamily: fonts.bold, fontSize: 13, color: colors.red },
})
