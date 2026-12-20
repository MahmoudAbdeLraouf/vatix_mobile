import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ActivityIndicator,
  AppState,
  Dimensions,
  FlatList,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useFocusEffect } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { SvgXml } from 'react-native-svg'
import * as Sentry from '@sentry/react-native'
import * as Application from 'expo-application'
import Constants from 'expo-constants'
import { useAuth } from '@/contexts/auth'
import { useLocale } from '@/contexts/locale'
import { useLoginGate } from '@/contexts/loginGate'
import {
  Brand,
  type CrownedStore,
  getCategories,
  getCrownedStores,
  getBrands,
  getProducts,
  getRateAppEnabled,
  getModelPrices,
  getStores,
  imgUrl,
  localeName,
  modelPriceHref,
  type ModelPrice,
  Product,
  Store,
} from '@/lib/api'
import { markActionSeen } from '@/lib/auth'
import { getBroBoard, type BroBoardItem } from '@/lib/bro'
import { getRecommendStatus } from '@/lib/recommend'
import {
  markShown as markRateAppShown,
  recordActiveDay,
  shouldShowRateApp,
} from '@/lib/rate-app-engagement'
import { getBrandIcon } from '@/lib/brand-icons'
import { fmtKRange, savePct } from '@/components/model-price/format'
import { ServiceRail } from '@/components/home/ServiceRail'
import { getCategoryIcon, type IoniconName as SharedIoniconName } from '@/lib/category-icons'
import { topLevel } from '@/lib/category-tree'
import { IS_IOS } from '@/lib/platform'
import { ProductCard } from '@/components/ProductCard'
import { StoreCard } from '@/components/StoreCard'
import { CrownedStoreRail } from '@/components/CrownedStoreRail'
import { MessagesBell } from '@/components/MessagesBell'
import { GuestNudgeBanner } from '@/components/GuestNudgeBanner'
import { RateAppDialog } from '@/components/RateAppDialog'
import { BroEntryCard, useBroEnabled } from '@/components/bro/BroEntryCard'
import { BroBoardCard } from '@/components/bro/BroBoardCard'
import { GeekoHeaderButton } from '@/components/geeko/GeekoHeaderButton'
import { ErrorState } from '@/components/ui/ErrorState'
import { Logo } from '@/components/ui/Logo'
import { colors, darkColors, fonts, lightColors, radius, shadow, spacing, type ThemeColors } from '@/constants/theme'
import { useTheme } from '@/contexts/theme'
import { useSiteSettings } from '@/hooks/useSiteSettings'

const { width: SCREEN_W } = Dimensions.get('window')
const GRID_GAP = 14
const CARD_W = Math.floor((SCREEN_W - spacing.lg * 2 - GRID_GAP) / 2)
const BRAND_W = Math.floor((SCREEN_W - spacing.lg * 2 - spacing.md * 2) / 3)

const APP_VERSION = Constants.expoConfig?.version ?? '—'
const APP_BUILD = Application.nativeBuildVersion ?? '—'

type IoniconName = SharedIoniconName

function BrandCard({ brand, locale, width }: { brand: Brand; locale: string; width: number }) {
  const name = localeName(brand.translations, locale as 'ar' | 'en')
  const logoUrl = imgUrl(brand.logo)
  const icon = getBrandIcon(name)
  const brandCardStyles = themedBrandStyles[useTheme().mode]
  return (
    <TouchableOpacity
      style={[brandCardStyles.card, { width }]}
      activeOpacity={0.75}
      onPress={() =>
        router.push({ pathname: '/(tabs)/products', params: { brandId: brand.id } })
      }
    >
      <View style={brandCardStyles.logoWrap}>
        {logoUrl ? (
          <Image source={{ uri: logoUrl }} style={brandCardStyles.logo} resizeMode="contain" />
        ) : icon.hasSvg ? (
          <SvgXml xml={icon.xml} width={40} height={40} />
        ) : (
          <Ionicons name="pricetag-outline" size={28} color={colors.dk} />
        )}
      </View>
      <Text style={brandCardStyles.name} numberOfLines={1}>{name}</Text>
    </TouchableOpacity>
  )
}

// The logo tile stays light in dark mode so dark brand logos stay readable.
const makeBrandStyles = (colors: ThemeColors, dark: boolean) => StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xs,
    gap: spacing.sm,
    ...(dark ? null : shadow.sm),
  },
  logoWrap: {
    width: 56,
    height: 56,
    borderRadius: radius.md,
    backgroundColor: dark ? colors.g200 : colors.g100,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logo: { width: 48, height: 48 },
  name: { fontFamily: fonts.semiBold, fontSize: 11, color: dark ? colors.catText : colors.g700, textAlign: 'center' },
})

const themedBrandStyles = { light: makeBrandStyles(lightColors, false), dark: makeBrandStyles(darkColors, true) }

function SectionHeader({ title, onMore }: { title: string; onMore?: () => void }) {
  const { t } = useLocale()
  const styles = useStyles()
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {onMore && (
        <TouchableOpacity onPress={onMore} hitSlop={8}>
          <Text style={styles.seeAll}>{t.seeAll}</Text>
        </TouchableOpacity>
      )}
    </View>
  )
}

function Section({
  title,
  children,
  onMore,
}: {
  title: string
  children: React.ReactNode
  onMore?: () => void
}) {
  const styles = useStyles()
  return (
    <View style={styles.section}>
      <SectionHeader title={title} onMore={onMore} />
      {children}
    </View>
  )
}

function ProductRowSeparator() {
  const styles = useStyles()
  return <View style={styles.productRowSep} />
}

// ─── Category Icon Mapping ────────────────────────────────────────────────────

interface CategoryItem {
  id: number | null
  name: string
  icon: IoniconName
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function HomeScreen() {
  const { t, locale, isRtl, setLocale } = useLocale()
  // Price-guide teaser text: pin the paragraph direction so Latin/number lines (brand, model, range)
  // still align right in Arabic. 'auto', not 'right' — under the rtl root RN flips an explicit 'right'.
  const pgDir = { textAlign: 'auto', writingDirection: isRtl ? 'rtl' : 'ltr' } as const
  const { user, loading: authLoading } = useAuth()
  const { requireLogin } = useLoginGate()
  const broEnabled = useBroEnabled()
  const siteSettings = useSiteSettings()
  const recommendOn = siteSettings?.storeRecommendEnabled === true
  // Signed-in users see their own progress dots; guests get the settings quota with nothing filled.
  const [rcStatus, setRcStatus] = useState<{ progress: number; required: number } | null>(null)
  useEffect(() => {
    if (!recommendOn || !user) { setRcStatus(null); return }
    let alive = true
    getRecommendStatus()
      .then(st => { if (alive && st) setRcStatus({ progress: st.progress, required: st.required }) })
      .catch(() => {})
    return () => { alive = false }
  }, [recommendOn, user])
  const { mode, colors } = useTheme()
  const styles = themedStyles[mode]

  const [requests, setRequests] = useState<BroBoardItem[]>([])
  const [guidePhones, setGuidePhones] = useState<ModelPrice[]>([])
  const [allStores, setAllStores] = useState<Store[]>([])
  const [crowned, setCrowned] = useState<CrownedStore[]>([])
  const [categories, setCategories] = useState<CategoryItem[]>([])
  const [brands, setBrands] = useState<Brand[]>([])
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([])
  const [latestProducts, setLatestProducts] = useState<Product[]>([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const [search, setSearch] = useState('')
  const [showRateAppDialog, setShowRateAppDialog] = useState(false)

  // Latest buy requests for the home strip. Waits for auth so the board's
  // isMine / myOffer flags match the signed-in user; hidden on error or off.
  useEffect(() => {
    if (!broEnabled) {
      setRequests([])
      return
    }
    if (authLoading) return
    let alive = true
    getBroBoard({ page: 1 }).then(
      res => { if (alive) setRequests(res.items.slice(0, 6)) },
      () => { if (alive) setRequests([]) },
    )
    return () => { alive = false }
  }, [broEnabled, authLoading, user?.id])

  // Price-guide teaser cards: phones (category 1) with a used range and a Latin model name.
  useEffect(() => {
    let alive = true
    getModelPrices({ categoryId: 1 }, locale)
      .then(list => list.items.filter(i => i.used && /[a-z]/i.test(i.name)).slice(0, 4))
      .catch(() => [] as ModelPrice[])
      .then(items => { if (alive) setGuidePhones(items) })
    return () => { alive = false }
  }, [locale])

  const makeOffer = useCallback(
    (item: BroBoardItem) => {
      if (!requireLogin()) return
      router.push({ pathname: '/(tabs)/requests', params: { offer: String(item.id), model: item.modelText } } as never)
    },
    [requireLogin],
  )

  const loadHome = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      // Only categories + latest products are load-bearing. Everything else
      // degrades gracefully — a single flaky endpoint (brands,
      // promoted products, all stores) must not nuke the whole home screen.
      // Each secondary rejection is logged to Sentry so we can see what's
      // actually failing on user devices.
      const [cRes, lpRes, bRes, fpRes, allSRes, crRes] = await Promise.allSettled([
        getCategories(),
        getProducts({ limit: 12, sort: 'newest_pure' }),
        IS_IOS ? Promise.resolve([] as Brand[]) : getBrands(),
        getProducts({ limit: 8, promoted: true }),
        getStores(),
        getCrownedStores({ limit: 10 }),
      ])

      if (cRes.status === 'rejected') throw cRes.reason
      if (lpRes.status === 'rejected') throw lpRes.reason
      const c = cRes.value
      const lp = lpRes.value

      const pick = <T,>(r: PromiseSettledResult<T>, label: string, fallback: T): T => {
        if (r.status === 'fulfilled') return r.value
        Sentry.captureException(r.reason, {
          tags: { source: 'home.loadHome', endpoint: label, degraded: 'true' },
        })
        return fallback
      }
      const b = pick(bRes, 'brands', [] as Brand[])
      const fp = pick(fpRes, 'featuredProducts', { items: [] as Product[] } as Awaited<ReturnType<typeof getProducts>>)
      const allS = pick(allSRes, 'allStores', [] as Store[])
      const cr = pick(crRes, 'crownedStores', [] as CrownedStore[])

      // Categories is a curated list that is never empty in production. If BOTH
      // categories AND latest products came back 200-OK-but-empty, something is
      // wrong upstream (bad CDN cache, stale edge) and a blank home would look
      // broken — surface it as an error the user can retry.
      if (c.length === 0 && lp.items.length === 0) {
        Sentry.captureMessage('[home] primary fetches returned empty', {
          level: 'warning',
          extra: {
            categories: c.length,
            brands: b.length,
            featuredProducts: fp.items.length,
            latestProducts: lp.items.length,
            allStores: allS.length,
          },
        })
        setError(new Error('EMPTY_HOME'))
        return
      }
      setAllStores(allS)
      setCrowned(cr)
      setCategories([
        { id: null, name: t.all, icon: 'grid-outline' },
        ...topLevel(c).map(cat => ({
          id: cat.id,
          name: localeName(cat.translations, locale),
          icon: getCategoryIcon(cat),
        })),
      ])
      setBrands(b.filter(br => br.isActive))
      const dedupeById = (arr: Product[]) => {
        const seen = new Set<number | string>()
        return arr.filter(p => (seen.has(p.id) ? false : (seen.add(p.id), true)))
      }
      const featuredSource = fp.items.length > 0 ? fp.items : lp.items.slice(0, 8)
      setFeaturedProducts(dedupeById(featuredSource))
      setLatestProducts(dedupeById(lp.items))
    } catch (e) {
      Sentry.captureException(e, { tags: { source: 'home.loadHome' } })
      setError(e as Error)
    } finally {
      setLoading(false)
    }
  }, [t, locale])

  useEffect(() => {
    loadHome()
  }, [loadHome])

  // Re-checked whenever Home is focused or the app comes back to the
  // foreground, so engagement earned elsewhere (product page, add product)
  // surfaces on the user's next return to Home instead of the next launch.
  const rateAppCheckingRef = useRef(false)
  useFocusEffect(
    useCallback(() => {
      let cancelled = false
      const check = async () => {
        if (rateAppCheckingRef.current) return
        rateAppCheckingRef.current = true
        try {
          await recordActiveDay()
          const { enabled } = await getRateAppEnabled().catch(() => ({ enabled: false }))
          if (!enabled || cancelled) return
          if ((await shouldShowRateApp()) && !cancelled) {
            await markRateAppShown()
            await markActionSeen('rate_app_dialog')
            setShowRateAppDialog(true)
          }
        } finally {
          rateAppCheckingRef.current = false
        }
      }
      void check()
      const sub = AppState.addEventListener('change', (state) => {
        if (state === 'active') void check()
      })
      return () => {
        cancelled = true
        sub.remove()
      }
    }, []),
  )

  const submitSearch = useCallback(() => {
    const q = search.trim()
    if (q) {
      router.push({ pathname: '/(tabs)/products', params: { search: q } })
    } else {
      router.push('/(tabs)/products')
    }
  }, [search])

  const renderProduct = useCallback(
    ({ item }: { item: Product }) => (
      <ProductCard product={item} style={styles.productCardFull} />
    ),
    [styles],
  )
  const productKey = useCallback((p: Product) => String(p.id), [])

  const listHeader = useMemo(
    () => (
      <>
        <ServiceRail guidePhones={guidePhones} />

        {/* Category Icons */}
        {categories.length > 1 && (
          <Section title={t.categories} onMore={() => router.push('/(tabs)/products')}>
            <ScrollView
              horizontal
              contentContainerStyle={styles.categoriesList}
              showsHorizontalScrollIndicator={false}
            >
              {categories.map(item => (
                <TouchableOpacity
                  key={String(item.id)}
                  style={styles.categoryItem}
                  onPress={() =>
                    item.id === null
                      ? router.push('/(tabs)/products')
                      : router.push({
                          pathname: '/(tabs)/products',
                          params: { categoryId: String(item.id) },
                        })
                  }
                  activeOpacity={0.7}
                >
                  <View style={styles.categoryIconWrap}>
                    <Ionicons name={item.icon} size={28} color={colors.catIcon} />
                  </View>
                  <Text style={styles.categoryName} numberOfLines={1}>
                    {item.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </Section>
        )}

        {/* Vatix Bro card (renders nothing unless Bro is enabled). Sits after categories as the
            "can't find it?" fallback, and away from the carousel so it isn't read as a navy promo slide. */}
        <BroEntryCard variant="home" />

        {/* Client Requests (latest buy requests from the Bro board) */}
        {requests.length > 0 && (
          <Section title={t.clientRequests} onMore={() => router.push('/(tabs)/requests' as never)}>
            <ScrollView
              horizontal
              contentContainerStyle={styles.hList}
              showsHorizontalScrollIndicator={false}
            >
              {requests.map(item => (
                <View key={item.id} style={styles.requestCardWrap}>
                  <BroBoardCard item={item} onMakeOffer={() => makeOffer(item)} fill />
                </View>
              ))}
            </ScrollView>
          </Section>
        )}

        {/* Price guide teaser */}
        <View style={styles.pgBand}>
          <View style={styles.pgHead}>
            <View style={styles.pgIcon}>
              <Ionicons name="stats-chart" size={18} color={lightColors.dk} />
            </View>
            <View style={styles.pgHeadText}>
              <Text style={[styles.pgTag, pgDir]}>{locale === 'ar' ? 'سعر استرشادي' : 'Guide price'}</Text>
              <Text style={[styles.pgTitle, pgDir]}>{locale === 'ar' ? 'دليل الأسعار' : 'Price guide'}</Text>
            </View>
            <TouchableOpacity style={styles.pgOpen} activeOpacity={0.8} onPress={() => router.navigate('/prices' as never)}>
              <Text style={styles.pgOpenText}>{locale === 'ar' ? 'افتح الدليل' : 'Open guide'}</Text>
              <Ionicons name={isRtl ? 'chevron-back' : 'chevron-forward'} size={14} color={lightColors.dk} />
            </TouchableOpacity>
          </View>
          <TouchableOpacity style={styles.pgSearch} activeOpacity={0.8} onPress={() => router.navigate('/prices' as never)}>
            <Ionicons name="search" size={16} color="#AEB6C4" />
            <Text style={[styles.pgSearchText, pgDir]} numberOfLines={1}>
              {locale === 'ar' ? 'اكتب موديل جهازك… مثلاً iPhone 13' : 'Type your model… e.g. iPhone 13'}
            </Text>
          </TouchableOpacity>
          {guidePhones.length > 0 && (
            <ScrollView horizontal style={styles.pgScroll} contentContainerStyle={styles.pgCards} showsHorizontalScrollIndicator={false}>
              {guidePhones.map(m => {
                const save = savePct(m.used, m.newPrice)
                return (
                  <TouchableOpacity
                    key={m.modelId}
                    style={styles.pgCard}
                    activeOpacity={0.7}
                    onPress={() => router.push(modelPriceHref(m) as never)}
                  >
                    {m.brand ? <Text style={[styles.pgCardBrand, pgDir]} numberOfLines={1}>{m.brand}</Text> : null}
                    <Text style={[styles.pgCardName, pgDir]} numberOfLines={1}>{m.name}</Text>
                    <Text style={[styles.pgCardRange, pgDir]}>{fmtKRange(m.used!)}</Text>
                    <Text style={[styles.pgCardSub, pgDir]}>{locale === 'ar' ? 'مستعمل · ج.م' : 'Used · EGP'}</Text>
                    {save != null && (
                      <View style={styles.pgSave}>
                        <Text style={styles.pgSaveText}>
                          {locale === 'ar' ? `أوفر ${save}% من الجديد` : `Save ${save}% vs new`}
                        </Text>
                      </View>
                    )}
                  </TouchableOpacity>
                )
              })}
            </ScrollView>
          )}
        </View>

        {/* Featured Products */}
        {featuredProducts.length > 0 && (
          <Section
            title={t.featuredProducts}
            onMore={() => router.push({ pathname: '/(tabs)/products', params: { promoted: 'true' } })}
          >
            <ScrollView
              horizontal
              contentContainerStyle={styles.featuredList}
              showsHorizontalScrollIndicator={false}
            >
              {featuredProducts.map(p => (
                <ProductCard key={p.id} product={p} featured style={styles.featuredCard} />
              ))}
            </ScrollView>
          </Section>
        )}

        {/* Latest Products header */}
        {latestProducts.length > 0 && (
          <View style={styles.section}>
            <SectionHeader
              title={t.latestProducts}
              onMore={() => router.push('/(tabs)/products')}
            />
          </View>
        )}
      </>
    ),
    [
      t,
      categories,
      requests,
      guidePhones,
      locale,
      isRtl,
      makeOffer,
      featuredProducts,
      latestProducts.length,
      styles,
      colors,
    ],
  )

  // Crowned stores already show in their own rail, so keep them out of the plain list.
  const plainStores = useMemo(() => {
    if (crowned.length === 0) return allStores
    const ids = new Set(crowned.map(c => c.id))
    return allStores.filter(s => !ids.has(s.id))
  }, [allStores, crowned])

  const listFooter = useMemo(
    () => (
      <>
        {/* Crowned (paid-promoted) stores rail — full width, renders nothing when empty */}
        {crowned.length > 0 && (
          <View style={styles.section}>
            <CrownedStoreRail stores={crowned} />
          </View>
        )}

        {/* All Stores */}
        {plainStores.length > 0 && (
          <Section title={t.allStores} onMore={() => router.push('/(tabs)/stores')}>
            <ScrollView
              horizontal
              contentContainerStyle={styles.hList}
              showsHorizontalScrollIndicator={false}
            >
              {plainStores.map(item => (
                <StoreCard key={item.id} store={item} style={styles.storeCardWide} />
              ))}
            </ScrollView>
          </Section>
        )}

        {/* Recommend a store — after the stores rail */}
        {recommendOn && (() => {
          const ar = locale === 'ar'
          const required = rcStatus?.required ?? siteSettings?.storeRecommendRequired ?? 0
          const done = Math.min(rcStatus?.progress ?? 0, required)
          return (
            <View style={styles.rcCard}>
              <View style={styles.rcStripe} />
              <View style={styles.rcTop}>
                <View style={styles.rcIcon}>
                  <Ionicons name="gift" size={26} color={lightColors.dk} />
                </View>
                <View style={styles.rcHeadText}>
                  <View style={styles.rcTag}>
                    <Text style={styles.rcTagText}>{ar ? 'هدية من Vatix' : 'A gift from Vatix'}</Text>
                  </View>
                  <Text style={[styles.rcTitle, pgDir]}>
                    {required
                      ? ar ? `رشّح ${required} محلات وخد هديتك` : `Recommend ${required} shops, get your gift`
                      : ar ? 'رشّح محل وخد هديتك' : 'Recommend a shop, get your gift'}
                  </Text>
                  <Text style={[styles.rcSub, pgDir]}>
                    {ar ? 'المحلات اللي بتثق فيها تساعد غيرك يشتري صح.' : 'The shops you trust help others buy right.'}
                  </Text>
                </View>
              </View>
              {required > 0 && (
                <View style={styles.rcProg}>
                  <View style={styles.rcDots}>
                    {Array.from({ length: required }, (_, i) => (
                      <View key={i} style={[styles.rcDot, i < done ? styles.rcDotOn : styles.rcDotOff]}>
                        <Text style={[styles.rcDotText, i < done && styles.rcDotTextOn]}>{i < done ? '✓' : i + 1}</Text>
                      </View>
                    ))}
                    <View style={[styles.rcDot, styles.rcDotGift]}>
                      <Ionicons name="gift" size={14} color={colors.yellowText} />
                    </View>
                  </View>
                  <Text style={styles.rcProgText}>{ar ? `رشّحت ${done} من ${required}` : `${done} of ${required} done`}</Text>
                </View>
              )}
              <View style={styles.rcCtas}>
                <TouchableOpacity style={styles.rcGo} activeOpacity={0.85} onPress={() => router.push('/recommend-store' as never)}>
                  <Text style={styles.rcGoText}>{ar ? 'رشّح محل' : 'Recommend a shop'}</Text>
                  <Ionicons name={isRtl ? 'chevron-back' : 'chevron-forward'} size={16} color={colors.y} />
                </TouchableOpacity>
                {siteSettings?.storeDirectoryEnabled === true && (
                  <TouchableOpacity activeOpacity={0.7} onPress={() => router.push('/stores/recommended' as never)}>
                    <Text style={styles.rcLnk}>{ar ? 'المحلات المرشّحة' : 'Recommended stores'}</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )
        })()}

        {!IS_IOS && brands.length > 0 && (
          <Section title={t.brands}>
            <View style={styles.brandsGrid}>
              {brands.map(b => (
                <BrandCard key={b.id} brand={b} locale={locale} width={BRAND_W} />
              ))}
            </View>
          </Section>
        )}

        <Text style={styles.versionText}>
          v{APP_VERSION} ({APP_BUILD})
        </Text>
      </>
    ),
    [t, crowned, plainStores, brands, locale, isRtl, styles, colors, recommendOn, rcStatus, siteSettings, pgDir],
  )

  return (
    <SafeAreaView style={[styles.safe, { direction: isRtl ? 'rtl' : 'ltr' }]} edges={['top']}>
      <View style={styles.container}>
        {loading ? (
          <View style={[styles.center, { backgroundColor: colors.bg }]}>
            <ActivityIndicator color={colors.y} size="large" />
          </View>
        ) : (
          <>
            <View style={styles.hero}>
              <View style={styles.titleRow}>
                <Logo size="header" light />
                <View style={styles.headerActions}>
                  <TouchableOpacity
                    style={styles.iconBtn}
                    onPress={() => setLocale(locale === 'ar' ? 'en' : 'ar')}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="globe-outline" size={20} color={colors.white} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.iconBtn}
                    onPress={() => router.push('/dashboard/notifications')}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="notifications-outline" size={20} color={colors.white} />
                  </TouchableOpacity>
                  <MessagesBell color={colors.white} size={20} style={styles.iconBtn} />
                  <GeekoHeaderButton entry="home_header" style={styles.iconBtn} />
                </View>
              </View>
              <View style={styles.heroSearchRow}>
                <View style={styles.heroSearchBar}>
                  <Ionicons name="search-outline" size={20} color={colors.muted} />
                  <TextInput
                    style={[styles.searchInput, { textAlign: 'auto' }]}
                    value={search}
                    onChangeText={setSearch}
                    placeholder={t.search}
                    placeholderTextColor={colors.subtle}
                    returnKeyType="search"
                    onSubmitEditing={submitSearch}
                  />
                  {search.length > 0 && (
                    <TouchableOpacity onPress={() => setSearch('')}>
                      <Ionicons name="close-circle" size={18} color={colors.subtle} />
                    </TouchableOpacity>
                  )}
                </View>
                <TouchableOpacity
                  style={styles.heroSearchBtn}
                  onPress={submitSearch}
                  activeOpacity={0.85}
                >
                  <Ionicons name="search" size={22} color={colors.dk} />
                </TouchableOpacity>
              </View>
            </View>
            <View style={styles.content}>
              <GuestNudgeBanner />
              {error ? (
                <ErrorState
                  kind={error.message === 'EMPTY_HOME' ? 'generic' : 'network'}
                  onRetry={loadHome}
                  style={styles.errorState}
                />
              ) : (
                <FlatList
                  data={latestProducts}
                  keyExtractor={productKey}
                  renderItem={renderProduct}
                  numColumns={2}
                  columnWrapperStyle={styles.productRow}
                  ItemSeparatorComponent={ProductRowSeparator}
                  ListHeaderComponent={listHeader}
                  ListFooterComponent={listFooter}
                  contentContainerStyle={styles.scrollContent}
                  showsVerticalScrollIndicator={false}
                  removeClippedSubviews
                  initialNumToRender={6}
                  maxToRenderPerBatch={8}
                  windowSize={9}
                />
              )}
            </View>
          </>
        )}
      </View>
      <RateAppDialog
        visible={showRateAppDialog}
        onClose={() => setShowRateAppDialog(false)}
      />
    </SafeAreaView>
  )
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const makeStyles = (colors: ThemeColors, dark: boolean) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.hero },
  container: { flex: 1 },
  content: {
    flex: 1,
    backgroundColor: colors.bg,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    overflow: 'hidden',
  },
  scrollContent: {
    paddingBottom: spacing.xl,
  },

  hero: {
    backgroundColor: colors.hero,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
    gap: spacing.sm,
  },
  heroSearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  heroSearchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.searchBg,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    height: 44,
    ...shadow.sm,
  },
  heroSearchBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.y,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.sm,
  },

  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchInput: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.text,
  },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  categoriesList: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  categoryItem: {
    alignItems: 'center',
    width: 84,
    gap: spacing.xs,
  },
  categoryIconWrap: {
    width: 64,
    height: 64,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    ...(dark
      ? { borderWidth: 1, borderColor: colors.border }
      : {
          shadowColor: colors.dk,
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.07,
          shadowRadius: 10,
          elevation: 2,
        }),
  },
  categoryName: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
    color: colors.catText,
    textAlign: 'center',
  },

  section: { marginTop: 28 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    marginBottom: 14,
  },
  sectionTitle: {
    fontFamily: fonts.extraBold,
    fontSize: 17,
    color: colors.heading,
  },
  seeAll: {
    fontFamily: fonts.semiBold,
    fontSize: 12.5,
    color: colors.muted,
  },

  hList: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  featuredList: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 4,
    paddingBottom: 8,
    gap: GRID_GAP,
  },
  featuredCard: {
    width: 220,
  },

  productRow: {
    paddingHorizontal: spacing.lg,
    gap: GRID_GAP,
  },
  productRowSep: {
    height: GRID_GAP,
  },
  productCardFull: {
    width: CARD_W,
  },
  storeCardWide: {
    width: 150,
  },
  rcCard: {
    marginTop: 16,
    marginHorizontal: spacing.lg,
    padding: spacing.lg,
    paddingTop: spacing.lg + 4,
    borderRadius: 20,
    backgroundColor: colors.card,
    overflow: 'hidden',
    gap: 14,
    borderWidth: dark ? 1 : 0,
    borderColor: colors.border,
    ...shadow.sm,
  },
  rcStripe: { position: 'absolute', top: 0, left: 0, right: 0, height: 4, backgroundColor: colors.y },
  rcTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  rcIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.y,
  },
  rcHeadText: { flex: 1, gap: 4, alignItems: 'flex-start' },
  rcTag: { paddingHorizontal: 9, paddingVertical: 2, borderRadius: radius.full, backgroundColor: colors.yellowBg },
  rcTagText: { fontFamily: fonts.extraBold, fontSize: 10.5, lineHeight: 16, color: colors.yellowText },
  rcTitle: { fontFamily: fonts.black, fontSize: 16, lineHeight: 24, color: colors.heading },
  rcSub: { fontFamily: fonts.semiBold, fontSize: 12.5, lineHeight: 20, color: colors.muted },
  rcProg: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  rcDots: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rcDot: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  rcDotOn: { backgroundColor: colors.heading },
  rcDotOff: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.muted },
  rcDotGift: { backgroundColor: colors.yellowBg, borderWidth: 1.5, borderColor: colors.y },
  rcDotText: { fontFamily: fonts.bold, fontSize: 12, color: colors.muted },
  rcDotTextOn: { color: colors.card },
  rcProgText: { fontFamily: fonts.bold, fontSize: 12, color: colors.muted },
  rcCtas: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  rcGo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    borderRadius: 12,
    backgroundColor: lightColors.dk,
  },
  rcGoText: { fontFamily: fonts.black, fontSize: 14, color: '#fff' },
  rcLnk: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.heading, textDecorationLine: 'underline' },
  pgBand: {
    marginTop: 28,
    marginHorizontal: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.xl,
    backgroundColor: colors.hero,
    gap: spacing.md,
  },
  pgHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pgIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.y,
  },
  pgHeadText: { flex: 1 },
  pgTag: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 16, color: colors.y },
  pgTitle: { fontFamily: fonts.black, fontSize: 18, lineHeight: 26, color: lightColors.card },
  pgOpen: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: colors.y,
  },
  pgOpenText: { fontFamily: fonts.black, fontSize: 12, color: lightColors.dk },
  pgSearch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 42,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  pgSearchText: { flex: 1, fontFamily: fonts.semiBold, fontSize: 13, color: '#AEB6C4' },
  // Bleed the carousel to the band edges so cards don't get cut at the padding.
  pgScroll: { marginHorizontal: -spacing.lg },
  pgCards: { gap: spacing.sm, paddingVertical: 2, paddingHorizontal: spacing.lg },
  pgCard: {
    width: 150,
    padding: 12,
    borderRadius: radius.lg,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    gap: 2,
  },
  pgCardBrand: { fontFamily: fonts.semiBold, fontSize: 11, color: '#AEB6C4' },
  pgCardName: { fontFamily: fonts.black, fontSize: 13.5, color: lightColors.card },
  pgCardRange: { fontFamily: fonts.black, fontSize: 17, color: colors.y, marginTop: 4 },
  pgCardSub: { fontFamily: fonts.semiBold, fontSize: 11, color: '#AEB6C4' },
  pgSave: {
    alignSelf: 'flex-start',
    marginTop: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.full,
    backgroundColor: 'rgba(18,184,134,0.18)',
  },
  pgSaveText: { fontFamily: fonts.bold, fontSize: 10.5, color: '#3DDBA6' },
  requestCardWrap: {
    width: Math.round(SCREEN_W * 0.78),
  },
  emptyText: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.muted,
  },
  brandsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  errorState: {
    flex: 1,
    justifyContent: 'center',
  },
  versionText: {
    textAlign: 'center',
    color: colors.subtle,
    fontFamily: fonts.regular,
    fontSize: 12,
    paddingVertical: spacing.lg,
  },
})

const themedStyles = { light: makeStyles(lightColors, false), dark: makeStyles(darkColors, true) }

function useStyles() {
  return themedStyles[useTheme().mode]
}
