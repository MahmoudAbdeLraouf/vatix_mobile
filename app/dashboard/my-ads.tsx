import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { DashboardLayout } from '@/components/DashboardLayout'
import { useLocale } from '@/contexts/locale'
import { useAuth } from '@/contexts/auth'
import {
  getPromotionBundles,
  getSiteSettings,
  imgUrl,
  type Bundle,
  type Product,
  type SiteSettings,
} from '@/lib/api'
import { authDelete, authErrorMessage, authFetch, authPatch, authPost } from '@/lib/auth'
import { IS_IOS, PAID_UI_ENABLED, PROMOTION_UI_ENABLED } from '@/lib/platform'
import { darkColors, fonts, lightColors, radius, shadow, spacing, type ThemeColors } from '@/constants/theme'
import { useTheme } from '@/contexts/theme'
import { SkeletonGrid } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { PaymentScreenshotUpload } from '@/components/ui/PaymentScreenshotUpload'
import { InstapayQrCard } from '@/components/InstapayQrCard'
import { MobileWalletCard } from '@/components/MobileWalletCard'
import { SaleVerifyStep, type SaleVerifyProduct } from '@/components/SaleVerifyStep'
import { fillTemplate, type MarkSoldResponse } from '@/lib/salesRecord'
import { getMyGifts, type PromoGiftOffer, type PromotionGiftItem } from '@/lib/promoGift'
import { PromoGiftCard } from '@/components/PromoGiftCard'
import { PromoGiftPicker } from '@/components/PromoGiftPicker'
import { CapReachedChoice } from '@/components/CapReachedChoice'
import { BulkImportSheet } from '@/components/import/BulkImportSheet'
import { StoreUpsellBanner } from '@/components/StoreUpsellBanner'
import { ConvertOrDivider, ConvertToStorePick, goConvertToStore, useConvertPickEligible } from '@/components/ConvertToStorePick'

export default function MyAdsScreen() {
  const { colors } = useTheme()
  const styles = useStyles()
  const { t, locale } = useLocale()
  const { user } = useAuth()
  const convertPick = useConvertPickEligible()
  const params = useLocalSearchParams<{ tab?: string; giftId?: string }>()
  const ar = locale === 'ar'
  const isStore = user?.isStore ?? false
  // Stores have no product cap; only clients are limited.

  const dirStyle = {
    textAlign: 'auto' as const,
    writingDirection: ar ? ('rtl' as const) : ('ltr' as const),
  }
  const dirContainer = ar ? { direction: 'rtl' as const } : null

  const [products, setProducts] = useState<Product[] | null>(null)
  const [error, setError] = useState<Error | null>(null)
  const [boostingId, setBoostingId] = useState<number | null>(null)
  const [noCreditsProduct, setNoCreditsProduct] = useState<Product | null>(null)
  const [bundles, setBundles] = useState<Bundle[]>([])
  const [settings, setSettings] = useState<SiteSettings | null>(null)
  const [activeTab, setActiveTab] = useState<'active' | 'sold'>(
    params.tab === 'sold' ? 'sold' : 'active',
  )
  // my-ads may already be mounted when the dashboard nudge pushes ?tab=sold.
  useEffect(() => {
    if (params.tab === 'sold') setActiveTab('sold')
  }, [params.tab])
  // Step 2 of mark-sold (buyer confirmation) lives inside the sold Modal.
  const [soldSuccess, setSoldSuccess] = useState<{ product: SaleVerifyProduct; total: number } | null>(null)
  // Standalone confirm modal opened from a row's "confirm with buyer" button.
  const [verifyFor, setVerifyFor] = useState<Product | null>(null)
  const [extraSlots, setExtraSlots] = useState(0)
  // Promotion gifts. null = not loaded / fetch failed -> card is hidden and the
  // rest of My Ads keeps working.
  const [gifts, setGifts] = useState<PromotionGiftItem[] | null>(null)
  const [giftOffer, setGiftOffer] = useState<PromoGiftOffer | null>(null)
  const [pickerGift, setPickerGift] = useState<PromotionGiftItem | null>(null)
  // giftId from the add-product success modal, consumed once gifts have loaded.
  const pendingGiftIdRef = useRef<number | null>(null)
  const giftsLoadedRef = useRef(false)

  // Inline bundle-buy payment modal state (mirrors website's instapayFor popover)
  const [payFor, setPayFor] = useState<{ product: Product; bundle: Bundle } | null>(null)
  const [payMethod, setPayMethod] = useState<'instapay' | 'mobile_wallet'>('instapay')
  const [screenshot, setScreenshot] = useState('')
  const [phone, setPhone] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [paySuccess, setPaySuccess] = useState(false)

  // Mark-as-sold 3-option modal state
  const [soldFor, setSoldFor] = useState<Product | null>(null)
  const [soldDialogMode, setSoldDialogMode] = useState<'sell' | 'delete'>('sell')
  const [markingSold, setMarkingSold] = useState(false)
  const [capOpen, setCapOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)

  useEffect(() => {
    getSiteSettings().then(setSettings).catch(() => {})
    getPromotionBundles().then(setBundles).catch(() => {})
  }, [])

  const limit = (settings?.maxProductsPerClient ?? 10) + extraSlots
  const fmt = (n: number | string) =>
    Number(n ?? 0).toLocaleString(ar ? 'ar-EG' : 'en-EG')

  const load = useCallback(async () => {
    setError(null)
    try {
      const data = await authFetch<Product[]>('/products/mine')
      setProducts(data ?? [])
    } catch (e) {
      setError(e as Error)
      setProducts([])
    }
    try {
      const profile = await authFetch<{ extraProductSlots?: number }>('/user/profile')
      setExtraSlots(Number(profile?.extraProductSlots ?? 0))
    } catch {
      // non-critical
    }
    if (PROMOTION_UI_ENABLED) {
      try {
        const data = await getMyGifts()
        setGifts(data?.gifts ?? [])
        setGiftOffer(data?.offer ?? null)
        giftsLoadedRef.current = true
        const pending = pendingGiftIdRef.current
        if (pending !== null) {
          // Open only if the gift is really there; otherwise open nothing.
          pendingGiftIdRef.current = null
          const match = (data?.gifts ?? []).find((g) => g.id === pending)
          if (match) setPickerGift(match)
        }
      } catch {
        // Gifts are optional: hide the card, keep the product list working.
        setGifts(null)
        setGiftOffer(null)
        pendingGiftIdRef.current = null
      }
    }
  }, [])

  // ?giftId=N (from the add-product success modal) auto-opens the picker.
  useEffect(() => {
    if (!PROMOTION_UI_ENABLED || !params.giftId) return
    const id = Number(params.giftId)
    // Clear the param right away, while this screen is focused (not after an await).
    router.setParams({ giftId: undefined })
    if (!Number.isFinite(id)) return
    pendingGiftIdRef.current = id
    // Already focused and loaded once: refetch so a brand-new gift is visible.
    if (giftsLoadedRef.current) load()
  }, [params.giftId, load])

  useFocusEffect(
    useCallback(() => {
      load()
    }, [load]),
  )

  const stats = useMemo(() => {
    const list = products ?? []
    const now = Date.now()
    return {
      total: list.length,
      active: list.filter((p) => p.isActive).length,
      promoted: list.filter(
        (p) => p.promotedUntil && new Date(p.promotedUntil).getTime() > now,
      ).length,
    }
  }, [products])

  const salesOn = !!settings?.salesRecordEnabled && isStore
  const visibleProducts = useMemo(() => {
    const list = products ?? []
    if (!salesOn) return list
    return list.filter((p) => (activeTab === 'sold' ? !!p.soldAt : !p.soldAt))
  }, [products, salesOn, activeTab])

  const usedForLimit = stats.active
  const usagePct = isStore
    ? 0
    : Math.min(100, Math.round((usedForLimit / limit) * 100))
  const isAtLimit = !isStore && usedForLimit >= limit
  const goConvert = () =>
    router.push({ pathname: '/dashboard/subscription', params: { upgrade: 'store' } } as never)

  function confirmDelete(id: number) {
    Alert.alert(
      ar ? 'حذف الإعلان' : 'Delete listing',
      ar ? 'هل تريد حذف هذا الإعلان؟' : 'Delete this listing?',
      [
        { text: ar ? 'إلغاء' : 'Cancel', style: 'cancel' },
        {
          text: ar ? 'حذف' : 'Delete',
          style: 'destructive',
          onPress: async () => {
            const ok = await authDelete(`/products/${id}`)
            if (!ok) {
              Alert.alert(t.error, t.errorRetryHint)
              return
            }
            load()
          },
        },
      ],
    )
  }

  async function handleBoost(p: Product) {
    setBoostingId(p.id)
    try {
      await authPost(`/payments/promo-credits/apply/${p.id}`, {})
      load()
    } catch {
      // iOS: route to Apple-IAP-wired promote screen (no InstaPay modal on iOS).
      if (IS_IOS) {
        goPromote(p.id)
      } else {
        setNoCreditsProduct(p)
      }
    } finally {
      setBoostingId(null)
    }
  }

  function goPromote(productId: number, bundleId?: number) {
    setNoCreditsProduct(null)
    router.push({
      pathname: '/dashboard/promote',
      params: bundleId
        ? { resumeProductId: String(productId), bundleId: String(bundleId) }
        : { resumeProductId: String(productId) },
    })
  }

  function openPaymentModal(product: Product, bundle: Bundle) {
    setNoCreditsProduct(null)
    const defaultMethod: 'instapay' | 'mobile_wallet' = settings?.instapayEnabled
      ? 'instapay'
      : settings?.mobileWalletEnabled
        ? 'mobile_wallet'
        : 'instapay'
    setPayMethod(defaultMethod)
    setPayFor({ product, bundle })
    setScreenshot('')
    setPhone('')
    setSubmitError(null)
    setPaySuccess(false)
  }

  function closePaymentModal() {
    setPayFor(null)
    setScreenshot('')
    setPhone('')
    setSubmitError(null)
    setPaySuccess(false)
  }

  async function submitBundlePayment() {
    if (!payFor) return
    if (!screenshot) {
      setSubmitError(ar ? 'الرجاء رفع لقطة الإيصال' : 'Please upload the receipt screenshot')
      return
    }
    if (!phone || phone.trim().length < 6) {
      setSubmitError(ar ? 'الرجاء إدخال رقم الهاتف' : 'Please enter your phone')
      return
    }
    setSubmitting(true)
    setSubmitError(null)
    try {
      const endpoint =
        payMethod === 'mobile_wallet'
          ? '/payments/promotions/mobile-wallet'
          : '/payments/promotions/instapay'
      await authPost(endpoint, {
        bundleId: payFor.bundle.id,
        screenshotKey: screenshot,
        buyerPhone: phone.trim(),
        productId: payFor.product.id,
      })
      setPaySuccess(true)
      load()
    } catch (e) {
      setSubmitError(authErrorMessage(e, t))
    } finally {
      setSubmitting(false)
    }
  }

  async function submitMarkSold(channel: 'vatix' | 'offline') {
    if (!soldFor || markingSold) return
    setMarkingSold(true)
    try {
      const res = await authPatch<MarkSoldResponse>(`/products/${soldFor.id}/mark-sold`, {
        sold: true,
        channel,
      })
      if (salesOn && res?.salesRecord && res.soldAt && res.soldChannel === 'vatix') {
        // Keep the modal open and move to step 2 (buyer confirmation).
        setSoldSuccess({
          product: { id: soldFor.id, title: soldFor.title, images: soldFor.images },
          total: res.salesRecord.total,
        })
        load()
      } else {
        setSoldFor(null)
        load()
      }
    } catch (e) {
      Alert.alert(ar ? 'خطأ' : 'Error', authErrorMessage(e, t))
    } finally {
      setMarkingSold(false)
    }
  }

  function dismissSold() {
    if (markingSold) return
    if (soldSuccess) closeSoldDialog()
    else setSoldFor(null)
  }

  function closeSoldDialog() {
    setSoldFor(null)
    setSoldSuccess(null)
    load()
  }

  async function handleRepost(product: Product) {
    try {
      await authPatch(`/products/${product.id}/mark-sold`, { sold: false })
      load()
    } catch (e) {
      Alert.alert(ar ? 'خطأ' : 'Error', authErrorMessage(e, t))
    }
  }

  const hasData = products !== null && !error
  const showList = hasData && products!.length > 0

  return (
    <DashboardLayout title={t.myAds}>
      {/* Summary card: usage + quick stats + post CTA */}
      {hasData && (
        <View style={[styles.summary, dirContainer]}>
          <View style={styles.summaryAccent} />
          <View style={[styles.summaryTop, dirContainer]}>
            <View style={styles.summaryTextWrap}>
              <Text style={[styles.summaryTitle, dirStyle]} numberOfLines={1}>
                {ar ? 'إعلاناتي' : 'My Listings'}
              </Text>
              <Text style={[styles.summarySub, dirStyle]} numberOfLines={1}>
                {isStore
                  ? ar
                    ? 'غير محدود ∞'
                    : 'Unlimited ∞'
                  : ar
                    ? `${fmt(usedForLimit)} من ${fmt(limit)}`
                    : `${fmt(usedForLimit)} of ${fmt(limit)}`}
              </Text>
              {!isStore && extraSlots > 0 && (
                <View style={styles.extraChip}>
                  <Ionicons name="ticket" size={12} color={colors.heading} />
                  <Text style={styles.extraChipText}>
                    {ar ? `+${fmt(extraSlots)} إضافي` : `+${fmt(extraSlots)} extra`}
                  </Text>
                </View>
              )}
            </View>
            <View style={styles.ctaGroup}>
              <Pressable
                onPress={() => setImportOpen(true)}
                style={({ pressed }) => [styles.importChip, pressed && { opacity: 0.85 }]}
                accessibilityRole="button"
                accessibilityLabel={t.importProducts.bulkImportCta}
              >
                <Ionicons name="cloud-download-outline" size={14} color={colors.heading} />
                <Text style={styles.importChipText}>{t.importProducts.bulkImportCta}</Text>
              </Pressable>
              {/* At the cap the post CTA opens the convert / buy-slots choice (§4). */}
              <Pressable
                onPress={() => {
                  if (isAtLimit) {
                    setCapOpen(true)
                    return
                  }
                  router.push('/products/add')
                }}
                style={({ pressed }) => [
                  styles.postCta,
                  isAtLimit && styles.postCtaDisabled,
                  pressed && { opacity: 0.85 },
                ]}
                accessibilityRole="button"
              >
                <Ionicons
                  name={isAtLimit ? 'lock-closed' : 'add'}
                  size={16}
                  color={isAtLimit ? colors.muted : colors.dk}
                />
                <Text style={[styles.postCtaText, isAtLimit && { color: colors.muted }]}>
                  {ar ? 'إضافة إعلان' : 'Post Ad'}
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Progress bar */}
          {!isStore && (
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${usagePct}%` },
                  isAtLimit && { backgroundColor: colors.red },
                ]}
              />
            </View>
          )}

          {/* Stat chips */}
          <View style={[styles.statsRow, dirContainer]}>
            <StatChip
              icon="checkmark-circle"
              tint={colors.green}
              tintLight={colors.greenBg}
              label={ar ? 'نشط' : 'Active'}
              value={stats.active}
            />
            <StatChip
              icon="rocket"
              tint={colors.yd}
              tintLight={colors.yellowBg}
              label={ar ? 'مروّج' : 'Promoted'}
              value={stats.promoted}
            />
            <StatChip
              icon="layers"
              tint={colors.heading}
              tintLight={colors.placeholder}
              label={ar ? 'الإجمالي' : 'Total'}
              value={stats.total}
            />
          </View>
        </View>
      )}

      {/* Client → store banner with the real listings meter (§5). */}
      {hasData && !isStore && (
        <StoreUpsellBanner
          used={usedForLimit}
          cap={limit}
          onConvert={goConvert}
          dismissKey="my_ads"
          style={{ marginBottom: spacing.md }}
        />
      )}

      {hasData && salesOn && products!.length > 0 && (
        <View style={[styles.tabsRow, dirContainer]}>
          {(['active', 'sold'] as const).map((k) => {
            const on = activeTab === k
            return (
              <Pressable
                key={k}
                onPress={() => setActiveTab(k)}
                style={[styles.tabBtn, on && styles.tabBtnOn]}
              >
                <Text style={[styles.tabText, on && styles.tabTextOn]}>
                  {k === 'active' ? t.salesRecord.tabActive : t.salesRecord.tabSold}
                </Text>
              </Pressable>
            )
          })}
        </View>
      )}

      {PROMOTION_UI_ENABLED && gifts !== null && (
        <PromoGiftCard offer={giftOffer} gifts={gifts} onPick={setPickerGift} />
      )}

      {products === null && !error ? (
        <SkeletonGrid count={4} />
      ) : error ? (
        <ErrorState kind="network" onRetry={load} />
      ) : products && products.length === 0 ? (
        <View>
          <EmptyState
            title={ar ? 'لم تضف إعلانات بعد.' : 'No ads posted yet.'}
            actionLabel={ar ? 'أضف إعلانك الأول' : 'Post your first ad'}
            onAction={() => router.push('/products/add')}
          />
          <Pressable
            onPress={() => setImportOpen(true)}
            style={({ pressed }) => [styles.importChip, styles.importChipCentered, pressed && { opacity: 0.85 }]}
            accessibilityRole="button"
          >
            <Ionicons name="cloud-download-outline" size={14} color={colors.heading} />
            <Text style={styles.importChipText}>{t.importProducts.bulkImportCta}</Text>
          </Pressable>
        </View>
      ) : visibleProducts.length === 0 ? (
        <EmptyState
          title={
            activeTab === 'sold'
              ? t.salesRecord.soldTabEmpty
              : ar
                ? 'لا توجد إعلانات نشطة حالياً.'
                : 'No active ads right now.'
          }
        />
      ) : (
        showList && (
          <View style={styles.list}>
            {visibleProducts.map((p) => (
              <ProductRow
                key={p.id}
                product={p}
                salesOn={salesOn}
                onConfirmBuyer={() => setVerifyFor(p)}
                ar={ar}
                dirStyle={dirStyle}
                dirContainer={dirContainer}
                boosting={boostingId === p.id}
                onBoost={() => handleBoost(p)}
                onView={() => router.push(`/products/${p.id}`)}
                onEdit={() => router.push(`/products/edit/${p.id}`)}
                onDelete={() => {
                  if (p.soldAt) {
                    confirmDelete(p.id)
                  } else {
                    setSoldDialogMode('delete')
                    setSoldFor(p)
                  }
                }}
                onMarkSold={() => {
                  setSoldDialogMode('sell')
                  setSoldFor(p)
                }}
                onRepost={() => handleRepost(p)}
              />
            ))}
          </View>
        )
      )}

      {/* No-credits modal — iOS hides paid entry (App Store §3.1.1) */}
      {PAID_UI_ENABLED && (
      <Modal
        visible={!!noCreditsProduct}
        transparent
        animationType="fade"
        onRequestClose={() => setNoCreditsProduct(null)}
      >
        <Pressable style={styles.backdrop} onPress={() => setNoCreditsProduct(null)}>
          <Pressable style={[styles.popover, dirContainer]} onPress={(e) => e.stopPropagation()}>
            {/* Popover header */}
            <View style={[styles.popHeader, dirContainer]}>
              <View style={styles.popIconWrap}>
                <Ionicons name="rocket" size={20} color={colors.dk} />
              </View>
              <View style={styles.popHeaderText}>
                <Text style={[styles.popTitle, dirStyle]} numberOfLines={1}>
                  {ar ? 'لا يوجد رصيد ترويج' : 'No Promo Credits'}
                </Text>
                <Text style={[styles.popSub, dirStyle]} numberOfLines={2}>
                  {ar
                    ? `اختر باقة لتظهر في الأعلى لمدة ${settings?.productPromotionDays ?? 7} أيام.`
                    : `Pick a pack to appear at the top for ${settings?.productPromotionDays ?? 7} days.`}
                </Text>
              </View>
              <Pressable
                onPress={() => setNoCreditsProduct(null)}
                hitSlop={12}
                style={styles.popClose}
              >
                <Ionicons name="close" size={18} color={colors.muted} />
              </Pressable>
            </View>

            <View style={styles.packList}>
              {bundles.length === 0 ? (
                <Text style={[styles.packEmpty, dirStyle]}>
                  {ar ? 'لا توجد باقات متاحة' : 'No bundles available'}
                </Text>
              ) : (
                bundles.map((b) => {
                  const tName =
                    b.translations.find((tr) => tr.locale === locale)?.name ?? b.name
                  return (
                    <Pressable
                      key={b.id}
                      onPress={() => {
                        if (!noCreditsProduct) return
                        openPaymentModal(noCreditsProduct, b)
                      }}
                      style={({ pressed }) => [
                        styles.packRow,
                        dirContainer,
                        pressed && styles.packRowPressed,
                      ]}
                    >
                      <View style={[styles.packLeft, dirContainer]}>
                        <View style={styles.packIconWrap}>
                          <Ionicons name="rocket-outline" size={14} color={colors.heading} />
                        </View>
                        <Text style={[styles.packLabel, dirStyle]}>
                          {tName} ({b.productCount})
                        </Text>
                      </View>
                      <Text style={styles.packPrice}>
                        {b.price} {ar ? 'ج.م' : 'EGP'}
                      </Text>
                    </Pressable>
                  )
                })
              )}
            </View>

            {convertPick && (
              <>
                <ConvertOrDivider />
                <ConvertToStorePick
                  variant="row"
                  onPress={() => {
                    setNoCreditsProduct(null)
                    goConvertToStore()
                  }}
                />
              </>
            )}

            <Pressable
              onPress={() => noCreditsProduct && goPromote(noCreditsProduct.id)}
              style={({ pressed }) => [styles.popFooter, dirContainer, pressed && { opacity: 0.7 }]}
            >
              <Text style={styles.popFooterText}>
                {ar ? 'عرض جميع خيارات الترويج' : 'View all promotion options'}
              </Text>
              <Ionicons
                name={ar ? 'arrow-back' : 'arrow-forward'}
                size={14}
                color={colors.yd}
              />
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
      )}

      {/* Inline bundle-buy payment modal — iOS hides paid entry (App Store §3.1.1) */}
      {PAID_UI_ENABLED && (
      <Modal
        visible={!!payFor}
        transparent
        animationType="fade"
        onRequestClose={closePaymentModal}
      >
        <Pressable style={styles.backdrop} onPress={closePaymentModal}>
          <Pressable
            style={[styles.paySheet, dirContainer]}
            onPress={(e) => e.stopPropagation()}
          >
            <ScrollView
              contentContainerStyle={styles.paySheetContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {paySuccess ? (
                <View style={styles.successWrap}>
                  <View style={styles.successIcon}>
                    <Ionicons name="checkmark" size={36} color={colors.white} />
                  </View>
                  <Text style={[styles.successTitle, dirStyle]}>
                    {ar ? 'تم إرسال الدفعة' : 'Payment submitted'}
                  </Text>
                  <Text style={[styles.successMsg, dirStyle]}>
                    {ar
                      ? 'سنراجع الإيصال ونفعّل الترويج لإعلانك قريباً.'
                      : 'We will review the receipt and activate promotion on your listing shortly.'}
                  </Text>
                  <Button
                    label={ar ? 'حسناً' : 'OK'}
                    variant="cta"
                    onPress={closePaymentModal}
                    style={styles.successBtn}
                  />
                </View>
              ) : (
                <>
                  <View style={[styles.payHeader, dirContainer]}>
                    <View style={styles.popIconWrap}>
                      <Ionicons name="rocket" size={20} color={colors.dk} />
                    </View>
                    <View style={styles.popHeaderText}>
                      <Text style={[styles.popTitle, dirStyle]} numberOfLines={1}>
                        {payFor
                          ? payFor.bundle.translations.find((tr) => tr.locale === locale)?.name ??
                            payFor.bundle.name
                          : ''}
                      </Text>
                      <Text style={[styles.popSub, dirStyle]} numberOfLines={2}>
                        {payFor
                          ? ar
                            ? `${payFor.bundle.productCount} إعلان · ${fmt(payFor.bundle.price)} ج.م`
                            : `${payFor.bundle.productCount} ads · ${fmt(payFor.bundle.price)} EGP`
                          : ''}
                      </Text>
                    </View>
                    <Pressable
                      onPress={closePaymentModal}
                      hitSlop={12}
                      style={styles.popClose}
                    >
                      <Ionicons name="close" size={18} color={colors.muted} />
                    </Pressable>
                  </View>

                  {settings?.instapayEnabled && settings?.mobileWalletEnabled && (
                    <View style={styles.methodToggle}>
                      <Pressable
                        onPress={() => setPayMethod('instapay')}
                        style={[
                          styles.methodChip,
                          payMethod === 'instapay' && styles.methodChipInstapay,
                        ]}
                      >
                        <Ionicons
                          name="qr-code-outline"
                          size={14}
                          color={payMethod === 'instapay' ? colors.white : colors.muted}
                        />
                        <Text
                          style={[
                            styles.methodChipText,
                            payMethod === 'instapay' && styles.methodChipTextActive,
                          ]}
                        >
                          {ar ? 'إنستاباي' : 'InstaPay'}
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => setPayMethod('mobile_wallet')}
                        style={[
                          styles.methodChip,
                          payMethod === 'mobile_wallet' && styles.methodChipWallet,
                        ]}
                      >
                        <Ionicons
                          name="phone-portrait-outline"
                          size={14}
                          color={payMethod === 'mobile_wallet' ? colors.white : colors.muted}
                        />
                        <Text
                          style={[
                            styles.methodChipText,
                            payMethod === 'mobile_wallet' && styles.methodChipTextActive,
                          ]}
                        >
                          {ar ? 'محفظة موبايل' : 'Mobile Wallet'}
                        </Text>
                      </Pressable>
                    </View>
                  )}

                  {payMethod === 'instapay' ? (
                    <InstapayQrCard amount={payFor ? payFor.bundle.price : 0} />
                  ) : (
                    <MobileWalletCard
                      amount={payFor ? fmt(payFor.bundle.price) : ''}
                      walletNumber={settings?.mobileWalletAccount ?? ''}
                      walletName={settings?.mobileWalletName ?? null}
                    />
                  )}

                  <Input
                    label={ar ? 'رقم هاتفك' : 'Your phone'}
                    value={phone}
                    onChangeText={setPhone}
                    keyboardType="phone-pad"
                    placeholder={ar ? '01xxxxxxxxx' : '01xxxxxxxxx'}
                  />

                  <PaymentScreenshotUpload
                    label={ar ? 'لقطة إيصال الدفع' : 'Payment receipt screenshot'}
                    value={screenshot}
                    onChange={setScreenshot}
                    hint={
                      ar
                        ? 'ارفع صورة واضحة من تأكيد التحويل'
                        : 'Upload a clear image of the transfer confirmation'
                    }
                    context={payMethod === 'instapay' ? 'ad-promotion-instapay' : 'ad-promotion-mobile-wallet'}
                  />

                  {submitError ? (
                    <Text style={[styles.errorText, dirStyle]}>{submitError}</Text>
                  ) : null}

                  <Button
                    label={
                      submitting
                        ? ar
                          ? 'جاري الإرسال…'
                          : 'Submitting…'
                        : ar
                          ? 'إرسال الدفعة'
                          : 'Submit payment'
                    }
                    variant="cta"
                    onPress={submitBundlePayment}
                    disabled={submitting}
                  />
                </>
              )}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
      )}

      {/* Mark-as-sold 3-option modal — NOT paid, always available */}
      <Modal
        visible={!!soldFor}
        transparent
        animationType="fade"
        onRequestClose={dismissSold}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
        <Pressable style={styles.backdrop} onPress={dismissSold}>
          <Pressable
            style={[styles.popover, dirContainer]}
            onPress={(e) => e.stopPropagation()}
          >
            {soldSuccess ? (
              <>
                <View style={[styles.popHeader, dirContainer]}>
                  <View style={[styles.popIconWrap, { backgroundColor: colors.greenBg }]}>
                    <Ionicons name="checkmark-circle" size={22} color={colors.green} />
                  </View>
                  <View style={styles.popHeaderText}>
                    <Text style={[styles.popTitle, dirStyle]} numberOfLines={3}>
                      {fillTemplate(t.salesRecord.soldRecorded, { n: soldSuccess.total })}
                    </Text>
                  </View>
                  <Pressable onPress={closeSoldDialog} hitSlop={12} style={styles.popClose}>
                    <Ionicons name="close" size={18} color={colors.muted} />
                  </Pressable>
                </View>
                <ScrollView
                  style={{ maxHeight: 460 }}
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                >
                  <SaleVerifyStep
                    product={soldSuccess.product}
                    onDone={closeSoldDialog}
                    onLater={closeSoldDialog}
                    onConflict={load}
                  />
                </ScrollView>
              </>
            ) : (
            <>
            <View style={[styles.popHeader, dirContainer]}>
              <View style={[styles.popIconWrap, { backgroundColor: colors.greenBg }]}>
                <Ionicons
                  name={soldDialogMode === 'delete' ? 'trash-outline' : 'checkmark-circle'}
                  size={20}
                  color={soldDialogMode === 'delete' ? colors.red : colors.green}
                />
              </View>
              <View style={styles.popHeaderText}>
                <Text style={[styles.popTitle, dirStyle]} numberOfLines={2}>
                  {soldDialogMode === 'delete'
                    ? ar
                      ? 'قبل الحذف — هل بِعتَ هذا المنتج؟'
                      : 'Before deleting — did you sell this item?'
                    : ar
                      ? 'هل قمت ببيع هذا المنتج؟'
                      : 'Did you sell this item?'}
                </Text>
                <Text style={[styles.popSub, dirStyle]} numberOfLines={3}>
                  {soldDialogMode === 'delete'
                    ? ar
                      ? 'إذا كنت قد بِعتَه، سنسجّله كمباع بدل الحذف — يساعدنا هذا على تحسين تجربتك.'
                      : "If you sold it, we'll mark it as sold instead of deleting — this helps us improve your experience."
                    : ar
                      ? 'يساعدنا ردّك في تحسين تجربتك وتحديث حالة إعلانك.'
                      : 'Your answer helps us improve your experience and update your listing status.'}
                </Text>
              </View>
              <Pressable
                onPress={dismissSold}
                hitSlop={12}
                style={styles.popClose}
                disabled={markingSold}
              >
                <Ionicons name="close" size={18} color={colors.muted} />
              </Pressable>
            </View>

            <View style={styles.optionList}>
              <Pressable
                onPress={() => submitMarkSold('vatix')}
                disabled={markingSold}
                style={({ pressed }) => [
                  styles.optionBtn,
                  styles.optionVatix,
                  dirContainer,
                  pressed && { opacity: 0.9 },
                  markingSold && { opacity: 0.6 },
                ]}
              >
                <View style={[styles.optionIcon, { backgroundColor: colors.green }]}>
                  <Ionicons name="checkmark" size={16} color={colors.white} />
                </View>
                <View style={styles.optionTextWrap}>
                  <Text style={[styles.optionTitle, dirStyle]} numberOfLines={2}>
                    {ar ? 'نعم، بِعتُه عبر فاتكس' : 'Yes, sold through Vatix'}
                  </Text>
                  <Text style={[styles.optionSub, dirStyle]} numberOfLines={2}>
                    {ar
                      ? 'وجدت المشتري من خلال المنصة'
                      : 'I found the buyer through the platform'}
                  </Text>
                </View>
              </Pressable>

              <Pressable
                onPress={() => submitMarkSold('offline')}
                disabled={markingSold}
                style={({ pressed }) => [
                  styles.optionBtn,
                  styles.optionOffline,
                  dirContainer,
                  pressed && { opacity: 0.9 },
                  markingSold && { opacity: 0.6 },
                ]}
              >
                <View style={[styles.optionIcon, { backgroundColor: colors.fab }]}>
                  <Ionicons name="storefront-outline" size={16} color={colors.white} />
                </View>
                <View style={styles.optionTextWrap}>
                  <Text style={[styles.optionTitle, dirStyle]} numberOfLines={2}>
                    {ar ? 'بِعتُه خارج فاتكس أو عبر منصة أخرى' : 'Sold offline or on another platform'}
                  </Text>
                  <Text style={[styles.optionSub, dirStyle]} numberOfLines={2}>
                    {ar
                      ? 'تم البيع دون استخدام فاتكس'
                      : 'The sale happened without Vatix'}
                  </Text>
                </View>
              </Pressable>

              {soldDialogMode === 'delete' ? (
                <Pressable
                  onPress={async () => {
                    if (!soldFor || markingSold) return
                    setMarkingSold(true)
                    try {
                      await authDelete(`/products/${soldFor.id}`)
                      setSoldFor(null)
                      load()
                    } catch (e) {
                      Alert.alert(ar ? 'خطأ' : 'Error', authErrorMessage(e, t))
                    } finally {
                      setMarkingSold(false)
                    }
                  }}
                  disabled={markingSold}
                  style={({ pressed }) => [
                    styles.optionBtn,
                    styles.optionDelete,
                    dirContainer,
                    pressed && { opacity: 0.9 },
                    markingSold && { opacity: 0.6 },
                  ]}
                >
                  <View style={[styles.optionIcon, { backgroundColor: colors.red }]}>
                    <Ionicons name="trash-outline" size={16} color={colors.white} />
                  </View>
                  <View style={styles.optionTextWrap}>
                    <Text style={[styles.optionTitle, dirStyle]} numberOfLines={2}>
                      {ar ? 'لا، احذف الإعلان' : 'No, delete the listing'}
                    </Text>
                    <Text style={[styles.optionSub, dirStyle]} numberOfLines={2}>
                      {ar
                        ? 'سيتم حذف الإعلان نهائيًا'
                        : 'The listing will be permanently removed'}
                    </Text>
                  </View>
                </Pressable>
              ) : (
                <Pressable
                  onPress={dismissSold}
                  disabled={markingSold}
                  style={({ pressed }) => [
                    styles.optionBtn,
                    styles.optionKeep,
                    dirContainer,
                    pressed && { opacity: 0.9 },
                    markingSold && { opacity: 0.6 },
                  ]}
                >
                  <View style={[styles.optionIcon, { backgroundColor: colors.y }]}>
                    <Ionicons name="time-outline" size={16} color={colors.dk} />
                  </View>
                  <View style={styles.optionTextWrap}>
                    <Text style={[styles.optionTitle, dirStyle]} numberOfLines={2}>
                      {ar ? 'لن أبيعه الآن، احتفظ بإعلاني' : 'Not selling right now, keep my listing'}
                    </Text>
                    <Text style={[styles.optionSub, dirStyle]} numberOfLines={2}>
                      {ar
                        ? 'سيظل الإعلان مفعّلاً كما هو'
                        : 'Your listing will remain active'}
                    </Text>
                  </View>
                </Pressable>
              )}
            </View>
            </>
            )}
          </Pressable>
        </Pressable>
        </KeyboardAvoidingView>
      </Modal>

      {/* Standalone buyer-confirmation modal (row "confirm with buyer" button) */}
      <Modal
        visible={!!verifyFor}
        transparent
        animationType="fade"
        onRequestClose={() => setVerifyFor(null)}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Pressable style={styles.backdrop} onPress={() => setVerifyFor(null)}>
            <Pressable
              style={[styles.popover, dirContainer]}
              onPress={(e) => e.stopPropagation()}
            >
              <View style={[styles.popHeader, dirContainer]}>
                <View style={styles.popHeaderText} />
                <Pressable onPress={() => setVerifyFor(null)} hitSlop={12} style={styles.popClose}>
                  <Ionicons name="close" size={18} color={colors.muted} />
                </Pressable>
              </View>
              <ScrollView
                style={{ maxHeight: 480 }}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                {verifyFor && (
                  <SaleVerifyStep
                    product={{ id: verifyFor.id, title: verifyFor.title, images: verifyFor.images }}
                    onDone={() => {
                      setVerifyFor(null)
                      load()
                    }}
                    onLater={() => setVerifyFor(null)}
                    onConflict={load}
                  />
                )}
              </ScrollView>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>

      {PROMOTION_UI_ENABLED && pickerGift && (
        <PromoGiftPicker
          gift={pickerGift}
          products={products ?? []}
          onClose={() => setPickerGift(null)}
          onClaimed={() => {
            setPickerGift(null)
            load() // refresh gifts + products (promoted pill, card)
          }}
        />
      )}
      <CapReachedChoice
        visible={capOpen}
        onClose={() => setCapOpen(false)}
        used={usedForLimit}
        cap={limit}
        onConvert={goConvert}
        onBuySlots={() => router.push('/dashboard/buy-slots?resumeTo=add' as never)}
      />
      <BulkImportSheet visible={importOpen} onClose={() => setImportOpen(false)} />
    </DashboardLayout>
  )
}

function StatChip({
  icon,
  tint,
  tintLight,
  label,
  value,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name']
  tint: string
  tintLight: string
  label: string
  value: number
}) {
  const styles = useStyles()
  return (
    <View style={[styles.statChip, { backgroundColor: tintLight }]}>
      <Ionicons name={icon} size={14} color={tint} />
      <Text style={[styles.statValue, { color: tint }]}>{value}</Text>
      <Text style={styles.statLabel} numberOfLines={1}>
        {label}
      </Text>
    </View>
  )
}

function ProductRow({
  product,
  salesOn,
  onConfirmBuyer,
  ar,
  dirStyle,
  dirContainer,
  boosting,
  onBoost,
  onView,
  onEdit,
  onDelete,
  onMarkSold,
  onRepost,
}: {
  product: Product
  salesOn: boolean
  onConfirmBuyer: () => void
  ar: boolean
  dirStyle: { textAlign: 'auto'; writingDirection: 'rtl' | 'ltr' }
  dirContainer: { direction: 'rtl' } | null
  boosting: boolean
  onBoost: () => void
  onView: () => void
  onEdit: () => void
  onDelete: () => void
  onMarkSold: () => void
  onRepost: () => void
}) {
  const { colors } = useTheme()
  const { t } = useLocale()
  const styles = useStyles()
  const thumb = imgUrl(product.images?.[0]?.url)
  const isPromoted =
    !!product.promotedUntil && new Date(product.promotedUntil) > new Date()
  const isSold = !!product.soldAt
  const soldChannel = product.soldChannel
  const verifyStatus = product.saleVerification?.status
  const showSaleState = salesOn && isSold && soldChannel === 'vatix'
  const priceStr = `${Number(product.price).toLocaleString(ar ? 'ar-EG' : 'en-EG')} ${
    ar ? 'ج.م' : 'EGP'
  }`

  return (
    <View style={[styles.row, dirContainer]}>
      {isPromoted && <View style={styles.rowAccent} />}
      <View style={[styles.rowTop, dirContainer]}>
        <View style={styles.thumb}>
          {thumb ? (
            <Image source={{ uri: thumb }} style={styles.thumbImg} resizeMode="cover" />
          ) : (
            <Ionicons name="image-outline" size={26} color={colors.subtle} />
          )}
        </View>

        <View style={styles.info}>
          <Text style={[styles.title, dirStyle]} numberOfLines={1}>
            {product.title}
          </Text>
          <Text style={[styles.price, dirStyle]} numberOfLines={1}>
            {priceStr}
          </Text>
          <View style={[styles.pillRow, dirContainer]}>
            <View
              style={[
                styles.statusPill,
                product.isActive ? styles.pillGreen : styles.pillRed,
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: product.isActive ? colors.green : colors.red },
                ]}
              />
              <Text
                style={[
                  styles.statusPillText,
                  { color: product.isActive ? colors.green : colors.red },
                ]}
              >
                {product.isActive ? (ar ? 'نشط' : 'Active') : ar ? 'غير نشط' : 'Inactive'}
              </Text>
            </View>
            {isPromoted && (
              <View style={styles.promotedPill}>
                <Ionicons name="rocket" size={10} color={colors.dk} />
                <Text style={styles.promotedPillText}>
                  {ar ? 'مروّج' : 'Featured'}
                </Text>
              </View>
            )}
            {isSold && (
              <View style={styles.soldPill}>
                <Ionicons name="checkmark-circle" size={10} color={colors.white} />
                <Text style={styles.soldPillText}>
                  {soldChannel === 'vatix'
                    ? ar
                      ? 'تم البيع عبر فاتكس'
                      : 'Sold on Vatix'
                    : ar
                      ? 'تم البيع (خارج فاتكس)'
                      : 'Sold (offline)'}
                </Text>
              </View>
            )}
            {showSaleState && verifyStatus === 'confirmed' && (
              <View style={[styles.statePill, { backgroundColor: colors.greenBg }]}>
                <Ionicons name="shield-checkmark" size={10} color={colors.green} />
                <Text style={[styles.statePillText, { color: colors.green }]}>
                  {t.salesRecord.stateConfirmed}
                </Text>
              </View>
            )}
            {showSaleState && (verifyStatus === 'pending' || verifyStatus === 'sent') && (
              <View style={[styles.statePill, { backgroundColor: colors.yellowBg }]}>
                <Ionicons name="time-outline" size={10} color={colors.yellowText} />
                <Text style={[styles.statePillText, { color: colors.yellowText }]}>
                  {t.salesRecord.statePending}
                </Text>
              </View>
            )}
            {showSaleState && verifyStatus === 'denied' && (
              <View style={[styles.statePill, { backgroundColor: colors.redBg }]}>
                <Ionicons name="close-circle" size={10} color={colors.red} />
                <Text style={[styles.statePillText, { color: colors.red }]}>
                  {t.salesRecord.stateDenied}
                </Text>
              </View>
            )}
            {showSaleState &&
              verifyStatus !== 'confirmed' &&
              verifyStatus !== 'pending' &&
              verifyStatus !== 'sent' &&
              verifyStatus !== 'denied' && (
                <Pressable
                  onPress={onConfirmBuyer}
                  style={({ pressed }) => [
                    styles.statePill,
                    { backgroundColor: colors.yellowBg },
                    pressed && { opacity: 0.85 },
                  ]}
                >
                  <Ionicons name="logo-whatsapp" size={10} color={colors.yellowText} />
                  <Text style={[styles.statePillText, { color: colors.yellowText }]}>
                    {t.salesRecord.stateConfirmWithBuyer}
                  </Text>
                </Pressable>
              )}
          </View>
        </View>
      </View>

      <View style={[styles.actions, dirContainer]}>
        {/* Boost — iOS uses Apple IAP via /dashboard/promote when credits are 0. */}
        {!isPromoted && PROMOTION_UI_ENABLED && (
          <Pressable
            onPress={onBoost}
            disabled={boosting}
            style={({ pressed }) => [
              styles.actionBtn,
              styles.boostBtn,
              pressed && { opacity: 0.85 },
              boosting && { opacity: 0.6 },
            ]}
          >
            <Ionicons name="rocket-outline" size={13} color={colors.heading} />
            <Text style={[styles.actionText, { color: colors.heading }]}>
              {boosting ? (ar ? 'جاري…' : 'Boosting…') : ar ? 'ترويج' : 'Boost'}
            </Text>
          </Pressable>
        )}
        <Pressable
          onPress={onView}
          style={({ pressed }) => [
            styles.actionBtn,
            styles.viewBtn,
            pressed && { opacity: 0.85 },
          ]}
        >
          <Ionicons name="eye-outline" size={13} color={colors.heading} />
          <Text style={[styles.actionText, { color: colors.heading }]}>
            {ar ? 'عرض' : 'View'}
          </Text>
        </Pressable>
        <Pressable
          onPress={onEdit}
          disabled={isPromoted}
          style={({ pressed }) => [
            styles.actionBtn,
            styles.viewBtn,
            pressed && { opacity: 0.85 },
            isPromoted && { opacity: 0.5 },
          ]}
        >
          <Ionicons name="pencil-outline" size={13} color={colors.heading} />
          <Text style={[styles.actionText, { color: colors.heading }]}>
            {ar ? 'تعديل' : 'Edit'}
          </Text>
        </Pressable>
        {isSold ? (
          <Pressable
            onPress={onRepost}
            style={({ pressed }) => [
              styles.actionBtn,
              styles.repostBtn,
              pressed && { opacity: 0.85 },
            ]}
          >
            <Ionicons name="refresh-outline" size={13} color={colors.heading} />
            <Text style={[styles.actionText, { color: colors.heading }]}>
              {ar ? 'إعادة نشر' : 'Repost'}
            </Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={onMarkSold}
            style={({ pressed }) => [
              styles.actionBtn,
              styles.soldBtn,
              pressed && { opacity: 0.85 },
            ]}
          >
            <Ionicons name="checkmark-circle-outline" size={13} color={colors.green} />
            <Text style={[styles.actionText, { color: colors.green }]}>
              {ar ? 'بعت جهازك؟' : 'Sold it?'}
            </Text>
          </Pressable>
        )}
        <Pressable
          onPress={onDelete}
          style={({ pressed }) => [
            styles.actionBtn,
            styles.deleteBtn,
            pressed && { opacity: 0.85 },
          ]}
        >
          <Ionicons name="trash-outline" size={13} color={colors.red} />
          <Text style={[styles.actionText, { color: colors.red }]}>
            {ar ? 'حذف' : 'Delete'}
          </Text>
        </Pressable>
      </View>
    </View>
  )
}

const makeStyles = (colors: ThemeColors, dark = false) => StyleSheet.create({
  // Summary
  summary: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    marginBottom: spacing.md,
    ...(dark ? null : shadow.ss),
  },
  summaryAccent: {
    height: 4,
    backgroundColor: colors.y,
  },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  summaryTextWrap: {
    flex: 1,
    gap: 2,
  },
  summaryTitle: {
    fontFamily: fonts.black,
    fontSize: 16,
    color: colors.heading,
  },
  summarySub: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.muted,
  },
  extraChip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.full,
    backgroundColor: colors.yellowBg,
  },
  extraChipText: {
    fontFamily: fonts.bold,
    fontSize: 11,
    color: colors.heading,
  },
  ctaGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  importChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.yellowBg,
    borderWidth: 1,
    borderColor: colors.y,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radius.md,
  },
  importChipCentered: { alignSelf: 'center', marginTop: -spacing.md },
  importChipText: {
    fontFamily: fonts.bold,
    fontSize: 11,
    color: colors.heading,
  },
  postCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.y,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radius.md,
    ...(dark ? null : shadow.ss),
  },
  postCtaDisabled: {
    backgroundColor: colors.placeholder,
    shadowOpacity: 0,
    elevation: 0,
  },
  postCtaText: {
    fontFamily: fonts.bold,
    fontSize: 13,
    color: colors.dk,
  },

  progressTrack: {
    height: 6,
    marginHorizontal: spacing.md,
    borderRadius: 3,
    backgroundColor: colors.placeholder,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.y,
    borderRadius: 3,
  },

  statsRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    padding: spacing.md,
  },
  statChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: radius.md,
  },
  statValue: {
    fontFamily: fonts.black,
    fontSize: 14,
  },
  statLabel: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
    color: colors.muted,
    flexShrink: 1,
  },

  // List
  list: {
    gap: spacing.sm,
  },
  row: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    paddingTop: spacing.md,
    gap: spacing.sm,
    overflow: 'hidden',
    ...(dark ? null : shadow.ss),
  },
  rowAccent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: colors.y,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  thumb: {
    width: 72,
    height: 72,
    borderRadius: radius.md,
    backgroundColor: colors.placeholder,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbImg: {
    width: '100%',
    height: '100%',
  },
  info: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  title: {
    fontFamily: fonts.black,
    fontSize: 14,
    color: colors.heading,
  },
  price: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.yd,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: radius.full,
    borderWidth: 1,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  pillGreen: {
    backgroundColor: colors.greenBg,
    borderColor: colors.green,
  },
  pillRed: {
    backgroundColor: colors.redBg,
    borderColor: colors.red,
  },
  statusPillText: {
    fontFamily: fonts.bold,
    fontSize: 10,
  },
  promotedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.y,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  promotedPillText: {
    fontFamily: fonts.bold,
    fontSize: 10,
    color: colors.dk,
  },
  soldPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.green,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  statePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  statePillText: {
    fontFamily: fonts.bold,
    fontSize: 10,
  },
  tabsRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabBtnOn: {
    backgroundColor: colors.y,
    borderColor: colors.y,
  },
  tabText: {
    fontFamily: fonts.bold,
    fontSize: 13,
    color: colors.muted,
  },
  tabTextOn: {
    color: colors.dk,
  },
  soldPillText: {
    fontFamily: fonts.bold,
    fontSize: 10,
    color: colors.white,
  },

  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  actionText: {
    fontFamily: fonts.bold,
    fontSize: 12,
  },
  boostBtn: {
    backgroundColor: colors.yellowBg,
    borderColor: colors.y,
  },
  viewBtn: {
    backgroundColor: colors.card,
    borderColor: colors.dot,
  },
  deleteBtn: {
    backgroundColor: colors.redBg,
    borderColor: colors.red,
  },
  soldBtn: {
    backgroundColor: colors.greenBg,
    borderColor: colors.green,
  },
  repostBtn: {
    backgroundColor: colors.yellowBg,
    borderColor: colors.y,
  },

  // Popover modal
  backdrop: {
    flex: 1,
    backgroundColor: colors.backdrop,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  popover: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
    ...(dark ? null : shadow.sl),
  },
  popHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  popIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.y,
    alignItems: 'center',
    justifyContent: 'center',
  },
  popHeaderText: {
    flex: 1,
    gap: 2,
  },
  popTitle: {
    fontFamily: fonts.black,
    fontSize: 15,
    color: colors.heading,
  },
  popSub: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
    lineHeight: 18,
  },
  popClose: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.placeholder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  packList: {
    gap: 8,
  },
  packRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  packRowPressed: {
    borderColor: colors.y,
    backgroundColor: colors.yellowBg,
  },
  packLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  packIconWrap: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: colors.yellowBg,
    borderWidth: 1,
    borderColor: colors.y,
    alignItems: 'center',
    justifyContent: 'center',
  },
  packLabel: {
    fontFamily: fonts.bold,
    fontSize: 13,
    color: colors.heading,
  },
  packPrice: {
    fontFamily: fonts.black,
    fontSize: 13,
    color: colors.yd,
  },
  packEmpty: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.muted,
    textAlign: 'center',
    paddingVertical: spacing.md,
  },
  popFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
  },
  popFooterText: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: colors.yd,
  },

  // Mark-as-sold option list
  optionList: {
    gap: spacing.sm,
  },
  optionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    borderRadius: radius.md,
    borderWidth: 1.5,
  },
  optionVatix: {
    backgroundColor: colors.greenBg,
    borderColor: colors.green,
  },
  optionOffline: {
    backgroundColor: colors.card,
    borderColor: colors.dot,
  },
  optionKeep: {
    backgroundColor: colors.yellowBg,
    borderColor: colors.y,
  },
  optionDelete: {
    backgroundColor: colors.card,
    borderColor: colors.red,
  },
  optionIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionTextWrap: {
    flex: 1,
    gap: 2,
  },
  optionTitle: {
    fontFamily: fonts.bold,
    fontSize: 13,
    color: colors.heading,
  },
  optionSub: {
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.muted,
    lineHeight: 16,
  },

  // Inline bundle-buy payment modal
  paySheet: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '90%',
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...(dark ? null : shadow.sl),
  },
  paySheetContent: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  payHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  methodToggle: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  methodChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  methodChipInstapay: {
    backgroundColor: '#7B2FBE',
    borderColor: '#7B2FBE',
  },
  methodChipWallet: {
    backgroundColor: '#10b981',
    borderColor: '#10b981',
  },
  methodChipText: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: colors.muted,
  },
  methodChipTextActive: {
    color: colors.white,
  },
  errorText: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.red,
  },
  successWrap: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  successIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  successTitle: {
    fontFamily: fonts.black,
    fontSize: 16,
    color: colors.heading,
  },
  successMsg: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.muted,
    lineHeight: 20,
    textAlign: 'center',
  },
  successBtn: {
    marginTop: spacing.sm,
    alignSelf: 'stretch',
  },
})

const themedStyles = { light: makeStyles(lightColors), dark: makeStyles(darkColors, true) }
function useStyles() {
  return themedStyles[useTheme().mode]
}
