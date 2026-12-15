import React, { useEffect, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { DashboardLayout } from '@/components/DashboardLayout'
import { darkColors, fonts, lightColors, radius, spacing, type ThemeColors } from '@/constants/theme'
import { useTheme } from '@/contexts/theme'
import { useLocale } from '@/contexts/locale'
import { useAuth } from '@/contexts/auth'
import { SiteSettings, WalletBalance, getSiteSettings } from '@/lib/api'
import { authFetch, authErrorMessage, updateStoredUser, AUTH_ERR } from '@/lib/auth'
import { finalizePaymentSuccess, verifyIapPurchase } from '@/lib/payment'
import { IS_IOS } from '@/lib/platform'
import {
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
import { requestPromotionIapProduct } from '@/lib/iap-products'
import {
  getBroRequest,
  getBroStatusAuthed,
  payRequestPromotionScreenshot,
  payRequestPromotionWallet,
  type BroRequestView,
  type RequestPromotionInfo,
} from '@/lib/bro'
import { canUrgent, urgentTimeLeft, useMinuteClock } from '@/components/bro/BroUrgent'
import { useBroDir } from '@/components/bro/BroCardParts'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { PaymentScreenshotUpload } from '@/components/ui/PaymentScreenshotUpload'
import { InstapayQrCard } from '@/components/InstapayQrCard'
import { MobileWalletCard } from '@/components/MobileWalletCard'

type Step = 'method' | 'apple-iap' | 'paid-done' | 'transfer-done'
type AndroidMethod = 'wallet' | 'instapay' | 'mobile-wallet'

export default function UrgentCheckoutScreen() {
  const { id: rawId } = useLocalSearchParams<{ id: string }>()
  const id = Number(rawId)
  const { t, locale } = useLocale()
  const u = t.urgent
  const { refetchUser } = useAuth()
  const { ar, rowDir, colDir, dirStyle } = useBroDir()
  const { colors } = useTheme()
  const styles = useStyles()
  const now = useMinuteClock()

  const [loading, setLoading] = useState(true)
  const [view, setView] = useState<BroRequestView | null>(null)
  const [promo, setPromo] = useState<RequestPromotionInfo | null>(null)
  const [settings, setSettings] = useState<SiteSettings | null>(null)
  const [wallet, setWallet] = useState<WalletBalance | null>(null)
  const [step, setStep] = useState<Step>('method')
  const [method, setMethod] = useState<AndroidMethod>('wallet')
  const [screenshotKey, setScreenshotKey] = useState('')
  const [buyerPhone, setBuyerPhone] = useState('')
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [promotedUntil, setPromotedUntil] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        if (!(id > 0)) return
        const [v, s, st, w] = await Promise.all([
          getBroRequest(id).catch(() => null),
          getBroStatusAuthed().catch(() => null),
          getSiteSettings().catch(() => null),
          IS_IOS ? Promise.resolve(null) : authFetch<WalletBalance>('/payments/wallet/balance').catch(() => null),
        ])
        if (cancelled) return
        setView(v)
        const p = s?.enabled ? s.requestPromotion : undefined
        setPromo(p?.enabled ? p : null)
        setSettings(st)
        setWallet(w)
        if (p && w && Number(w.balance) < p.price) {
          setMethod(st?.instapayEnabled !== false ? 'instapay' : 'mobile-wallet')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [id])

  const price = promo?.price ?? 0
  const canWallet = wallet !== null && Number(wallet.balance) >= price
  const instapayEnabled = settings?.instapayEnabled !== false
  const mobileWalletEnabled = settings?.mobileWalletEnabled !== false
  const eligible = !!view && canUrgent(view.request, view.boardExpiresAt, promo, now)
  const iapSku = promo?.appleProductId ?? null
  const egp = ar ? 'ج.م' : 'EGP'
  const fill = (tpl: string) => tpl.replace('{price}', String(price))

  async function refreshAfterPaid() {
    const profile = await finalizePaymentSuccess()
    if (profile) await updateStoredUser(profile)
    await refetchUser()
  }

  async function handleWallet() {
    setSubmitError(null)
    setSubmitting(true)
    try {
      const res = await payRequestPromotionWallet(id)
      setWallet(prev => (prev
        ? { ...prev, balance: res.newBalance }
        : { balance: res.newBalance, totalToppedUp: 0, totalSpent: 0 }))
      setPromotedUntil(res.promotedUntil)
      await refreshAfterPaid().catch(() => undefined)
      setStep('paid-done')
    } catch (err) {
      setSubmitError(authErrorMessage(err, t) || u.errGeneric)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleTransfer(kind: 'instapay' | 'mobile-wallet') {
    if (!screenshotKey) return setSubmitError(u.errReceipt)
    if (!buyerPhone.trim()) return setSubmitError(u.errPhone)
    setSubmitError(null)
    setSubmitting(true)
    try {
      await payRequestPromotionScreenshot(id, kind, screenshotKey, buyerPhone.trim())
      setStep('transfer-done')
    } catch (err) {
      setSubmitError(authErrorMessage(err, t) || u.errGeneric)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleApple() {
    if (!iapSku || !promo) return
    const product = requestPromotionIapProduct(iapSku)
    setSubmitError(null)
    setStep('apple-iap')
    setSubmitting(true)
    const subs: { updated: EventSubscription | null; error: EventSubscription | null } = {
      updated: null,
      error: null,
    }
    try {
      await initIap()
      const skProduct = await requireIosProduct(product.sku, product.type)
      const customerPrice = typeof skProduct.price === 'number' ? skProduct.price : undefined
      const customerCurrency = skProduct.currency || 'EGP'
      const purchase = await new Promise<Purchase>((resolve, reject) => {
        subs.updated = addPurchaseUpdatedListener(p => {
          if (p.productId === product.sku) resolve(p)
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
        requestIosPurchase(product.sku, product.type).catch(reject)
      })
      const jws = await getIosJws(purchase)
      if (!jws) throw new Error(ar ? 'تعذر التحقق من العملية' : 'Could not verify transaction')
      await verifyIapPurchase({
        signedTransaction: jws,
        metadata: {
          requestId: id,
          days: promo.days,
          ...(customerPrice !== undefined && { customerPrice }),
          customerCurrency,
        },
      })
      await finishIosPurchase(purchase, product.isConsumable)
      await refreshAfterPaid().catch(() => undefined)
      const fresh = await getBroRequest(id).catch(() => null)
      if (fresh) {
        setView(fresh)
        setPromotedUntil(fresh.request.promotedUntil ?? null)
      }
      setStep('paid-done')
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : ''
      if (msg !== '__CANCELLED__') setSubmitError(authErrorMessage(e, t) || u.errGeneric)
      setStep('method')
    } finally {
      subs.updated?.remove()
      subs.error?.remove()
      await endIap()
      setSubmitting(false)
    }
  }

  const backToRequest = (
    <Button label={u.backToRequest} variant="primary" onPress={() => router.replace(`/bro/requests/${id}` as never)} fullWidth />
  )

  const errorBanner = submitError ? (
    <View style={styles.errorBanner}>
      <Text style={styles.errorBannerText}>{submitError}</Text>
    </View>
  ) : null

  let body: React.ReactNode
  if (loading) {
    body = (
      <View style={styles.loadingBox}>
        <ActivityIndicator color={colors.heading} />
      </View>
    )
  } else if (step === 'paid-done') {
    body = (
      <View style={styles.donePanel}>
        <Text style={styles.doneIcon}>⚡</Text>
        <Text style={[styles.doneTitle, dirStyle]}>{u.successTitle}</Text>
        {promotedUntil ? (
          <Text style={[styles.doneBody, dirStyle]}>
            {u.successBody.replace('{time}', urgentTimeLeft(promotedUntil, now, u, locale))}
          </Text>
        ) : null}
        <View style={styles.doneCtaRow}>{backToRequest}</View>
      </View>
    )
  } else if (step === 'transfer-done') {
    body = (
      <View style={styles.donePanel}>
        <Text style={styles.doneIcon}>✅</Text>
        <Text style={[styles.doneTitle, dirStyle]}>{u.pendingTitle}</Text>
        <Text style={[styles.doneBody, dirStyle]}>{u.pendingBody}</Text>
        <View style={styles.doneCtaRow}>{backToRequest}</View>
      </View>
    )
  } else if (!view || !promo || !eligible || (IS_IOS && !iapSku)) {
    body = (
      <View style={styles.block}>
        <Text style={[styles.mutedText, dirStyle, styles.center]}>{u.notEligible}</Text>
        {view ? backToRequest : null}
      </View>
    )
  } else if (step === 'apple-iap') {
    body = (
      <View style={styles.loadingBox}>
        <ActivityIndicator color={colors.heading} />
        <Text style={[styles.mutedText, dirStyle]}>
          {ar ? 'جارٍ معالجة الدفع عبر Apple…' : 'Processing Apple payment…'}
        </Text>
        <LegalLinks />
      </View>
    )
  } else if (IS_IOS) {
    body = (
      <View style={styles.block}>
        {errorBanner}
        <Pressable style={styles.primaryCta} onPress={handleApple} accessibilityRole="button">
          <Ionicons name="logo-apple" size={18} color={colors.dk} />
          <Text style={styles.primaryCtaText}>{fill(u.payIap)}</Text>
        </Pressable>
        <LegalLinks />
      </View>
    )
  } else {
    body = (
      <View style={styles.block}>
        <Text style={[styles.sectionTitle, dirStyle]}>{u.chooseMethod}</Text>
        <MethodCard
          title={u.walletTab}
          note={`${u.walletBalance} · ${wallet ? `${Number(wallet.balance)} ${egp}` : '—'}`}
          selected={method === 'wallet'}
          onPress={() => { setSubmitError(null); setMethod('wallet') }}
        />
        {instapayEnabled ? (
          <MethodCard
            title="InstaPay"
            selected={method === 'instapay'}
            onPress={() => { setSubmitError(null); setMethod('instapay') }}
          />
        ) : null}
        {mobileWalletEnabled ? (
          <MethodCard
            title={u.mobileWalletTab}
            selected={method === 'mobile-wallet'}
            onPress={() => { setSubmitError(null); setMethod('mobile-wallet') }}
          />
        ) : null}

        {method === 'wallet' ? (
          canWallet ? (
            <View style={styles.block}>
              <Text style={[styles.mutedText, dirStyle]}>{fill(u.walletDeduct)}</Text>
              {errorBanner}
              <Button label={fill(u.payWallet)} onPress={handleWallet} loading={submitting} disabled={submitting} fullWidth />
            </View>
          ) : (
            <View style={styles.block}>
              <Text style={[styles.warnText, dirStyle]}>{u.insufficient}</Text>
              <Button label={u.topUp} variant="outline" onPress={() => router.push('/dashboard/wallet' as never)} fullWidth />
            </View>
          )
        ) : (
          <View style={styles.block}>
            {method === 'instapay' ? (
              <InstapayQrCard amount={price} />
            ) : (
              <MobileWalletCard
                amount={price}
                walletNumber={settings?.mobileWalletAccount ?? ''}
                walletName={settings?.mobileWalletName ?? null}
              />
            )}
            <PaymentScreenshotUpload
              label={u.receiptLabel}
              hint={u.receiptHint}
              value={screenshotKey}
              onChange={setScreenshotKey}
              context={method === 'instapay' ? 'urgent-request-instapay' : 'urgent-request-mobile-wallet'}
            />
            <Input
              label={u.phoneLabel}
              value={buyerPhone}
              onChangeText={setBuyerPhone}
              keyboardType="phone-pad"
              autoCapitalize="none"
            />
            {errorBanner}
            <Button
              label={u.sendReceipt}
              onPress={() => handleTransfer(method)}
              loading={submitting}
              disabled={submitting}
              fullWidth
            />
          </View>
        )}
      </View>
    )
  }

  const request = view?.request
  const showHeader = !loading && request && step !== 'paid-done' && step !== 'transfer-done'

  return (
    <DashboardLayout title={u.checkoutTitle}>
      {showHeader ? (
        <View style={[styles.summaryBox, colDir]}>
          <Text style={[styles.summaryValue, dirStyle]}>{u.checkoutFor.replace('{model}', request.modelText)}</Text>
          {promo ? (
            <View style={[styles.priceRow, rowDir]}>
              <Text style={styles.price}>{u.price.replace('{price}', String(promo.price))}</Text>
              <Text style={styles.perDays}>{u.perDays.replace('{days}', String(promo.days))}</Text>
            </View>
          ) : null}
          {request.isPromoted ? <Text style={[styles.mutedText, dirStyle]}>{u.stackNote}</Text> : null}
        </View>
      ) : null}
      {body}
    </DashboardLayout>
  )
}

function MethodCard(props: { title: string; note?: string; selected: boolean; onPress: () => void }) {
  const { rowDir, dirStyle } = useBroDir()
  const styles = useStyles()
  return (
    <Pressable
      onPress={props.onPress}
      style={[styles.methodCard, props.selected && styles.methodCardSelected]}
      accessibilityRole="radio"
      accessibilityState={{ selected: props.selected }}
    >
      <View style={[styles.methodHeader, rowDir]}>
        <View style={[styles.radioDot, props.selected && styles.radioDotOn]} />
        <Text style={[styles.methodTitle, dirStyle]}>{props.title}</Text>
      </View>
      {props.note ? <Text style={[styles.mutedText, dirStyle]}>{props.note}</Text> : null}
    </Pressable>
  )
}

function LegalLinks() {
  const { ar, rowDir } = useBroDir()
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
  warnText: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.red, lineHeight: 20 },
  center: { textAlign: 'center', paddingVertical: spacing.lg },
  block: { gap: spacing.sm },
  summaryBox: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 6,
    marginBottom: spacing.md,
  },
  summaryValue: { fontFamily: fonts.bold, fontSize: 16, color: colors.heading },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  price: { fontFamily: fonts.black, fontSize: 22, color: colors.heading },
  perDays: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.muted },
  sectionTitle: { fontFamily: fonts.semiBold, fontSize: 15, color: colors.heading },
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
  primaryCtaText: { fontFamily: fonts.bold, fontSize: 15, color: colors.dk },
  methodCard: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.md,
  },
  methodCardSelected: { borderColor: colors.y, backgroundColor: colors.yellowBg },
  methodHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 2 },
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
