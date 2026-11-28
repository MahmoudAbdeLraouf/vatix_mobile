import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { router, useLocalSearchParams } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocale } from '@/contexts/locale'
import { useAuth } from '@/contexts/auth'
import { useLoginGate } from '@/contexts/loginGate'
import { getBrands, getCategories, getLocations, localeName, type Brand, type Category, type LocationNode } from '@/lib/api'
import {
  getBroBoard, getBroUsage, getMatchPrefs,
  type BroBoardCounts, type BroBoardItem, type BroUsage, type CreateBroOfferResult, type MatchPrefs,
} from '@/lib/bro'
import { useBroEnabled } from '@/components/bro/BroEntryCard'
import { useAssistantStatus } from '@/lib/assistant'
import { useMyOfferCounts } from '@/components/bro/useMyOfferCounts'
import { BroAvatar } from '@/components/bro/BroAvatar'
import { BroBoardCard, type BroOfferPick } from '@/components/bro/BroBoardCard'
import { MatchPrefsModal, MatchPrefsStrip } from '@/components/bro/BroMatchPrefs'
import { BroOfferSheet } from '@/components/bro/BroOfferSheet'
import { BroUsageMeter } from '@/components/bro/BroUsageMeter'
import { CategoryBar } from '@/components/CategoryBar'
import { MessagesBell } from '@/components/MessagesBell'
import { FilterCombobox } from '@/components/FilterCombobox'
import { Button } from '@/components/ui/Button'
import { fonts, radius, shadow, spacing, type ThemeColors } from '@/constants/theme'
import { useTheme } from '@/contexts/theme'

type Sort = 'newest' | 'budget'
type BoardTab = 'noOffers' | 'mine' | 'all'

interface SheetState { id: number; modelText?: string; categoryName?: string | null; budgetMin: number | null; budgetMax: number | null; pick?: BroOfferPick }

function sheetFor(item: BroBoardItem, pick?: BroOfferPick): SheetState {
  return {
    id: item.id,
    modelText: item.modelText,
    categoryName: item.categoryName,
    budgetMin: item.budgetMin != null ? Number(item.budgetMin) : null,
    budgetMax: item.budgetMax != null ? Number(item.budgetMax) : null,
    pick,
  }
}

/** Route param -> filter value: only positive integers pass, anything else means "no filter". */
function positiveIntParam(raw: string | string[] | undefined): string {
  const v = Array.isArray(raw) ? raw[0] : raw
  return v && /^[1-9]\d*$/.test(v) && Number.isSafeInteger(Number(v)) ? v : ''
}

/** Public board of buyer requests that sellers can answer with an offer. Mirrors the website /requests. */
export default function RequestsTab() {
  const { locale, t, isRtl, setLocale } = useLocale()
  const { colors, isDark } = useTheme()
  const styles = useMemo(() => makeStyles(colors, isDark), [colors, isDark])
  const b = t.bro
  const ar = locale === 'ar'
  const geekoHint = ar ? 'قول لجيكو عايز إيه والعروض توصلك' : 'Tell Geeko what you want and get offers'
  const dirStyle = { writingDirection: ar ? ('rtl' as const) : ('ltr' as const), textAlign: 'auto' as const }
  const { user, loading: authLoading } = useAuth()
  const { requireLogin } = useLoginGate()
  const broEnabled = useBroEnabled()
  const assistantOn = !!useAssistantStatus()?.enabled
  const offerCounts = useMyOfferCounts(broEnabled)
  const userType = user?.type === 'client' || user?.type === 'store' ? user.type : null

  const [categories, setCategories] = useState<Category[]>([])
  const [brands, setBrands] = useState<Brand[]>([])
  const [locations, setLocations] = useState<LocationNode[]>([])
  // Deep links (e.g. Geeko digests) may pass ?categoryId=&brandId= as initial filters.
  const { categoryId: categoryParam, brandId: brandParam } = useLocalSearchParams<{ categoryId?: string; brandId?: string }>()
  const [categoryId, setCategoryId] = useState(() => positiveIntParam(categoryParam))
  const [brandId, setBrandId] = useState(() => positiveIntParam(brandParam))
  const [locationId, setLocationId] = useState('')
  const [sort, setSort] = useState<Sort>('newest')
  const [tab, setTab] = useState<BoardTab>('all')
  const [counts, setCounts] = useState<BroBoardCounts | null>(null)
  const [prefs, setPrefs] = useState<MatchPrefs | null>(null)
  const [prefsOpen, setPrefsOpen] = useState(false)

  const [items, setItems] = useState<BroBoardItem[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [failed, setFailed] = useState(false)
  const [boardGone, setBoardGone] = useState(false)
  const [usage, setUsage] = useState<BroUsage | null>(null)
  const [sheet, setSheet] = useState<SheetState | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  useEffect(() => {
    if (!notice) return
    const id = setTimeout(() => setNotice(null), 4000)
    return () => clearTimeout(id)
  }, [notice])
  const reqSeq = useRef(0)
  // Home's "Client Requests" strip deep-links here with ?offer=<id> to open the sheet.
  const { offer: offerParam, model: modelParam } = useLocalSearchParams<{ offer?: string; model?: string }>()
  // Store nudges deep-link with ?tab=mine; the tab stays mounted, so apply it on every arrival.
  const { tab: tabParam } = useLocalSearchParams<{ tab?: string }>()

  useEffect(() => {
    if (tabParam !== 'mine') return
    router.setParams({ tab: undefined })
    setTab('mine')
  }, [tabParam])

  useEffect(() => {
    if (!offerParam || authLoading) return
    const id = Number(offerParam)
    router.setParams({ offer: undefined, model: undefined })
    if (!id || !userType) return
    setSheet({ id, modelText: modelParam || undefined, budgetMin: null, budgetMax: null })
  }, [offerParam, modelParam, authLoading, userType])

  useEffect(() => {
    getCategories().then(c => setCategories(c.filter(x => x.isActive))).catch(() => {})
    getBrands().then(br => setBrands(br.filter(x => x.isActive))).catch(() => {})
    getLocations().then(l => setLocations(l.filter(x => x.isActive))).catch(() => {})
  }, [])

  const brandOptions = useMemo(
    () => brands.map(br => ({ value: String(br.id), label: localeName(br.translations, locale) })),
    [brands, locale],
  )
  const locationOptions = useMemo(
    () => locations.map(l => ({ value: String(l.id), label: localeName(l.translations, locale) })),
    [locations, locale],
  )

  const loadPage = useCallback((nextPage: number, append: boolean) => {
    const seq = ++reqSeq.current
    return getBroBoard({
      categoryId: categoryId ? Number(categoryId) : undefined,
      brandId: brandId ? Number(brandId) : undefined,
      locationId: locationId ? Number(locationId) : undefined,
      page: nextPage,
      sort,
      match: tab === 'mine' ? 'mine' : undefined,
      noOffers: tab === 'noOffers' || undefined,
    }).then(res => {
      if (seq !== reqSeq.current) return
      setItems(prev => (append ? [...prev, ...res.items] : res.items))
      if (res.counts) setCounts(res.counts)
      setTotal(res.total)
      setPage(res.page)
      setFailed(false)
    }, (err: unknown) => {
      if (seq !== reqSeq.current) return
      // A 404 on the board means the feature is off; anything else is a retryable failure.
      if ((err as { status?: number }).status === 404) setBoardGone(true)
      else setFailed(true)
    }).finally(() => {
      if (seq === reqSeq.current) {
        setLoading(false)
        setLoadingMore(false)
        setRefreshing(false)
      }
    })
  }, [categoryId, brandId, locationId, sort, tab])

  // Drop the previous result set before a (re)load of page 1, so a failure there shows the
  // error + retry branch instead of stale cards from the old filter.
  function resetBoard() {
    setItems([])
    setTotal(0)
    setPage(1)
    setFailed(false)
    setLoadingMore(false)
    setLoading(true)
  }

  // Wait for auth to resolve so the first fetch carries the viewer's token (isMine / myOffer).
  useEffect(() => {
    if (!broEnabled || authLoading) return
    void loadPage(1, false)
  }, [broEnabled, authLoading, loadPage])

  const loadUsage = useCallback(() => {
    if (userType !== 'client') return
    getBroUsage().then(u => { if (u) setUsage(u) })
  }, [userType])

  useEffect(() => {
    if (!broEnabled || authLoading) return
    loadUsage()
  }, [broEnabled, authLoading, loadUsage])

  // Interests behind the 🎯 tab (saved picks, or inferred from the viewer's listings).
  useEffect(() => {
    if (!broEnabled || authLoading || !userType) return
    let alive = true
    getMatchPrefs().then(p => { if (alive && p) setPrefs(p) })
    return () => { alive = false }
  }, [broEnabled, authLoading, userType])

  function switchTab(next: BoardTab) {
    if (next === tab) return
    resetBoard()
    setTab(next)
  }

  function onPrefsSaved(next: MatchPrefs) {
    setPrefs(next)
    setPrefsOpen(false)
    resetBoard()
    void loadPage(1, false)
  }

  // The tab stays mounted, so a later deep link (digest push) must re-apply its filters.
  // Consume the params once applied so a repeat link with the same ids still lands.
  useEffect(() => {
    if (categoryParam === undefined && brandParam === undefined) return
    const nextCategory = positiveIntParam(categoryParam)
    const nextBrand = positiveIntParam(brandParam)
    router.setParams({ categoryId: undefined, brandId: undefined })
    if (!nextCategory && !nextBrand) return
    if (nextCategory === categoryId && nextBrand === brandId) return
    resetBoard()
    setCategoryId(nextCategory)
    setBrandId(nextBrand)
  }, [categoryParam, brandParam])

  const hasFilters = !!(categoryId || brandId || locationId)
  const hasMore = items.length < total

  function clearFilters() {
    resetBoard()
    setCategoryId('')
    setBrandId('')
    setLocationId('')
  }

  function onRefresh() {
    setRefreshing(true)
    loadUsage()
    void loadPage(1, false)
  }

  function loadMore() {
    if (loading || loadingMore || !hasMore) return
    setLoadingMore(true)
    setFailed(false)
    void loadPage(page + 1, true)
  }

  function countLabel(n: number): string {
    let rule = n === 1 ? 'one' : n === 2 ? 'two' : 'many'
    try {
      rule = new Intl.PluralRules(ar ? 'ar' : 'en').select(n)
    } catch {
      // Intl.PluralRules missing on this engine: keep the simple fallback above.
    }
    const tpl = rule === 'one' ? b.boardCountOne : rule === 'two' ? b.boardCountTwo : rule === 'few' ? b.boardCountFew : b.boardCountMany
    return tpl.replace('{n}', String(n))
  }

  function makeOffer(item: BroBoardItem, pick?: BroOfferPick) {
    setNotice(null)
    if (!requireLogin()) return
    if (!userType) return // admin sessions cannot post offers
    setSheet(sheetFor(item, pick))
  }

  function onSent(offer: CreateBroOfferResult) {
    setCounts(c => c && {
      ...c,
      noOffers: items.some(i => i.id === offer.requestId && i.offerCount === 0) ? Math.max(0, c.noOffers - 1) : c.noOffers,
      mine: tab === 'mine' ? Math.max(0, c.mine - 1) : c.mine,
    })
    setItems(prev => prev.map(i => i.id === offer.requestId
      ? { ...i, offerCount: i.offerCount + 1, myOffer: { id: offer.id, status: offer.status } }
      : i))
    setNotice(offer.productCreated ? b.offerSentProductCreated
      : offer.productSkippedReason === 'error' ? b.offerSentProductFailed
      : b.offerSentToast)
    loadUsage()
    setSheet(null)
  }

  // Same navy title bar as Products / Stores: title + locale, messages, notifications.
  const topBar = (
    <View style={styles.titleRow}>
      <Text style={styles.title} numberOfLines={1}>{b.boardTitle}</Text>
      <View style={styles.titleActions}>
        {assistantOn && (
          <TouchableOpacity style={styles.iconBtn} onPress={() => router.push('/geeko?entry=requests_header' as never)} accessibilityLabel={t.assistant.pageTitle}>
            <BroAvatar size={30} radius={15} />
          </TouchableOpacity>
        )}
        <TouchableOpacity style={styles.iconBtn} onPress={() => setLocale(ar ? 'en' : 'ar')}>
          <Ionicons name="globe-outline" size={20} color={colors.white} />
        </TouchableOpacity>
        <MessagesBell color={colors.white} size={20} style={styles.iconBtn} />
        <TouchableOpacity style={styles.iconBtn} onPress={() => router.push('/dashboard/notifications')}>
          <Ionicons name="notifications-outline" size={20} color={colors.white} />
        </TouchableOpacity>
      </View>
    </View>
  )

  // Geeko assistant hub entry (support / complaint / suggestion).
  const assistantCard = assistantOn ? (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push('/geeko?entry=requests_card' as never)}
      style={({ pressed }) => [styles.banner, pressed && styles.pressed]}
    >
      <View style={styles.bannerAvatar}>
        <BroAvatar size={40} />
      </View>
      <View style={styles.bannerBody}>
        <Text style={[styles.bannerTitle, dirStyle]} numberOfLines={1}>{t.assistant.pageTitle}</Text>
        <Text style={[styles.bannerSub, dirStyle]} numberOfLines={1}>{t.assistant.hello}</Text>
      </View>
      <View style={styles.bannerGo}>
        <Ionicons name={isRtl ? 'arrow-back' : 'arrow-forward'} size={18} color={colors.y} />
      </View>
    </Pressable>
  ) : null

  if (!broEnabled || boardGone) {
    return (
      <SafeAreaView style={[styles.safe, { direction: isRtl ? 'rtl' : 'ltr' }]} edges={['top']}>
        <View style={styles.header}>{topBar}</View>
        <View style={styles.content}>
          <ScrollView contentContainerStyle={styles.list}>
            {assistantCard}
            <View style={styles.card}>
              <Text style={[styles.cardTitle, dirStyle]}>{b.unavailableTitle}</Text>
              <Text style={[styles.cardBody, dirStyle]}>{b.unavailableBody}</Text>
              <Button label={b.unavailableHome} variant="dk" size="md" onPress={() => router.replace('/(tabs)/home')} />
            </View>
          </ScrollView>
        </View>
      </SafeAreaView>
    )
  }

  const listHeader = (
    <View style={styles.listHeader}>
      {assistantCard}
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push({ pathname: '/bro/new', params: { source: 'nav' } } as never)}
        style={({ pressed }) => [styles.banner, pressed && styles.pressed]}
      >
        <View style={styles.bannerAvatar}>
          <BroAvatar size={40} />
        </View>
        <View style={styles.bannerBody}>
          <Text style={[styles.bannerTitle, dirStyle]} numberOfLines={1}>{b.boardAskGeeko} ✦</Text>
          <Text style={[styles.bannerSub, dirStyle]} numberOfLines={1}>{geekoHint}</Text>
        </View>
        <View style={styles.bannerGo}>
          <Ionicons name={isRtl ? 'arrow-back' : 'arrow-forward'} size={18} color={colors.y} />
        </View>
      </Pressable>

      {offerCounts && offerCounts.all > 0 ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/bro/offers' as never)}
          style={({ pressed }) => [styles.offersStrip, pressed && styles.pressed]}
        >
          <Text style={styles.offersStripIcon}>🙋</Text>
          <Text style={[styles.offersStripText, dirStyle]} numberOfLines={1}>
            <Text style={styles.offersStripTitle}>{b.myOffersTitle}</Text>
            {' · '}{b.offersStripActive.replace('{n}', String(offerCounts.active))}{' · '}
            {offerCounts.connected > 0 ? (
              <Text style={styles.offersStripGreen}>{b.offersStripConnected.replace('{n}', String(offerCounts.connected))}</Text>
            ) : b.offersStripClosed.replace('{n}', String(offerCounts.closed))}
          </Text>
          <Ionicons name={isRtl ? 'chevron-back' : 'chevron-forward'} size={16} color={colors.muted} />
        </Pressable>
      ) : null}

      <View style={styles.filterCard}>
        <View style={styles.sortRow}>
          {(['newest', 'budget'] as const).map(s => {
            const on = sort === s
            return (
              <Pressable
                key={s}
                onPress={() => { if (on) return; resetBoard(); setSort(s) }}
                style={[styles.sortBtn, on && styles.sortBtnOn]}
              >
                <Ionicons
                  name={s === 'newest' ? 'time-outline' : 'cash-outline'}
                  size={15}
                  color={on ? colors.y : colors.muted}
                />
                <Text style={[styles.sortText, on && styles.sortTextOn]}>{s === 'newest' ? b.sortNewest : b.sortBudget}</Text>
              </Pressable>
            )
          })}
        </View>

        <View style={styles.filterRow}>
          <FilterCombobox
            style={styles.filterCell}
            options={brandOptions}
            value={brandId}
            onChange={v => { if (v === brandId) return; resetBoard(); setBrandId(v) }}
            placeholder={b.boardAllBrands}
          />
          <FilterCombobox
            style={styles.filterCell}
            options={locationOptions}
            value={locationId}
            onChange={v => { if (v === locationId) return; resetBoard(); setLocationId(v) }}
            placeholder={b.boardAllAreas}
          />
        </View>
      </View>

      {/* Offer quota sits with the board it applies to, away from the Ask-Geeko banner. */}
      {userType === 'client' && usage ? <BroUsageMeter usage={usage} style={styles.meter} upgrade /> : null}

      {/* Guests get every tab except 🎯, which needs the viewer's categories. */}
      <View style={styles.folderRow}>
        {([
          ['noOffers', b.tabNoOffers, counts?.noOffers],
          ['mine', b.tabMatch, counts?.mine],
          ['all', b.tabAllShort, counts?.all],
        ] as const).filter(([key]) => userType || key !== 'mine').map(([key, label, n]) => {
          const on = tab === key
          return (
            <Pressable key={key} onPress={() => switchTab(key)} style={[styles.folderTab, on && styles.folderTabOn]}>
              <Text style={[styles.folderText, on && styles.folderTextOn]} numberOfLines={1}>{label}</Text>
              {n != null ? (
                <View style={[styles.tabBadge, on && styles.tabBadgeOn]}>
                  <Text style={[styles.tabBadgeText, on && styles.tabBadgeTextOn]}>{n}</Text>
                </View>
              ) : null}
            </Pressable>
          )
        })}
      </View>

      {tab === 'mine' && prefs ? (
        <MatchPrefsStrip
          prefs={prefs}
          categories={categories}
          brands={brands}
          total={counts?.all ?? undefined}
          onEdit={() => setPrefsOpen(true)}
          onSkip={() => switchTab('all')}
          onSaved={onPrefsSaved}
        />
      ) : null}

      {/* The tabs already carry the totals; this line only matters once filters narrow them. */}
      {!loading && !failed && hasFilters ? (
        <View style={styles.resultsRow}>
          <Text style={[styles.count, dirStyle]}>{countLabel(total)}</Text>
          <Pressable onPress={clearFilters} hitSlop={8} style={styles.clearBtn}>
            <Ionicons name="close-circle" size={15} color={colors.muted} />
            <Text style={styles.clearText}>{b.boardClearFilters}</Text>
          </Pressable>
        </View>
      ) : null}

      {notice ? (
        <View style={styles.notice}>
          <Ionicons name="checkmark-circle" size={18} color={colors.yd} />
          <Text style={[styles.noticeText, dirStyle]}>{notice}</Text>
          <Pressable onPress={() => { setNotice(null); router.push('/bro/offers' as never) }} hitSlop={8}>
            <Text style={styles.noticeAction}>{b.seeMyOffers} {isRtl ? '←' : '→'}</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  )

  const empty = loading ? (
    <View style={styles.center}><ActivityIndicator color={colors.y} /></View>
  ) : failed ? (
    <View style={styles.center}>
      <Ionicons name="cloud-offline-outline" size={40} color={colors.subtle} />
      <Text style={[styles.cardBody, dirStyle]}>{b.boardLoadFailed}</Text>
      <Button label={b.retry} variant="dk" size="md" onPress={() => { resetBoard(); void loadPage(1, false) }} />
    </View>
  ) : (
    <View style={styles.emptyBox}>
      <View style={styles.emptyIcon}>
        <Ionicons
          name={tab === 'mine' ? 'locate-outline' : tab === 'noOffers' ? 'flash-outline' : 'search-outline'}
          size={26}
          color={colors.muted}
        />
      </View>
      <Text style={[styles.emptyTitle, dirStyle]}>
        {tab === 'mine' ? b.emptyMatchTitle : tab === 'noOffers' ? b.emptyNoOffersTitle : b.emptyAllTitle}
      </Text>
      {tab === 'mine' || tab === 'noOffers' ? (
        <Text style={[styles.cardBody, dirStyle]}>{tab === 'mine' ? b.emptyMatchBody : b.emptyNoOffersBody}</Text>
      ) : null}
      {tab === 'mine' ? (
        <View style={styles.emptyActions}>
          <Button label={b.emptyWiden} variant="dk" size="md" onPress={() => setPrefsOpen(true)} />
          <Button label={b.tabAll} variant="outline" size="md" onPress={() => switchTab('all')} />
        </View>
      ) : tab === 'noOffers' ? (
        <Button label={b.tabAll} variant="outline" size="md" onPress={() => switchTab('all')} />
      ) : hasFilters ? (
        <Button label={b.boardClearFilters} variant="outline" size="md" onPress={clearFilters} />
      ) : null}
    </View>
  )

  const footer = items.length === 0 ? null : (
    <View style={styles.footer}>
      {failed ? <Text style={[styles.err, dirStyle]}>{b.boardLoadFailed}</Text> : null}
      {hasMore ? (
        <Button
          label={loadingMore ? b.boardLoadingMore : failed ? b.retry : b.boardLoadMore}
          variant="outline"
          size="md"
          disabled={loadingMore}
          onPress={loadMore}
        />
      ) : null}
    </View>
  )

  return (
    <SafeAreaView style={[styles.safe, { direction: isRtl ? 'rtl' : 'ltr' }]} edges={['top']}>
      <View style={styles.header}>
        {topBar}
        <Text style={[styles.hero, dirStyle]}>
          {b.deskTitleA}<Text style={styles.heroHi}>{b.deskTitleHi}</Text>{b.deskTitleB}
        </Text>
        <Text style={[styles.sub, dirStyle]} numberOfLines={3}>{b.deskSub}</Text>
      </View>

      <CategoryBar
        categories={categories}
        activeCategoryId={categoryId ? Number(categoryId) : null}
        onSelect={id => {
          const v = id == null ? '' : String(id)
          if (v === categoryId) return
          resetBoard()
          setCategoryId(v)
        }}
        allLabel={b.allCategories}
      />

      <View style={styles.content}>
        <FlatList
          data={items}
          keyExtractor={i => String(i.id)}
          renderItem={({ item }) => <BroBoardCard item={item} onMakeOffer={makeOffer} />}
          ListHeaderComponent={listHeader}
          ListEmptyComponent={empty}
          ListFooterComponent={footer}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          onEndReachedThreshold={0.4}
          onEndReached={() => { if (!failed) loadMore() }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.y} />}
        />
      </View>
      {sheet && userType ? (
        <BroOfferSheet
          visible
          requestId={sheet.id}
          userType={userType}
          modelText={sheet.modelText}
          categoryName={sheet.categoryName}
          budgetMin={sheet.budgetMin}
          budgetMax={sheet.budgetMax}
          initialPick={sheet.pick}
          onClose={() => setSheet(null)}
          onSent={onSent}
        />
      ) : null}
      {prefs ? (
        <MatchPrefsModal
          visible={prefsOpen}
          prefs={prefs}
          categories={categories}
          brands={brands}
          onClose={() => setPrefsOpen(false)}
          onSaved={onPrefsSaved}
        />
      ) : null}
    </SafeAreaView>
  )
}

const makeStyles = (colors: ThemeColors, dark: boolean) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.hero },
  header: {
    backgroundColor: colors.hero,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  titleActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 20, color: colors.white },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: { fontFamily: fonts.extraBold, fontSize: 19, lineHeight: 30, color: colors.white, marginTop: spacing.xs },
  heroHi: { color: colors.y },
  sub: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 20, color: 'rgba(255,255,255,0.7)' },
  pressed: { opacity: 0.88 },
  content: {
    flex: 1,
    backgroundColor: colors.bg,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    overflow: 'hidden',
  },
  list: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xl },
  listHeader: { gap: spacing.md, marginBottom: spacing.md },

  // Ask-Geeko banner — the board's one call to action.
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.y,
    borderRadius: radius.lg,
    paddingVertical: 12,
    paddingStart: 12,
    paddingEnd: 14,
    ...shadow.ss,
  },
  bannerAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerBody: { flex: 1, gap: 2 },
  bannerTitle: { fontFamily: fonts.extraBold, fontSize: 15, lineHeight: 22, color: colors.dk },
  bannerSub: { fontFamily: fonts.semiBold, fontSize: 12, lineHeight: 18, color: 'rgba(26,37,64,0.72)' },
  bannerGo: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.fab,
    alignItems: 'center',
    justifyContent: 'center',
  },

  meter: { marginBottom: 0 },

  // Entry into the offers this user sent ("عروضي").
  offersStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginTop: -spacing.xs,
    ...(dark ? { borderWidth: 1, borderColor: colors.border } : shadow.ss),
  },
  offersStripIcon: { fontSize: 16 },
  offersStripText: { flex: 1, fontFamily: fonts.semiBold, fontSize: 13, lineHeight: 20, color: colors.muted },
  offersStripTitle: { fontFamily: fonts.extraBold, color: colors.heading },
  offersStripGreen: { fontFamily: fonts.bold, color: colors.green },

  // Sort + brand/area filters.
  filterCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 10,
    gap: 10,
    ...(dark ? { borderWidth: 1, borderColor: colors.border } : shadow.ss),
  },
  sortRow: { flexDirection: 'row', backgroundColor: colors.placeholder, borderRadius: radius.full, padding: 4, gap: 4 },
  sortBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: radius.full,
    paddingVertical: 8,
  },
  sortBtnOn: { backgroundColor: colors.fab },
  sortText: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 18, color: colors.muted },
  sortTextOn: { color: colors.white },
  tabBadge: { minWidth: 20, paddingHorizontal: 6, borderRadius: radius.full, backgroundColor: colors.border, alignItems: 'center' },
  tabBadgeOn: { backgroundColor: colors.y },
  tabBadgeText: { fontFamily: fonts.extraBold, fontSize: 11, lineHeight: 17, color: colors.muted },
  tabBadgeTextOn: { color: colors.dk },
  // Folder tabs: the active tab joins the board below it.
  folderRow: { flexDirection: 'row', gap: 6, borderBottomWidth: 1, borderBottomColor: colors.border, marginBottom: -spacing.xs },
  // Label over count keeps every tab on one line and the same height.
  folderTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderTopLeftRadius: radius.md,
    borderTopRightRadius: radius.md,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: 'transparent',
    marginBottom: -1,
  },
  folderTabOn: { backgroundColor: colors.card, borderColor: colors.border, borderTopWidth: 3, borderTopColor: colors.y },
  folderText: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 12, lineHeight: 18, color: colors.muted, textAlign: 'center' },
  folderTextOn: { color: colors.heading },
  filterRow: { flexDirection: 'row', alignItems: 'stretch', gap: 10 },
  filterCell: { flex: 1 },

  resultsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    marginBottom: -spacing.xs,
  },
  clearBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  clearText: { fontFamily: fonts.semiBold, fontSize: 12, lineHeight: 18, color: colors.muted },
  count: { fontFamily: fonts.extraBold, fontSize: 14, lineHeight: 20, color: colors.heading },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.yellowBg,
    borderWidth: 1,
    borderColor: colors.y,
    borderRadius: radius.md,
    padding: 12,
  },
  noticeText: { flex: 1, fontFamily: fonts.semiBold, fontSize: 13, lineHeight: 20, color: colors.heading },
  noticeAction: { fontFamily: fonts.extraBold, fontSize: 13, lineHeight: 20, color: colors.heading },
  emptyBox: {
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  emptyIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.placeholder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: { fontFamily: fonts.extraBold, fontSize: 15, lineHeight: 24, color: colors.heading, textAlign: 'center' },
  emptyActions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.sm, marginTop: spacing.xs },
  center: { alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.xxl, gap: spacing.md },
  footer: { gap: spacing.sm, alignItems: 'stretch', marginTop: spacing.xs },
  err: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.red, textAlign: 'center' },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
    ...(dark ? { borderWidth: 1, borderColor: colors.border } : shadow.ss),
  },
  cardTitle: { fontFamily: fonts.extraBold, fontSize: 17, color: colors.heading },
  cardBody: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted, textAlign: 'center' },
})
