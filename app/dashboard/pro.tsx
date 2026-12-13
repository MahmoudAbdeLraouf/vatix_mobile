// Vatix Pro: status, usage, and the monthly/yearly purchase. Mirrors the website
// app/dashboard/pro/page.tsx. Android pays by wallet / InstaPay / mobile wallet;
// iOS sells the monthly auto-renewing subscription through Apple only.
import React, { useEffect, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Switch, Text, View } from 'react-native'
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
import { Input } from '@/components/ui/Input'
import { PaymentScreenshotUpload } from '@/components/ui/PaymentScreenshotUpload'
import { InstapayQrCard } from '@/components/InstapayQrCard'
import { MobileWalletCard } from '@/components/MobileWalletCard'
import { refreshMyLimits, useMyLimits } from '@/hooks/useMyLimits'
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
  const { user, refetchUser } = useAuth()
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
    if (isStore) {
      setLoading(false)
      return
    }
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

  const summary = offer ? (
    <View style={[styles.summaryBox, colDir]}>
      <Text style={[styles.summaryLabel, dirStyle]}>👑 {tx('فاتكس برو', 'Vatix Pro')}</Text>
      <Text style={[styles.summaryValue, dirStyle]}>
        {offer.cycle === 'yearly' ? tx('سنوي', 'Yearly') : tx('شهري', 'Monthly')} · {offerPrice(offer)}
      </Text>
    </View>
  ) : null

  const notice = (text: string) => (
    <View style={styles.loadingBox}>
      <Text style={[styles.mutedText, dirStyle, { textAlign: 'center' }]}>{text}</Text>
    </View>
  )

  const title = tx('فاتكس برو', 'Vatix Pro')

  if (isStore) {
    return (
      <DashboardLayout title={title}>
        {notice(tx(
          'حسابك متجر بالفعل — مفيش حد للإعلانات، فمش محتاج فاتكس برو.',
          'Your account is already a store — no listing cap, so you don’t need Vatix Pro.',
        ))}
      </DashboardLayout>
    )
  }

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

  const statusCard = (
    <View style={[styles.statusCard, colDir]}>
      <Text style={[styles.statusTitle, dirStyle]}>
        {active
          ? `👑 ${tx('برو حتى', 'Pro until')} ${fmtDate(status.proUntil, locale)}`
          : tx('مش مشترك', 'Not subscribed')}
      </Text>
      {active ? (
        status.iap ? (
          <Text style={[styles.statusNote, dirStyle]}>
            {tx('بيتجدد تلقائي من App Store — تقدر تلغيه من إعدادات اشتراكات Apple.', 'Renews through the App Store — manage it in your Apple subscriptions.')}
          </Text>
        ) : (
          <View style={[styles.renewRow, rowDir]}>
            <Text style={[styles.statusNote, dirStyle, { flex: 1 }]}>{tx('تجديد تلقائي من المحفظة', 'Auto-renew from wallet')}</Text>
            <Switch
              value={status.autoRenew}
              onValueChange={toggleAutoRenew}
              disabled={renewSaving}
              trackColor={{ true: colors.y, false: 'rgba(255,255,255,0.25)' }}
            />
          </View>
        )
      ) : null}
      {!IS_IOS ? (
        <Text style={[styles.statusNote, dirStyle]}>
          {B.walletBalance}: {wallet ? `${fmtPrice(Number(wallet.balance))} ${egp}` : '—'}
        </Text>
      ) : null}
    </View>
  )

  const usageCard = active && limits ? (
    <View style={[styles.card, colDir]}>
      <Text style={[styles.cardTitle, dirStyle]}>{tx('استهلاكك', 'Your usage')}</Text>
      {limits.products ? (
        <UsageRow label={`📦 ${tx('إعلانات نشطة', 'Active listings')}`} value={`${fmt(limits.products.used, locale)}/${fmt(limits.products.cap, locale)}`} />
      ) : null}
      {limits.offers ? (
        <UsageRow label={`🤝 ${tx('عروض الشهر ده', 'Offers this month')}`} value={`${fmt(limits.offers.used, locale)}/${fmt(limits.offers.cap, locale)}`} />
      ) : null}
      {limits.leads ? (
        <UsageRow
          label={`👥 ${tx('مشترين متبقيين الشهر ده', 'Buyers left this month')}`}
          value={`${fmt(limits.leads.freeLeft, locale)}/${fmt(limits.leads.freePerMonth, locale)}`}
        />
      ) : null}
    </View>
  ) : null

  const cycles: ProCycle[] = IS_IOS ? ['monthly'] : ['monthly', 'yearly']

  const offerCard = (
    <View style={[styles.offerCard, colDir]}>
      <Text style={[styles.offerTitle, dirStyle]}>👑 {tx('فاتكس برو', 'Vatix Pro')}</Text>
      <View style={[styles.cycleRow, rowDir]}>
        {cycles.map((c) => {
          const o = status.offers[c]
          const sel = (IS_IOS ? 'monthly' : cycle) === c
          return (
            <Pressable
              key={c}
              onPress={() => setCycle(c)}
              style={[styles.cycleBtn, sel && styles.cycleBtnOn]}
              accessibilityRole="button"
              accessibilityState={{ selected: sel }}
            >
              <Text style={[styles.cycleName, dirStyle]}>{c === 'yearly' ? tx('سنوي', 'Yearly') : tx('شهري', 'Monthly')}</Text>
              {offerPrice(o) ? (
                <Text style={[styles.cyclePrice, dirStyle]}>
                  {offerPrice(o)}
                  <Text style={styles.cyclePer}> / {c === 'yearly' ? tx('السنة', 'year') : tx('الشهر', 'month')}</Text>
                </Text>
              ) : null}
              {!IS_IOS && o.launch ? (
                <Text style={[styles.cycleTag, styles.launchTag, dirStyle]}>🔥 {tx('سعر الإطلاق — أول شهر بس', 'Launch price — first month only')}</Text>
              ) : c === 'yearly' ? (
                <Text style={[styles.cycleTag, dirStyle]}>{tx('شهرين ببلاش', '2 months free')}</Text>
              ) : null}
            </Pressable>
          )
        })}
      </View>
      {[
        tx(`${fmt(activeCap, locale)} إعلان نشط في نفس الوقت (بدل حد الـ 10 مدى الحياة)`, `${activeCap} active listings at once (instead of the 10 lifetime cap)`),
        tx(`${fmt(offersCap, locale)} عرض على الطلبات كل شهر`, `${offersCap} offers on requests every month`),
        tx(`${fmt(leadsCap, locale)} مشتري مهتم كل شهر`, `${leadsCap} interested buyers every month`),
        tx('علامة "برو" على حسابك', 'A "Pro" badge on your account'),
      ].map((b) => (
        <View key={b} style={[styles.benefitRow, rowDir]}>
          <Ionicons name="checkmark-circle" size={18} color={colors.green ?? colors.y} />
          <Text style={[styles.benefitText, dirStyle]}>{b}</Text>
        </View>
      ))}
      {active ? (
        <Text style={[styles.mutedText, dirStyle, { marginTop: spacing.xs }]}>
          {tx('الشراء دلوقتي بيضيف المدة على اشتراكك الحالي.', 'Buying now adds the time to your current subscription.')}
        </Text>
      ) : null}
      {iosUnavailable ? (
        <Text style={[styles.mutedText, dirStyle, { marginTop: spacing.sm }]}>
          {tx('الاشتراك مش متاح على App Store دلوقتي. جرّب تاني بعدين.', 'The subscription isn’t available on the App Store right now. Try again later.')}
        </Text>
      ) : IS_IOS && active && status.iap ? null : (
        <Pressable style={styles.primaryCta} onPress={goToMethod} accessibilityRole="button">
          <Text style={styles.primaryCtaText}>{active ? tx('جدّد برو', 'Renew Pro') : tx('اشترك في برو', 'Get Pro')}</Text>
          <Ionicons name={ar ? 'chevron-back' : 'chevron-forward'} size={18} color={colors.dk} />
        </Pressable>
      )}
    </View>
  )

  return (
    <DashboardLayout title={title}>
      {step === 'pick' ? (
        <View style={styles.block}>
          {statusCard}
          {usageCard}
          {offerCard}
        </View>
      ) : step === 'method' ? (
        IS_IOS ? (
          <View style={styles.block}>
            {summary}
            {errorBanner}
            <Pressable style={styles.primaryCta} onPress={handleApple} accessibilityRole="button">
              <Ionicons name="logo-apple" size={18} color={colors.dk} />
              <Text style={styles.primaryCtaText}>{B.applePayCta}</Text>
            </Pressable>
            <Text style={[styles.mutedText, dirStyle, { textAlign: 'center' }]}>
              {tx('اشتراك شهري بيتجدد تلقائي. تقدر تلغيه في أي وقت من إعدادات App Store.', 'Monthly subscription, renews automatically. Cancel anytime in App Store settings.')}
            </Text>
            <LegalLinks />
            {backLink(() => setStep('pick'))}
          </View>
        ) : (
          <View style={styles.block}>
            {summary}
            <Text style={[styles.sectionTitle, dirStyle]}>{B.choosePaymentMethod}</Text>
            <MethodCard
              title={B.payWithWallet}
              note={`${B.walletBalance} · ${wallet ? `${fmtPrice(Number(wallet.balance))} ${egp}` : '—'}`}
              warn={!canWallet ? B.insufficientWallet : null}
              selected={method === 'wallet'}
              disabled={!canWallet}
              onPress={() => setMethod('wallet')}
            />
            {instapayEnabled ? (
              <MethodCard
                title="InstaPay"
                note={B.instantTransfer}
                selected={method === 'instapay'}
                onPress={() => setMethod('instapay')}
              />
            ) : null}
            {mobileWalletEnabled ? (
              <MethodCard
                title={B.mobileWallet}
                note={B.walletsListed}
                selected={method === 'mobile-wallet'}
                onPress={() => setMethod('mobile-wallet')}
              />
            ) : null}
            {errorBanner}
            <Pressable
              style={[styles.primaryCta, method === 'wallet' && !canWallet && styles.primaryCtaDisabled]}
              disabled={method === 'wallet' && !canWallet}
              onPress={() => {
                setSubmitError(null)
                setStep(method)
              }}
              accessibilityRole="button"
            >
              <Text style={styles.primaryCtaText}>{B.buyArrow}</Text>
              <Ionicons name={ar ? 'chevron-back' : 'chevron-forward'} size={18} color={colors.dk} />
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
          <View style={[styles.summaryBox, colDir]}>
            <Text style={[styles.summaryLabel, dirStyle]}>{B.walletBalance}</Text>
            <Text style={[styles.summaryValue, dirStyle]}>
              {wallet ? `${fmtPrice(Number(wallet.balance))} ${egp}` : '—'}
            </Text>
          </View>
          {errorBanner}
          <Button label={B.payWithWallet} onPress={handleWallet} loading={submitting} disabled={submitting} fullWidth />
          {backLink(backToMethod)}
        </View>
      ) : step === 'instapay' || step === 'mobile-wallet' ? (
        <View style={styles.block}>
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
          <Text style={styles.doneIcon}>👑</Text>
          <Text style={[styles.doneTitle, dirStyle]}>{tx('مبروك! إنت دلوقتي برو 👑', 'Congrats! You’re Pro now 👑')}</Text>
          <Text style={[styles.doneBody, dirStyle]}>
            {tx('برو حتى', 'Pro until')}: {fmtDate(paidUntil ?? status.proUntil, locale)}
          </Text>
          {!IS_IOS && wallet ? (
            <Text style={[styles.doneBody, dirStyle]}>
              {B.walletBalance}: {fmtPrice(Number(wallet.balance))} {egp}
            </Text>
          ) : null}
          <View style={styles.doneCtaRow}>
            <Button label={`➕ ${tx('أضف إعلان', 'Add a listing')}`} variant="primary" onPress={() => router.replace('/products/add' as never)} />
            <Button label={tx('رجوع لبرو', 'Back to Pro')} variant="outline" onPress={() => setStep('pick')} />
          </View>
        </View>
      ) : step === 'transfer-done' ? (
        <View style={styles.donePanel}>
          <Text style={styles.doneIcon}>✅</Text>
          <Text style={[styles.doneTitle, dirStyle]}>{tx('تم استلام طلبك!', 'Request received!')}</Text>
          <Text style={[styles.doneBody, dirStyle]}>
            {tx('طلبك قيد المراجعة، وهيتفعّل برو أول ما نأكد التحويل خلال 24 ساعة.', 'Your request is under review. Pro turns on once we confirm the transfer, within 24 hours.')}
          </Text>
          <View style={styles.doneCtaRow}>
            <Button label={tx('رجوع للوحة التحكم', 'Back to dashboard')} variant="primary" onPress={() => router.replace('/dashboard' as never)} />
          </View>
        </View>
      ) : null}
    </DashboardLayout>
  )
}

function UsageRow({ label, value }: { label: string; value: string }) {
  const { rowDir, dirStyle } = useDir()
  const styles = useStyles()
  return (
    <View style={[styles.usageRow, rowDir]}>
      <Text style={[styles.usageLabel, dirStyle]}>{label}</Text>
      <Text style={styles.usageValue}>{value}</Text>
    </View>
  )
}

function MethodCard(props: {
  title: string
  note: string
  warn?: string | null
  selected: boolean
  disabled?: boolean
  onPress: () => void
}) {
  const { rowDir, dirStyle } = useDir()
  const styles = useStyles()
  return (
    <Pressable
      onPress={props.onPress}
      disabled={props.disabled}
      style={[styles.methodCard, props.selected && styles.methodCardOn, props.disabled && styles.methodCardDisabled]}
      accessibilityRole="radio"
      accessibilityState={{ selected: props.selected, disabled: props.disabled }}
    >
      <View style={[styles.methodHeader, rowDir]}>
        <View style={[styles.radioDot, props.selected && styles.radioDotOn]} />
        <Text style={[styles.methodTitle, dirStyle]}>{props.title}</Text>
      </View>
      <Text style={[styles.methodNote, dirStyle]}>{props.note}</Text>
      {props.warn ? <Text style={[styles.methodWarn, dirStyle]}>{props.warn}</Text> : null}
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

const GOLD = '#E9C46A'

const makeStyles = (colors: ThemeColors, dark?: boolean) => StyleSheet.create({
  loadingBox: { paddingVertical: spacing.xl, alignItems: 'center', gap: spacing.sm },
  mutedText: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted, lineHeight: 20 },
  block: { gap: spacing.sm },
  statusCard: {
    backgroundColor: '#1A2540',
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: 6,
  },
  statusTitle: { fontFamily: fonts.bold, fontSize: 17, color: '#FFFFFF' },
  statusNote: { fontFamily: fonts.regular, fontSize: 13, color: 'rgba(255,255,255,0.8)', lineHeight: 19 },
  renewRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 8,
  },
  cardTitle: { fontFamily: fonts.bold, fontSize: 15, color: colors.heading },
  usageRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  usageLabel: { fontFamily: fonts.regular, fontSize: 13.5, color: colors.text ?? colors.heading, flex: 1 },
  usageValue: { fontFamily: fonts.bold, fontSize: 14, color: colors.heading },
  offerCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: GOLD,
    padding: spacing.md,
    gap: 8,
  },
  offerTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.heading },
  cycleRow: { flexDirection: 'row', gap: spacing.sm },
  cycleBtn: {
    flex: 1,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.sm,
    gap: 2,
  },
  cycleBtnOn: { borderColor: colors.y, backgroundColor: colors.yellowBg },
  cycleName: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.muted },
  cyclePrice: { fontFamily: fonts.bold, fontSize: 17, color: colors.heading },
  cyclePer: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  cycleTag: { fontFamily: fonts.semiBold, fontSize: 11, color: dark ? GOLD : '#8A5A00', marginTop: 2 },
  launchTag: { color: dark ? '#FF8A5C' : '#B4380B' },
  benefitRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  benefitText: { flex: 1, fontFamily: fonts.regular, fontSize: 13.5, color: colors.heading, lineHeight: 20 },
  primaryCta: {
    marginTop: spacing.sm,
    backgroundColor: colors.y,
    borderRadius: radius.md,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  primaryCtaDisabled: { opacity: 0.45 },
  primaryCtaText: { fontFamily: fonts.bold, fontSize: 15, color: colors.dk },
  sectionTitle: { fontFamily: fonts.semiBold, fontSize: 15, color: colors.heading, marginTop: spacing.xs },
  summaryBox: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 4,
  },
  summaryLabel: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  summaryValue: { fontFamily: fonts.bold, fontSize: 17, color: colors.heading },
  methodCard: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.md,
  },
  methodCardOn: { borderColor: colors.y, backgroundColor: colors.yellowBg },
  methodCardDisabled: { opacity: 0.55 },
  methodHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 4 },
  methodNote: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted, lineHeight: 18 },
  radioDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.dot,
    backgroundColor: colors.card,
  },
  radioDotOn: { borderColor: colors.y, backgroundColor: colors.y },
  methodTitle: { fontFamily: fonts.semiBold, fontSize: 15, color: colors.heading },
  methodWarn: { marginTop: 4, fontFamily: fonts.semiBold, fontSize: 11, color: colors.red },
  backBtn: { marginTop: spacing.sm, alignSelf: 'center', paddingVertical: 6, paddingHorizontal: 12 },
  backBtnText: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.muted },
  errorBanner: {
    backgroundColor: colors.redBg,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: dark ? 'rgba(239,68,68,0.35)' : '#FECACA',
    padding: spacing.sm,
  },
  errorBannerText: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.red, textAlign: 'center' },
  legalLinks: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: spacing.md },
  legalLink: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.heading, textDecorationLine: 'underline' },
  legalDot: { fontFamily: fonts.regular, fontSize: 12, color: colors.subtle },
  donePanel: { alignItems: 'center', paddingVertical: spacing.lg, gap: spacing.sm },
  doneIcon: { fontSize: 52, lineHeight: 60, marginBottom: spacing.xs },
  doneTitle: { fontFamily: fonts.bold, fontSize: 22, color: colors.heading, textAlign: 'center' },
  doneBody: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted, textAlign: 'center', lineHeight: 22 },
  doneCtaRow: { width: '100%', gap: spacing.sm, marginTop: spacing.md },
})

const themedStyles = { light: makeStyles(lightColors), dark: makeStyles(darkColors, true) }
function useStyles() {
  return themedStyles[useTheme().mode]
}
