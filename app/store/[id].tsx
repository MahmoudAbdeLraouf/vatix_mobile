import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { router, useLocalSearchParams } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useLocale } from '@/contexts/locale'
import { useLoginGate } from '@/contexts/loginGate'
import {
  Branch,
  ConversationListItem,
  ExpiredResource,
  getLocations,
  getStoreBranches,
  getStoreProducts,
  getStoreProfile,
  imgUrl,
  isExpiredResource,
  localeName,
  LocationNode,
  Product,
  Store,
} from '@/lib/api'
import { authErrorMessage, authPost, logShare } from '@/lib/auth'
import { trackStorePhoneClick, trackStoreView, trackStoreWhatsappClick } from '@/lib/analytics'
import { bumpEngagement } from '@/lib/rate-app-engagement'
import { FollowButton } from '@/components/FollowButton'
import { RecommendVatixStore } from '@/components/RecommendVatixStore'
import { VerifiedBadge } from '@/components/VerifiedBadge'
import { BobbingCrown, CrownedPill, SpinningFoil, useScreenFocused } from '@/components/CrownedStoreRail'
import { SalesRecordPill } from '@/components/SalesRecordPill'
import { SalesRecordSheet } from '@/components/SalesRecordSheet'
import { ProductCard } from '@/components/ProductCard'
import { BottomTabBar } from '@/components/BottomTabBar'
import { tabBarHeight } from '@/components/AnimatedTabBar'
import { fonts, radius, spacing, type ThemeColors } from '@/constants/theme'
import { useTheme } from '@/contexts/theme'
import { useChatOnlyContact } from '@/hooks/useSiteSettings'

const COVER_HEIGHT = 180
const LOGO_SIZE = 76
const CROWN_RING = 4
const CROWN_RING_STOPS: [number, string][] = [
  [0, '#FFE27A'],
  [0.35, '#E0A400'],
  [0.6, '#8A6200'],
  [0.85, '#FFD84D'],
  [1, '#FFE27A'],
]

type SocialKey = 'instagram' | 'facebook' | 'twitter' | 'tiktok' | 'youtube' | 'linkedin'

const SOCIAL_ICONS: Record<SocialKey, React.ComponentProps<typeof Ionicons>['name']> = {
  instagram: 'logo-instagram',
  facebook: 'logo-facebook',
  twitter: 'logo-twitter',
  tiktok: 'logo-tiktok',
  youtube: 'logo-youtube',
  linkedin: 'logo-linkedin',
}

const SOCIAL_COLORS: Record<SocialKey, string> = {
  instagram: '#E1306C',
  facebook: '#1877F2',
  twitter: '#1DA1F2',
  tiktok: '#010101',
  youtube: '#FF0000',
  linkedin: '#0A66C2',
}

type TabKey = 'products' | 'about' | 'branches'
type SortKey = 'newest' | 'priceAsc' | 'priceDesc'
const SORT_ORDER: SortKey[] = ['newest', 'priceAsc', 'priceDesc']

type PhoneEntry = {
  key: string
  label: string
  phone: string
}

function maskPhone(phone: string): string {
  const digits = phone.replace(/\s/g, '')
  if (digits.length <= 6) return phone
  return digits.slice(0, 4) + 'x'.repeat(Math.max(0, digits.length - 6)) + digits.slice(-2)
}

export default function StoreDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { t, locale, isRtl, setLocale } = useLocale()
  const { requireLogin } = useLoginGate()
  const insets = useSafeAreaInsets()
  const chatOnly = useChatOnlyContact()
  const { colors, isDark } = useTheme()
  const styles = useMemo(() => makeStyles(colors, isDark), [colors, isDark])
  const screenFocused = useScreenFocused()

  const dir = {
    writingDirection: (isRtl ? 'rtl' : 'ltr') as 'rtl' | 'ltr',
    textAlign: 'auto' as const,
  }
  const backIcon = isRtl ? 'chevron-forward-outline' : 'chevron-back-outline'
  const forwardIcon = isRtl ? 'chevron-back-outline' : 'chevron-forward-outline'

  const [store, setStore] = useState<Store | ExpiredResource | null>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [branches, setBranches] = useState<Branch[]>([])
  const [locs, setLocs] = useState<LocationNode[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<SortKey>('newest')
  const [activeCat, setActiveCat] = useState<number | null>(null)
  const [startingChat, setStartingChat] = useState(false)
  const [descExpanded, setDescExpanded] = useState(false)
  const [descTruncatable, setDescTruncatable] = useState(false)
  const [activeTab, setActiveTab] = useState<TabKey>('products')
  const [phoneSheetOpen, setPhoneSheetOpen] = useState(false)
  const [salesSheetOpen, setSalesSheetOpen] = useState(false)
  const [revealedPhones, setRevealedPhones] = useState<Set<string>>(new Set())

  const storeId = Number(id)

  const startChat = useCallback(async () => {
    if (!requireLogin()) return
    if (startingChat || !storeId) return
    setStartingChat(true)
    try {
      const conv = await authPost<ConversationListItem>('/conversations', {
        recipientId: storeId,
      })
      router.push(`/dashboard/messages/${conv.id}`)
    } catch (e: unknown) {
      Alert.alert(t.startChat, authErrorMessage(e, t))
    } finally {
      setStartingChat(false)
    }
  }, [requireLogin, startingChat, storeId, t])

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = products.filter(p => {
      if (activeCat != null && p.category?.id !== activeCat) return false
      if (!q) return true
      const title = p.title?.toLowerCase() ?? ''
      const cat = localeName(p.category?.translations ?? [], locale).toLowerCase()
      return title.includes(q) || cat.includes(q)
    })
    // 'newest' keeps the backend order (createdAt DESC).
    if (sort === 'priceAsc') list.sort((a, b) => Number(a.price) - Number(b.price))
    if (sort === 'priceDesc') list.sort((a, b) => Number(b.price) - Number(a.price))
    return list
  }, [products, query, activeCat, sort, locale])

  const promotedProducts = useMemo(() => {
    const now = Date.now()
    return products.filter(p => p.promotedUntil && new Date(p.promotedUntil).getTime() > now)
  }, [products])

  const categoryChips = useMemo(() => {
    const map = new Map<number, { id: number; name: string; count: number }>()
    for (const p of products) {
      const c = p.category
      if (!c) continue
      const entry = map.get(c.id)
      if (entry) entry.count++
      else map.set(c.id, { id: c.id, name: localeName(c.translations ?? [], locale), count: 1 })
    }
    return [...map.values()].sort((a, b) => b.count - a.count)
  }, [products, locale])

  const productRows = useMemo(() => {
    const rows: Product[][] = []
    for (let i = 0; i < filteredProducts.length; i += 2) rows.push(filteredProducts.slice(i, i + 2))
    return rows
  }, [filteredProducts])

  const loadData = useCallback(async () => {
    if (!id) return
    let expired = false
    try {
      const s = await getStoreProfile(storeId)
      setStore(s)
      if (isExpiredResource(s)) {
        expired = true
      } else {
        getStoreBranches(storeId).then(setBranches).catch(() => {})
        getLocations().then(setLocs).catch(() => {})
      }
    } catch (e) {
      console.error('Failed to load store:', e)
    } finally {
      setLoading(false)
    }
    if (expired) return
    try {
      const p = await getStoreProducts(storeId, { limit: 20 })
      const items = Array.isArray(p) ? p : ((p as any).items ?? [])
      setProducts(items)
    } catch (e) {
      console.error('Failed to load products:', e)
    }
  }, [id, storeId])

  useEffect(() => {
    loadData()
  }, [loadData])

  useEffect(() => {
    if (Number.isFinite(storeId) && storeId > 0) {
      trackStoreView(storeId)
      void bumpEngagement('store_open')
    }
  }, [storeId])

  if (loading) {
    return (
      <View style={styles.loadingWrap}>
        <ActivityIndicator color={colors.y} size="large" />
      </View>
    )
  }

  if (isExpiredResource(store)) {
    return (
      <View style={styles.loadingWrap}>
        <Ionicons name="time-outline" size={48} color={colors.g400} />
        <Text style={[styles.expiredTitle, dir]}>{t.expiredStore}</Text>
        <Text style={[styles.expiredHint, dir]}>{t.expiredStoreHint}</Text>
        <Pressable
          style={styles.expiredCta}
          onPress={() => router.replace('/(tabs)/stores')}
        >
          <Text style={styles.expiredCtaText}>{t.backToListings}</Text>
        </Pressable>
      </View>
    )
  }

  if (!store) {
    return (
      <View style={styles.loadingWrap}>
        <Text style={[styles.missing, dir]}>{t.noResults}</Text>
      </View>
    )
  }

  const { storeProfile } = store
  const crowned = !!store.isPromoted
  const logo = imgUrl(storeProfile.logo)
  const cover = imgUrl(storeProfile.cover)
  const storeIdent = storeProfile.slug ?? store.id
  const storefrontUrl = storeProfile.websiteUrl || `https://vatix.store/stores/${encodeURIComponent(String(storeIdent))}`

  const socialLinks = (Object.keys(SOCIAL_ICONS) as SocialKey[]).filter(
    k => !!(storeProfile as unknown as Record<string, unknown>)[k],
  )
  const hasSocial = socialLinks.length > 0

  const generals = branches.filter(b => b.type === 'general')
  const branchList = branches.filter(b => b.type === 'branch')
  const locName = (lid: number | null) =>
    lid ? localeName(locs.find(l => l.id === lid)?.translations ?? [], locale) : null

  // Consolidated phone list drives both the "Call" bottom sheet and the About
  // tab list. Main phone leads, then labeled general lines, then branch lines.
  // chatOnlyContact (paid leads): no phones at all, so Call/WhatsApp pills, the
  // About phone list and branch call buttons all disappear; chat stays.
  const storeContactPhone = chatOnly ? null : (store.contactPhone ?? null)
  const phoneEntries: PhoneEntry[] = []
  if (storeContactPhone) {
    phoneEntries.push({ key: 'main', label: t.mainPhone, phone: storeContactPhone })
  }
  if (!chatOnly) {
    generals.forEach(g => {
      if (g.phone) phoneEntries.push({ key: `g-${g.id}`, label: g.name ?? t.phone, phone: g.phone })
    })
    branchList.forEach(b => {
      if (b.phone) phoneEntries.push({ key: `b-${b.id}`, label: b.name ?? t.branches, phone: b.phone })
    })
  }

  const rawPhone = storeContactPhone?.replace(/\s+/g, '') ?? null
  const waPhone = rawPhone
    ? rawPhone.startsWith('+')
      ? rawPhone.slice(1)
      : rawPhone.startsWith('0')
        ? '20' + rawPhone.slice(1)
        : rawPhone
    : null
  const shareStoreUrl = storefrontUrl
  const shareGreeting = locale === 'ar' ? 'تفضلوا بزيارة متجري على VATIX' : 'Visit my store on VATIX'
  const waMessage = `${storeProfile.name ?? ''}\n${shareGreeting}\n${shareStoreUrl}`
  const waLink = waPhone ? `https://wa.me/${waPhone}?text=${encodeURIComponent(waMessage)}` : null

  const searchPlaceholder = locale === 'ar' ? 'ابحث في منتجات المتجر…' : 'Search store products…'
  const noMatchesText = locale === 'ar' ? 'لا توجد منتجات مطابقة لبحثك.' : 'No products match your search.'
  const dotSeparator = ' · '
  const ar = locale === 'ar'
  const featuredTitle = ar ? 'الأبرز في المتجر' : 'Featured in store'
  const allProductsTitle = ar ? 'كل المنتجات' : 'All products'
  const allChipLabel = ar ? 'الكل' : 'All'
  const sortLabel: Record<SortKey, string> = ar
    ? { newest: 'الأحدث', priceAsc: 'السعر: الأقل', priceDesc: 'السعر: الأعلى' }
    : { newest: 'Newest', priceAsc: 'Price: low', priceDesc: 'Price: high' }
  const isFiltering = query.trim().length > 0 || activeCat != null
  const onProductsTab = activeTab === 'products'

  const TAB_BAR_HEIGHT = tabBarHeight(insets.bottom)

  // Single-tap Call — direct dial if one number, sheet if multiple.
  const onCallPress = () => {
    if (phoneEntries.length === 0) return
    if (phoneEntries.length === 1) {
      Linking.openURL(`tel:${phoneEntries[0].phone}`)
      return
    }
    setPhoneSheetOpen(true)
  }

  const onSharePress = async () => {
    try {
      logShare('store', storeId, 'native')
      await Share.share({
        message: waMessage,
        url: shareStoreUrl,
        title: storeProfile.name ?? '',
      })
    } catch {
      // User dismissed share sheet — nothing to do.
    }
  }

  const availableTabs: TabKey[] = ['products', 'about', ...(branchList.length > 0 ? (['branches'] as TabKey[]) : [])]
  const tabLabel: Record<TabKey, string> = {
    products: t.storeProducts,
    about: t.about,
    branches: t.branches,
  }

  const canCall = phoneEntries.length > 0
  const canWhats = !!waLink
  const canWebsite = !!storefrontUrl

  const renderActionPill = (
    key: string,
    icon: React.ComponentProps<typeof Ionicons>['name'],
    label: string,
    onPress: () => void,
    opts: { primary?: boolean; iconColor?: string; disabled?: boolean; loading?: boolean } = {},
  ) => (
    <Pressable
      key={key}
      onPress={onPress}
      disabled={opts.disabled}
      style={({ pressed }) => [
        styles.actionPill,
        opts.primary && styles.actionPillPrimary,
        pressed && styles.actionPillPressed,
        opts.disabled && styles.actionPillDisabled,
      ]}
    >
      <View style={[styles.actionIconWrap, opts.primary && styles.actionIconWrapPrimary]}>
        {opts.loading ? (
          <ActivityIndicator size="small" color={opts.primary ? colors.dk : colors.y} />
        ) : (
          <Ionicons
            name={icon}
            size={20}
            color={opts.primary ? colors.dk : (opts.iconColor ?? colors.heading)}
          />
        )}
      </View>
      <Text
        style={[styles.actionLabel, opts.primary && styles.actionLabelPrimary, dir]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
  )

  const actionRow = (
    <View style={styles.actionRow}>
      {renderActionPill('chat', 'chatbubbles', t.startChat, startChat, {
        primary: true,
        loading: startingChat,
        disabled: startingChat,
      })}
      {canCall &&
        renderActionPill('call', 'call', t.callSeller, onCallPress, {
          iconColor: colors.y,
        })}
      {canWhats &&
        renderActionPill(
          'wa',
          'logo-whatsapp',
          t.whatsappSeller,
          () => {
            trackStoreWhatsappClick(storeId)
            Linking.openURL(waLink!)
          },
          { iconColor: '#25D366' },
        )}
      {canWebsite &&
        renderActionPill('web', 'globe-outline', t.storeWebsite, () => Linking.openURL(storefrontUrl), {
          iconColor: colors.heading,
        })}
    </View>
  )

  return (
    <View style={styles.root}>
      {/* Cover */}
      <View style={styles.coverBg}>
        {cover ? (
          <Image source={{ uri: cover }} style={styles.coverImg} resizeMode="cover" />
        ) : (
          <View style={styles.coverPlaceholder} />
        )}
        <View style={styles.circle1} />
        <View style={styles.circle2} />
        <View style={[styles.coverOverlay, crowned && styles.coverOverlayCrowned]} />
      </View>

      {/* Floating header */}
      <SafeAreaView style={styles.header} edges={['top']} pointerEvents="box-none">
        <View style={styles.headerRow}>
          <Pressable style={styles.iconBtn} onPress={() => router.back()} hitSlop={8}>
            <Ionicons name={backIcon} size={22} color={colors.white} />
          </Pressable>

          <View style={styles.headerSpacer} />

          <FollowButton storeId={storeId} style={styles.headerFollowBtn} />

          <Pressable style={styles.iconBtn} onPress={onSharePress} hitSlop={8}>
            <Ionicons name="share-outline" size={20} color={colors.white} />
          </Pressable>
          <Pressable
            style={styles.iconBtn}
            onPress={() => setLocale(locale === 'ar' ? 'en' : 'ar')}
            hitSlop={8}
          >
            <Ionicons name="globe-outline" size={20} color={colors.white} />
          </Pressable>
          <Pressable
            style={styles.iconBtn}
            onPress={() => {
              if (!requireLogin()) return
              router.push('/dashboard/notifications')
            }}
            hitSlop={8}
          >
            <Ionicons name="notifications-outline" size={22} color={colors.white} />
          </Pressable>
        </View>
      </SafeAreaView>

      {/* Scrollable content */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          // The products tray runs to the bottom edge and carries its own padding.
          { paddingBottom: onProductsTab ? 0 : TAB_BAR_HEIGHT + spacing.lg },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ height: COVER_HEIGHT - 40 }} />

        <View style={[styles.card, onProductsTab && { paddingBottom: 0 }]}>
          <View style={styles.handle} />

          {/* Hero: logo + name column (follow lives up in the cover header) */}
          <View style={styles.heroRow}>
            <View style={[styles.logoWrap, crowned && styles.logoShadow]}>
              <View style={crowned ? styles.crownRing : null}>
                {crowned && <SpinningFoil active={screenFocused} stops={CROWN_RING_STOPS} />}
                {logo ? (
                  <Image
                    source={{ uri: logo }}
                    style={[styles.logo, crowned && styles.logoCrowned]}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={[styles.logo, styles.logoFallback, crowned && styles.logoCrowned]}>
                    <Text style={[styles.logoInitial, dir]}>
                      {(storeProfile.name?.charAt(0) ?? '?').toUpperCase()}
                    </Text>
                  </View>
                )}
              </View>
              {crowned && (
                <View style={styles.logoCrown} pointerEvents="none">
                  <BobbingCrown size={28} active={screenFocused} />
                </View>
              )}
            </View>

            <View style={styles.heroTextCol}>
              <View style={styles.nameRow}>
                <Text style={[styles.storeName, crowned && styles.storeNameCrowned, dir]} numberOfLines={2}>
                  {storeProfile.name ?? ''}
                </Text>
              </View>
              <View style={styles.badgeRow}>
                {crowned && <CrownedPill full />}
                <VerifiedBadge
                  verification={store.verification ?? storeProfile.verification}
                  variant="full"
                />
              </View>
              <View style={styles.metaRow}>
                <Text style={[styles.metaText, dir]} numberOfLines={1}>
                  {[
                    `${products.length} ${t.storeProducts}`,
                    branchList.length > 0 ? `${branchList.length} ${t.branches}` : null,
                  ]
                    .filter(Boolean)
                    .join(dotSeparator)}
                </Text>
                <SalesRecordPill
                  total={store.salesRecord?.total}
                  onOpen={() => setSalesSheetOpen(true)}
                />
              </View>
            </View>
          </View>

          <RecommendVatixStore
            storeId={storeId}
            source="store_page"
            style={{ marginHorizontal: spacing.lg, marginBottom: spacing.md }}
          />

          {/* Description with expand/collapse */}
          {!!storeProfile.description && (
            <View style={styles.descWrap}>
              <Text
                style={[styles.description, dir]}
                numberOfLines={descExpanded ? undefined : 2}
                onTextLayout={e => {
                  if (!descTruncatable && e.nativeEvent.lines.length > 2) setDescTruncatable(true)
                }}
              >
                {storeProfile.description}
              </Text>
              {descTruncatable && (
                <Pressable
                  onPress={() => setDescExpanded(v => !v)}
                  hitSlop={6}
                  style={styles.descToggleBtn}
                >
                  <Text style={[styles.descToggleText, dir]}>
                    {descExpanded ? t.viewLess : t.viewMore}
                  </Text>
                </Pressable>
              )}
            </View>
          )}

          {/* Primary action row */}
          {actionRow}

          {/* Segmented tabs */}
          <View style={styles.tabsRow}>
            {availableTabs.map(tab => {
              const active = tab === activeTab
              return (
                <Pressable
                  key={tab}
                  style={[styles.tabBtn, active && styles.tabBtnActive]}
                  onPress={() => setActiveTab(tab)}
                >
                  <Text style={[styles.tabLabel, active && styles.tabLabelActive, dir]}>
                    {tabLabel[tab]}
                  </Text>
                </Pressable>
              )
            })}
          </View>

          {/* Tab content */}
          {onProductsTab && (
            <View style={[styles.tray, { paddingBottom: TAB_BAR_HEIGHT + spacing.xl }]}>
              {promotedProducts.length > 0 && (
                <>
                  <View style={styles.sectionHead}>
                    <Text style={[styles.sectionTitle, dir]}>{featuredTitle}</Text>
                  </View>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.showcaseRow}
                  >
                    {promotedProducts.map(p => (
                      <ProductCard key={p.id} product={p} featured inStore style={styles.showcaseCard} />
                    ))}
                  </ScrollView>
                </>
              )}

              {products.length > 0 && (
                <>
                  <View style={styles.sectionHead}>
                    <Text style={[styles.sectionTitle, dir]}>{allProductsTitle}</Text>
                    <Text style={styles.sectionCount}>{filteredProducts.length}</Text>
                  </View>

                  <View style={styles.toolsRow}>
                    <View style={[styles.searchWrap, styles.toolSurface]}>
                      <Ionicons name="search-outline" size={17} color={colors.subtle} />
                      <TextInput
                        style={[styles.searchInput, dir]}
                        placeholder={searchPlaceholder}
                        placeholderTextColor={colors.subtle}
                        value={query}
                        onChangeText={setQuery}
                        autoCorrect={false}
                        autoCapitalize="none"
                        returnKeyType="search"
                      />
                      {query.length > 0 && (
                        <Pressable style={styles.searchClearBtn} onPress={() => setQuery('')} hitSlop={8}>
                          <Ionicons name="close-circle" size={18} color={colors.muted} />
                        </Pressable>
                      )}
                    </View>
                    <Pressable
                      style={({ pressed }) => [styles.sortBtn, styles.toolSurface, pressed && { opacity: 0.7 }]}
                      onPress={() => setSort(s => SORT_ORDER[(SORT_ORDER.indexOf(s) + 1) % SORT_ORDER.length])}
                      accessibilityRole="button"
                    >
                      <Ionicons name="swap-vertical" size={15} color={colors.text} />
                      <Text style={styles.sortText}>{sortLabel[sort]}</Text>
                    </Pressable>
                  </View>

                  {categoryChips.length >= 2 && (
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.chipsRow}
                    >
                      {[{ id: null, name: allChipLabel, count: products.length }, ...categoryChips].map(c => {
                        const active = c.id === activeCat
                        return (
                          <Pressable
                            key={c.id ?? 'all'}
                            style={[styles.chip, active && styles.chipActive]}
                            onPress={() => setActiveCat(c.id)}
                          >
                            <Text style={[styles.chipText, active && styles.chipTextActive]}>
                              {c.name}{' '}
                              <Text style={[styles.chipCount, active && styles.chipCountActive]}>{c.count}</Text>
                            </Text>
                          </Pressable>
                        )
                      })}
                    </ScrollView>
                  )}
                </>
              )}

              {productRows.length > 0 ? (
                <View style={styles.productGrid}>
                  {productRows.map(row => (
                    <View key={row[0].id} style={styles.productRow}>
                      {row.map(p => (
                        <ProductCard key={p.id} product={p} inStore style={styles.productCard} />
                      ))}
                      {/* Keep a lone last card half-width. */}
                      {row.length === 1 && <View style={styles.productCard} />}
                    </View>
                  ))}
                </View>
              ) : (
                <View style={styles.emptyState}>
                  <View style={styles.emptyIconWrap}>
                    <Ionicons
                      name={isFiltering ? 'search-outline' : 'cube-outline'}
                      size={30}
                      color={colors.y}
                    />
                  </View>
                  <Text style={[styles.emptyText, dir]}>
                    {isFiltering ? noMatchesText : t.noResults}
                  </Text>
                </View>
              )}
            </View>
          )}

          {activeTab === 'about' && (
            <View style={styles.tabPanel}>
              {!!storeProfile.description && (
                <View style={styles.aboutBlock}>
                  <Text style={[styles.aboutBlockTitle, dir]}>{t.about}</Text>
                  <Text style={[styles.aboutBody, dir]}>{storeProfile.description}</Text>
                </View>
              )}

              {phoneEntries.length > 0 && (
                <View style={styles.aboutBlock}>
                  <Text style={[styles.aboutBlockTitle, dir]}>{t.phone}</Text>
                  <View style={styles.phoneList}>
                    {phoneEntries.map(entry => {
                      const isRevealed = revealedPhones.has(entry.key)
                      const handleTap = () => {
                        if (!isRevealed) {
                          setRevealedPhones(prev => {
                            const next = new Set(prev)
                            next.add(entry.key)
                            return next
                          })
                          trackStorePhoneClick(storeId)
                          return
                        }
                        Linking.openURL(`tel:${entry.phone}`).catch(() => {})
                      }
                      return (
                        <Pressable
                          key={entry.key}
                          style={styles.contactCard}
                          onPress={handleTap}
                        >
                          <View style={styles.contactIconWrap}>
                            <Ionicons name="call" size={18} color={colors.y} />
                          </View>
                          <View style={styles.contactTextWrap}>
                            <Text style={[styles.contactLabel, dir]} numberOfLines={1}>
                              {entry.label}
                            </Text>
                            <Text style={[styles.contactText, dir]} numberOfLines={1}>
                              {isRevealed ? entry.phone : maskPhone(entry.phone)}
                            </Text>
                          </View>
                          <Ionicons name={forwardIcon} size={16} color={colors.subtle} />
                        </Pressable>
                      )
                    })}
                  </View>
                </View>
              )}

              {hasSocial && (
                <View style={styles.aboutBlock}>
                  <Text style={[styles.aboutBlockTitle, dir]}>{t.socialMedia}</Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.socialRow}
                  >
                    {socialLinks.map(key => {
                      const url = (storeProfile as unknown as Record<string, unknown>)[key] as string
                      const brandColor = SOCIAL_COLORS[key]
                      return (
                        <Pressable
                          key={key}
                          style={[
                            styles.socialBtn,
                            { backgroundColor: brandColor + '12', borderColor: brandColor + '35' },
                          ]}
                          onPress={() => Linking.openURL(url)}
                        >
                          <Ionicons name={SOCIAL_ICONS[key]} size={20} color={isDark && key === 'tiktok' ? colors.text : brandColor} />
                        </Pressable>
                      )
                    })}
                  </ScrollView>
                </View>
              )}
            </View>
          )}

          {activeTab === 'branches' && (
            <View style={styles.tabPanel}>
              <View style={styles.branchList}>
                {branchList.map(branch => {
                  const location = locName(branch.locationId)
                  return (
                    <View key={branch.id} style={styles.branchCard}>
                      <View style={styles.branchIconWrap}>
                        <Ionicons name="location-outline" size={18} color={colors.y} />
                      </View>
                      <View style={styles.branchInfo}>
                        <Text style={[styles.branchName, dir]} numberOfLines={1}>{branch.name}</Text>
                        {!!location && (
                          <View style={styles.branchMetaRow}>
                            <Ionicons name="pin-outline" size={11} color={colors.muted} />
                            <Text style={[styles.branchPhone, dir]} numberOfLines={1}>{location}</Text>
                          </View>
                        )}
                        {!!branch.phone && !chatOnly && (
                          <View style={styles.branchMetaRow}>
                            <Ionicons name="call-outline" size={11} color={colors.muted} />
                            <Text style={[styles.branchPhone, dir]} numberOfLines={1}>{branch.phone}</Text>
                          </View>
                        )}
                      </View>
                      {!!branch.phone && !chatOnly && (
                        <Pressable
                          style={styles.branchCallBtn}
                          onPress={() => Linking.openURL(`tel:${branch.phone}`)}
                        >
                          <Ionicons name="call-outline" size={15} color={colors.y} />
                        </Pressable>
                      )}
                    </View>
                  )
                })}
              </View>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Sticky bottom tab bar */}
      <View style={styles.tabBarAnchor}>
        <BottomTabBar />
      </View>

      {store?.salesRecord?.total ? (
        <SalesRecordSheet
          visible={salesSheetOpen}
          storeId={storeId}
          onClose={() => setSalesSheetOpen(false)}
        />
      ) : null}

      {/* Phone chooser bottom sheet */}
      <Modal
        visible={phoneSheetOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPhoneSheetOpen(false)}
      >
        <Pressable style={styles.sheetBackdrop} onPress={() => setPhoneSheetOpen(false)}>
          <Pressable
            style={[styles.sheet, { paddingBottom: insets.bottom + spacing.md }]}
            onPress={() => {}}
          >
            <View style={styles.sheetHandle} />
            <Text style={[styles.sheetTitle, dir]}>{t.chooseNumber}</Text>
            {phoneEntries.map(entry => (
              <Pressable
                key={entry.key}
                style={styles.sheetItem}
                onPress={() => {
                  setPhoneSheetOpen(false)
                  Linking.openURL(`tel:${entry.phone}`)
                }}
              >
                <View style={styles.sheetIconWrap}>
                  <Ionicons name="call" size={18} color={colors.y} />
                </View>
                <View style={styles.sheetTextWrap}>
                  <Text style={[styles.sheetItemLabel, dir]} numberOfLines={1}>
                    {entry.label}
                  </Text>
                  <Text style={[styles.sheetItemPhone, dir]} numberOfLines={1}>
                    {entry.phone}
                  </Text>
                </View>
                <Ionicons name={forwardIcon} size={16} color={colors.subtle} />
              </Pressable>
            ))}
            <Pressable style={styles.sheetCancel} onPress={() => setPhoneSheetOpen(false)}>
              <Text style={[styles.sheetCancelText, dir]}>{t.close}</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  )
}

const makeStyles = (colors: ThemeColors, dark: boolean) => StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.hero },

  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.hero,
  },
  missing: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.g400,
  },
  expiredTitle: {
    marginTop: spacing.md,
    fontFamily: fonts.semiBold,
    fontSize: 18,
    color: colors.white,
    textAlign: 'center',
    paddingHorizontal: spacing.lg,
  },
  expiredHint: {
    marginTop: spacing.xs,
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.g400,
    textAlign: 'center',
    paddingHorizontal: spacing.lg,
  },
  expiredCta: {
    marginTop: spacing.lg,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    backgroundColor: colors.y,
    borderRadius: radius.md,
  },
  expiredCtaText: {
    fontFamily: fonts.semiBold,
    fontSize: 14,
    color: colors.dk,
  },

  // ── Cover ────────────────────────────────────────────────────────────────────
  coverBg: {
    position: 'absolute',
    top: 0,
    start: 0,
    end: 0,
    height: COVER_HEIGHT,
    overflow: 'hidden',
    backgroundColor: colors.hero,
  },
  coverImg: { width: '100%', height: '100%' },
  coverPlaceholder: { flex: 1, backgroundColor: colors.dk2 },
  coverOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(26,37,64,0.42)',
  },
  circle1: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: colors.y,
    opacity: 0.07,
    top: -100,
    end: -70,
  },
  circle2: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: colors.white,
    opacity: 0.04,
    bottom: -60,
    start: -55,
  },

  // ── Floating header ──────────────────────────────────────────────────────────
  header: {
    position: 'absolute',
    top: 0,
    start: 0,
    end: 0,
    zIndex: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  headerSpacer: { flex: 1 },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.38)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  // Follow pill lives in the cover header so the store name below gets the full row.
  // Match iconBtn height (40) and pull the label in tight to sit alongside the icons.
  headerFollowBtn: {
    height: 40,
    paddingVertical: 0,
    paddingHorizontal: spacing.md,
    borderColor: 'rgba(255,255,255,0.15)',
  },

  // ── Scroll + card ────────────────────────────────────────────────────────────
  scrollView: { flex: 1 },
  scrollContent: { flexGrow: 1 },

  card: {
    flex: 1,
    backgroundColor: colors.card,
    borderTopStartRadius: radius.xl,
    borderTopEndRadius: radius.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    minHeight: 600,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 6,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.dot,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },

  // ── Hero row ─────────────────────────────────────────────────────────────────
  // Inline layout replaces the old centered-avatar block. Logo + name column
  // pack into ~120px vertical so the action row and products sit above the fold.
  // The follow pill lives up in the cover header — see headerFollowBtn.
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    marginTop: -(LOGO_SIZE / 2),
    marginBottom: spacing.md,
  },
  logoWrap: { position: 'relative' },
  logo: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    borderRadius: LOGO_SIZE / 2,
    borderWidth: 3,
    borderColor: colors.card,
    backgroundColor: colors.g100,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 8,
  },
  // Crowned (paid-promoted) store: spinning gold ring + bobbing crown. The ring clips the
  // spinning foil, so its shadow lives on the unclipped wrapper instead.
  logoShadow: {
    shadowColor: '#B8860B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
    borderRadius: LOGO_SIZE / 2 + CROWN_RING,
  },
  crownRing: {
    width: LOGO_SIZE + CROWN_RING * 2,
    height: LOGO_SIZE + CROWN_RING * 2,
    borderRadius: LOGO_SIZE / 2 + CROWN_RING,
    padding: CROWN_RING,
    overflow: 'hidden',
  },
  logoCrowned: {
    borderWidth: 2,
    borderColor: '#121A2E',
    shadowOpacity: 0,
    elevation: 0,
  },
  logoCrown: {
    position: 'absolute',
    top: -22,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  storeNameCrowned: {
    color: dark ? '#FFD84D' : '#A87A00',
  },
  coverOverlayCrowned: {
    backgroundColor: 'rgba(15,23,41,0.62)',
  },
  logoFallback: {
    backgroundColor: colors.fab,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoInitial: {
    fontFamily: fonts.black,
    fontSize: 28,
    color: colors.y,
  },
  heroTextCol: {
    flex: 1,
    gap: 4,
    paddingTop: LOGO_SIZE / 2 - 12,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  storeName: {
    flex: 1,
    fontFamily: fonts.black,
    fontSize: 18,
    lineHeight: 22,
    color: colors.text,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flexWrap: 'wrap',
  },
  metaText: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
    flexShrink: 1,
  },

  // ── Description ──────────────────────────────────────────────────────────────
  descWrap: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
    gap: 4,
  },
  description: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.muted,
    lineHeight: 20,
  },
  descToggleBtn: { alignSelf: 'flex-start' },
  descToggleText: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: colors.heading,
  },

  // ── Action pills ─────────────────────────────────────────────────────────────
  // Compact vertical pills (icon + label). Equal flex keeps the row balanced
  // whether the store has 2, 3, or 4 actions available.
  actionRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  actionPill: {
    flex: 1,
    minHeight: 68,
    borderRadius: radius.lg,
    backgroundColor: colors.placeholder,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  actionPillPrimary: {
    backgroundColor: colors.y,
    borderColor: colors.y,
    shadowColor: colors.y,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 4,
  },
  actionPillPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  actionPillDisabled: {
    opacity: 0.6,
  },
  actionIconWrap: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionIconWrapPrimary: {},
  actionLabel: {
    fontFamily: fonts.bold,
    fontSize: 11,
    color: colors.text,
    textAlign: 'center',
  },
  actionLabelPrimary: {
    color: colors.dk,
  },

  // ── Tabs ─────────────────────────────────────────────────────────────────────
  tabsRow: {
    flexDirection: 'row',
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    backgroundColor: colors.placeholder,
    borderRadius: radius.full,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBtnActive: {
    backgroundColor: colors.card,
    shadowColor: '#062B5B',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  tabLabel: {
    fontFamily: fonts.semiBold,
    fontSize: 13,
    color: colors.muted,
  },
  tabLabelActive: {
    fontFamily: fonts.bold,
    color: colors.heading,
  },
  tabPanel: {},

  // ── About tab ────────────────────────────────────────────────────────────────
  aboutBlock: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  aboutBlockTitle: {
    fontFamily: fonts.bold,
    fontSize: 13,
    color: colors.muted,
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  aboutBody: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 22,
    color: colors.text,
  },
  phoneList: { gap: spacing.sm },

  // ── Contact card (used in About tab phones) ─────────────────────────────────
  contactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.placeholder,
    borderRadius: radius.lg,
    paddingVertical: 12,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  contactIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.yellowBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactTextWrap: {
    flex: 1,
    gap: 2,
  },
  contactLabel: {
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.muted,
  },
  contactText: {
    fontFamily: fonts.semiBold,
    fontSize: 14,
    color: colors.text,
  },

  // ── Social ───────────────────────────────────────────────────────────────────
  socialRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  socialBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.placeholder,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── Products ─────────────────────────────────────────────────────────────────
  // Grey tray so the white cards float, same rhythm as home.
  tray: {
    flexGrow: 1,
    paddingTop: spacing.xs,
    backgroundColor: colors.bg,
    borderTopWidth: 1,
    borderTopColor: dark ? colors.border : '#F2F4F7',
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: 20,
    paddingBottom: 12,
  },
  sectionTitle: { fontFamily: fonts.extraBold, fontSize: 16, color: colors.heading },
  sectionCount: { fontFamily: fonts.bold, fontSize: 12, color: colors.subtle },
  showcaseRow: { gap: 14, paddingHorizontal: spacing.lg, paddingBottom: spacing.xs },
  showcaseCard: { width: 220 },

  toolsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: 12,
  },
  // Search + sort: white on the tray, shadow in light mode, border in dark.
  toolSurface: {
    height: 42,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    ...(dark
      ? { borderWidth: 1, borderColor: colors.border }
      : {
          shadowColor: '#062B5B',
          shadowOffset: { width: 0, height: 1 },
          shadowOpacity: 0.06,
          shadowRadius: 6,
          elevation: 1,
        }),
  },
  searchWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: 14,
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
  },
  sortText: { fontFamily: fonts.bold, fontSize: 12, color: colors.text },

  chipsRow: { gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  chip: {
    height: 32,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: dark ? colors.border : colors.g200,
  },
  chipActive: { backgroundColor: colors.dk, borderColor: colors.dk },
  chipText: { fontFamily: fonts.bold, fontSize: 12, color: dark ? colors.text : colors.g600 },
  chipTextActive: { color: colors.white },
  chipCount: { fontFamily: fonts.bold, fontSize: 11, color: colors.subtle },
  chipCountActive: { color: colors.y },

  productGrid: { paddingHorizontal: spacing.lg, gap: 14 },
  productRow: { flexDirection: 'row', gap: 14 },
  productCard: { flex: 1, width: undefined },

  searchInput: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.text,
    padding: 0,
  },
  searchClearBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── Empty ────────────────────────────────────────────────────────────────────
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xxl,
  },
  emptyIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.yellowBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.muted,
  },

  // ── Branches ─────────────────────────────────────────────────────────────────
  branchList: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  branchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.placeholder,
    borderRadius: radius.md,
    paddingVertical: 12,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  branchIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.yellowBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  branchInfo: { flex: 1, gap: 3 },
  branchName: {
    fontFamily: fonts.semiBold,
    fontSize: 14,
    color: colors.text,
  },
  branchMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  branchPhone: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
  },
  branchCallBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.yellowBg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.y,
  },

  // ── Tab bar anchor ───────────────────────────────────────────────────────────
  tabBarAnchor: {
    position: 'absolute',
    bottom: 0,
    start: 0,
    end: 0,
  },

  // ── Bottom sheet (phone chooser) ─────────────────────────────────────────────
  sheetBackdrop: {
    flex: 1,
    backgroundColor: colors.backdrop,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.card,
    borderTopStartRadius: radius.xl,
    borderTopEndRadius: radius.xl,
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.dot,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  sheetTitle: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.text,
    marginBottom: spacing.md,
  },
  sheetItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sheetIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.yellowBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetTextWrap: {
    flex: 1,
    gap: 2,
  },
  sheetItemLabel: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
  },
  sheetItemPhone: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.text,
  },
  sheetCancel: {
    marginTop: spacing.md,
    paddingVertical: 12,
    borderRadius: radius.full,
    backgroundColor: colors.placeholder,
    alignItems: 'center',
  },
  sheetCancelText: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.text,
  },
})
