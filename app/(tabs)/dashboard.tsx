import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { router, useFocusEffect } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import Constants from 'expo-constants'
import * as StoreReview from 'expo-store-review'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { AddProductDialog } from '@/components/AddProductDialog'
import { StoreLogoDialog } from '@/components/StoreLogoDialog'
import { SubscriptionExpiringDialog } from '@/components/SubscriptionExpiringDialog'
import { NotificationBell } from '@/components/NotificationBell'
import { SalesRecordCard } from '@/components/SalesRecordCard'
import { BroAvatar } from '@/components/bro/BroAvatar'
import { useBroEnabled } from '@/components/bro/BroEntryCard'
import { useSiteSettings } from '@/hooks/useSiteSettings'
import { useMyOfferCounts } from '@/components/bro/useMyOfferCounts'
import { getSupportUnreadCount, useAssistantStatus } from '@/lib/assistant'
import { useAuth } from '@/contexts/auth'
import { useLocale } from '@/contexts/locale'
import { useTheme } from '@/contexts/theme'
import { authFetch } from '@/lib/auth'
import { useChatEvents, useFallbackPoll } from '@/lib/chatSocket'
import { IS_IOS, PAID_UI_ENABLED, PROMOTION_UI_ENABLED, SUBSCRIPTION_UI_ENABLED } from '@/lib/platform'
import { getStorePromotionOffer } from '@/lib/api'
import { getMyInvites, inviteCapLeft } from '@/lib/invites'
import { getMyStoreApplication, type MyStoreApplication } from '@/lib/storeApplication'
import { StoreAccountCard } from '@/components/StoreNudge'
import { ProDashboardCard } from '@/components/ProDashboardCard'
import { RecommendStoreCard } from '@/components/RecommendStoreCard'
import { RecommendVatixStore } from '@/components/RecommendVatixStore'
import type { PendingUpgradeRequest, Product, PromoInfo, StorePromotionOffer, UserProfile, WalletBalance } from '@/lib/api'
import { markRated } from '@/lib/rate-app-engagement'
import { darkColors, fonts, lightColors, radius, shadow, spacing, type ThemeColors } from '@/constants/theme'

type IconName = React.ComponentProps<typeof Ionicons>['name']

const APP_VERSION = Constants.expoConfig?.version ?? '—'

function normalizeType(t: string | null | undefined): 'client' | 'store' | 'unknown' {
  if (!t) return 'unknown'
  const v = t.toLowerCase()
  if (v === 'client') return 'client'
  if (v === 'store') return 'store'
  return 'unknown'
}

function formatPromoDate(iso: string, locale: string) {
  return new Date(iso).toLocaleDateString(locale === 'ar' ? 'ar-EG' : 'en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

// LocaleProvider applies `direction: 'rtl'` at the tree root, which makes
// `row-reverse` resolve backwards (double-flip). Same fix as settings.tsx:
// force LTR + reversed rows so the first child anchors right in Arabic, then
// restore RTL inside text columns.
function useDir(ar: boolean) {
  return {
    rowDir: ar ? { direction: 'ltr' as const, flexDirection: 'row-reverse' as const } : null,
    colDir: ar ? { direction: 'rtl' as const } : null,
    dirStyle: { writingDirection: ar ? ('rtl' as const) : ('ltr' as const), textAlign: 'auto' as const },
  }
}

async function rateApp() {
  try {
    const canReview = (await StoreReview.hasAction()) && (await StoreReview.isAvailableAsync())
    if (canReview) {
      markRated()
      await StoreReview.requestReview()
      return
    }
    const url = StoreReview.storeUrl()
    if (url) {
      markRated()
      await Linking.openURL(url)
    }
  } catch {
    // silent — nothing actionable
  }
}

export default function MoreScreen() {
  const { t, locale, setLocale } = useLocale()
  const { isDark, setMode, colors, mode } = useTheme()
  const styles = themedStyles[mode]
  const { user, isAuthenticated, loading, logout } = useAuth()
  const ar = locale === 'ar'
  const broEnabled = useBroEnabled()
  const siteSettings = useSiteSettings()
  const leadsEnabled = siteSettings?.paidLeadsEnabled === true
  const invitesEnabled = siteSettings?.referralEnabled === true
  const proEnabled = siteSettings?.proEnabled === true
  const assistantOn = !!useAssistantStatus()?.enabled
  const offerCounts = useMyOfferCounts(broEnabled)
  const insets = useSafeAreaInsets()
  const { rowDir, colDir, dirStyle } = useDir(ar)

  const [adsCount, setAdsCount] = useState<number | null>(null)
  const [msgUnread, setMsgUnread] = useState<number | null>(null)
  const [walletBalance, setWalletBalance] = useState<number | null>(null)
  const [promoCredits, setPromoCredits] = useState<number | null>(null)
  const [adsError, setAdsError] = useState(false)
  const [msgError, setMsgError] = useState(false)
  const [walletError, setWalletError] = useState(false)
  const [promoError, setPromoError] = useState(false)
  const [pendingInstapay, setPendingInstapay] = useState(false)
  const [showLogoDialog, setShowLogoDialog] = useState(false)
  const [showAddProductDialog, setShowAddProductDialog] = useState(false)
  const [showExpiringDialog, setShowExpiringDialog] = useState(false)
  const [expiringEndsAt, setExpiringEndsAt] = useState<string | null>(null)
  const [pendingUpgrade, setPendingUpgrade] = useState<PendingUpgradeRequest | null>(null)
  // undefined = profile not loaded yet, null = not promoted, string = active promotion end (ISO)
  const [promotedUntil, setPromotedUntil] = useState<string | null | undefined>(undefined)
  const [promotionOffer, setPromotionOffer] = useState<StorePromotionOffer | null>(null)
  const [guestSettingsOpen, setGuestSettingsOpen] = useState(false)
  const [storeApplication, setStoreApplication] = useState<MyStoreApplication | null>(null)

  // Bumped by every `unread:count` socket push. A REST read that started before a push is stale
  // and must not overwrite the newer socket count.
  const unreadSeq = useRef(0)

  useChatEvents({
    'unread:count': ({ count }) => {
      unreadSeq.current += 1
      setMsgError(false)
      setMsgUnread(count)
    },
  })

  // Catch-up while the socket is down / after reconnect / on foreground.
  const refreshUnread = useCallback(async () => {
    if (!isAuthenticated) return
    const seq = unreadSeq.current
    try {
      const r = await authFetch<{ count: number }>('/conversations/unread-count')
      if (seq !== unreadSeq.current) return
      setMsgError(false)
      setMsgUnread(r?.count ?? 0)
    } catch {
      // Keep the last known count; the next poll retries.
    }
  }, [isAuthenticated])
  useFallbackPoll(() => { void refreshUnread() }, 30_000)

  useEffect(() => {
    if (!isAuthenticated) return
    let cancelled = false
    const load = async () => {
      const unreadSeqAtStart = unreadSeq.current
      // Promise.allSettled — one failed sub-fetch must not zero-out unrelated values.
      // See feedback: silent `?? 0` fallbacks previously made real ads look deleted.
      const results = await Promise.allSettled([
        authFetch<Product[]>('/products/mine'),
        authFetch<{ status: string; method: string }[]>('/payments/history'),
        authFetch<UserProfile>('/user/profile'),
        authFetch<{ count: number }>('/conversations/unread-count'),
        PAID_UI_ENABLED ? authFetch<WalletBalance>('/payments/wallet/balance') : Promise.resolve(null),
        PROMOTION_UI_ENABLED ? authFetch<PromoInfo>('/payments/promo-credits') : Promise.resolve(null),
        PROMOTION_UI_ENABLED ? getStorePromotionOffer() : Promise.resolve(null),
        user?.type === 'store' ? Promise.resolve(null) : getMyStoreApplication(),
      ])
      if (cancelled) return

      const [adsR, paymentsR, profileR, unreadR, walletR, promoR, offerR, applicationR] = results

      if (applicationR.status === 'fulfilled') setStoreApplication(applicationR.value as MyStoreApplication | null)

      if (adsR.status === 'fulfilled') {
        const mine = (adsR.value as Product[] | null) ?? []
        setAdsCount(mine.length)
      } else setAdsError(true)

      // A socket push that landed while this batch was in flight is newer than the REST result.
      if (unreadSeq.current === unreadSeqAtStart) {
        if (unreadR.status === 'fulfilled') setMsgUnread((unreadR.value as { count: number } | null)?.count ?? 0)
        else setMsgError(true)
      }

      if (walletR.status === 'fulfilled') {
        const w = walletR.value as WalletBalance | null
        setWalletBalance(w ? Number(w.balance) : null)
      } else if (PAID_UI_ENABLED) {
        setWalletError(true)
      }

      if (promoR.status === 'fulfilled') {
        const p = promoR.value as PromoInfo | null
        setPromoCredits(p ? Number(p.total) : null)
      } else if (PROMOTION_UI_ENABLED) {
        setPromoError(true)
      }

      if (offerR.status === 'fulfilled') setPromotionOffer(offerR.value as StorePromotionOffer | null)

      if (paymentsR.status === 'fulfilled') {
        const payments = paymentsR.value as { status: string; method: string }[] | null
        setPendingInstapay(
          !!payments?.some((p) => p.method === 'instapay' && p.status === 'pending_verification'),
        )
      }

      if (profileR.status === 'fulfilled') {
        const profile = profileR.value as UserProfile | null
        setShowLogoDialog(!!profile?.flags?.showStoreLogoDialog)
        setShowAddProductDialog(!!profile?.flags?.showAddProductDialog)
        setPendingUpgrade(profile?.pendingUpgrade ?? null)
        const until = profile?.storeProfile?.promotedUntil ?? null
        setPromotedUntil(until && Date.parse(until) > Date.now() ? until : null)
        if (profile?.flags?.showSubscriptionExpiringDialog && profile?.flags?.subscriptionEndsAt) {
          setExpiringEndsAt(profile.flags.subscriptionEndsAt)
          setShowExpiringDialog(true)
        }
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [isAuthenticated])

  // The tab stays mounted: re-read the application on focus so adding the first product
  // or a review decision shows up without a restart.
  const isStoreUser = user?.type === 'store'
  useFocusEffect(
    useCallback(() => {
      if (!isAuthenticated || isStoreUser) return
      getMyStoreApplication().then(setStoreApplication).catch(() => {})
    }, [isAuthenticated, isStoreUser]),
  )

  // Unread support replies — refreshed on focus so opening a ticket clears the badge.
  const [supportUnread, setSupportUnread] = useState(0)
  useFocusEffect(
    useCallback(() => {
      if (!isAuthenticated || !assistantOn) return
      getSupportUnreadCount().then(setSupportUnread)
    }, [isAuthenticated, assistantOn]),
  )

  // Invite row only while referrals are on and this month's cap isn't used up.
  const [inviteOpen, setInviteOpen] = useState(false)
  useFocusEffect(
    useCallback(() => {
      if (!isAuthenticated || !invitesEnabled) return setInviteOpen(false)
      getMyInvites()
        .then((d) => setInviteOpen(!!d && d.enabled && inviteCapLeft(d) !== 0))
        .catch(() => setInviteOpen(false))
    }, [isAuthenticated, invitesEnabled]),
  )

  if (loading) return null

  const toggleLocale = () => setLocale(locale === 'ar' ? 'en' : 'ar')
  const toggleTheme = () => void setMode(isDark ? 'light' : 'dark')
  const themeTrailing = isDark ? (ar ? 'مفعّل' : 'On') : (ar ? 'متوقف' : 'Off')
  const rowProps = { ar, rowDir, colDir, dirStyle }
  const scrollPad = { paddingTop: insets.top + spacing.sm, paddingBottom: insets.bottom + 120 }

  const langButton = (
    <Pressable
      onPress={toggleLocale}
      accessibilityRole="button"
      accessibilityLabel={t.language}
      style={({ pressed }) => [styles.roundBtn, pressed && { opacity: 0.8 }]}
    >
      <Text style={styles.langText}>{ar ? 'EN' : 'ع'}</Text>
    </Pressable>
  )

  // ── Guest ────────────────────────────────────────────────────────────────
  if (!isAuthenticated) {
    return (
      <View style={styles.screen}>
        <ScrollView contentContainerStyle={[styles.content, scrollPad]}>
          <View style={[styles.guestTop, rowDir]}>{langButton}</View>

          <View style={styles.loginCard}>
            <Text style={styles.loginTitle}>{t.signIn}</Text>
            <Text style={styles.loginSub}>
              {ar
                ? 'سجّل دخولك عشان توصل لإعلاناتك ورسائلك وحسابك'
                : 'Sign in to reach your ads, messages and account'}
            </Text>
            <View style={[styles.loginBtns, rowDir]}>
              <Pressable
                onPress={() => router.push('/(auth)/login')}
                style={({ pressed }) => [styles.btnPrimary, pressed && { opacity: 0.85 }]}
                accessibilityRole="button"
              >
                <Text style={styles.btnPrimaryText}>{t.login}</Text>
              </Pressable>
              <Pressable
                onPress={() => router.push('/(auth)/register')}
                style={({ pressed }) => [styles.btnOutline, pressed && { opacity: 0.85 }]}
                accessibilityRole="button"
              >
                <Text style={styles.btnOutlineText}>{t.register}</Text>
              </Pressable>
            </View>
          </View>

          <Section title={t.settings} dirStyle={dirStyle}>
            <MoreRow {...rowProps} icon="pricetags-outline" label={ar ? 'دليل الأسعار' : 'Price guide'} onPress={() => router.navigate('/prices' as never)} />
            <MoreRow
              {...rowProps}
              icon="settings-outline"
              label={t.settings}
              sub={ar ? 'اللغة · قيّم التطبيق' : 'Language · Rate the app'}
              onPress={() => setGuestSettingsOpen(true)}
            />
            <MoreRow {...rowProps} icon="moon-outline" label={t.darkMode} trailing={themeTrailing} onPress={toggleTheme} last />
          </Section>

          <Text style={styles.version}>{ar ? `الإصدار ${APP_VERSION}` : `Version ${APP_VERSION}`}</Text>
        </ScrollView>

        <Modal
          visible={guestSettingsOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setGuestSettingsOpen(false)}
        >
          <Pressable style={styles.backdrop} onPress={() => setGuestSettingsOpen(false)}>
            <Pressable style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]} onPress={() => {}}>
              <View style={styles.grabber} />
              <Text style={[styles.sheetTitle, dirStyle]}>{t.settings}</Text>
              <View style={styles.group}>
                <MoreRow
                  {...rowProps}
                  icon="globe-outline"
                  label={t.language}
                  trailing={ar ? 'العربية' : 'English'}
                  onPress={toggleLocale}
                />
                <MoreRow
                  {...rowProps}
                  icon="star-outline"
                  label={ar ? 'قيّم التطبيق' : 'Rate the app'}
                  onPress={() => void rateApp()}
                  last
                />
              </View>
            </Pressable>
          </Pressable>
        </Modal>
      </View>
    )
  }

  // ── Signed in ────────────────────────────────────────────────────────────
  const type = normalizeType(user?.type)
  const isClient = type === 'client'
  const isStore = type === 'store'
  const name = user?.displayName ?? ''
  const initial = name.trim().charAt(0).toUpperCase() || 'V'

  const days = promotionOffer?.days
  const price = promotionOffer?.price
  const promoPriceLine =
    days == null
      ? null
      : IS_IOS
        ? `${days} ${ar ? 'أيام' : 'days'}`
        : `${price} ${ar ? 'ج.م' : 'EGP'} / ${days} ${ar ? 'أيام' : 'days'}`

  const adsValue = adsError ? '—' : adsCount == null ? '...' : String(adsCount)

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={[styles.content, scrollPad]}>
        {/* Header */}
        <View style={[styles.header, rowDir]}>
          <View style={[styles.avatar, isStore ? styles.avatarStore : styles.avatarClient]}>
            <Text style={[styles.avatarText, { color: isStore ? colors.y : colors.dk }]}>{initial}</Text>
          </View>
          <View style={[styles.headerText, colDir]}>
            <Text style={[styles.name, dirStyle]} numberOfLines={1}>{name}</Text>
            {!!user?.phone && <Text style={[styles.phone, dirStyle]}>{user.phone}</Text>}
            <View style={[styles.chipRow, rowDir]}>
              <View style={[styles.chip, isStore ? styles.chipStore : styles.chipClient]}>
                <Text style={styles.chipText}>
                  {isStore ? `🏪 ${t.storeTypeStore}` : `👤 ${ar ? 'مستخدم' : 'User'}`}
                </Text>
              </View>
            </View>
          </View>
          <View style={[styles.headerBtns, rowDir]}>
            {langButton}
            <View style={styles.roundBtn}>
              <NotificationBell color={colors.heading} />
            </View>
          </View>
        </View>

        {isClient && <ProDashboardCard />}
        <RecommendStoreCard />
        {/* Persistent convert-to-store card (or the application status once they applied) */}
        {isClient && SUBSCRIPTION_UI_ENABLED && (
          <StoreAccountCard
            disabled={!!pendingUpgrade}
            onConvert={() => router.push({ pathname: '/dashboard/subscription', params: { upgrade: 'store' } } as never)}
          />
        )}
        {isStore && PROMOTION_UI_ENABLED && promotedUntil !== undefined && (
          <Pressable
            onPress={() => router.push('/dashboard/promote-store')}
            style={({ pressed }) => [styles.banner, styles.bannerGold, rowDir, pressed && { opacity: 0.9 }]}
            accessibilityRole="button"
          >
            <View style={[styles.bannerText, colDir]}>
              <Text style={[styles.bannerTitle, { color: colors.heading }, dirStyle]}>
                {promotedUntil
                  ? ar
                    ? `👑 متجرك متوّج حتى ${formatPromoDate(promotedUntil, locale)}`
                    : `👑 Your store is crowned until ${formatPromoDate(promotedUntil, locale)}`
                  : ar
                    ? '👑 توّج متجرك واظهر أولاً'
                    : '👑 Crown your store and appear first'}
              </Text>
              {!!promoPriceLine && (
                <Text style={[styles.bannerSub, { color: colors.yellowText }, dirStyle]}>{promoPriceLine}</Text>
              )}
            </View>
            <View style={[styles.bannerCta, { backgroundColor: colors.fab }]}>
              <Text style={[styles.bannerCtaText, { color: colors.y }]}>
                {promotedUntil ? (ar ? 'مدّد التتويج' : 'Extend crown') : ar ? 'توّج متجرك الآن' : 'Crown my store'}
              </Text>
            </View>
          </Pressable>
        )}

        {/* Quick cards */}
        <View style={[styles.quickRow, rowDir]}>
          <QuickCard
            icon="list-outline"
            label={t.myAds}
            value={adsValue}
            colDir={colDir}
            dirStyle={dirStyle}
            onPress={() => router.push('/dashboard/my-ads')}
          />
          <QuickCard
            icon="chatbubble-outline"
            label={t.messages}
            value={msgError ? '—' : null}
            badge={msgUnread && msgUnread > 0 ? msgUnread : null}
            colDir={colDir}
            dirStyle={dirStyle}
            onPress={() => router.push('/dashboard/messages')}
          />
        </View>

        {isStore && <SalesRecordCard />}
        {isStore && !!user?.id && <RecommendVatixStore storeId={user.id} source="store_page" />}

        {/* Notices */}
        {PAID_UI_ENABLED && pendingInstapay && (
          <View style={[styles.notice, styles.noticeInstapay, rowDir]}>
            <View style={[styles.noticeIcon, { backgroundColor: 'rgba(252,211,77,0.18)' }]}>
              <Text style={{ fontSize: 16 }}>🕐</Text>
            </View>
            <View style={[styles.noticeText, colDir]}>
              <Text style={[styles.noticeTitle, { color: '#fcd34d' }, dirStyle]}>{t.instapayPendingTitle}</Text>
              <Text style={[styles.noticeSub, { color: 'rgba(255,255,255,0.78)' }, dirStyle]}>
                {t.instapayPendingSubtitle}
              </Text>
            </View>
          </View>
        )}
        {SUBSCRIPTION_UI_ENABLED && !!pendingUpgrade && (
          <View style={[styles.notice, styles.noticeUpgrade, rowDir]}>
            <View style={[styles.noticeIcon, { backgroundColor: 'rgba(245,184,0,0.22)' }]}>
              <Text style={{ fontSize: 16 }}>⏳</Text>
            </View>
            <View style={[styles.noticeText, colDir]}>
              <Text style={[styles.noticeTitle, { color: colors.heading }, dirStyle]}>{t.pendingUpgradeTitle}</Text>
              <Text style={[styles.noticeSub, { color: colors.heading, opacity: 0.8 }, dirStyle]}>
                {t.pendingUpgradeSubtitle}
              </Text>
            </View>
          </View>
        )}

        {/* Dashboard */}
        <Section
          title={ar ? 'لوحة التحكم' : 'Dashboard'}
          dirStyle={dirStyle}
          header={
            <View style={styles.headerCards}>
              <PriceGuideCard ar={ar} rowDir={rowDir} colDir={colDir} dirStyle={dirStyle} />
              {siteSettings?.storeRecommendEnabled === true && (
                <RecommendEntryCard ar={ar} rowDir={rowDir} colDir={colDir} dirStyle={dirStyle} />
              )}
            </View>
          }
        >
          {!isStore && !!storeApplication && (
            <MoreRow {...rowProps} icon="document-text-outline" label={ar ? 'طلب المتجر' : 'Store application'} onPress={() => router.push('/dashboard/store-application' as never)} />
          )}
          <MoreRow {...rowProps} icon="stats-chart-outline" label={t.analytics} onPress={() => router.push('/dashboard/analytics')} last />
        </Section>

        {/* My store */}
        {isStore && (
          <Section title={ar ? 'متجري' : 'My store'} dirStyle={dirStyle}>
            <MoreRow {...rowProps} icon="storefront-outline" label={t.storeInfo} onPress={() => router.push('/dashboard/store')} />
            <MoreRow {...rowProps} icon="logo-instagram" label={t.socialMedia} onPress={() => router.push('/dashboard/social')} />
            <MoreRow {...rowProps} icon="shield-checkmark-outline" label={t.verified.page.title} onPress={() => router.push('/dashboard/verify' as never)} />
            <MoreRow {...rowProps} icon="pricetags-outline" label={t.categoriesBrands} onPress={() => router.push('/dashboard/categories-brands')} />
            <MoreRow
              {...rowProps}
              icon="business-outline"
              label={t.branches}
              onPress={() => router.push('/dashboard/branches')}
              last={!PROMOTION_UI_ENABLED}
            />
            {PROMOTION_UI_ENABLED && (
              <MoreRow {...rowProps} icon="megaphone-outline" label={t.promoteStoreNav} onPress={() => router.push('/dashboard/promote-store')} last />
            )}
          </Section>
        )}

        {/* My activity — "My ads" lives in the quick cards above, not here. */}
        {(broEnabled || PROMOTION_UI_ENABLED || isClient || leadsEnabled) && (
        <Section title={ar ? 'نشاطي' : 'My activity'} dirStyle={dirStyle}>
          {broEnabled && (
            <MoreRow
              {...rowProps}
              iconNode={<BroAvatar size={28} radius={14} />}
              label={t.bro.listTitle}
              sub={t.bro.listSub}
              onPress={() => router.push('/bro' as never)}
            />
          )}
          {broEnabled && (
            <MoreRow
              {...rowProps}
              icon="pricetags-outline"
              label={t.bro.myOffersTitle}
              sub={t.bro.myOffersSub}
              trailing={offerCounts?.active ? String(offerCounts.active) : undefined}
              badge={offerCounts?.connected ? t.bro.connectedBadge.replace('{n}', String(offerCounts.connected)) : undefined}
              onPress={() => router.push('/bro/offers' as never)}
              last={!PROMOTION_UI_ENABLED && !isClient && !leadsEnabled}
            />
          )}
          {PROMOTION_UI_ENABLED && (
            <MoreRow
              {...rowProps}
              icon="rocket-outline"
              label={ar ? 'باقات ترويج الإعلانات' : 'Ad promotion bundles'}
              trailing={promoError ? '—' : promoCredits != null ? String(promoCredits) : undefined}
              onPress={() => router.push('/dashboard/promote')}
              last={!isClient && !leadsEnabled}
            />
          )}
          {isClient && (
            <MoreRow {...rowProps} icon="ticket-outline" label={t.buySlotsNav} onPress={() => router.push('/dashboard/buy-slots')} last={!broEnabled && !leadsEnabled} />
          )}
          {isClient && broEnabled && (
            <MoreRow {...rowProps} icon="chatbubbles-outline" label={t.buyOffersNav} onPress={() => router.push('/dashboard/buy-offers' as never)} last={!leadsEnabled} />
          )}
          {leadsEnabled && (
            <MoreRow {...rowProps} icon="mail-unread-outline" label={t.leads.menu} onPress={() => router.push('/dashboard/buy-leads' as never)} last />
          )}
        </Section>
        )}

        {/* Following */}
        <Section title={ar ? 'المتابعة' : 'Following'} dirStyle={dirStyle}>
          <MoreRow {...rowProps} icon="heart-outline" label={t.favorites} onPress={() => router.push('/dashboard/favorites')} />
          <MoreRow {...rowProps} icon="people-outline" label={t.following} onPress={() => router.push('/dashboard/following')} last={!inviteOpen} />
          {inviteOpen && (
            <MoreRow {...rowProps} icon="gift-outline" label={t.invites.menu} onPress={() => router.push('/dashboard/invite' as never)} last />
          )}
        </Section>

        {/* Payments */}
        <Section title={ar ? 'المدفوعات' : 'Payments'} dirStyle={dirStyle}>
          <MoreRow {...rowProps} icon="cash-outline" label={t.plansPricing} onPress={() => router.push('/pricing' as never)} />
          {isClient && proEnabled && (
            <MoreRow {...rowProps} icon="ribbon-outline" label={ar ? 'فاتكس برو' : 'Vatix Pro'} onPress={() => router.push('/dashboard/pro')} />
          )}
          {SUBSCRIPTION_UI_ENABLED && (
            <MoreRow {...rowProps} icon="diamond-outline" label={t.subscription} onPress={() => router.push('/dashboard/subscription')} />
          )}
          {PAID_UI_ENABLED && (
            <MoreRow
              {...rowProps}
              icon="wallet-outline"
              label={t.wallet}
              trailing={
                walletError
                  ? '—'
                  : walletBalance != null
                    ? `${walletBalance.toLocaleString()} ${ar ? 'ج.م' : 'EGP'}`
                    : undefined
              }
              onPress={() => router.push('/dashboard/wallet')}
            />
          )}
          <MoreRow {...rowProps} icon="receipt-outline" label={t.invoices} onPress={() => router.push('/dashboard/invoices')} last />
        </Section>

        {/* Geeko assistant — lives here, not in the tab bar. */}
        {assistantOn && (
          <Section title={t.assistant.pageTitle} dirStyle={dirStyle}>
            {/* One entry, like the website: the hub lists every action and ends with the user's messages. */}
            <MoreRow
              {...rowProps}
              iconNode={<BroAvatar size={28} radius={14} />}
              label={t.assistant.fabLabel}
              sub={t.assistant.menuSub}
              badge={isAuthenticated && supportUnread > 0 ? String(supportUnread) : undefined}
              onPress={() => router.push('/geeko?entry=dashboard_menu' as never)}
              last
            />
          </Section>
        )}

        {/* Account */}
        <Section title={ar ? 'الحساب' : 'Account'} dirStyle={dirStyle}>
          <MoreRow {...rowProps} icon="person-outline" label={t.profile} onPress={() => router.push('/dashboard/profile')} />
          <MoreRow
            {...rowProps}
            icon="settings-outline"
            label={t.settings}
            sub={
              ar
                ? `اللغة · كلمة المرور · إشعارات البريد · قيّم التطبيق${IS_IOS ? ' · استعادة المشتريات' : ''} · حذف الحساب`
                : `Language · Password · Email alerts · Rate the app${IS_IOS ? ' · Restore purchases' : ''} · Delete account`
            }
            onPress={() => router.push('/dashboard/settings')}
          />
          <MoreRow {...rowProps} icon="moon-outline" label={t.darkMode} trailing={themeTrailing} onPress={toggleTheme} last />
        </Section>

        <View style={[styles.group, { marginTop: spacing.lg }]}>
          <MoreRow {...rowProps} icon="log-out-outline" label={t.logout} danger onPress={() => void logout()} last />
        </View>

        <Text style={styles.version}>{ar ? `الإصدار ${APP_VERSION}` : `Version ${APP_VERSION}`}</Text>
      </ScrollView>

      <StoreLogoDialog visible={showLogoDialog} onClose={() => setShowLogoDialog(false)} />
      <AddProductDialog visible={showAddProductDialog} onClose={() => setShowAddProductDialog(false)} />
      {expiringEndsAt && SUBSCRIPTION_UI_ENABLED && (
        <SubscriptionExpiringDialog
          visible={showExpiringDialog}
          onClose={() => setShowExpiringDialog(false)}
          subscriptionEndsAt={expiringEndsAt}
        />
      )}
    </View>
  )
}

type DirProps = ReturnType<typeof useDir>

function Section({
  title,
  dirStyle,
  header,
  children,
}: {
  title: string
  dirStyle: DirProps['dirStyle']
  header?: React.ReactNode
  children: React.ReactNode
}) {
  const styles = useStyles()
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, dirStyle]}>{title}</Text>
      {header}
      <View style={styles.group}>{children}</View>
    </View>
  )
}

// Featured entry to the price guide, shown to every signed-in user above Analytics.
// The search field is a visual affordance only — the whole card opens /prices.
function PriceGuideCard({ ar, rowDir, colDir, dirStyle }: DirProps & { ar: boolean }) {
  const { colors } = useTheme()
  const styles = useStyles()
  return (
    <Pressable
      onPress={() => router.navigate('/prices' as never)}
      accessibilityRole="button"
      accessibilityLabel={ar ? 'دليل الأسعار' : 'Price guide'}
      style={({ pressed }) => [styles.pg, pressed && { opacity: 0.85 }]}
    >
      <View style={[styles.pgHead, rowDir]}>
        <View style={styles.pgIcon}>
          <Ionicons name="pricetag-outline" size={21} color={colors.dk} />
        </View>
        <View style={[styles.pgText, colDir]}>
          <View style={[styles.pgTitleRow, rowDir]}>
            <Text style={[styles.pgTitle, dirStyle]}>{ar ? 'دليل الأسعار' : 'Price guide'}</Text>
            <Text style={styles.pgNew}>{ar ? 'جديد' : 'New'}</Text>
          </View>
          <Text style={[styles.pgSub, dirStyle]} numberOfLines={1}>
            {ar ? 'السعر الاسترشادي قبل ما تبيع أو تشتري' : 'Guide price before you sell or buy'}
          </Text>
        </View>
      </View>
      <View style={[styles.pgSearch, rowDir]}>
        <Ionicons name="search" size={16} color={colors.muted} />
        <Text style={[styles.pgPlaceholder, dirStyle]} numberOfLines={1}>
          {ar ? 'مثلاً: iPhone 13' : 'e.g. iPhone 13'}
        </Text>
        <View style={styles.pgGo}>
          <Text style={styles.pgGoText}>{ar ? 'شوف السعر' : 'See price'}</Text>
        </View>
      </View>
    </Pressable>
  )
}

// Compact entry to «رشّح محل», sits under the price guide while the feature is on.
function RecommendEntryCard({ ar, rowDir, colDir, dirStyle }: DirProps & { ar: boolean }) {
  const styles = useStyles()
  const required = useSiteSettings()?.storeRecommendRequired
  return (
    <Pressable
      onPress={() => router.push('/recommend-store' as never)}
      accessibilityRole="button"
      accessibilityLabel={ar ? 'رشّح محل' : 'Recommend a store'}
      style={({ pressed }) => [styles.rcm, rowDir, pressed && { opacity: 0.85 }]}
    >
      <View style={styles.rcmIcon}>
        <Ionicons name="gift" size={22} color={lightColors.dk} />
      </View>
      <View style={[styles.rcmText, colDir]}>
        <View style={[styles.rcmTitleRow, rowDir]}>
          <Text style={[styles.rcmTitle, dirStyle]} numberOfLines={1}>{ar ? 'رشّح محل وخد هدية' : 'Recommend a store, get a gift'}</Text>
          <View style={styles.rcmNew}>
            <Text style={styles.rcmNewText}>{ar ? 'جديد' : 'New'}</Text>
          </View>
        </View>
        <Text style={[styles.rcmSub, dirStyle]} numberOfLines={1}>
          {required
            ? ar ? `${required} ترشيحات = هدية ليك 🎁` : `${required} recommendations = a gift 🎁`
            : ar ? 'رشّح المحلات اللي بتتعامل معاها 🎁' : 'Recommend the shops you deal with 🎁'}
        </Text>
      </View>
      <View style={styles.rcmGo}>
        <Text style={styles.rcmGoText}>{ar ? 'رشّح' : 'Go'}</Text>
      </View>
    </Pressable>
  )
}

function MoreRow({
  ar,
  rowDir,
  colDir,
  dirStyle,
  icon,
  iconNode,
  label,
  sub,
  trailing,
  badge,
  danger,
  last,
  onPress,
}: DirProps & {
  ar: boolean
  icon?: IconName
  iconNode?: React.ReactNode
  label: string
  sub?: string
  trailing?: string
  badge?: string
  danger?: boolean
  last?: boolean
  onPress: () => void
}) {
  const { colors } = useTheme()
  const styles = useStyles()
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, rowDir, !last && styles.rowDivider, pressed && { backgroundColor: colors.pressed }]}
    >
      <View style={[styles.rowIcon, danger && { backgroundColor: colors.redBg }]}>
        {iconNode ?? <Ionicons name={icon ?? 'ellipse-outline'} size={19} color={danger ? colors.red : colors.heading} />}
      </View>
      <View style={[styles.rowText, colDir]}>
        <Text style={[styles.rowLabel, danger && { color: colors.red }, dirStyle]}>{label}</Text>
        {!!sub && <Text style={[styles.rowSub, dirStyle]} numberOfLines={2}>{sub}</Text>}
      </View>
      {!!badge && <Text style={styles.rowBadge}>{badge}</Text>}
      {!!trailing && <Text style={styles.rowTrailing}>{trailing}</Text>}
      {!danger && <Ionicons name={ar ? 'chevron-back' : 'chevron-forward'} size={18} color={colors.subtle} />}
    </Pressable>
  )
}

function QuickCard({
  icon,
  label,
  value,
  badge,
  colDir,
  dirStyle,
  onPress,
}: {
  icon: IconName
  label: string
  value: string | null
  badge?: number | null
  colDir: DirProps['colDir']
  dirStyle: DirProps['dirStyle']
  onPress: () => void
}) {
  const { colors } = useTheme()
  const styles = useStyles()
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.quickCard, colDir, pressed && { opacity: 0.85 }]}
    >
      <View style={styles.quickIcon}>
        <Ionicons name={icon} size={20} color={colors.heading} />
        {!!badge && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badge > 99 ? '99+' : badge}</Text>
          </View>
        )}
      </View>
      <Text style={[styles.quickLabel, dirStyle]}>{label}</Text>
      {value != null && <Text style={[styles.quickValue, dirStyle]}>{value}</Text>}
    </Pressable>
  )
}

const makeStyles = (colors: ThemeColors, dark: boolean) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: spacing.md, gap: spacing.md },

  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  avatarClient: { backgroundColor: colors.y },
  avatarStore: { backgroundColor: colors.fab },
  avatarText: { fontFamily: fonts.black, fontSize: 22 },
  headerText: { flex: 1, gap: 2 },
  name: { fontFamily: fonts.extraBold, fontSize: 18, color: colors.heading },
  phone: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  chipRow: { flexDirection: 'row', marginTop: 4 },
  chip: { paddingHorizontal: 10, paddingVertical: 2, borderRadius: radius.full },
  chipClient: { backgroundColor: colors.yellowBg },
  chipStore: { backgroundColor: dark ? 'rgba(255,255,255,0.08)' : 'rgba(6,43,91,0.08)' },
  chipText: { fontFamily: fonts.bold, fontSize: 12, color: colors.heading },
  headerBtns: { flexDirection: 'row', gap: spacing.sm },
  roundBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    ...(dark ? { borderWidth: 1, borderColor: colors.border } : shadow.ss),
  },
  langText: { fontFamily: fonts.extraBold, fontSize: 14, color: colors.heading },

  banner: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: spacing.md, borderRadius: radius.lg },
  bannerGold: { backgroundColor: colors.yellowBg, borderWidth: 1.5, borderColor: colors.y },
  bannerText: { flex: 1, gap: 4 },
  bannerTitle: { fontFamily: fonts.extraBold, fontSize: 15 },
  bannerSub: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 18 },
  bannerCta: { backgroundColor: colors.y, paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.full },
  bannerCtaText: { fontFamily: fonts.extraBold, fontSize: 13, color: colors.dk },

  quickRow: { flexDirection: 'row', gap: 12 },
  quickCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: 6,
    ...(dark ? { borderWidth: 1, borderColor: colors.border } : shadow.ss),
  },
  quickIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.yellowBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: { fontFamily: fonts.bold, fontSize: 14, color: colors.heading },
  quickValue: { fontFamily: fonts.black, fontSize: 20, color: colors.heading },
  badge: {
    position: 'absolute',
    top: -6,
    end: -6,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: colors.red,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontFamily: fonts.bold, fontSize: 10, color: colors.white },

  notice: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.lg },
  noticeInstapay: { backgroundColor: '#7c4a00' },
  noticeUpgrade: { backgroundColor: colors.yellowBg, borderWidth: 1.5, borderColor: colors.y },
  noticeIcon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  noticeText: { flex: 1, gap: 2 },
  noticeTitle: { fontFamily: fonts.black, fontSize: 14 },
  noticeSub: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 18 },

  section: { gap: spacing.sm },
  sectionTitle: { fontFamily: fonts.extraBold, fontSize: 13, color: colors.muted, paddingHorizontal: 4 },
  group: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    overflow: 'hidden',
    ...(dark ? { borderWidth: 1, borderColor: colors.border } : shadow.ss),
  },
  headerCards: { gap: 10 },
  rcm: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(245,184,0,.55)',
    backgroundColor: colors.yellowBg,
  },
  rcmIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.y,
  },
  rcmText: { flex: 1, gap: 2 },
  rcmTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rcmTitle: { flexShrink: 1, fontFamily: fonts.black, fontSize: 14, color: colors.heading },
  rcmNew: { paddingHorizontal: 7, paddingVertical: 1, borderRadius: radius.full, backgroundColor: lightColors.dk },
  rcmNewText: { fontFamily: fonts.extraBold, fontSize: 9.5, color: colors.y },
  rcmSub: { fontFamily: fonts.bold, fontSize: 12, color: colors.yellowText },
  rcmGo: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: radius.full, backgroundColor: colors.y },
  rcmGoText: { fontFamily: fonts.black, fontSize: 12.5, color: lightColors.dk },
  pg: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 14,
    gap: 12,
    borderWidth: 1.5,
    borderColor: dark ? 'rgba(245,184,0,0.35)' : '#FBE3A0',
    ...(dark ? null : shadow.ss),
  },
  pgHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pgIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.y,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pgText: { flex: 1, gap: 1 },
  pgTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pgTitle: { fontFamily: fonts.black, fontSize: 16, color: colors.heading },
  pgNew: {
    fontFamily: fonts.extraBold,
    fontSize: 10,
    color: colors.y,
    backgroundColor: dark ? colors.dk3 : colors.dk,
    borderRadius: radius.full,
    paddingHorizontal: 8,
    overflow: 'hidden',
    lineHeight: 18,
  },
  pgSub: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.muted },
  pgSearch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: dark ? colors.inputBg : colors.g100,
    borderWidth: 1,
    borderColor: dark ? colors.border : colors.g200,
    borderRadius: radius.md,
    paddingStart: 12,
    paddingEnd: 6,
    paddingVertical: 6,
  },
  pgPlaceholder: { flex: 1, fontFamily: fonts.semiBold, fontSize: 13, color: colors.muted },
  pgGo: { backgroundColor: dark ? colors.y : colors.dk, borderRadius: radius.sm, paddingHorizontal: 12, paddingVertical: 5 },
  pgGoText: { fontFamily: fonts.extraBold, fontSize: 12, color: dark ? colors.dk : colors.white },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12 },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: dark ? colors.border : colors.g100 },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    backgroundColor: colors.placeholder,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  rowText: { flex: 1, gap: 2 },
  rowLabel: { fontFamily: fonts.bold, fontSize: 15, color: colors.heading },
  rowSub: { fontFamily: fonts.regular, fontSize: 11, color: colors.muted, lineHeight: 16 },
  rowTrailing: { fontFamily: fonts.bold, fontSize: 13, color: colors.muted },
  rowBadge: {
    fontFamily: fonts.bold,
    fontSize: 11,
    color: colors.green,
    backgroundColor: colors.greenBg,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    overflow: 'hidden',
  },

  version: { fontFamily: fonts.regular, fontSize: 12, color: colors.subtle, textAlign: 'center', marginTop: spacing.sm },

  guestTop: { flexDirection: 'row' },
  loginCard: {
    marginTop: spacing.xl,
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.sm,
    ...(dark ? { borderWidth: 1, borderColor: colors.border } : shadow.sm),
  },
  loginTitle: { fontFamily: fonts.extraBold, fontSize: 18, color: colors.heading, textAlign: 'center' },
  loginSub: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted, textAlign: 'center', lineHeight: 20 },
  loginBtns: { flexDirection: 'row', gap: spacing.sm, alignSelf: 'stretch', marginTop: spacing.sm },
  btnPrimary: { flex: 1, backgroundColor: colors.y, borderRadius: radius.md, paddingVertical: 12, alignItems: 'center' },
  btnPrimaryText: { fontFamily: fonts.extraBold, fontSize: 15, color: colors.dk },
  btnOutline: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: colors.heading,
    borderRadius: radius.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  btnOutlineText: { fontFamily: fonts.extraBold, fontSize: 15, color: colors.heading },

  backdrop: { flex: 1, backgroundColor: colors.backdrop, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.bg,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  grabber: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.dot, marginBottom: spacing.sm },
  sheetTitle: { fontFamily: fonts.extraBold, fontSize: 18, color: colors.heading, marginBottom: spacing.xs },
})

const themedStyles = { light: makeStyles(lightColors, false), dark: makeStyles(darkColors, true) }
function useStyles() {
  return themedStyles[useTheme().mode]
}
