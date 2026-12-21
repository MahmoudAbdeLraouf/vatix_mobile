import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { router, useLocalSearchParams } from 'expo-router'
import { useLocale } from '@/contexts/locale'
import { useAuth } from '@/contexts/auth'
import { useTheme } from '@/contexts/theme'
import { getCategories, getLocations, getSiteSettings, localeName, type Category, type LocationNode } from '@/lib/api'
import {
  getBrowse,
  getBrowseFacets,
  interleave,
  type BrowseFacets,
  type BrowseQuery,
  type BrowseStore,
  type DirectoryCard,
} from '@/lib/recommend'
import { PendingCard, SkeletonCard } from '@/components/store-directory/DirectoryCards'
import { InterestSheet, useAutoInterest, useDirectoryInterest } from '@/components/store-directory/InterestSheet'
import { EmptyRecommend } from '@/components/store-directory/EmptyRecommend'
import { recommendRoute, type DirectoryFilter } from '@/components/store-directory/shared'
import { BrowseStoreCard } from './BrowseStoreCard'
import { MultiSelectFilter, type FilterOption } from './MultiSelectFilter'
import { SelectedChips, type SelectedChip } from './SelectedChips'
import { fonts, radius, spacing, type ThemeColors } from '@/constants/theme'

type Row = { kind: 'store'; store: BrowseStore } | { kind: 'pending'; card: DirectoryCard }

const EMPTY_QUERY: BrowseQuery = { q: '', categoryIds: [], locationIds: [] }

function searchText(translations: { name: string }[]): string {
  return translations.map((t) => t.name).join(' ').toLowerCase()
}

function categoryOptions(cats: Category[], locale: 'ar' | 'en'): Omit<FilterOption, 'count'>[] {
  const active = cats.filter((c) => c.isActive)
  const opt = (c: Category, sub: boolean) => ({ id: c.id, label: localeName(c.translations, locale), sub, search: searchText(c.translations) })
  const out: Omit<FilterOption, 'count'>[] = []
  const used = new Set<number>()
  for (const root of active.filter((c) => !c.parentId)) {
    out.push(opt(root, false))
    used.add(root.id)
    for (const child of active.filter((c) => c.parentId === root.id)) {
      out.push(opt(child, true))
      used.add(child.id)
    }
  }
  for (const c of active) if (!used.has(c.id)) out.push(opt(c, false))
  return out
}

function locationOptions(locs: LocationNode[], locale: 'ar' | 'en'): Omit<FilterOption, 'count'>[] {
  return locs
    .filter((l) => l.isActive && l.type !== 'country')
    .map((l) => ({ id: l.id, label: localeName(l.translations, locale), search: searchText(l.translations) }))
}

/** The stores tab when the directory is on: Vatix stores + pending directory cards in one list (mirrors the website's /stores). */
export function BrowseView() {
  const { locale } = useLocale()
  const ar = locale === 'ar'
  const { colors } = useTheme()
  const { isAuthenticated, loading: authLoading } = useAuth()
  const styles = useMemo(() => makeStyles(colors), [colors])
  const { interest: interestParam } = useLocalSearchParams<{ interest?: string }>()
  const dirStyle = { textAlign: 'auto' as const, writingDirection: ar ? ('rtl' as const) : ('ltr' as const) }
  const rowDir = ar ? { direction: 'ltr' as const, flexDirection: 'row-reverse' as const } : null

  const [mixEvery, setMixEvery] = useState(4)
  const [recommendOn, setRecommendOn] = useState(false)
  const [catBase, setCatBase] = useState<Omit<FilterOption, 'count'>[]>([])
  const [locBase, setLocBase] = useState<Omit<FilterOption, 'count'>[]>([])

  const [query, setQuery] = useState<BrowseQuery>(EMPTY_QUERY)
  const [term, setTerm] = useState('')

  const [joined, setJoined] = useState<BrowseStore[]>([])
  const [pending, setPending] = useState<DirectoryCard[]>([])
  const [joinedTotal, setJoinedTotal] = useState(0)
  const [pendingTotal, setPendingTotal] = useState(0)
  const [joinedPage, setJoinedPage] = useState(1)
  const [pendingPage, setPendingPage] = useState(1)
  const [pendingReady, setPendingReady] = useState(false)
  const [facets, setFacets] = useState<BrowseFacets | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [moreLoading, setMoreLoading] = useState(false)
  const [moreError, setMoreError] = useState(false)
  const requestId = useRef(0)

  // Filter options are optional — a failed fetch just leaves the sheets empty.
  useEffect(() => {
    let alive = true
    Promise.all([getSiteSettings(), getCategories(), getLocations()])
      .then(([s, cats, locs]) => {
        if (!alive) return
        setMixEvery(s.storeDirectoryMixEvery ?? 4)
        setRecommendOn(!!s.storeRecommendEnabled)
        setCatBase(categoryOptions(cats, locale))
        setLocBase(locationOptions(locs, locale))
      })
      .catch(() => {})
    return () => { alive = false }
  }, [locale])

  const load = useCallback(async () => {
    const id = ++requestId.current
    setLoading(true); setError(false); setMoreError(false)
    setPendingReady(false); setPending([]); setPendingTotal(0); setPendingPage(1)
    getBrowseFacets(query, locale).then((f) => { if (id === requestId.current) setFacets(f) })
    // Pending cards are secondary — a failure just leaves the list to Vatix stores.
    getBrowse(query, 'pending', 1, locale)
      .then((res) => {
        if (id !== requestId.current) return
        setPending(res.items.flatMap((i) => (i.kind === 'pending' ? [i.card] : [])))
        setPendingTotal(res.pendingTotal)
      })
      .catch(() => {})
      .finally(() => { if (id === requestId.current) setPendingReady(true) })
    try {
      const res = await getBrowse(query, 'joined', 1, locale)
      if (id !== requestId.current) return
      setJoined(res.items.flatMap((i) => (i.kind === 'store' ? [i.store] : [])))
      setJoinedTotal(res.joinedTotal)
      setJoinedPage(1)
    } catch {
      if (id === requestId.current) setError(true)
    } finally {
      if (id === requestId.current) setLoading(false)
    }
  }, [query, locale])

  useEffect(() => {
    if (authLoading) return
    load()
  }, [load, authLoading, isAuthenticated])

  const moreJoined = joined.length < joinedTotal
  const morePending = pendingReady && pending.length < pendingTotal
  const hasMore = moreJoined || morePending

  const loadMore = async () => {
    if (loading || moreLoading || !hasMore) return
    const id = requestId.current
    setMoreLoading(true); setMoreError(false)
    try {
      const [j, p] = await Promise.all([
        moreJoined ? getBrowse(query, 'joined', joinedPage + 1, locale) : null,
        morePending ? getBrowse(query, 'pending', pendingPage + 1, locale) : null,
      ])
      if (id !== requestId.current) return
      if (j) {
        const next = j.items.flatMap((i) => (i.kind === 'store' ? [i.store] : []))
        setJoined((prev) => {
          const seen = new Set(prev.map((s) => s.id))
          return [...prev, ...next.filter((s) => !seen.has(s.id))]
        })
        setJoinedTotal(j.joinedTotal)
        setJoinedPage((n) => n + 1)
      }
      if (p) {
        const next = p.items.flatMap((i) => (i.kind === 'pending' ? [i.card] : []))
        setPending((prev) => {
          const seen = new Set(prev.map((c) => c.id))
          return [...prev, ...next.filter((c) => !seen.has(c.id))]
        })
        setPendingTotal(p.pendingTotal)
        setPendingPage((n) => n + 1)
      }
    } catch {
      if (id === requestId.current) setMoreError(true)
    } finally {
      if (id === requestId.current) setMoreLoading(false)
    }
  }

  const patchCard = useCallback((id: number, patch: Partial<DirectoryCard>) => {
    setPending((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)))
  }, [])
  const interest = useDirectoryInterest({
    patchCard,
    redirectFor: (card) => `/(tabs)/stores?interest=${card.id}`,
    ar,
  })
  const autoCard = useMemo(
    () => (interestParam ? pending.find((c) => String(c.id) === interestParam) ?? null : null),
    [interestParam, pending],
  )
  useAutoInterest(interestParam, autoCard, interest.run)

  const withCounts = (base: Omit<FilterOption, 'count'>[], counts: { id: number; count: number }[] | undefined): FilterOption[] => {
    if (!counts) return base
    const byId = new Map(counts.map((c) => [c.id, c.count]))
    return base.map((o) => ({ ...o, count: byId.get(o.id) ?? 0 }))
  }
  const catOptions = useMemo(() => withCounts(catBase, facets?.categories), [catBase, facets])
  const locOptions = useMemo(() => withCounts(locBase, facets?.locations), [locBase, facets])
  const catLabel = (id: number) => catBase.find((o) => o.id === id)?.label ?? String(id)
  const locLabel = (id: number) => locBase.find((o) => o.id === id)?.label ?? String(id)

  const submit = () => setQuery((q) => ({ ...q, q: term.trim().slice(0, 100) }))
  const clearAll = () => { setTerm(''); setQuery(EMPTY_QUERY) }

  const chips: SelectedChip[] = [
    ...(query.q ? [{ key: 'q', label: `🔎 ${query.q}`, onRemove: () => { setTerm(''); setQuery((q) => ({ ...q, q: '' })) } }] : []),
    ...query.categoryIds.map((id) => ({
      key: `c${id}`, label: catLabel(id),
      onRemove: () => setQuery((q) => ({ ...q, categoryIds: q.categoryIds.filter((x) => x !== id) })),
    })),
    ...query.locationIds.map((id) => ({
      key: `l${id}`, label: `📍 ${locLabel(id)}`,
      onRemove: () => setQuery((q) => ({ ...q, locationIds: q.locationIds.filter((x) => x !== id) })),
    })),
  ]

  // Single-id views of the filter for the shared directory cards / empty state.
  const filter: DirectoryFilter = { q: query.q, locationId: query.locationIds[0], categoryId: query.categoryIds[0] }

  const promoted = useMemo(() => joined.filter((s) => s.isPromoted), [joined])
  const rows = useMemo<Row[]>(
    () => interleave<Row, Row>(
      joined.filter((s) => !s.isPromoted).map((store) => ({ kind: 'store', store })),
      pending.map((card) => ({ kind: 'pending', card })),
      mixEvery,
    ),
    [joined, pending, mixEvery],
  )
  const empty = !loading && !error && joined.length === 0 && pendingReady && pending.length === 0
  const total = joinedTotal + pendingTotal

  const renderRow = ({ item }: { item: Row }) =>
    item.kind === 'store' ? (
      <BrowseStoreCard store={item.store} />
    ) : (
      <PendingCard
        card={item.card}
        filter={filter}
        recommendOn={recommendOn}
        busy={!!interest.busy[item.card.id]}
        error={interest.errors[item.card.id] ?? null}
        onInterest={interest.run}
      />
    )

  const header = (
    <View style={styles.headerStack}>
      {!loading && !error && (
        <Text style={[styles.count, dirStyle]}>
          {ar ? `${joinedTotal} محل على فاتكس` : `${joinedTotal} stores on Vatix`}
          {pendingReady && pendingTotal > 0 ? (ar ? ` · و${pendingTotal} محل الناس مستنياهم` : ` · and ${pendingTotal} people are waiting for`) : ''}
        </Text>
      )}
      {promoted.length > 0 && (
        <View style={styles.promoted}>
          <Text style={[styles.sectionTitle, dirStyle]}>{ar ? '👑 متاجر مميزة' : '👑 Featured stores'}</Text>
          <FlatList
            horizontal
            data={promoted}
            keyExtractor={(s) => `p${s.id}`}
            inverted={ar}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.promotedList}
            renderItem={({ item }) => <BrowseStoreCard store={item} width={250} />}
          />
        </View>
      )}
    </View>
  )

  const footer = hasMore && !empty ? (
    <View style={styles.footer}>
      {moreError ? (
        <Text style={[styles.moreError, dirStyle]}>{ar ? 'معرفناش نحمّل الباقي، جرّب تاني' : "Couldn't load more, try again"}</Text>
      ) : null}
      <Pressable
        onPress={loadMore}
        disabled={moreLoading}
        style={({ pressed }) => [styles.moreBtn, pressed && styles.pressed]}
      >
        {moreLoading ? (
          <View style={[styles.inline, rowDir]}>
            <ActivityIndicator size="small" color={colors.heading} />
            <Text style={styles.moreText}>{ar ? 'بيحمّل…' : 'Loading…'}</Text>
          </View>
        ) : (
          <Text style={styles.moreText}>{ar ? 'اعرض أكتر' : 'Show more'}</Text>
        )}
      </Pressable>
    </View>
  ) : null

  const emptyView = query.q ? (
    <View style={styles.emptyBox}>
      <Text style={styles.emptyIcon}>🔎</Text>
      <Text style={[styles.emptyTitle, { textAlign: 'center' }]}>
        {ar ? `"${query.q}" مش على فاتكس لسه` : `"${query.q}" isn't on Vatix yet`}
      </Text>
      {recommendOn && (
        <>
          <Text style={[styles.emptyText, { textAlign: 'center' }]}>
            {ar ? 'رشّحه وإحنا نكلّمه. ولما ينضم هيوصلك إشعار.' : "Recommend it and we'll reach out. You'll be notified when it joins."}
          </Text>
          <Pressable
            onPress={() => router.push(recommendRoute({ name: query.q, locationId: filter.locationId, categoryId: filter.categoryId, src: 'directory_empty' }))}
            style={({ pressed }) => [styles.emptyBtn, pressed && styles.pressed]}
          >
            <Text style={styles.emptyBtnText} numberOfLines={1}>{ar ? `👍 رشّح "${query.q}"` : `👍 Recommend "${query.q}"`}</Text>
          </Pressable>
        </>
      )}
    </View>
  ) : (
    <EmptyRecommend
      filter={filter}
      areaName={filter.locationId ? locLabel(filter.locationId) : null}
      categoryName={filter.categoryId ? catLabel(filter.categoryId) : null}
      recommendOn={recommendOn}
      onClearFilter={clearAll}
    />
  )

  return (
    <View style={styles.flex}>
      <View style={styles.top}>
        <View style={[styles.searchBar, rowDir]}>
          <Ionicons name="search-outline" size={18} color={colors.muted} />
          <TextInput
            style={[styles.searchInput, dirStyle]}
            value={term}
            onChangeText={setTerm}
            onSubmitEditing={submit}
            returnKeyType="search"
            maxLength={100}
            placeholder={ar ? 'دوّر على محل…' : 'Search for a store…'}
            placeholderTextColor={colors.subtle}
          />
          <Pressable onPress={submit} style={({ pressed }) => [styles.searchBtn, pressed && styles.pressed]}>
            <Text style={styles.searchBtnText}>{ar ? 'دوّر' : 'Search'}</Text>
          </Pressable>
        </View>
        <View style={[styles.filters, rowDir]}>
          <MultiSelectFilter
            label={ar ? 'المنطقة' : 'Area'}
            icon="📍"
            placeholder={ar ? 'دوّر على منطقة…' : 'Search areas…'}
            options={locOptions}
            selected={query.locationIds}
            onApply={(ids) => setQuery((q) => ({ ...q, locationIds: ids }))}
            total={total}
          />
          <MultiSelectFilter
            label={ar ? 'القسم' : 'Category'}
            icon="🗂️"
            placeholder={ar ? 'دوّر على قسم…' : 'Search categories…'}
            options={catOptions}
            selected={query.categoryIds}
            onApply={(ids) => setQuery((q) => ({ ...q, categoryIds: ids }))}
            total={total}
          />
        </View>
        <SelectedChips chips={chips} onClearAll={clearAll} />
      </View>

      {loading ? (
        <View style={styles.list}>
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </View>
      ) : error ? (
        <View style={styles.emptyBox}>
          <Text style={[styles.emptyTitle, { textAlign: 'center' }]}>{ar ? 'معرفناش نجيب المحلات دلوقتي' : "Couldn't load stores right now"}</Text>
          <Pressable onPress={load} style={({ pressed }) => [styles.moreBtn, pressed && styles.pressed]}>
            <Text style={styles.moreText}>{ar ? '↻ جرّب تاني' : '↻ Try again'}</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(r) => (r.kind === 'store' ? `s${r.store.id}` : `d${r.card.id}`)}
          renderItem={renderRow}
          contentContainerStyle={[styles.list, recommendOn && styles.listWithFab]}
          ListHeaderComponent={empty ? null : header}
          ListEmptyComponent={empty ? emptyView : null}
          ListFooterComponent={footer}
          onEndReached={() => { if (!moreError) loadMore() }}
          onEndReachedThreshold={0.6}
          keyboardShouldPersistTaps="handled"
          initialNumToRender={6}
          windowSize={7}
        />
      )}

      {recommendOn && (
        <View style={styles.fabWrap} pointerEvents="box-none">
          <Pressable
            onPress={() => router.push(recommendRoute({ src: 'directory' }))}
            style={({ pressed }) => [styles.fab, pressed && styles.pressed]}
          >
            <Text style={styles.fabText}>{ar ? '👍 رشّح محل مش موجود' : '👍 Recommend a missing store'}</Text>
          </Pressable>
        </View>
      )}

      <InterestSheet state={interest.sheet} onClose={interest.closeSheet} />
    </View>
  )
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  flex: { flex: 1 },
  top: {
    paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm, gap: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border,
  },
  searchBar: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    backgroundColor: colors.searchBg, borderRadius: radius.md, paddingStart: spacing.md, paddingEnd: 4, height: 46,
    borderWidth: 1, borderColor: colors.border,
  },
  searchInput: { flex: 1, fontFamily: fonts.regular, fontSize: 14, color: colors.text },
  searchBtn: { height: 38, paddingHorizontal: 16, borderRadius: 10, backgroundColor: colors.y, alignItems: 'center', justifyContent: 'center' },
  searchBtnText: { fontFamily: fonts.extraBold, fontSize: 13.5, color: colors.dk },
  filters: { flexDirection: 'row', gap: spacing.sm },
  list: { padding: spacing.lg, gap: spacing.md },
  listWithFab: { paddingBottom: 90 },
  headerStack: { gap: spacing.md },
  count: { fontFamily: fonts.bold, fontSize: 13, color: colors.muted },
  promoted: { gap: spacing.sm },
  sectionTitle: { fontFamily: fonts.extraBold, fontSize: 15, color: colors.heading },
  promotedList: { gap: spacing.md, paddingBottom: 4 },
  footer: { gap: spacing.sm, alignItems: 'center', paddingVertical: spacing.sm },
  moreError: { fontFamily: fonts.regular, fontSize: 13, color: colors.red },
  moreBtn: {
    minHeight: 44, paddingHorizontal: 24, borderRadius: 12, borderWidth: 1.5, borderColor: colors.border,
    backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center',
  },
  moreText: { fontFamily: fonts.bold, fontSize: 14, color: colors.heading },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  emptyBox: { alignItems: 'center', gap: spacing.md, paddingVertical: 40, paddingHorizontal: spacing.lg },
  emptyIcon: { fontSize: 36 },
  emptyTitle: { fontFamily: fonts.extraBold, fontSize: 16, color: colors.heading },
  emptyText: { fontFamily: fonts.regular, fontSize: 13.5, color: colors.muted, lineHeight: 22 },
  emptyBtn: { minHeight: 46, maxWidth: '100%', paddingHorizontal: 20, borderRadius: 12, backgroundColor: colors.y, alignItems: 'center', justifyContent: 'center' },
  emptyBtnText: { fontFamily: fonts.extraBold, fontSize: 14, color: colors.dk },
  fabWrap: { position: 'absolute', left: 0, right: 0, bottom: 18, alignItems: 'center' },
  fab: {
    minHeight: 48, paddingHorizontal: 22, borderRadius: 24, backgroundColor: colors.dk,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 6,
  },
  fabText: { fontFamily: fonts.extraBold, fontSize: 14, color: colors.y },
  pressed: { opacity: 0.85 },
})
