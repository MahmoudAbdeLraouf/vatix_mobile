import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useLocalSearchParams, router } from 'expo-router'
import type { EventSubscription, Purchase, PurchaseError } from 'react-native-iap'
import { DashboardLayout } from '@/components/DashboardLayout'
import { Button } from '@/components/ui/Button'
import { ErrorState } from '@/components/ui/ErrorState'
import { Input } from '@/components/ui/Input'
import { PaymentScreenshotUpload } from '@/components/ui/PaymentScreenshotUpload'
import { InstapayQrCard } from '@/components/InstapayQrCard'
import { MobileWalletCard } from '@/components/MobileWalletCard'
import { useLocale } from '@/contexts/locale'
import { useAuth } from '@/contexts/auth'
import { ConvertToStorePick, useConvertPickEligible } from '@/components/ConvertToStorePick'
import {
  AUTH_ERR,
  authDelete,
  authErrorMessage,
  authFetch,
  authPost,
  refreshAccessToken,
  updateStoredUser,
} from '@/lib/auth'
import {
  Bundle,
  BundleTranslation,
  PromoInfo,
  PromotedProductItem,
  PromotionHistoryRow,
  SiteSettings,
  UserProfile,
  WalletBalance,
  getPromotionBundles,
  getSiteSettings,
  imgUrl,
} from '@/lib/api'
import { IS_IOS, PAID_UI_ENABLED, PROMOTION_UI_ENABLED } from '@/lib/platform'
import {
  addPurchaseErrorListener,
  addPurchaseUpdatedListener,
  endIap,
  fetchIosProducts,
  finishIosPurchase,
  getIosJws,
  initIap,
  requestIosPurchase,
  requireIosProduct,
} from '@/lib/iap'
import {
  PROMOTION_SKUS,
  getIapProduct,
  iosFallbackDisplayPrice,
  promotionSkuForCount,
} from '@/lib/iap-products'
import { finalizePaymentSuccess, verifyIapPurchase } from '@/lib/payment'
import { useTheme } from '@/contexts/theme'
import {
  darkColors,
  fonts,
  lightColors,
  radius,
  shadow,
  spacing,
  type ThemeColors,
} from '@/constants/theme'

type Step =
  | 'pick'
  | 'method'
  | 'instapay'
  | 'instapay-done'
  | 'mobile-wallet'
  | 'mobile-wallet-done'
  | 'wallet-done'
  | 'apple-iap'
  | 'apple-iap-done'
type PromoTab = 'ads' | 'history'

const DEFAULT_SETTINGS: SiteSettings = {
  instapayEnabled: true,
  instapayAccount: '',
  instapayName: 'Vatix',
  mobileWalletEnabled: false,
  mobileWalletAccount: '',
  mobileWalletName: 'Vatix',
  otpVerificationEnabled: true,
  email: null,
  phone: null,
  whatsapp: null,
  twitter: null,
  instagram: null,
  facebook: null,
  tiktok: null,
  youtube: null,
  linkedin: null,
  iosMinVersion: null,
  iosLatestVersion: null,
  iosStoreUrl: null,
  androidMinVersion: null,
  androidLatestVersion: null,
  androidStoreUrl: null,
  maxProductsPerClient: 10,
  storePromotionPrice: 500,
  storePromotionDays: 5,
  storePromotionAppleProductId: null,
}

// LocaleProvider applies `direction: 'rtl'` at the tree root. Under inherited
// RTL, `textAlign: 'right'` and `flexDirection: 'row-reverse'` resolve visually
// BACKWARDS (double-flip). `rowDir` forces LTR + reversed row so the first
// child anchors to the physical right. `colDir` restores RTL context inside
// those rows so nested text uses `textAlign: 'auto'` = start alignment.
function useDir() {
  const { locale } = useLocale()
  const ar = locale === 'ar'
  return {
    ar,
    rowDir: ar
      ? ({ direction: 'ltr' as const, flexDirection: 'row-reverse' as const })
      : null,
    colDir: ar ? ({ direction: 'rtl' as const }) : null,
    dirStyle: {
      writingDirection: ar ? ('rtl' as const) : ('ltr' as const),
      textAlign: 'auto' as const,
    },
    trailAlign: {
      alignItems: (ar ? 'flex-start' : 'flex-end') as 'flex-start' | 'flex-end',
    },
  }
}

export default function PromoteScreen() {
  const { colors, isDark } = useTheme()
  const styles = useStyles()
  const { locale, t } = useLocale()
  const { user } = useAuth()
  const convertPick = useConvertPickEligible()
  const { ar, rowDir, colDir, dirStyle, trailAlign } = useDir()
  const params = useLocalSearchParams<{
    bundleId?: string
    resumeProductId?: string
  }>()
  const resumeProductId = params.resumeProductId
    ? String(params.resumeProductId)
    : null

  const [bundles, setBundles] = useState<Bundle[]>([])
  const [bundlesLoaded, setBundlesLoaded] = useState(false)
  // StoreKit-formatted prices keyed by SKU. iOS-only; empty on Android/web.
  // Sourced from App Store Connect so Apple's 30% commission gross-up is
  // reflected without duplicating the pricing table in the client.
  const [iosPriceMap, setIosPriceMap] = useState<Record<string, string>>({})
  const [credits, setCredits] = useState<PromoInfo | null>(null)
  const [wallet, setWallet] = useState<number | null>(null)
  const [promoted, setPromoted] = useState<PromotedProductItem[]>([])
  const [promotionHistory, setPromotionHistory] = useState<
    PromotionHistoryRow[]
  >([])
  const [paySettings, setPaySettings] = useState<SiteSettings>(DEFAULT_SETTINGS)
  const promoDays = paySettings.productPromotionDays ?? 7

  const [selected, setSelected] = useState<number | null>(null)
  const [step, setStep] = useState<Step>('pick')
  const [tab, setTab] = useState<PromoTab>('ads')
  const [screenshot, setScreenshot] = useState('')
  const [phone, setPhone] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [pageLoading, setPageLoading] = useState(true)
  const [pageError, setPageError] = useState(false)

  const load = useCallback(async () => {
    try {
      const [c, w, pp, ph] = await Promise.all([
        authFetch<PromoInfo>('/payments/promo-credits'),
        authFetch<WalletBalance>('/payments/wallet/balance'),
        authFetch<PromotedProductItem[]>('/payments/promoted-products'),
        authFetch<PromotionHistoryRow[]>('/payments/promotions/history'),
      ])
      setCredits(c ?? { total: 0 })
      setWallet(w?.balance ?? 0)
      setPromoted(pp ?? [])
      setPromotionHistory(ph ?? [])
      setPageError(false)
    } catch {
      setPageError(true)
      throw new Error('load failed')
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const [bs, s] = await Promise.all([
        getPromotionBundles().catch(() => [] as Bundle[]),
        getSiteSettings().catch(() => null),
      ])
      if (cancelled) return
      setBundles(bs)
      setBundlesLoaded(true)
      if (s) setPaySettings({ ...DEFAULT_SETTINGS, ...s })
      const pre = params.bundleId ? Number(params.bundleId) : null
      if (pre && bs.some(b => b.id === pre) && PROMOTION_UI_ENABLED) {
        setSelected(pre)
        setStep('method')
      }
      if (IS_IOS) {
        try {
          const products = await fetchIosProducts(PROMOTION_SKUS, 'in-app')
          if (!cancelled) {
            const map: Record<string, string> = {}
            for (const p of products) {
              if (p?.id && p?.displayPrice) map[p.id] = p.displayPrice
            }
            setIosPriceMap(map)
            if (products.length < PROMOTION_SKUS.length) {
              const returned = products.map(p => p?.id).join(', ') || '<none>'
              console.warn(
                `[IAP] promo fetch incomplete requested=[${PROMOTION_SKUS.join(', ')}] returned=[${returned}]`,
              )
              setError(t.iapProductUnavailable)
            }
          }
        } catch (e) {
          console.warn('[IAP] promo fetch threw:', e)
          if (!cancelled) setError(t.iapProductUnavailable)
        }
      }
      try {
        await load()
      } catch {
        // pageError is already set inside load()
      }
      if (!cancelled) setPageLoading(false)
    })()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const bundle = useMemo(
    () => bundles.find(b => b.id === selected) ?? null,
    [bundles, selected],
  )

  const bundleT: BundleTranslation | null = useMemo(() => {
    if (!bundle?.translations?.length) return null
    return (
      bundle.translations.find(x => x.locale === locale) ??
      bundle.translations.find(x => x.locale === 'en') ??
      bundle.translations[0] ??
      null
    )
  }, [bundle, locale])

  const canWallet =
    wallet !== null && bundle !== null && wallet >= Number(bundle.price ?? 0)

  const fmt = (n: number | string) =>
    Number(n ?? 0).toLocaleString(ar ? 'ar-EG' : 'en-EG')
  const currency = ar ? 'ج.م' : 'EGP'

  const METHOD_LABELS: Record<
    string,
    { emoji: string; label: string; color: string; bg: string }
  > = {
    wallet: {
      emoji: '👛',
      label: ar ? 'محفظة' : 'Wallet',
      color: colors.green,
      bg: colors.greenBg,
    },
    instapay: {
      emoji: '📱',
      label: 'InstaPay',
      color: isDark ? '#B98AE6' : '#7B2FBE',
      bg: isDark ? 'rgba(123,47,190,0.18)' : '#F5EEFF',
    },
    mobile_wallet: {
      emoji: '📲',
      label: ar ? 'محفظة موبايل' : 'Mobile Wallet',
      color: '#10b981',
      bg: isDark ? 'rgba(16,185,129,0.16)' : '#ECFDF5',
    },
    gift: {
      emoji: '🎁',
      label: ar ? 'مجاني' : 'Free',
      color: colors.yd,
      bg: colors.yellowBg,
    },
    legacy: {
      emoji: '🎯',
      label: ar ? 'رصيد ترويج' : 'Credit',
      color: colors.muted,
      bg: colors.placeholder,
    },
  }

  const PROMO_STATUS_LABELS: Record<
    string,
    { label: string; color: string; bg: string }
  > = {
    success: {
      label: ar ? 'مكتمل' : 'Completed',
      color: colors.green,
      bg: colors.greenBg,
    },
    pending: {
      label: ar ? 'معلّق' : 'Pending',
      color: colors.yd,
      bg: colors.yellowBg,
    },
    pending_verification: {
      label: ar ? 'قيد المراجعة' : 'Under Review',
      color: isDark ? '#B98AE6' : '#7B2FBE',
      bg: isDark ? 'rgba(123,47,190,0.18)' : '#F5EEFF',
    },
    failed: { label: ar ? 'فشل' : 'Failed', color: colors.red, bg: colors.redBg },
  }

  const chooseBundle = (id: number) => {
    setSelected(id)
    setError('')
    setScreenshot('')
    setPhone('')
    setStep('method')
  }

  const back = () => {
    if (step === 'instapay' || step === 'mobile-wallet') setStep('method')
    else setStep('pick')
    setError('')
    setScreenshot('')
    setPhone('')
  }

  const handleDelete = (productId: number) => {
    Alert.alert(
      ar ? 'حذف الإعلان' : 'Delete Listing',
      ar ? 'هل تريد حذف هذا الإعلان؟' : 'Delete this listing?',
      [
        { text: ar ? 'إلغاء' : 'Cancel', style: 'cancel' },
        {
          text: ar ? 'حذف' : 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await authDelete(`/products/${productId}`)
              load().catch(() => {})
            } catch {
              Alert.alert(t.error, t.errorRetryHint)
            }
          },
        },
      ],
    )
  }

  const payInstapay = async () => {
    if (!bundle) return
    if (!screenshot) {
      setError(t.screenshotRequired)
      return
    }
    if (!phone || phone.trim().length < 6) {
      setError(t.phoneRequired)
      return
    }
    setLoading(true)
    setError('')
    try {
      await authPost('/payments/promotions/instapay', {
        bundleId: bundle.id,
        screenshotKey: screenshot,
        buyerPhone: phone.trim(),
        ...(resumeProductId && { productId: Number(resumeProductId) }),
      })
      setStep('instapay-done')
    } catch (e: unknown) {
      setError(authErrorMessage(e, t))
    } finally {
      setLoading(false)
    }
  }

  const payMobileWallet = async () => {
    if (!bundle) return
    if (!screenshot) {
      setError(t.screenshotRequired)
      return
    }
    if (!phone || phone.trim().length < 6) {
      setError(t.phoneRequired)
      return
    }
    setLoading(true)
    setError('')
    try {
      await authPost('/payments/promotions/mobile-wallet', {
        bundleId: bundle.id,
        screenshotKey: screenshot,
        buyerPhone: phone.trim(),
        ...(resumeProductId && { productId: Number(resumeProductId) }),
      })
      setStep('mobile-wallet-done')
    } catch (e: unknown) {
      setError(authErrorMessage(e, t))
    } finally {
      setLoading(false)
    }
  }

  const payWallet = async () => {
    if (!bundle) return
    setLoading(true)
    setError('')
    try {
      const res = await authPost<{ status?: string; newBalance?: number }>(
        '/payments/promotions/wallet',
        {
          bundleId: bundle.id,
          ...(resumeProductId && { productId: Number(resumeProductId) }),
        },
      )
      if (res?.status && res.status !== 'success') {
        setError(t.paymentFailed)
        return
      }
      if (typeof res?.newBalance === 'number') setWallet(res.newBalance)
      await refreshAccessToken()
      const profile = await authFetch<UserProfile>('/user/profile')
      if (profile && user) {
        await updateStoredUser({
          ...user,
          type: profile.type,
          phone: profile.phone,
        })
      }
      await load()
      setStep('wallet-done')
      if (resumeProductId) {
        router.push('/dashboard/my-ads')
      }
    } catch (e: unknown) {
      setError(authErrorMessage(e, t))
    } finally {
      setLoading(false)
    }
  }

  // App Store §3.1.1: iOS promo bundles must use Apple IAP. Flow mirrors
  // UpgradeModal — init StoreKit → fetch product → requestPurchase →
  // resolve via listener → extract JWS → POST /payments/iap/verify with
  // { bundleId, productId? } metadata → finishTransaction ONLY after
  // backend verify succeeds → refresh session + credits.
  async function handleAppleIapPurchase() {
    if (!bundle) return
    const productCount = bundle.productCount as 1 | 3 | 5
    const sku = promotionSkuForCount(productCount)
    if (!sku) {
      console.warn(`[IAP] no sku mapped for productCount=${productCount}`)
      setError(t.iapProductUnavailable)
      return
    }
    const product = getIapProduct(sku)
    if (!product) {
      console.warn(`[IAP] product not cached for sku=${sku}`)
      setError(t.iapProductUnavailable)
      return
    }
    setError('')
    setStep('apple-iap')
    setLoading(true)
    const subs: {
      updated: EventSubscription | null
      error: EventSubscription | null
    } = { updated: null, error: null }
    let cancelled = false
    try {
      await initIap()
      // See UpgradeModal.tsx: echo the App Store tier price back to the backend
      // so payment history shows what Apple actually charged, not the
      // Bundle.price row (which is net-proceeds after Apple's cut).
      const skProduct = await requireIosProduct(sku, product.type)
      const customerPrice =
        typeof skProduct.price === 'number' ? skProduct.price : undefined
      const customerCurrency = skProduct.currency || 'EGP'
      const purchase = await new Promise<Purchase>((resolve, reject) => {
        subs.updated = addPurchaseUpdatedListener(p => {
          if (p.productId === sku) resolve(p)
        })
        subs.error = addPurchaseErrorListener((e: PurchaseError) => {
          if (e.code === 'user-cancelled' || /cancel/i.test(e.message ?? '')) {
            cancelled = true
            reject(new Error('__CANCELLED__'))
            return
          }
          console.warn('[IAP] purchase error', e)
          if (e.code === 'sku-not-found') {
            reject(new Error(AUTH_ERR.IAP_PRODUCT_UNAVAILABLE))
            return
          }
          reject(new Error(e.message || 'Purchase failed'))
        })
        requestIosPurchase(sku, product.type).catch(reject)
      })
      const jws = await getIosJws(purchase)
      if (!jws) {
        throw new Error(
          ar ? 'تعذر التحقق من العملية' : 'Could not verify transaction',
        )
      }
      await verifyIapPurchase({
        signedTransaction: jws,
        metadata: {
          bundleId: bundle.id,
          ...(resumeProductId && { productId: Number(resumeProductId) }),
          ...(customerPrice !== undefined && { customerPrice }),
          customerCurrency,
        },
      })
      await finishIosPurchase(purchase, product.isConsumable)
      await finalizePaymentSuccess()
      await load()
      setStep('apple-iap-done')
      if (resumeProductId) {
        router.push('/dashboard/my-ads')
      }
    } catch (e: unknown) {
      if (cancelled) {
        setStep('method')
      } else {
        setError(authErrorMessage(e, t))
        setStep('method')
      }
    } finally {
      subs.updated?.remove()
      subs.error?.remove()
      await endIap()
      setLoading(false)
    }
  }

  return (
    <DashboardLayout title={ar ? 'ترويج الإعلانات' : 'Promote Listings'}>
      {pageLoading ? (
        <View style={styles.loader}>
          <ActivityIndicator color={colors.heading} />
        </View>
      ) : pageError ? (
        <ErrorState
          kind="network"
          onRetry={() => {
            setPageLoading(true)
            load()
              .catch(() => {})
              .finally(() => setPageLoading(false))
          }}
        />
      ) : (
        <View style={{ gap: spacing.md }}>
          {/* Summary cards */}
          <View style={styles.summaryRow}>
            <View style={styles.creditsCard}>
              <View style={[styles.creditsHead, rowDir]}>
                <Ionicons name="rocket" size={16} color={colors.y} />
                <View style={[{ flex: 1 }, colDir]}>
                  <Text style={[styles.creditsHeadText, dirStyle]}>
                    {ar ? 'رصيد الترويج' : 'Promo Credits'}
                  </Text>
                </View>
              </View>
              <View style={colDir}>
                <Text style={[styles.creditsBig, dirStyle]}>
                  {fmt(credits?.total ?? 0)}
                </Text>
                <Text style={[styles.creditsSub, dirStyle]}>
                  {ar ? 'إعلان متاح' : 'ads available'}
                </Text>
              </View>
            </View>

            <View style={styles.walletCard}>
              <View style={[styles.creditsHead, rowDir]}>
                <Ionicons name="wallet" size={16} color={colors.green} />
                <View style={[{ flex: 1 }, colDir]}>
                  <Text
                    style={[
                      styles.creditsHeadText,
                      dirStyle,
                      { color: colors.text },
                    ]}
                  >
                    {ar ? 'رصيد المحفظة' : 'Wallet Balance'}
                  </Text>
                </View>
              </View>
              <View style={colDir}>
                <Text style={[styles.walletBig, dirStyle]}>
                  {fmt(wallet ?? 0)}{' '}
                  <Text style={styles.walletCurrency}>{currency}</Text>
                </Text>
              </View>
              <Pressable
                onPress={() => router.push('/dashboard/wallet')}
                hitSlop={4}
                style={colDir}
              >
                <Text style={[styles.walletLink, dirStyle]}>
                  {ar ? 'إدارة المحفظة ←' : 'Manage Wallet →'}
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Step: pick — promotion IAP is enabled on iOS (App Store §3.1.1) */}
          {step === 'pick' && PROMOTION_UI_ENABLED && (
            <View style={styles.card}>
              <View style={colDir}>
                <Text style={[styles.cardTitle, dirStyle]}>
                  {ar ? '⭐ اشترِ باقة ترويج' : '⭐ Buy a Promo Pack'}
                </Text>
                <Text style={[styles.cardSub, dirStyle]}>
                  {ar
                    ? 'اختر باقة لترويج إعلاناتك وزيادة المشاهدات'
                    : 'Pick a bundle to promote your listings and boost views'}
                </Text>
              </View>

              <ErrorBox text={error} />

              {!bundlesLoaded ? (
                <View style={{ paddingVertical: spacing.lg }}>
                  <ActivityIndicator color={colors.heading} />
                </View>
              ) : bundles.length === 0 ? (
                <View style={colDir}>
                  <Text style={[styles.empty, dirStyle]}>
                    {ar ? 'لا توجد باقات متاحة' : 'No bundles available'}
                  </Text>
                </View>
              ) : (
                <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
                  {bundles.map(b => {
                    const bt =
                      b.translations?.find(x => x.locale === locale) ??
                      b.translations?.find(x => x.locale === 'en') ??
                      null
                    const price = Number(b.price ?? 0)
                    const perAd = b.productCount
                      ? Math.round(price / b.productCount)
                      : price
                    // Prefer StoreKit's localized displayPrice on iOS so the
                    // shown price matches what App Store Connect will actually
                    // charge (Apple's 30% commission is priced in there).
                    const iosSku =
                      IS_IOS && (b.productCount === 1 || b.productCount === 3 || b.productCount === 5)
                        ? promotionSkuForCount(b.productCount)
                        : null
                    // Prefer StoreKit displayPrice; fall back to the App Store
                    // Connect tier we grossed up for (349/849/1199 EGP) so
                    // Expo Go / dev builds don't leak the pre-commission
                    // backend price into the UI.
                    const iosDisplay = iosSku
                      ? (iosPriceMap[iosSku] ?? iosFallbackDisplayPrice(iosSku))
                      : undefined
                    return (
                      <Pressable
                        key={b.id}
                        onPress={() => chooseBundle(b.id)}
                        style={({ pressed }) => [
                          styles.bundle,
                          rowDir,
                          pressed && styles.pressed,
                        ]}
                      >
                        <View style={styles.bundleIcon}>
                          <Text style={{ fontSize: 22 }}>🚀</Text>
                        </View>
                        <View style={[{ flex: 1, minWidth: 0 }, colDir]}>
                          <Text
                            style={[styles.bundleName, dirStyle]}
                            numberOfLines={1}
                          >
                            {bt?.name ?? b.name}
                          </Text>
                          <Text
                            style={[styles.bundleMeta, dirStyle]}
                            numberOfLines={1}
                          >
                            {IS_IOS
                              ? ar
                                ? `${fmt(b.productCount)} إعلان · ${fmt(promoDays)} أيام`
                                : `${b.productCount} ads · ${promoDays} days`
                              : ar
                                ? `${fmt(perAd)} ${currency} / إعلان · ${fmt(promoDays)} أيام`
                                : `${fmt(perAd)} ${currency} / ad · ${promoDays} days`}
                          </Text>
                        </View>
                        <View style={styles.bundlePrice}>
                          {iosDisplay ? (
                            <Text style={styles.bundlePriceValue}>
                              {iosDisplay}
                            </Text>
                          ) : (
                            <>
                              <Text style={styles.bundlePriceValue}>
                                {fmt(price)}
                              </Text>
                              <Text style={styles.bundlePriceCurrency}>
                                {currency}
                              </Text>
                            </>
                          )}
                        </View>
                      </Pressable>
                    )
                  })}
                  {convertPick && (
                    <View style={{ marginTop: spacing.md }}>
                      <ConvertToStorePick />
                    </View>
                  )}
                </View>
              )}
            </View>
          )}

          {/* Step: method — iOS shows Apple IAP only (App Store §3.1.1) */}
          {step === 'method' && bundle && PROMOTION_UI_ENABLED && (
            <View style={styles.card}>
              <Pressable
                onPress={back}
                style={[styles.backRow, rowDir]}
                hitSlop={6}
                accessibilityRole="button"
              >
                <Ionicons
                  name={ar ? 'chevron-forward' : 'chevron-back'}
                  size={18}
                  color={colors.heading}
                />
                <Text style={[styles.backText, dirStyle]}>
                  {ar ? 'رجوع' : 'Back'}
                </Text>
              </Pressable>

              <View style={[styles.bundleSummary, rowDir]}>
                <View style={[{ flex: 1, minWidth: 0 }, colDir]}>
                  <Text
                    style={[styles.bundleName, dirStyle]}
                    numberOfLines={1}
                  >
                    {bundleT?.name ?? bundle.name}
                  </Text>
                  <Text
                    style={[styles.bundleMeta, dirStyle]}
                    numberOfLines={1}
                  >
                    {ar
                      ? `${fmt(bundle.productCount)} إعلان · ${fmt(promoDays)} أيام`
                      : `${bundle.productCount} ads · ${promoDays} days`}
                  </Text>
                </View>
                <View style={styles.bundlePrice}>
                  {(() => {
                    const iosSku =
                      IS_IOS && (bundle.productCount === 1 || bundle.productCount === 3 || bundle.productCount === 5)
                        ? promotionSkuForCount(bundle.productCount)
                        : null
                    const iosDisplay = iosSku
                      ? (iosPriceMap[iosSku] ?? iosFallbackDisplayPrice(iosSku))
                      : undefined
                    if (iosDisplay) {
                      return (
                        <Text style={styles.bundlePriceValue}>{iosDisplay}</Text>
                      )
                    }
                    return (
                      <>
                        <Text style={styles.bundlePriceValue}>
                          {fmt(bundle.price)}
                        </Text>
                        <Text style={styles.bundlePriceCurrency}>{currency}</Text>
                      </>
                    )
                  })()}
                </View>
              </View>

              <View style={[{ marginTop: spacing.md }, colDir]}>
                <Text style={[styles.cardTitle, dirStyle]}>
                  {ar ? 'اختر طريقة الدفع' : 'Choose Payment Method'}
                </Text>
              </View>

              <View style={{ gap: spacing.sm, marginTop: spacing.sm }}>
                {IS_IOS ? (
                  // App Store §3.1.1: iOS shows Apple IAP as the sole external
                  // checkout path for promo bundles. InstaPay + mobile wallet are
                  // hidden here — wallet balance stays available below.
                  <MethodCard
                    icon="logo-apple"
                    color={colors.heading}
                    bg={colors.placeholder}
                    title={ar ? 'الدفع عبر Apple' : 'Pay with Apple'}
                    subtitle={
                      ar ? 'App Store · شراء آمن' : 'App Store · Secure purchase'
                    }
                    onPress={handleAppleIapPurchase}
                    disabled={loading}
                  />
                ) : (
                  <>
                    {paySettings.instapayEnabled && (
                      <MethodCard
                        icon="phone-portrait"
                        color={isDark ? '#B98AE6' : '#7B2FBE'}
                        bg={isDark ? 'rgba(123,47,190,0.18)' : '#F5EDFA'}
                        title={ar ? 'انستاباي' : 'InstaPay'}
                        subtitle={
                          ar ? 'تحويل بنكي مع إيصال' : 'Bank transfer with receipt'
                        }
                        onPress={() => {
                          setStep('instapay')
                          setError('')
                        }}
                        disabled={loading}
                      />
                    )}
                    {paySettings.mobileWalletEnabled && (
                      <MethodCard
                        icon="phone-portrait-outline"
                        color={'#10b981'}
                        bg={isDark ? 'rgba(16,185,129,0.16)' : '#ECFDF5'}
                        title={ar ? 'محفظة موبايل' : 'Mobile Wallet'}
                        subtitle={
                          ar
                            ? 'تحويل من محفظة الموبايل مع إيصال'
                            : 'Mobile wallet transfer with receipt'
                        }
                        onPress={() => {
                          setStep('mobile-wallet')
                          setError('')
                        }}
                        disabled={loading}
                      />
                    )}
                  </>
                )}
                <MethodCard
                  icon="wallet"
                  color={colors.green}
                  bg={colors.greenBg}
                  title={ar ? 'المحفظة' : 'Wallet'}
                  subtitle={
                    canWallet
                      ? ar
                        ? `الرصيد: ${fmt(wallet ?? 0)} ${currency}`
                        : `Balance: ${fmt(wallet ?? 0)} ${currency}`
                      : ar
                        ? 'رصيد غير كافٍ'
                        : 'Insufficient balance'
                  }
                  onPress={payWallet}
                  disabled={loading || !canWallet}
                />
              </View>

              {loading ? (
                <View style={styles.inlineLoader}>
                  <ActivityIndicator color={colors.heading} />
                </View>
              ) : null}
              {error ? <ErrorBox text={error} /> : null}
            </View>
          )}

          {/* Step: instapay form — iOS hides paid entry (App Store §3.1.1) */}
          {step === 'instapay' && bundle && PAID_UI_ENABLED && (
            <View style={styles.card}>
              <Pressable
                onPress={back}
                style={[styles.backRow, rowDir]}
                hitSlop={6}
                accessibilityRole="button"
              >
                <Ionicons
                  name={ar ? 'chevron-forward' : 'chevron-back'}
                  size={18}
                  color={colors.heading}
                />
                <Text style={[styles.backText, dirStyle]}>
                  {ar ? 'رجوع' : 'Back'}
                </Text>
              </Pressable>

              <InstapayQrCard amount={bundle.price} />

              <View style={{ marginTop: spacing.md, gap: spacing.sm }}>
                <Input
                  label={ar ? 'رقم هاتفك (للتواصل)' : 'Your phone (for follow-up)'}
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  placeholder={ar ? '01xxxxxxxxx' : '01xxxxxxxxx'}
                />
                <PaymentScreenshotUpload
                  label={ar ? 'لقطة الإيصال' : 'Receipt Screenshot'}
                  value={screenshot}
                  onChange={setScreenshot}
                  aspect="wide"
                  hint={
                    ar ? 'JPG أو PNG، حد أقصى ٥ ميجا' : 'JPG or PNG, max 5 MB'
                  }
                  context="promotion-instapay"
                />
                <Button
                  label={ar ? 'إرسال الإيصال' : 'Send Receipt'}
                  variant="cta"
                  loading={loading}
                  onPress={payInstapay}
                  disabled={loading}
                />
                {error ? <ErrorBox text={error} /> : null}
              </View>
            </View>
          )}

          {/* Step: mobile-wallet form — iOS hides paid entry (App Store §3.1.1) */}
          {step === 'mobile-wallet' && bundle && PAID_UI_ENABLED && (
            <View style={styles.card}>
              <Pressable
                onPress={back}
                style={[styles.backRow, rowDir]}
                hitSlop={6}
                accessibilityRole="button"
              >
                <Ionicons
                  name={ar ? 'chevron-forward' : 'chevron-back'}
                  size={18}
                  color={colors.heading}
                />
                <Text style={[styles.backText, dirStyle]}>
                  {ar ? 'رجوع' : 'Back'}
                </Text>
              </Pressable>

              <MobileWalletCard
                amount={fmt(bundle.price)}
                walletNumber={paySettings.mobileWalletAccount ?? ''}
                walletName={paySettings.mobileWalletName ?? null}
              />

              <View style={{ marginTop: spacing.md, gap: spacing.sm }}>
                <Input
                  label={ar ? 'رقم هاتفك (للتواصل)' : 'Your phone (for follow-up)'}
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  placeholder={ar ? '01xxxxxxxxx' : '01xxxxxxxxx'}
                />
                <PaymentScreenshotUpload
                  label={ar ? 'لقطة الإيصال' : 'Receipt Screenshot'}
                  value={screenshot}
                  onChange={setScreenshot}
                  aspect="wide"
                  hint={
                    ar ? 'JPG أو PNG، حد أقصى ٥ ميجا' : 'JPG or PNG, max 5 MB'
                  }
                  context="promotion-mobile-wallet"
                />
                <Button
                  label={ar ? 'إرسال الإيصال' : 'Send Receipt'}
                  variant="cta"
                  loading={loading}
                  onPress={payMobileWallet}
                  disabled={loading}
                />
                {error ? <ErrorBox text={error} /> : null}
              </View>
            </View>
          )}

          {/* Step: instapay-done */}
          {step === 'instapay-done' && (
            <View style={[styles.card, styles.doneCard]}>
              <View style={styles.doneIconWrap}>
                <Ionicons
                  name="checkmark-circle"
                  size={56}
                  color={colors.green}
                />
              </View>
              <Text style={styles.doneTitle}>
                {ar ? 'تم استلام الطلب!' : 'Request Received!'}
              </Text>
              <Text style={styles.doneBody}>
                {ar
                  ? 'سنراجع الإيصال خلال ٢٤ ساعة ونفعّل الباقة تلقائياً بعد التحقق.'
                  : 'We will review the receipt within 24 hours and activate the bundle automatically after verification.'}
              </Text>
              <Button
                label={ar ? 'العودة للباقات' : 'Back to Bundles'}
                variant="outline"
                onPress={() => {
                  setSelected(null)
                  setStep('pick')
                  setScreenshot('')
                  setPhone('')
                }}
                style={{ marginTop: spacing.md, alignSelf: 'stretch' }}
              />
            </View>
          )}

          {/* Step: mobile-wallet-done */}
          {step === 'mobile-wallet-done' && (
            <View style={[styles.card, styles.doneCard]}>
              <View style={styles.doneIconWrap}>
                <Ionicons
                  name="checkmark-circle"
                  size={56}
                  color={colors.green}
                />
              </View>
              <Text style={styles.doneTitle}>
                {ar ? 'تم استلام الطلب!' : 'Request Received!'}
              </Text>
              <Text style={styles.doneBody}>
                {ar
                  ? 'سنراجع الإيصال خلال ٢٤ ساعة ونفعّل الباقة تلقائياً بعد التحقق.'
                  : 'We will review the receipt within 24 hours and activate the bundle automatically after verification.'}
              </Text>
              <Button
                label={ar ? 'العودة للباقات' : 'Back to Bundles'}
                variant="outline"
                onPress={() => {
                  setSelected(null)
                  setStep('pick')
                  setScreenshot('')
                  setPhone('')
                }}
                style={{ marginTop: spacing.md, alignSelf: 'stretch' }}
              />
            </View>
          )}

          {/* Step: apple-iap — loading while StoreKit sheet is up */}
          {step === 'apple-iap' && (
            <View style={[styles.card, styles.doneCard]}>
              <ActivityIndicator color={colors.heading} />
              <Text style={[styles.doneTitle, { marginTop: spacing.md }]}>
                {ar ? 'جارٍ الاتصال بـ App Store...' : 'Connecting to App Store...'}
              </Text>
              <Text style={styles.doneBody}>
                {ar
                  ? 'أكمل عملية الشراء في نافذة Apple.'
                  : 'Complete the purchase in the Apple sheet.'}
              </Text>
              {error ? <ErrorBox text={error} /> : null}
            </View>
          )}

          {/* Step: apple-iap-done */}
          {step === 'apple-iap-done' && (
            <View style={[styles.card, styles.doneCard]}>
              <View style={styles.doneIconWrap}>
                <Ionicons
                  name="checkmark-circle"
                  size={56}
                  color={colors.green}
                />
              </View>
              <Text style={styles.doneTitle}>
                {ar ? 'تم الدفع بنجاح!' : 'Payment Successful!'}
              </Text>
              <Text style={styles.doneBody}>
                {ar
                  ? 'تم تفعيل الباقة على حسابك.'
                  : 'Your bundle has been activated.'}
              </Text>
              <Button
                label={ar ? 'ابدأ الترويج' : 'Start Promoting'}
                variant="cta"
                onPress={() => router.push('/dashboard/my-ads')}
                style={{ marginTop: spacing.md, alignSelf: 'stretch' }}
              />
              <Button
                label={ar ? 'العودة للباقات' : 'Back to Bundles'}
                variant="ghost"
                onPress={() => {
                  setSelected(null)
                  setStep('pick')
                }}
                style={{ marginTop: spacing.xs, alignSelf: 'stretch' }}
              />
            </View>
          )}

          {/* Step: wallet-done */}
          {step === 'wallet-done' && (
            <View style={[styles.card, styles.doneCard]}>
              <View style={styles.doneIconWrap}>
                <Ionicons
                  name="checkmark-circle"
                  size={56}
                  color={colors.green}
                />
              </View>
              <Text style={styles.doneTitle}>
                {ar ? 'تم الدفع بنجاح!' : 'Payment Successful!'}
              </Text>
              <Text style={styles.doneBody}>
                {ar
                  ? `الرصيد المتبقي: ${fmt(wallet ?? 0)} ${currency}`
                  : `Remaining balance: ${fmt(wallet ?? 0)} ${currency}`}
              </Text>
              <Button
                label={ar ? 'ابدأ الترويج' : 'Start Promoting'}
                variant="cta"
                onPress={() => router.push('/dashboard/my-ads')}
                style={{ marginTop: spacing.md, alignSelf: 'stretch' }}
              />
              <Button
                label={ar ? 'العودة للباقات' : 'Back to Bundles'}
                variant="ghost"
                onPress={() => {
                  setSelected(null)
                  setStep('pick')
                }}
                style={{ marginTop: spacing.xs, alignSelf: 'stretch' }}
              />
            </View>
          )}

          {/* Tabs + panels — only visible on pick step */}
          {step === 'pick' && (
            <View style={styles.card}>
              <View style={[styles.tabRow, rowDir]}>
                <TabButton
                  active={tab === 'ads'}
                  label={
                    ar
                      ? `إعلاناتي المروّجة (${promoted.length})`
                      : `My Promoted Ads (${promoted.length})`
                  }
                  onPress={() => setTab('ads')}
                />
                <TabButton
                  active={tab === 'history'}
                  label={
                    ar
                      ? `سجل المعاملات (${promotionHistory.length})`
                      : `Transactions (${promotionHistory.length})`
                  }
                  onPress={() => setTab('history')}
                />
              </View>

              {tab === 'ads' ? (
                promoted.length === 0 ? (
                  <View style={colDir}>
                    <Text style={[styles.empty, dirStyle]}>
                      {ar
                        ? 'لم تروّج أي إعلان بعد'
                        : "You haven't promoted any listings yet"}
                    </Text>
                  </View>
                ) : (
                  <View style={{ gap: spacing.sm, marginTop: spacing.sm }}>
                    {promoted.map(p => {
                      const endTs = new Date(p.promotedUntil).getTime()
                      const daysLeft = Math.max(
                        0,
                        Math.ceil((endTs - Date.now()) / 86400000),
                      )
                      const active = p.status === 'active'
                      const methodKey = p.method ?? 'legacy'
                      const m = METHOD_LABELS[methodKey] ?? METHOD_LABELS.legacy
                      const thumb = p.image ? imgUrl(p.image) : null
                      return (
                        <View key={p.productId} style={[styles.adRow, rowDir]}>
                          <View style={styles.adThumbWrap}>
                            {thumb ? (
                              <Image
                                source={{ uri: thumb }}
                                style={styles.adThumb}
                              />
                            ) : (
                              <View
                                style={[
                                  styles.adThumb,
                                  styles.adThumbFallback,
                                ]}
                              >
                                <Ionicons
                                  name="image"
                                  size={20}
                                  color={colors.muted}
                                />
                              </View>
                            )}
                          </View>
                          <View style={[{ flex: 1, minWidth: 0 }, colDir]}>
                            <Text
                              style={[styles.adTitle, dirStyle]}
                              numberOfLines={1}
                            >
                              {p.title}
                            </Text>
                            <Text
                              style={[styles.adMeta, dirStyle]}
                              numberOfLines={1}
                            >
                              {fmt(p.price)} {currency}
                            </Text>
                            <View style={[styles.adChipsRow, rowDir]}>
                              <View
                                style={[
                                  styles.chip,
                                  {
                                    backgroundColor: active
                                      ? colors.greenBg
                                      : colors.placeholder,
                                  },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.chipText,
                                    {
                                      color: active
                                        ? colors.green
                                        : colors.muted,
                                    },
                                  ]}
                                >
                                  {active
                                    ? ar
                                      ? `نشط · ${daysLeft} يوم`
                                      : `Active · ${daysLeft}d`
                                    : ar
                                      ? 'منتهي'
                                      : 'Ended'}
                                </Text>
                              </View>
                              <View
                                style={[
                                  styles.chip,
                                  { backgroundColor: m.bg },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.chipText,
                                    { color: m.color },
                                  ]}
                                >
                                  {m.emoji} {m.label}
                                </Text>
                              </View>
                            </View>
                          </View>
                          <View style={[styles.adActions, trailAlign, colDir]}>
                            <Pressable
                              onPress={() =>
                                router.push(`/products/${p.productId}`)
                              }
                              hitSlop={6}
                            >
                              <Text style={styles.adLink}>
                                {ar ? 'عرض ←' : 'View →'}
                              </Text>
                            </Pressable>
                            <Pressable
                              onPress={() => handleDelete(p.productId)}
                              hitSlop={6}
                            >
                              <Text style={styles.adDelete}>
                                {ar ? 'حذف' : 'Delete'}
                              </Text>
                            </Pressable>
                          </View>
                        </View>
                      )
                    })}
                  </View>
                )
              ) : promotionHistory.length === 0 ? (
                <View style={colDir}>
                  <Text style={[styles.empty, dirStyle]}>
                    {ar ? 'لا توجد معاملات بعد' : 'No transactions yet'}
                  </Text>
                </View>
              ) : (
                <View style={{ gap: spacing.sm, marginTop: spacing.sm }}>
                  {promotionHistory.map(row => {
                    const methodKey = row.method ?? 'legacy'
                    const m =
                      METHOD_LABELS[methodKey] ?? METHOD_LABELS.legacy
                    const s = PROMO_STATUS_LABELS[row.status] ?? {
                      label: row.status,
                      color: colors.muted,
                      bg: colors.placeholder,
                    }
                    const isFree =
                      row.gift ||
                      row.method === 'gift' ||
                      Number(row.amount ?? 0) === 0
                    const dateFmt = new Date(row.createdAt).toLocaleDateString(
                      ar ? 'ar-EG' : 'en-EG',
                      { year: 'numeric', month: 'short', day: 'numeric' },
                    )
                    return (
                      <View key={row.id} style={[styles.orderRow, colDir]}>
                        <View style={[styles.orderHeader, rowDir]}>
                          <View style={[{ flex: 1, minWidth: 0 }, colDir]}>
                            <Text style={[styles.creditsValue, dirStyle]}>
                              +{row.credits}{' '}
                              <Text style={styles.creditsUnit}>
                                {ar ? 'إعلان' : 'ads'}
                              </Text>
                            </Text>
                          </View>
                          <View style={[styles.orderTrail, trailAlign, colDir]}>
                            {isFree ? (
                              <Text
                                style={[
                                  styles.orderAmount,
                                  dirStyle,
                                  { color: colors.green },
                                ]}
                              >
                                {ar ? 'مجاناً' : 'Free'}
                              </Text>
                            ) : (
                              <Text style={[styles.orderAmount, dirStyle]}>
                                {fmt(Number(row.amount ?? 0))} {currency}
                              </Text>
                            )}
                          </View>
                        </View>
                        <View style={[styles.adChipsRow, rowDir]}>
                          <View
                            style={[styles.chip, { backgroundColor: m.bg }]}
                          >
                            <Text
                              style={[styles.chipText, { color: m.color }]}
                            >
                              {m.emoji} {m.label}
                            </Text>
                          </View>
                          <View
                            style={[styles.chip, { backgroundColor: s.bg }]}
                          >
                            <Text
                              style={[styles.chipText, { color: s.color }]}
                            >
                              {s.label}
                            </Text>
                          </View>
                        </View>
                        <Text
                          style={[styles.orderMeta, dirStyle]}
                          numberOfLines={1}
                        >
                          {dateFmt}
                        </Text>
                      </View>
                    )
                  })}
                </View>
              )}
            </View>
          )}
        </View>
      )}
    </DashboardLayout>
  )
}

// ─── Sub-components ────────────────────────────────────────────────────────────

function TabButton({
  active,
  label,
  onPress,
}: {
  active: boolean
  label: string
  onPress: () => void
}) {
  const styles = useStyles()
  return (
    <Pressable
      onPress={onPress}
      style={[styles.tabBtn, active && styles.tabBtnActive]}
    >
      <Text style={[styles.tabBtnText, active && styles.tabBtnTextActive]}>
        {label}
      </Text>
    </Pressable>
  )
}

function MethodCard({
  icon,
  color,
  bg,
  title,
  subtitle,
  onPress,
  disabled,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name']
  color: string
  bg: string
  title: string
  subtitle: string
  onPress: () => void
  disabled?: boolean
}) {
  const { colors } = useTheme()
  const styles = useStyles()
  const { ar, rowDir, colDir, dirStyle } = useDir()
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.method,
        rowDir,
        disabled && styles.methodDisabled,
        pressed && !disabled && styles.methodPressed,
      ]}
    >
      <View style={[styles.methodIcon, { backgroundColor: bg }]}>
        <Ionicons name={icon} size={22} color={color} />
      </View>
      <View style={[{ flex: 1, minWidth: 0 }, colDir]}>
        <Text style={[styles.methodTitle, dirStyle]} numberOfLines={1}>
          {title}
        </Text>
        <Text style={[styles.methodSub, dirStyle]} numberOfLines={1}>
          {subtitle}
        </Text>
      </View>
      <Ionicons
        name={ar ? 'chevron-back' : 'chevron-forward'}
        size={18}
        color={colors.muted}
      />
    </Pressable>
  )
}

function InstaRow({
  label,
  value,
  highlight,
}: {
  label: string
  value: string
  highlight?: boolean
}) {
  const { colors } = useTheme()
  const styles = useStyles()
  const { rowDir, dirStyle } = useDir()
  return (
    <View style={[styles.instaRow, rowDir]}>
      <Text style={[styles.instaLabel, dirStyle]}>{label}</Text>
      <Text
        style={[
          styles.instaValue,
          dirStyle,
          highlight && { color: colors.y, fontFamily: fonts.extraBold },
        ]}
      >
        {value}
      </Text>
    </View>
  )
}

function ErrorBox({ text }: { text: string }) {
  const { colors } = useTheme()
  const styles = useStyles()
  const { rowDir, colDir, dirStyle } = useDir()
  if (!text) return null
  return (
    <View style={[styles.errorBox, rowDir]}>
      <Ionicons name="alert-circle" size={16} color={colors.red} />
      <View style={[{ flex: 1 }, colDir]}>
        <Text style={[styles.errorText, dirStyle]}>{text}</Text>
      </View>
    </View>
  )
}

const makeStyles = (colors: ThemeColors, dark?: boolean) =>
  StyleSheet.create({
  loader: {
    paddingVertical: spacing.xxl,
    alignItems: 'center',
  },
  inlineLoader: {
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },

  // Summary
  summaryRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  creditsCard: {
    flex: 1,
    backgroundColor: dark ? colors.hero : colors.dk,
    borderRadius: radius.lg,
    padding: spacing.md,
    ...(dark ? { borderWidth: 1, borderColor: colors.border } : shadow.md),
  },
  walletCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...(dark ? null : shadow.ss),
  },
  creditsHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: spacing.xs,
  },
  creditsHeadText: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
    color: colors.y,
    letterSpacing: 0.3,
  },
  creditsBig: {
    fontFamily: fonts.extraBold,
    fontSize: 32,
    color: colors.y,
    lineHeight: 36,
  },
  creditsSub: {
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.white,
    opacity: 0.75,
    marginTop: 2,
  },
  walletBig: {
    fontFamily: fonts.extraBold,
    fontSize: 22,
    color: colors.green,
    lineHeight: 26,
  },
  walletCurrency: {
    fontFamily: fonts.semiBold,
    fontSize: 13,
    color: colors.muted,
  },
  walletLink: {
    marginTop: 6,
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.heading,
  },

  // Card
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...(dark ? null : shadow.sm),
  },
  cardTitle: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.heading,
  },
  cardSub: {
    marginTop: 4,
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
    lineHeight: 18,
  },
  empty: {
    marginTop: spacing.md,
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.muted,
    textAlign: 'center',
    paddingVertical: spacing.md,
  },

  // Tabs
  tabRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    padding: 4,
    backgroundColor: colors.placeholder,
    borderRadius: radius.md,
    marginBottom: spacing.sm,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBtnActive: {
    backgroundColor: colors.card,
    ...(dark ? null : shadow.ss),
  },
  tabBtnText: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.muted,
  },
  tabBtnTextActive: {
    color: colors.heading,
  },

  // Bundle picker
  bundle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    ...(dark ? null : shadow.ss),
  },
  bundleIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.yellowBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bundleName: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.heading,
  },
  bundleMeta: {
    marginTop: 4,
    fontFamily: fonts.semiBold,
    fontSize: 11,
    color: colors.muted,
  },
  bundlePrice: {
    alignItems: 'center',
    minWidth: 60,
  },
  bundlePriceValue: {
    fontFamily: fonts.extraBold,
    fontSize: 18,
    color: colors.price,
    textAlign: 'center',
  },
  bundlePriceCurrency: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
    color: colors.muted,
    textAlign: 'center',
  },

  // Method step
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: spacing.sm,
  },
  backText: {
    fontFamily: fonts.semiBold,
    fontSize: 13,
    color: colors.heading,
  },
  bundleSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.placeholder,
    borderRadius: radius.md,
  },
  method: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    ...(dark ? null : shadow.ss),
  },
  methodDisabled: {
    opacity: 0.5,
    shadowOpacity: 0,
    elevation: 0,
  },
  methodPressed: {
    opacity: 0.95,
    transform: [{ scale: 0.99 }],
    backgroundColor: colors.pressed,
  },
  methodIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  methodTitle: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.heading,
  },
  methodSub: {
    marginTop: 2,
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
  },

  // InstaPay
  instapayPanel: {
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: '#7B2FBE',
    gap: spacing.sm,
    ...(dark ? null : shadow.sm),
  },
  instapayHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.2)',
  },
  instapayHeadText: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.white,
  },
  instaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  instaLabel: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: 'rgba(255,255,255,0.85)',
  },
  instaValue: {
    fontFamily: fonts.bold,
    fontSize: 13,
    color: colors.white,
  },
  instructionsBox: {
    marginTop: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.yellowBg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.y,
  },
  instructionsTitle: {
    fontFamily: fonts.bold,
    fontSize: 13,
    color: colors.heading,
    marginBottom: 6,
  },
  instructionsBody: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.heading,
    lineHeight: 20,
  },

  // Done panels
  doneCard: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  doneIconWrap: {
    width: 72,
    height: 72,
    borderRadius: radius.full,
    backgroundColor: colors.greenBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  doneTitle: {
    fontFamily: fonts.extraBold,
    fontSize: 18,
    color: colors.heading,
    textAlign: 'center',
  },
  doneBody: {
    marginTop: 6,
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.muted,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: spacing.md,
  },

  // Promoted ads list
  adRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  adThumbWrap: {
    width: 56,
    height: 56,
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: colors.placeholder,
  },
  adThumb: {
    width: '100%',
    height: '100%',
  },
  adThumbFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  adTitle: {
    fontFamily: fonts.semiBold,
    fontSize: 13,
    color: colors.heading,
  },
  adMeta: {
    marginTop: 2,
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.muted,
  },
  adChipsRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 6,
    flexWrap: 'wrap',
  },
  adActions: {
    gap: 6,
  },
  adLink: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.heading,
  },
  adDelete: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.red,
  },

  // History rows
  orderRow: {
    gap: 8,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  orderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  orderTrail: {
    gap: 4,
  },
  creditsValue: {
    fontFamily: fonts.black,
    fontSize: 16,
    color: colors.heading,
  },
  creditsUnit: {
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.muted,
  },
  orderMeta: {
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.muted,
  },
  orderAmount: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.price,
  },
  chip: {
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: radius.full,
  },
  chipText: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
  },

  // Error
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.sm,
    padding: spacing.sm,
    backgroundColor: colors.redBg,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.red,
  },
  errorText: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.red,
  },
})

const themedStyles = {
  light: makeStyles(lightColors),
  dark: makeStyles(darkColors, true),
}

function useStyles() {
  return themedStyles[useTheme().mode]
}
