// Vatix Pro: status, usage, and the monthly/yearly purchase. Mirrors the website
// app/dashboard/pro/page.tsx. Android pays by wallet / InstaPay / mobile wallet;
// iOS sells the monthly auto-renewing subscription through Apple only.
import React, { useEffect, useState } from 'react'
import { ActivityIndicator, Linking, Pressable, StyleSheet, Switch, Text, View } from 'react-native'
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { DashboardLayout } from '@/components/DashboardLayout'
import { darkColors, fonts, lightColors, radius, spacing, type ThemeColors } from '@/constants/theme'
import { useTheme } from '@/contexts/theme'
import { useLocale } from '@/contexts/locale'
import { useAuth } from '@/contexts/auth'
import {
  ProCycle,
  ProOffer,
  ProStatus,
  SiteSettings,
  WalletBalance,
  getProStatus,
  getSiteSettings,
  payProTransfer,
  payProWallet,
  setProAutoRenew,
} from '@/lib/api'
import { authFetch, authErrorMessage, updateStoredUser, AUTH_ERR } from '@/lib/auth'
import { finalizePaymentSuccess, verifyIapPurchase } from '@/lib/payment'
import { IS_IOS } from '@/lib/platform'
import {
  fetchIosProducts,
  initIap,
  endIap,
  requireIosProduct,
  requestIosPurchase,
  getIosJws,
  finishIosPurchase,
  addPurchaseUpdatedListener,
  addPurchaseErrorListener,
} from '@/lib/iap'
import type { EventSubscription, Purchase, PurchaseError } from 'react-native-iap'
import { SKU_PRO_MONTHLY, iosFallbackDisplayPrice, proIapProduct } from '@/lib/iap-products'
import { Button } from '@/components/ui/Button'
import { ProBolt } from '@/components/ProBolt'
import { Input } from '@/components/ui/Input'
import { PaymentScreenshotUpload } from '@/components/ui/PaymentScreenshotUpload'
import { InstapayQrCard } from '@/components/InstapayQrCard'
import { MobileWalletCard } from '@/components/MobileWalletCard'
import { refreshMyLimits, useMyLimits } from '@/hooks/useMyLimits'
import { formatResetDate } from '@/lib/reset-date'
import { resetProStatus } from '@/hooks/useProStatus'
import { fmt, fmtPrice } from '@/lib/storeValue'

function useDir() {
  const { locale } = useLocale()
  const ar = locale === 'ar'
  return {
    ar,
    locale,
    tx: (a: string, e: string) => (ar ? a : e),
    rowDir: ar ? ({ direction: 'ltr' as const, flexDirection: 'row-reverse' as const }) : null,
    colDir: ar ? ({ direction: 'rtl' as const }) : null,
    dirStyle: {
      writingDirection: ar ? ('rtl' as const) : ('ltr' as const),
      textAlign: 'auto' as const,
    },
  }
}

type Step =
  | 'pick'
  | 'method'
  | 'wallet'
  | 'instapay'
  | 'mobile-wallet'
  | 'apple-iap'
  | 'paid-done'
  | 'transfer-done'

type AndroidMethod = 'wallet' | 'instapay' | 'mobile-wallet'

function fmtDate(iso: string | null | undefined, locale: string): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString(locale === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
}

export default function ProScreen() {
  const { t } = useLocale()
  const { user, refetchUser, logout } = useAuth()
  const { ar, locale, tx, rowDir, colDir, dirStyle } = useDir()
  const { colors } = useTheme()
  const styles = useStyles()
  const { limits } = useMyLimits()
  const B = t.buySlots
  const egp = ar ? 'ج.م' : 'EGP'
  const isStore = !!user?.isStore

  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState<ProStatus | null>(null)
  const [settings, setSettings] = useState<SiteSettings | null>(null)
  const [wallet, setWallet] = useState<WalletBalance | null>(null)
  // iOS: StoreKit's localized price for the Pro SKU; null = App Store didn't return it.
  const [iosPrice, setIosPrice] = useState<string | null>(null)
  const [cycle, setCycle] = useState<ProCycle>('monthly')
  const [step, setStep] = useState<Step>('pick')
  const [method, setMethod] = useState<AndroidMethod>('wallet')
  const [screenshotKey, setScreenshotKey] = useState('')
  const [buyerPhone, setBuyerPhone] = useState('')
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [renewSaving, setRenewSaving] = useState(false)
  const [paidUntil, setPaidUntil] = useState<string | null>(null)

  const iosSku = status?.offers.monthly.appleProductId || SKU_PRO_MONTHLY

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const [st, s, w] = await Promise.all([
          getProStatus().catch(() => null),
          getSiteSettings().catch(() => null),
          authFetch<WalletBalance>('/payments/wallet/balance').catch(() => null),
        ])
        if (cancelled) return
        if (IS_IOS && st?.enabled) {
          const sku = st.offers.monthly.appleProductId || SKU_PRO_MONTHLY
          const products = await fetchIosProducts([sku], 'subs').catch(() => [])
          if (cancelled) return
          const found = (products as Array<{ id: string; displayPrice?: string }>).find((p) => p?.id === sku)
          setIosPrice(found ? found.displayPrice || iosFallbackDisplayPrice(sku) || '' : null)
        }
        setStatus(st)
        setSettings(s)
        setWallet(w)
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [isStore])

  const offer: ProOffer | null = status ? status.offers[IS_IOS ? 'monthly' : cycle] : null
  const price = offer ? Number(offer.price) : 0
  const canWallet = wallet !== null && offer !== null && Number(wallet.balance) >= price
  const instapayEnabled = settings?.instapayEnabled !== false
  const mobileWalletEnabled = settings?.mobileWalletEnabled !== false
  const active = !!status?.active
  const activeCap = settings?.proActiveProducts ?? 20
  const offersCap = settings?.proOffersPerMonth ?? 150
  const leadsCap = settings?.proLeadsPerMonth ?? 100

  function offerPrice(o: ProOffer): string {
    // iOS never shows the backend (launch) price — only StoreKit's, or nothing.
    if (IS_IOS) return iosPrice || ''
    return `${fmtPrice(Number(o.price))} ${egp}`
  }

  async function reloadStatus() {
    resetProStatus()
    refreshMyLimits()
    const st = await getProStatus().catch(() => null)
    if (st) setStatus(st)
  }

  async function refreshAfterPaid(proUntil?: string) {
    // A store that buys Pro is switched to a client and its session is revoked —
    // skip the refetch (it would 401) and ask it to sign in again from paid-done.
    if (isStore) {
      if (proUntil) setPaidUntil(proUntil)
      return
    }
    const profile = await finalizePaymentSuccess()
    if (profile) await updateStoredUser(profile)
    await refetchUser()
    if (proUntil) {
      setPaidUntil(proUntil)
      setStatus((prev) => (prev ? { ...prev, active: true, proUntil } : prev))
    }
    await reloadStatus()
  }

  async function toggleAutoRenew(on: boolean) {
    if (!status) return
    setRenewSaving(true)
    setStatus({ ...status, autoRenew: on })
    try {
      const res = await setProAutoRenew(on)
      setStatus((prev) => (prev ? { ...prev, autoRenew: res.autoRenew } : prev))
      resetProStatus()
    } catch {
      setStatus((prev) => (prev ? { ...prev, autoRenew: !on } : prev))
    } finally {
      setRenewSaving(false)
    }
  }

  function goToMethod() {
    setSubmitError(null)
    setMethod(canWallet ? 'wallet' : instapayEnabled ? 'instapay' : 'mobile-wallet')
    setStep('method')
  }

  function backToMethod() {
    setSubmitError(null)
    setStep('method')
  }

  async function handleWallet() {
    if (!offer) return
    setSubmitError(null)
    setSubmitting(true)
    try {
      const res = await payProWallet(cycle)
      setWallet((prev) => (prev
        ? { ...prev, balance: res.newBalance }
        : { balance: res.newBalance, totalToppedUp: 0, totalSpent: 0 }))
      await refreshAfterPaid(res.proUntil)
      setStep('paid-done')
    } catch (err) {
      setSubmitError(authErrorMessage(err, t) || B.paymentFailed)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleTransfer(kind: 'instapay' | 'mobile-wallet') {
    if (!offer) return
    if (!screenshotKey) return setSubmitError(B.missingScreenshot)
    if (!buyerPhone.trim()) return setSubmitError(B.missingPhone)
    setSubmitError(null)
    setSubmitting(true)
    try {
      await payProTransfer(kind, cycle, screenshotKey, buyerPhone.trim())
      setStep('transfer-done')
    } catch (err) {
      setSubmitError(authErrorMessage(err, t) || B.paymentFailed)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleApple() {
    const product = proIapProduct(iosSku)
    const sku = product.sku
    setSubmitError(null)
    setStep('apple-iap')
    setSubmitting(true)
    const subs: { updated: EventSubscription | null; error: EventSubscription | null } = {
      updated: null,
      error: null,
    }
    try {
      await initIap()
      const skProduct = await requireIosProduct(sku, product.type)
      const customerPrice = typeof skProduct.price === 'number' ? skProduct.price : undefined
      const customerCurrency = skProduct.currency || 'EGP'
      const purchase = await new Promise<Purchase>((resolve, reject) => {
        subs.updated = addPurchaseUpdatedListener((p) => {
          if (p.productId === sku) resolve(p)
        })
        subs.error = addPurchaseErrorListener((e: PurchaseError) => {
          if (e.code === 'user-cancelled' || /cancel/i.test(e.message ?? '')) {
            reject(new Error('__CANCELLED__'))
            return
          }
          if (e.code === 'sku-not-found') {
            reject(new Error(AUTH_ERR.IAP_PRODUCT_UNAVAILABLE))
            return
          }
          reject(new Error(e.message || 'Purchase failed'))
        })
        requestIosPurchase(sku, product.type).catch(reject)
      })
      const jws = await getIosJws(purchase)
      if (!jws) throw new Error(ar ? 'تعذر التحقق من العملية' : 'Could not verify transaction')
      await verifyIapPurchase({
        signedTransaction: jws,
        metadata: {
          cycle: 'monthly',
          ...(customerPrice !== undefined && { customerPrice }),
          customerCurrency,
        },
      })
      await finishIosPurchase(purchase, product.isConsumable)
      await refreshAfterPaid()
      setStep('paid-done')
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : ''
      if (msg !== '__CANCELLED__') setSubmitError(authErrorMessage(e, t) || B.paymentFailed)
      setStep('method')
    } finally {
      subs.updated?.remove()
      subs.error?.remove()
      await endIap()
      setSubmitting(false)
    }
  }

  const errorBanner = submitError ? (
    <View style={styles.errorBanner}>
      <Text style={styles.errorBannerText}>{submitError}</Text>
    </View>
  ) : null

  const backLink = (onPress: () => void) => (
    <Pressable onPress={onPress} hitSlop={8} style={styles.backBtn} accessibilityRole="button" disabled={submitting}>
      <Text style={[styles.backBtnText, dirStyle]}>{tx('رجوع', 'Back')}</Text>
    </Pressable>
  )

  const cycleName = (c: ProCycle) => (c === 'yearly' ? tx('سنوي', 'Yearly') : tx('شهري', 'Monthly'))

  const summary = offer ? (
    <View style={[styles.summaryBox, rowDir]}>
      <View style={styles.boltBadge}>
        <ProBolt size={16} color={NAVY} />
      </View>
      <View style={[{ flex: 1, gap: 2 }, colDir]}>
        <Text style={[styles.summaryLabel, dirStyle]}>{tx('فاتكس برو', 'Vatix Pro')} · {cycleName(offer.cycle)}</Text>
        <Text style={[styles.summaryValue, dirStyle]}>{offerPrice(offer) || '—'}</Text>
      </View>
    </View>
  ) : null

  const notice = (text: string) => (
    <View style={styles.loadingBox}>
      <Text style={[styles.mutedText, dirStyle, { textAlign: 'center' }]}>{text}</Text>
    </View>
  )

  const title = tx('فاتكس برو', 'Vatix Pro')

  if (loading) {
    return (
      <DashboardLayout title={title}>
        <View style={styles.loadingBox}>
          <ActivityIndicator color={colors.heading} />
          <Text style={[styles.mutedText, dirStyle]}>{B.loading}</Text>
        </View>
      </DashboardLayout>
    )
  }

  if (!status || !status.enabled) {
    return (
      <DashboardLayout title={title}>
        {notice(tx('فاتكس برو مش متاح دلوقتي. جرّب تاني قريب.', 'Vatix Pro isn’t available right now. Try again soon.'))}
      </DashboardLayout>
    )
  }

  // iOS can only sell Pro when App Store returned the subscription.
  const iosUnavailable = IS_IOS && iosPrice === null

  const now = Date.now()
  const untilMs = status.proUntil ? new Date(status.proUntil).getTime() : 0
  const daysLeft = active && untilMs ? Math.max(0, Math.ceil((untilMs - now) / DAY)) : 0
  const regularMonthly = settings?.proMonthlyPrice ?? 250
  const yearlySave = regularMonthly * 12 - Number(status.offers.yearly.price)
  const extendTo = offer ? new Date(Math.max(untilMs, now) + offer.days * DAY).toISOString() : null
  // Each user's offers/leads renew on their own anchor day (00:00 Cairo) — read it from the API, never assume the 1st.
  const resetOn = formatResetDate(limits?.resetsAt, ar ? 'ar' : 'en')

  const benefits = [
    tx(`${fmt(activeCap, locale)} إعلان نشط في نفس الوقت`, `${activeCap} active listings at once`),
    tx(`${fmt(offersCap, locale)} عرض على الطلبات كل شهر`, `${offersCap} offers on requests every month`),
    tx(`${fmt(leadsCap, locale)} مشتري مهتم كل شهر`, `${leadsCap} interested buyers every month`),
    tx('علامة برو على حسابك', 'A Pro badge on your account'),
  ]

  const benefitList = (
    <View style={styles.benefitList}>
      {benefits.map((b) => (
        <View key={b} style={[styles.benefitRow, rowDir]}>
          <View style={styles.benefitTick}>
            <Ionicons name="checkmark" size={13} color={OK} />
          </View>
          <Text style={[styles.benefitText, dirStyle]}>{b}</Text>
        </View>
      ))}
    </View>
  )

  // A store can switch straight to Pro; spell out what it gives up first.
  const storeSwitchCard = isStore ? (
    <View style={[styles.card, styles.warnCard, colDir]}>
      <View style={[styles.benefitRow, rowDir]}>
        <Ionicons name="alert-circle" size={18} color={WARN} />
        <Text style={[styles.cardTitle, dirStyle, { flex: 1 }]}>
          {tx('لو حوّلت لبرو، حسابك هيبطّل يبقى متجر', 'Switching to Pro ends your store')}
        </Text>
      </View>
      {[
        tx('صفحة المتجر هتتقفل، والأيام الباقية في اشتراك المتجر هتروح.', 'Your store page closes and any days left on the store plan are lost.'),
        tx(`لو عندك أكتر من ${fmt(activeCap, locale)} إعلان نشط، الزيادة هتتوقف (تقدر ترجّعها بعدين).`, `Active listings above ${activeCap} are paused (you can bring them back later).`),
        tx('علامة التوثيق بتفضل معاك ٦٠ يوم.', 'Your verified badge stays for 60 days.'),
        tx('بعد الدفع هتحتاج تسجّل دخول تاني.', 'You’ll need to sign in again after paying.'),
      ].map((line) => (
        <Text key={line} style={[styles.mutedText, dirStyle]}>• {line}</Text>
      ))}
    </View>
  ) : null

  // Navy pitch card shown before subscribing.
  const pitchCard = (
    <View style={[styles.navyCard, colDir]}>
      <View style={[styles.brandRow, rowDir]}>
        <View style={styles.boltBadge}>
          <ProBolt size={16} color={NAVY} />
        </View>
        <Text style={styles.brandText}>{tx('فاتكس برو', 'Vatix Pro')}</Text>
      </View>
      <Text style={[styles.pitchHead, dirStyle]}>{tx('بيع أكتر، من غير متجر.', 'Sell more, without a store.')}</Text>
      <View style={[styles.statsRow, rowDir]}>
        {[
          [activeCap, tx('إعلان نشط', 'active ads')],
          [offersCap, tx('عرض / شهر', 'offers / mo')],
          [leadsCap, tx('مشتري / شهر', 'buyers / mo')],
        ].map(([n, l]) => (
          <View key={String(l)} style={styles.statTile}>
            <Text style={styles.statNum}>{fmt(Number(n), locale)}</Text>
            <Text style={styles.statLabel}>{l}</Text>
          </View>
        ))}
      </View>
    </View>
  )

  const membershipCard = (
    <View style={[styles.navyCard, styles.memberCard, rowDir]}>
      <View style={[{ flex: 1, gap: 6 }, colDir]}>
        <View style={[styles.brandRow, rowDir]}>
          <View style={styles.boltBadge}>
            <ProBolt size={16} color={NAVY} />
          </View>
          <Text style={styles.brandText}>{tx('فاتكس برو', 'Vatix Pro')}</Text>
        </View>
        {user?.displayName ? <Text style={[styles.memberName, dirStyle]} numberOfLines={1}>{user.displayName}</Text> : null}
        <Text style={[styles.memberUntil, dirStyle]}>
          {status.iap ? tx('بيتجدد', 'Renews') : tx('برو لحد', 'Pro until')} {fmtDate(status.proUntil, locale)}
        </Text>
      </View>
      <DaysRing days={daysLeft} label={tx('يوم', 'days')} locale={locale} />
    </View>
  )

  const expiringBanner = active && !status.iap && !status.autoRenew && daysLeft <= 3 ? (
    <View style={[styles.banner, styles.bannerWarn, rowDir]}>
      <Ionicons name="time-outline" size={18} color={WARN} />
      <Text style={[styles.bannerText, { color: WARN }, dirStyle]}>
        {tx(
          `برو هيخلص بعد ${fmt(daysLeft, locale)} يوم — مدّ دلوقتي عشان إعلاناتك متقفش.`,
          `Pro ends in ${daysLeft} days — extend now so your listings stay live.`,
        )}
      </Text>
    </View>
  ) : null

  const shortBalance = active && !IS_IOS && !status.iap && status.autoRenew && wallet !== null
    && Number(wallet.balance) < Number(status.offers.monthly.price)

  const renewCard = active && !IS_IOS && !status.iap ? (
    <View style={[styles.card, colDir]}>
      <View style={[styles.renewRow, rowDir]}>
        <View style={[{ flex: 1, gap: 2 }, colDir]}>
          <Text style={[styles.cardTitle, dirStyle]}>{tx('تجديد تلقائي من المحفظة', 'Auto-renew from wallet')}</Text>
          <Text style={[styles.mutedText, dirStyle]}>
            {B.walletBalance}: {wallet ? `${fmtPrice(Number(wallet.balance))} ${egp}` : '—'}
          </Text>
        </View>
        <Switch
          value={status.autoRenew}
          onValueChange={toggleAutoRenew}
          disabled={renewSaving}
          trackColor={{ true: colors.y, false: colors.dot }}
        />
      </View>
      {shortBalance ? (
        <Pressable onPress={() => router.push('/dashboard/wallet' as never)} style={[styles.banner, styles.bannerBad, rowDir]}>
          <Ionicons name="alert-circle-outline" size={18} color={BAD} />
          <Text style={[styles.bannerText, { color: BAD }, dirStyle]}>
            {tx('رصيدك مش هيكفي التجديد الجاي — اشحن المحفظة.', 'Your balance won’t cover the next renewal — top up your wallet.')}
          </Text>
        </Pressable>
      ) : null}
    </View>
  ) : null

  const usageCard = active && limits ? (
    <View style={[styles.card, colDir]}>
      <Text style={[styles.cardTitle, dirStyle]}>{tx('استهلاكك', 'Your usage')}</Text>
      {limits.products ? (
        <UsageRow label={tx('إعلانات نشطة', 'Active listings')} used={limits.products.used} cap={limits.products.cap} />
      ) : null}
      {limits.offers ? (
        <UsageRow label={tx('عروض الشهر ده', 'Offers this month')} used={limits.offers.used} cap={limits.offers.cap} />
      ) : null}
      {limits.leads ? (
        <UsageRow
          label={tx('مشترين الشهر ده', 'Buyers this month')}
          used={limits.leads.freePerMonth - limits.leads.freeLeft}
          cap={limits.leads.freePerMonth}
        />
      ) : null}
      {resetOn ? (
        <Text style={[styles.fine, dirStyle]}>
          {tx(`العروض والمشترين بيتجددوا يوم ${resetOn}`, `Offers and buyers reset on ${resetOn}`)}
        </Text>
      ) : null}
    </View>
  ) : null

  // Android: monthly/yearly segmented control + big price.
  const segmented = (
    <View style={[styles.segment, rowDir]}>
      {(['monthly', 'yearly'] as ProCycle[]).map((c) => {
        const sel = cycle === c
        return (
          <Pressable
            key={c}
            onPress={() => setCycle(c)}
            style={[styles.segBtn, sel && styles.segBtnOn]}
            accessibilityRole="button"
            accessibilityState={{ selected: sel }}
          >
            <Text style={[styles.segText, sel && styles.segTextOn]}>{cycleName(c)}</Text>
            {c === 'yearly' && yearlySave > 0 ? (
              <Text style={styles.segSave}>{tx(`وفّر ${fmtPrice(yearlySave)}`, `Save ${yearlySave}`)}</Text>
            ) : null}
          </Pressable>
        )
      })}
    </View>
  )

  const priceBlock = offer ? (
    <View style={[{ gap: 6 }, colDir]}>
      <View style={[styles.priceRow, rowDir]}>
        <Text style={styles.priceBig}>{fmtPrice(price)}</Text>
        <Text style={styles.pricePer}>
          {egp} / {cycle === 'yearly' ? tx('السنة', 'year') : tx('الشهر', 'month')}
        </Text>
      </View>
      {cycle === 'monthly' && offer.launch ? (
        <View style={[styles.priceRow, rowDir]}>
          <Text style={styles.priceStruck}>{fmtPrice(regularMonthly)} {egp}</Text>
          <View style={[styles.pill, styles.pillGold]}>
            <Text style={styles.pillGoldText}>{tx('أول شهر بس', 'First month only')}</Text>
          </View>
        </View>
      ) : cycle === 'yearly' ? (
        <View style={[styles.priceRow, rowDir]}>
          <Text style={[styles.mutedText, dirStyle]}>
            {tx(`${fmtPrice(Math.round(price / 12))} ج.م في الشهر`, `${Math.round(price / 12)} EGP a month`)}
          </Text>
          {yearlySave > 0 ? (
            <View style={[styles.pill, styles.pillOk]}>
              <Text style={styles.pillOkText}>{tx(`وفّر ${fmtPrice(yearlySave)} ج.م`, `Save ${yearlySave} EGP`)}</Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  ) : null

  const planCard = !IS_IOS ? (
    <View style={[styles.card, colDir]}>
      {active ? (
        <Text style={[styles.cardTitle, dirStyle]}>{tx('مدّ اشتراكك', 'Extend your plan')}</Text>
      ) : null}
      {segmented}
      {priceBlock}
      {active ? (
        <Text style={[styles.mutedText, dirStyle]}>
          {tx('هيمتد لحد', 'Extends to')} <Text style={styles.strong}>{fmtDate(extendTo, locale)}</Text>
        </Text>
      ) : (
        benefitList
      )}
    </View>
  ) : null

  // iOS: single monthly subscription sold through Apple.
  const iosOffer = IS_IOS && !(active && status.iap) ? (
    <View style={[styles.card, colDir]}>
      <View style={[styles.priceRow, rowDir]}>
        <Text style={styles.priceBig}>{iosPrice || '—'}</Text>
        <Text style={styles.pricePer}>/ {tx('شهر', 'month')}</Text>
      </View>
      {benefitList}
      {iosUnavailable ? (
        <Text style={[styles.mutedText, dirStyle]}>
          {tx('الاشتراك مش متاح على App Store دلوقتي. جرّب تاني بعدين.', 'The subscription isn’t available on the App Store right now. Try again later.')}
        </Text>
      ) : (
        <>
          {errorBanner}
          <Pressable style={styles.appleCta} onPress={handleApple} disabled={submitting} accessibilityRole="button">
            <ProBolt size={18} color={colors.y} />
            <Text style={styles.appleCtaText}>{tx(`اشترك — ${iosPrice} / شهر`, `Subscribe — ${iosPrice} / month`)}</Text>
          </Pressable>
          <Text style={[styles.fine, dirStyle, { textAlign: 'center' }]}>
            {tx('بيتجدد كل شهر لحد ما تلغيه من إعدادات أبل.', 'Renews monthly until you cancel in Apple settings.')}
          </Text>
          <LegalLinks />
        </>
      )}
    </View>
  ) : null

  const manageApple = IS_IOS && active && status.iap ? (
    <Pressable
      onPress={() => Linking.openURL('https://apps.apple.com/account/subscriptions')}
      style={[styles.card, styles.linkRow, rowDir]}
      accessibilityRole="link"
    >
      <Text style={[styles.cardTitle, dirStyle, { flex: 1 }]}>{tx('إدارة الاشتراك', 'Manage subscription')}</Text>
      <Ionicons name={ar ? 'chevron-back' : 'chevron-forward'} size={18} color={colors.muted} />
    </Pressable>
  ) : null

  const dock = step === 'pick' && !IS_IOS && offer ? (
    <View style={[styles.dock, rowDir]}>
      {!active ? (
        <View style={[{ flex: 1 }, colDir]}>
          <Text style={[styles.dockLabel, dirStyle]}>{tx('الإجمالي', 'Total')}</Text>
          <Text style={[styles.dockValue, dirStyle]}>{fmtPrice(price)} {egp}</Text>
        </View>
      ) : null}
      <Pressable onPress={goToMethod} style={[styles.goldCta, active && { flex: 1 }]} accessibilityRole="button">
        <GoldFill />
        <ProBolt size={16} color={NAVY} />
        <Text style={styles.goldCtaText}>
          {active
            ? tx(
              `مدّ ${cycle === 'yearly' ? 'سنة' : 'شهر'} — ${fmtPrice(price)} ج.م`,
              `Extend a ${cycle === 'yearly' ? 'year' : 'month'} — ${price} EGP`,
            )
            : tx('فعّل برو', 'Get Pro')}
        </Text>
      </Pressable>
    </View>
  ) : null

  return (
    <DashboardLayout title={title} bottomBar={dock}>
      {step === 'pick' ? (
        <View style={styles.block}>
          {active ? (
            <>
              {expiringBanner}
              {membershipCard}
              {renewCard}
              {usageCard}
              {manageApple}
            </>
          ) : (
            pitchCard
          )}
          {storeSwitchCard}
          {planCard}
          {iosOffer}
        </View>
      ) : step === 'method' ? (
        IS_IOS ? (
          <View style={styles.block}>
            {summary}
            {errorBanner}
            <Pressable style={styles.appleCta} onPress={handleApple} accessibilityRole="button">
              <ProBolt size={18} color={colors.y} />
              <Text style={styles.appleCtaText}>{B.applePayCta}</Text>
            </Pressable>
            <Text style={[styles.fine, dirStyle, { textAlign: 'center' }]}>
              {tx('بيتجدد كل شهر لحد ما تلغيه من إعدادات أبل.', 'Renews monthly until you cancel in Apple settings.')}
            </Text>
            <LegalLinks />
            {backLink(() => setStep('pick'))}
          </View>
        ) : (
          <View style={styles.block}>
            {summary}
            <Text style={[styles.sectionTitle, dirStyle]}>{B.choosePaymentMethod}</Text>
            <View style={[styles.card, { gap: 0, padding: 4 }]}>
              <MethodCard
                icon="wallet-outline"
                title={B.payWithWallet}
                note={`${B.walletBalance} · ${wallet ? `${fmtPrice(Number(wallet.balance))} ${egp}` : '—'}`}
                warn={!canWallet ? B.insufficientWallet : null}
                selected={method === 'wallet'}
                disabled={!canWallet}
                onPress={() => setMethod('wallet')}
              />
              {instapayEnabled ? (
                <MethodCard
                  icon="business-outline"
                  title="InstaPay"
                  note={B.instantTransfer}
                  selected={method === 'instapay'}
                  onPress={() => setMethod('instapay')}
                />
              ) : null}
              {mobileWalletEnabled ? (
                <MethodCard
                  icon="phone-portrait-outline"
                  title={B.mobileWallet}
                  note={B.walletsListed}
                  selected={method === 'mobile-wallet'}
                  onPress={() => setMethod('mobile-wallet')}
                />
              ) : null}
            </View>
            {!canWallet ? (
              <Pressable onPress={() => router.push('/dashboard/wallet' as never)} hitSlop={6}>
                <Text style={[styles.linkText, dirStyle]}>{tx('اشحن المحفظة', 'Top up wallet')}</Text>
              </Pressable>
            ) : null}
            {errorBanner}
            <Pressable
              style={[styles.goldCta, styles.fullCta, method === 'wallet' && !canWallet && styles.ctaDisabled]}
              disabled={method === 'wallet' && !canWallet}
              onPress={() => {
                setSubmitError(null)
                setStep(method)
              }}
              accessibilityRole="button"
            >
              <GoldFill />
              <Text style={styles.goldCtaText}>{B.buyArrow}</Text>
            </Pressable>
            {backLink(() => setStep('pick'))}
          </View>
        )
      ) : step === 'apple-iap' ? (
        <View style={styles.block}>
          {summary}
          <View style={styles.loadingBox}>
            <ActivityIndicator color={colors.heading} />
            <Text style={[styles.mutedText, dirStyle]}>
              {tx('جارٍ معالجة الدفع عبر Apple…', 'Processing Apple payment…')}
            </Text>
          </View>
          <LegalLinks />
        </View>
      ) : step === 'wallet' ? (
        <View style={styles.block}>
          {summary}
          <View style={[styles.card, colDir]}>
            <View style={[styles.renewRow, rowDir]}>
              <Text style={[styles.mutedText, dirStyle, { flex: 1 }]}>{B.walletBalance}</Text>
              <Text style={styles.strong}>{wallet ? `${fmtPrice(Number(wallet.balance))} ${egp}` : '—'}</Text>
            </View>
            <View style={[styles.renewRow, rowDir]}>
              <Text style={[styles.mutedText, dirStyle, { flex: 1 }]}>{tx('بعد الدفع', 'After payment')}</Text>
              <Text style={styles.strong}>{wallet ? `${fmtPrice(Number(wallet.balance) - price)} ${egp}` : '—'}</Text>
            </View>
          </View>
          {errorBanner}
          <Pressable style={[styles.goldCta, styles.fullCta, submitting && styles.ctaDisabled]} onPress={handleWallet} disabled={submitting} accessibilityRole="button">
            <GoldFill />
            {submitting ? <ActivityIndicator color={NAVY} /> : <ProBolt size={16} color={NAVY} />}
            <Text style={styles.goldCtaText}>{B.payWithWallet}</Text>
          </Pressable>
          {backLink(backToMethod)}
        </View>
      ) : step === 'instapay' || step === 'mobile-wallet' ? (
        <View style={styles.block}>
          {summary}
          <Text style={[styles.sectionTitle, dirStyle]}>{step === 'instapay' ? 'InstaPay' : B.mobileWallet}</Text>
          {step === 'instapay' ? (
            <InstapayQrCard amount={price} />
          ) : (
            <MobileWalletCard
              amount={price}
              walletNumber={settings?.mobileWalletAccount ?? ''}
              walletName={settings?.mobileWalletName ?? null}
            />
          )}
          <PaymentScreenshotUpload
            label={B.transferReceiptPhoto}
            hint={B.imageHint}
            value={screenshotKey}
            onChange={setScreenshotKey}
            context={step === 'instapay' ? 'pro-instapay' : 'pro-mobile-wallet'}
          />
          <Input
            label={B.yourPhone}
            placeholder={B.phonePlaceholder}
            value={buyerPhone}
            onChangeText={setBuyerPhone}
            keyboardType="phone-pad"
            autoCapitalize="none"
          />
          {errorBanner}
          <Button
            label={submitting ? B.submitting : B.sendReceipt}
            onPress={() => handleTransfer(step)}
            loading={submitting}
            disabled={submitting}
            fullWidth
          />
          {backLink(backToMethod)}
        </View>
      ) : step === 'paid-done' ? (
        <View style={styles.donePanel}>
          <View style={styles.doneBadge}>
            <GoldFill />
            <ProBolt size={34} color={NAVY} />
          </View>
          <Text style={[styles.doneTitle, dirStyle]}>{tx('مبروك! إنت دلوقتي برو', 'Congrats! You’re Pro now')}</Text>
          {paidUntil || !isStore ? (
            <Text style={[styles.doneBody, dirStyle]}>
              {tx('برو لحد', 'Pro until')} {fmtDate(paidUntil ?? status.proUntil, locale)}
            </Text>
          ) : null}
          {!IS_IOS && wallet ? (
            <Text style={[styles.doneBody, dirStyle]}>
              {B.walletBalance}: {fmtPrice(Number(wallet.balance))} {egp}
            </Text>
          ) : null}
          {isStore ? (
            <>
              <Text style={[styles.doneBody, dirStyle]}>
                {tx('حسابك اتحوّل لبرو. سجّل دخول تاني عشان تكمّل.', 'Your account is now Pro. Sign in again to continue.')}
              </Text>
              <View style={styles.doneCtaRow}>
                <Button label={tx('سجّل دخول', 'Sign in')} variant="primary" onPress={() => { logout() }} />
              </View>
            </>
          ) : (
          <View style={styles.doneCtaRow}>
            <Button label={tx('أضف إعلان', 'Add a listing')} variant="primary" onPress={() => router.replace('/products/add' as never)} />
            <Button label={tx('شوف استهلاكك', 'See your usage')} variant="outline" onPress={() => setStep('pick')} />
          </View>
          )}
        </View>
      ) : step === 'transfer-done' ? (
        <View style={styles.donePanel}>
          <View style={[styles.doneBadge, { backgroundColor: INFO_BG }]}>
            <Ionicons name="time-outline" size={34} color={INFO} />
          </View>
          <Text style={[styles.doneTitle, dirStyle]}>{tx('تم استلام طلبك!', 'Request received!')}</Text>
          <View style={[styles.card, styles.timeline, colDir]}>
            {[
              [tx('استلمنا صورة التحويل', 'We got your receipt'), true],
              [tx('بنراجع التحويل — خلال 24 ساعة', 'Reviewing the transfer — within 24 hours'), false],
              [tx('برو يتفعّل ونبعتلك إشعار', 'Pro turns on and we notify you'), false],
            ].map(([label, done], i) => (
              <View key={i} style={[styles.timelineRow, rowDir]}>
                <View style={[styles.timelineDot, done ? styles.timelineDotOn : null]}>
                  {done ? <Ionicons name="checkmark" size={12} color="#fff" /> : <Text style={styles.timelineNum}>{i + 1}</Text>}
                </View>
                <Text style={[styles.benefitText, dirStyle]}>{label as string}</Text>
              </View>
            ))}
          </View>
          <View style={styles.doneCtaRow}>
            <Button label={tx('رجوع للوحة التحكم', 'Back to dashboard')} variant="primary" onPress={() => router.replace('/dashboard' as never)} />
          </View>
        </View>
      ) : null}
    </DashboardLayout>
  )
}

const DAY = 86_400_000
const NAVY = '#111a30'
const OK = '#12B886'
const OK_BG = '#E7F8F1'
const WARN = '#F08C00'
const WARN_BG = '#FFF4E0'
const BAD = '#E03131'
const BAD_BG = '#FDECEC'
const INFO = '#3B6FE0'
const INFO_BG = '#EDF2FF'

// Gold gradient fill; parent needs overflow: 'hidden' + a borderRadius.
function GoldFill() {
  return (
    <Svg style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id="proGold" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FFD54A" />
          <Stop offset="0.45" stopColor="#F5B800" />
          <Stop offset="1" stopColor="#C98F00" />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100" height="100" fill="url(#proGold)" />
    </Svg>
  )
}

// Days-left ring on the membership card; a full ring is one month (or a year for longer plans).
function DaysRing({ days, label, locale }: { days: number; label: string; locale: string }) {
  const size = 62
  const stroke = 5
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const span = days > 31 ? 365 : 30
  const frac = Math.min(1, days / span)
  const color = days <= 3 ? WARN : '#F5B800'
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.14)" strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${c * frac} ${c}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <Text style={{ fontFamily: fonts.bold, fontSize: 18, color: '#fff', lineHeight: 22 }}>{fmt(days, locale)}</Text>
      <Text style={{ fontFamily: fonts.regular, fontSize: 10, color: 'rgba(255,255,255,0.7)', lineHeight: 12 }}>{label}</Text>
    </View>
  )
}

function UsageRow({ label, used, cap }: { label: string; used: number; cap: number }) {
  const { locale, rowDir, dirStyle } = useDir()
  const styles = useStyles()
  const pct = cap ? Math.min(1, used / cap) : 0
  const color = pct >= 1 ? BAD : pct >= 0.8 ? WARN : OK
  return (
    <View style={{ gap: 6 }}>
      <View style={[styles.usageRow, rowDir]}>
        <Text style={[styles.usageLabel, dirStyle]}>{label}</Text>
        <Text style={styles.usageValue}>{fmt(used, locale)} / {fmt(cap, locale)}</Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${pct * 100}%`, backgroundColor: color }]} />
      </View>
    </View>
  )
}

function MethodCard(props: {
  icon: React.ComponentProps<typeof Ionicons>['name']
  title: string
  note: string
  warn?: string | null
  selected: boolean
  disabled?: boolean
  onPress: () => void
}) {
  const { rowDir, colDir, dirStyle } = useDir()
  const { colors } = useTheme()
  const styles = useStyles()
  return (
    <Pressable
      onPress={props.onPress}
      disabled={props.disabled}
      style={[styles.methodCard, rowDir, props.selected && styles.methodCardOn, props.disabled && styles.methodCardDisabled]}
      accessibilityRole="radio"
      accessibilityState={{ selected: props.selected, disabled: props.disabled }}
    >
      <View style={styles.methodIcon}>
        <Ionicons name={props.icon} size={18} color={colors.heading} />
      </View>
      <View style={[{ flex: 1, gap: 2 }, colDir]}>
        <Text style={[styles.methodTitle, dirStyle]}>{props.title}</Text>
        <Text style={[styles.methodNote, dirStyle]}>{props.note}</Text>
        {props.warn ? <Text style={[styles.methodWarn, dirStyle]}>{props.warn}</Text> : null}
      </View>
      <View style={[styles.radioDot, props.selected && styles.radioDotOn]}>
        {props.selected ? <View style={styles.radioInner} /> : null}
      </View>
    </Pressable>
  )
}

function LegalLinks() {
  const { ar, rowDir } = useDir()
  const styles = useStyles()
  return (
    <View style={[styles.legalLinks, rowDir]}>
      <Pressable onPress={() => router.push('/terms')} hitSlop={8} accessibilityRole="link">
        <Text style={styles.legalLink}>{ar ? 'شروط الاستخدام' : 'Terms of Use (EULA)'}</Text>
      </Pressable>
      <Text style={styles.legalDot}> · </Text>
      <Pressable onPress={() => router.push('/privacy')} hitSlop={8} accessibilityRole="link">
        <Text style={styles.legalLink}>{ar ? 'سياسة الخصوصية' : 'Privacy Policy'}</Text>
      </Pressable>
    </View>
  )
}

const makeStyles = (colors: ThemeColors, dark?: boolean) => StyleSheet.create({
  loadingBox: { paddingVertical: spacing.xl, alignItems: 'center', gap: spacing.sm },
  mutedText: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted, lineHeight: 20 },
  fine: { fontFamily: fonts.regular, fontSize: 12, color: colors.subtle, lineHeight: 18 },
  strong: { fontFamily: fonts.bold, color: colors.heading, fontVariant: ['tabular-nums'] },
  linkText: { fontFamily: fonts.semiBold, fontSize: 13, color: INFO },
  block: { gap: 12 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 12,
  },
  cardTitle: { fontFamily: fonts.bold, fontSize: 15, color: colors.heading },
  navyCard: {
    backgroundColor: NAVY,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(245,184,0,0.35)',
    padding: spacing.md,
    gap: 12,
    overflow: 'hidden',
  },
  memberCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  boltBadge: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: '#F5B800',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: { fontFamily: fonts.bold, fontSize: 15, color: '#F5B800' },
  pitchHead: { fontFamily: fonts.bold, fontSize: 24, lineHeight: 34, color: '#FFFFFF' },
  statsRow: { flexDirection: 'row', gap: 8 },
  statTile: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: 14,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 2,
  },
  statNum: { fontFamily: fonts.bold, fontSize: 20, color: '#FFFFFF', fontVariant: ['tabular-nums'] },
  statLabel: { fontFamily: fonts.regular, fontSize: 11, color: 'rgba(255,255,255,0.7)' },
  memberName: { fontFamily: fonts.bold, fontSize: 17, color: '#FFFFFF' },
  memberUntil: { fontFamily: fonts.regular, fontSize: 13, color: 'rgba(255,255,255,0.75)' },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  bannerWarn: { backgroundColor: dark ? 'rgba(240,140,0,0.14)' : WARN_BG },
  bannerBad: { backgroundColor: dark ? 'rgba(224,49,49,0.14)' : BAD_BG },
  bannerText: { flex: 1, fontFamily: fonts.semiBold, fontSize: 13, lineHeight: 19 },
  renewRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  linkRow: { flexDirection: 'row', alignItems: 'center' },
  usageRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  usageLabel: { fontFamily: fonts.regular, fontSize: 13.5, color: colors.text ?? colors.heading, flex: 1 },
  usageValue: { fontFamily: fonts.bold, fontSize: 14, color: colors.heading, fontVariant: ['tabular-nums'] },
  track: { height: 6, borderRadius: 999, backgroundColor: dark ? 'rgba(255,255,255,0.08)' : colors.g100, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 999 },
  segment: {
    flexDirection: 'row',
    backgroundColor: dark ? 'rgba(255,255,255,0.06)' : colors.g100,
    borderRadius: 14,
    padding: 4,
    gap: 4,
  },
  segBtn: {
    flex: 1,
    borderRadius: 11,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  segBtnOn: { backgroundColor: colors.card, ...(dark ? {} : { shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 2 }) },
  segText: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.muted },
  segTextOn: { color: colors.heading },
  segSave: { fontFamily: fonts.bold, fontSize: 11, color: OK },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' },
  priceBig: { fontFamily: fonts.bold, fontSize: 38, lineHeight: 46, color: colors.heading, fontVariant: ['tabular-nums'] },
  pricePer: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted },
  priceStruck: { fontFamily: fonts.regular, fontSize: 14, color: colors.subtle, textDecorationLine: 'line-through' },
  pill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  pillGold: { backgroundColor: colors.yellowBg },
  pillGoldText: { fontFamily: fonts.bold, fontSize: 11, color: colors.yellowText },
  pillOk: { backgroundColor: dark ? 'rgba(18,184,134,0.14)' : OK_BG },
  pillOkText: { fontFamily: fonts.bold, fontSize: 11, color: OK },
  benefitList: { gap: 10 },
  benefitRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  benefitTick: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: dark ? 'rgba(18,184,134,0.14)' : OK_BG,
    alignItems: 'center',
    justifyContent: 'center',
  },
  benefitText: { flex: 1, fontFamily: fonts.regular, fontSize: 14, color: colors.heading, lineHeight: 20 },
  dock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  dockLabel: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  dockValue: { fontFamily: fonts.bold, fontSize: 18, color: colors.heading, fontVariant: ['tabular-nums'] },
  goldCta: {
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    overflow: 'hidden',
    backgroundColor: '#F5B800',
  },
  fullCta: { alignSelf: 'stretch' },
  ctaDisabled: { opacity: 0.45 },
  goldCtaText: { fontFamily: fonts.bold, fontSize: 15, color: NAVY },
  appleCta: {
    borderRadius: 14,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#000000',
    borderWidth: dark ? 1 : 0,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  appleCtaText: { fontFamily: fonts.bold, fontSize: 15, color: '#FFFFFF' },
  sectionTitle: { fontFamily: fonts.semiBold, fontSize: 15, color: colors.heading, marginTop: spacing.xs },
  summaryBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  summaryLabel: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  summaryValue: { fontFamily: fonts.bold, fontSize: 17, color: colors.heading, fontVariant: ['tabular-nums'] },
  methodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: 'transparent',
    padding: 12,
  },
  methodCardOn: { borderColor: colors.y, backgroundColor: colors.yellowBg },
  methodCardDisabled: { opacity: 0.55 },
  methodIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: dark ? 'rgba(255,255,255,0.06)' : colors.g100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  methodNote: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted, lineHeight: 18 },
  radioDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.dot,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioDotOn: { borderColor: colors.y },
  radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.y },
  methodTitle: { fontFamily: fonts.semiBold, fontSize: 15, color: colors.heading },
  methodWarn: { fontFamily: fonts.semiBold, fontSize: 11, color: BAD },
  backBtn: { marginTop: spacing.sm, alignSelf: 'center', paddingVertical: 6, paddingHorizontal: 12 },
  backBtnText: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.muted },
  warnCard: { backgroundColor: WARN_BG, borderColor: dark ? 'rgba(240,140,0,0.4)' : '#FFD8A8' },
  errorBanner: {
    backgroundColor: colors.redBg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: dark ? 'rgba(239,68,68,0.35)' : '#FECACA',
    padding: spacing.sm,
  },
  errorBannerText: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.red, textAlign: 'center' },
  legalLinks: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  legalLink: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.heading, textDecorationLine: 'underline' },
  legalDot: { fontFamily: fonts.regular, fontSize: 12, color: colors.subtle },
  donePanel: { alignItems: 'center', paddingVertical: spacing.lg, gap: spacing.sm },
  doneBadge: {
    width: 76,
    height: 76,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: spacing.xs,
  },
  doneTitle: { fontFamily: fonts.bold, fontSize: 22, color: colors.heading, textAlign: 'center' },
  doneBody: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted, textAlign: 'center', lineHeight: 22 },
  doneCtaRow: { width: '100%', gap: spacing.sm, marginTop: spacing.md },
  timeline: { alignSelf: 'stretch', marginTop: spacing.sm },
  timelineRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  timelineDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.dot,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineDotOn: { backgroundColor: OK, borderColor: OK },
  timelineNum: { fontFamily: fonts.bold, fontSize: 11, color: colors.muted },
})

const themedStyles = { light: makeStyles(lightColors), dark: makeStyles(darkColors, true) }
function useStyles() {
  return themedStyles[useTheme().mode]
}
