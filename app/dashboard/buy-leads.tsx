import React, { useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { DashboardLayout } from '@/components/DashboardLayout'
import { darkColors, fonts, lightColors, radius, spacing, type ThemeColors } from '@/constants/theme'
import { useTheme } from '@/contexts/theme'
import { useLocale } from '@/contexts/locale'
import { useAuth } from '@/contexts/auth'
import {
  LeadPack,
  LeadsMe,
  SiteSettings,
  WalletBalance,
  getLeadPacks,
  getLeadsMe,
  getSiteSettings,
  payLeadPackTransfer,
  payLeadPackWallet,
} from '@/lib/api'
import { authFetch, authErrorMessage, updateStoredUser, AUTH_ERR } from '@/lib/auth'
import { finalizePaymentSuccess, verifyIapPurchase } from '@/lib/payment'
import { IS_IOS, SUBSCRIPTION_UI_ENABLED } from '@/lib/platform'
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
import { LEAD_SKUS, getIapProduct, iosFallbackDisplayPrice } from '@/lib/iap-products'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { PaymentScreenshotUpload } from '@/components/ui/PaymentScreenshotUpload'
import { InstapayQrCard } from '@/components/InstapayQrCard'
import { MobileWalletCard } from '@/components/MobileWalletCard'
import { StoreApplicationStatusCard } from '@/components/StoreApplicationStatusCard'
import { useMyStoreApplication } from '@/hooks/useMyStoreApplication'
import { ProBanner } from '@/components/ProPick'
import { getMyInvites, inviteCapLeft, type MyInvites } from '@/lib/invites'

function useDir() {
  const { locale } = useLocale()
  const ar = locale === 'ar'
  return {
    ar,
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

/** App Store SKU for a pack: the admin-set appleProductId, else the conventional id. */
function skuForPack(p: LeadPack): string {
  return p.appleProductId || `com.vatix.leads.${p.count}`
}

export default function BuyLeadsScreen() {
  const { t } = useLocale()
  const { user, refetchUser } = useAuth()
  const { ar, rowDir, colDir, dirStyle } = useDir()
  const { colors } = useTheme()
  const styles = useStyles()
  const params = useLocalSearchParams<{ conversationId?: string }>()
  const convId = params.conversationId && Number(params.conversationId) > 0
    ? Number(params.conversationId)
    : undefined
  const L = t.leads
  const B = t.buySlots
  const egp = ar ? 'ج.م' : 'EGP'

  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [packs, setPacks] = useState<LeadPack[]>([])
  const [me, setMe] = useState<LeadsMe | null>(null)
  const [settings, setSettings] = useState<SiteSettings | null>(null)
  const [wallet, setWallet] = useState<WalletBalance | null>(null)
  const [iosPriceMap, setIosPriceMap] = useState<Record<string, string>>({})
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [step, setStep] = useState<Step>('pick')
  const [method, setMethod] = useState<AndroidMethod>('wallet')
  const [screenshotKey, setScreenshotKey] = useState('')
  const [buyerPhone, setBuyerPhone] = useState('')
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const [p, m, s, w] = await Promise.all([
          getLeadPacks().catch(() => null),
          getLeadsMe().catch(() => null),
          getSiteSettings().catch(() => null),
          authFetch<WalletBalance>('/payments/wallet/balance').catch(() => null),
        ])
        if (cancelled) return
        if (!p) {
          setLoadFailed(true)
          return
        }
        let visible = p.filter((x) => x.isActive !== false).sort((a, b) => a.count - b.count)
        if (IS_IOS) {
          const skus = Array.from(new Set([...LEAD_SKUS, ...visible.map(skuForPack)]))
          const products = await fetchIosProducts(skus, 'in-app').catch(() => [])
          if (cancelled) return
          const map: Record<string, string> = {}
          for (const prod of products as Array<{ id: string; displayPrice?: string }>) {
            if (prod?.id) map[prod.id] = prod.displayPrice ?? ''
          }
          // iOS can only sell packs that App Store actually returned.
          visible = visible.filter((x) => skuForPack(x) in map)
          setIosPriceMap(map)
        }
        setPacks(visible)
        setMe(m)
        setSettings(s)
        setWallet(w)
        if (visible.length) setSelectedId(visible[Math.min(1, visible.length - 1)].id)
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const selected = useMemo(() => packs.find((p) => p.id === selectedId) ?? null, [packs, selectedId])
  const price = selected ? Number(selected.price) : 0
  const canWallet = wallet !== null && selected !== null && Number(wallet.balance) >= price
  const instapayEnabled = settings?.instapayEnabled !== false
  const mobileWalletEnabled = settings?.mobileWalletEnabled !== false

  function displayPrice(p: LeadPack): string {
    if (IS_IOS) {
      const sku = skuForPack(p)
      return iosPriceMap[sku] || iosFallbackDisplayPrice(sku) || `${Number(p.price)} ${egp}`
    }
    return `${Number(p.price)} ${egp}`
  }

  async function refreshAfterPaid() {
    const profile = await finalizePaymentSuccess()
    if (profile) await updateStoredUser(profile)
    await refetchUser()
    const m = await getLeadsMe().catch(() => null)
    if (m) setMe(m)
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
    if (!selected) return
    setSubmitError(null)
    setSubmitting(true)
    try {
      const res = await payLeadPackWallet(selected.id, convId)
      setWallet((prev) => (prev
        ? { ...prev, balance: res.newBalance }
        : { balance: res.newBalance, totalToppedUp: 0, totalSpent: 0 }))
      await refreshAfterPaid()
      setStep('paid-done')
    } catch (err) {
      setSubmitError(authErrorMessage(err, t) || B.paymentFailed)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleTransfer(kind: 'instapay' | 'mobile-wallet') {
    if (!selected) return
    if (!screenshotKey) return setSubmitError(B.missingScreenshot)
    if (!buyerPhone.trim()) return setSubmitError(B.missingPhone)
    setSubmitError(null)
    setSubmitting(true)
    try {
      await payLeadPackTransfer(kind, {
        packId: selected.id,
        screenshotKey,
        buyerPhone: buyerPhone.trim(),
        ...(convId ? { conversationId: convId } : {}),
      })
      setStep('transfer-done')
    } catch (err) {
      setSubmitError(authErrorMessage(err, t) || B.paymentFailed)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleApple() {
    if (!selected) return
    const sku = skuForPack(selected)
    const known = getIapProduct(sku)
    const productType = known?.type ?? 'in-app'
    const isConsumable = known?.isConsumable ?? true
    setSubmitError(null)
    setStep('apple-iap')
    setSubmitting(true)
    const subs: { updated: EventSubscription | null; error: EventSubscription | null } = {
      updated: null,
      error: null,
    }
    try {
      await initIap()
      const skProduct = await requireIosProduct(sku, productType)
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
        requestIosPurchase(sku, productType).catch(reject)
      })
      const jws = await getIosJws(purchase)
      if (!jws) throw new Error(ar ? 'تعذر التحقق من العملية' : 'Could not verify transaction')
      await verifyIapPurchase({
        signedTransaction: jws,
        metadata: {
          packId: selected.id,
          ...(convId ? { conversationId: convId } : {}),
          ...(customerPrice !== undefined && { customerPrice }),
          customerCurrency,
        },
      })
      await finishIosPurchase(purchase, isConsumable)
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

  function startOver() {
    setScreenshotKey('')
    setBuyerPhone('')
    setSubmitError(null)
    setStep('pick')
  }

  const errorBanner = submitError ? (
    <View style={styles.errorBanner}>
      <Text style={styles.errorBannerText}>{submitError}</Text>
    </View>
  ) : null

  const backLink = (onPress: () => void) => (
    <Pressable onPress={onPress} hitSlop={8} style={styles.backBtn} accessibilityRole="button" disabled={submitting}>
      <Text style={[styles.backBtnText, dirStyle]}>{ar ? 'رجوع' : 'Back'}</Text>
    </Pressable>
  )

  const summary = selected ? (
    <View style={[styles.summaryBox, colDir]}>
      <Text style={[styles.summaryLabel, dirStyle]}>{ar ? 'الباقة' : 'Pack'}</Text>
      <Text style={[styles.summaryValue, dirStyle]}>
        {buyersLabel(selected.count, ar)} · {displayPrice(selected)}
      </Text>
    </View>
  ) : null

  const doneButtons = (
    <View style={styles.doneCtaRow}>
      {convId ? (
        <Button
          label={L.backToChat}
          variant="primary"
          onPress={() => router.replace(`/dashboard/messages/${convId}` as never)}
        />
      ) : (
        <Button label={L.backToInbox} variant="primary" onPress={() => router.replace('/dashboard/messages' as never)} />
      )}
      <Button label={B.buyAnotherPack} variant="outline" onPress={startOver} />
    </View>
  )

  return (
    <DashboardLayout title={L.pageTitle}>
      <View style={colDir}>
        <Text style={[styles.heading, dirStyle]}>{L.pageTitle}</Text>
        <Text style={[styles.sub, dirStyle]}>{L.pageIntro}</Text>
      </View>

      {me ? (
        <View style={[styles.statsRow, rowDir]}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{me.credits}</Text>
            <Text style={[styles.statLabel, dirStyle]}>{L.owned}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>
              {me.freeLeft}/{me.freePerMonth}
            </Text>
            <Text style={[styles.statLabel, dirStyle]}>{L.freeLeft}</Text>
          </View>
        </View>
      ) : null}

      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator color={colors.heading} />
          <Text style={[styles.mutedText, dirStyle]}>{B.loading}</Text>
        </View>
      ) : loadFailed || packs.length === 0 ? (
        <View style={styles.loadingBox}>
          <Text style={[styles.mutedText, dirStyle]}>{loadFailed ? L.loadFailed : L.none}</Text>
        </View>
      ) : step === 'pick' ? (
        <View style={styles.block}>
          {packs.map((p) => {
            const isSel = p.id === selectedId
            return (
              <Pressable
                key={p.id}
                onPress={() => setSelectedId(p.id)}
                style={[styles.packCard, isSel && styles.packCardSelected]}
                accessibilityRole="button"
                accessibilityState={{ selected: isSel }}
              >
                <View style={[styles.packTop, rowDir]}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.packName, dirStyle]}>{buyersLabel(p.count, ar)}</Text>
                    <Text style={[styles.packDesc, dirStyle]}>{L.packSub} · {L.never}</Text>
                  </View>
                </View>
                <View style={[styles.priceRow, rowDir]}>
                  <Text style={[styles.price, dirStyle]}>{displayPrice(p)}</Text>
                </View>
              </Pressable>
            )
          })}
          <Pressable
            style={[styles.primaryCta, !selected && styles.primaryCtaDisabled]}
            disabled={!selected}
            onPress={goToMethod}
            accessibilityRole="button"
          >
            <Text style={styles.primaryCtaText}>{B.buyArrow}</Text>
            <Ionicons name={ar ? 'chevron-back' : 'chevron-forward'} size={18} color={colors.dk} />
          </Pressable>
          <ProBanner style={{ marginTop: spacing.md }} />
          {user?.type === 'client' ? <StoreUpgradeCard /> : null}
          {settings?.referralEnabled ? <InviteCard /> : null}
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
            <LegalLinks />
            {backLink(() => setStep('pick'))}
          </View>
        ) : (
          <View style={styles.block}>
            {summary}
            <Text style={[styles.sectionTitle, dirStyle]}>{B.choosePaymentMethod}</Text>
            <MethodCard
              title={B.payWithWallet}
              note={`${B.walletBalance} · ${wallet ? `${Number(wallet.balance)} ${egp}` : '—'}`}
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
              {ar ? 'جارٍ معالجة الدفع عبر Apple…' : 'Processing Apple payment…'}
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
              {wallet ? `${Number(wallet.balance)} ${egp}` : '—'}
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
            context={step === 'instapay' ? 'buy-leads-instapay' : 'buy-leads-mobile-wallet'}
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
          <Text style={styles.doneIcon}>✅</Text>
          <Text style={[styles.doneTitle, dirStyle]}>{B.paymentSuccessTitle}</Text>
          <Text style={[styles.doneBody, dirStyle]}>
            {convId ? `${L.walletBody} ${L.unlockedAfterBuy}` : L.walletBody}
          </Text>
          {doneButtons}
        </View>
      ) : step === 'transfer-done' ? (
        <View style={styles.donePanel}>
          <Text style={styles.doneIcon}>✅</Text>
          <Text style={[styles.doneTitle, dirStyle]}>{B.requestReceivedTitle}</Text>
          <Text style={[styles.doneBody, dirStyle]}>{L.pendingBody}</Text>
          {doneButtons}
        </View>
      ) : null}
    </DashboardLayout>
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
      style={[styles.methodCard, props.selected && styles.packCardSelected, props.disabled && styles.methodCardDisabled]}
      accessibilityRole="radio"
      accessibilityState={{ selected: props.selected, disabled: props.disabled }}
    >
      <View style={[styles.methodHeader, rowDir]}>
        <View style={[styles.radioDot, props.selected && styles.radioDotOn]} />
        <Text style={[styles.methodTitle, dirStyle]}>{props.title}</Text>
      </View>
      <Text style={[styles.packDesc, dirStyle]}>{props.note}</Text>
      {props.warn ? <Text style={[styles.methodWarn, dirStyle]}>{props.warn}</Text> : null}
    </Pressable>
  )
}

/** Clients: stores read buyer messages without credits, so pitch the conversion. */
function StoreUpgradeCard() {
  const { t } = useLocale()
  const { ar, rowDir, colDir, dirStyle } = useDir()
  const { colors } = useTheme()
  const styles = useStyles()
  const { app: application, open: applied, loaded } = useMyStoreApplication()
  if (!SUBSCRIPTION_UI_ENABLED || !loaded) return null
  if (applied && application) return <StoreApplicationStatusCard app={application} />
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/dashboard/subscription', params: { upgrade: 'store' } } as never)}
      style={({ pressed }) => [styles.storeCard, rowDir, pressed && { opacity: 0.85 }]}
      accessibilityRole="button"
    >
      <Ionicons name="storefront-outline" size={22} color={colors.yellowText} />
      <View style={[{ flex: 1 }, colDir]}>
        <Text style={[styles.storeTitle, dirStyle]}>{t.leads.storeUpgradeTitle}</Text>
        <Text style={[styles.storeBody, dirStyle]}>{t.leads.storeUpgradeBody}</Text>
        <Text style={[styles.storeCta, dirStyle]}>{t.leads.storeUpgradeCta}</Text>
      </View>
      <Ionicons name={ar ? 'chevron-back' : 'chevron-forward'} size={16} color={colors.yellowText} />
    </Pressable>
  )
}

/** Free leads for inviting friends — shown only while referrals are on and the monthly cap isn't used up. */
function InviteCard() {
  const { t } = useLocale()
  const { ar, rowDir, colDir, dirStyle } = useDir()
  const { colors } = useTheme()
  const styles = useStyles()
  const [invites, setInvites] = useState<MyInvites | null>(null)
  useEffect(() => {
    getMyInvites().then(setInvites).catch(() => {})
  }, [])
  if (!invites?.enabled) return null
  const left = inviteCapLeft(invites)
  if (left === 0) return null
  return (
    <Pressable
      onPress={() => router.push('/dashboard/invite' as never)}
      style={({ pressed }) => [styles.storeCard, rowDir, pressed && { opacity: 0.85 }]}
      accessibilityRole="button"
    >
      <Ionicons name="gift-outline" size={22} color={colors.yellowText} />
      <View style={[{ flex: 1 }, colDir]}>
        <Text style={[styles.storeTitle, dirStyle]}>{t.invites.cardTitle}</Text>
        <Text style={[styles.storeBody, dirStyle]}>{t.invites.cardBody.replace('{leads}', String(invites.leadsPerFriend))}</Text>
        {left !== null ? (
          <Text style={[styles.storeBody, dirStyle, { fontFamily: fonts.semiBold }]}>
            {t.invites.capHint.replace('{cap}', String(invites.monthlyCap)).replace('{left}', String(left))}
          </Text>
        ) : null}
      </View>
      <Ionicons name={ar ? 'chevron-back' : 'chevron-forward'} size={16} color={colors.yellowText} />
    </Pressable>
  )
}

function LegalLinks() {
  const { ar, rowDir } = useDir()
  const styles = useStyles()
  const termsLabel = ar ? 'شروط الاستخدام' : 'Terms of Use (EULA)'
  const privacyLabel = ar ? 'سياسة الخصوصية' : 'Privacy Policy'
  return (
    <View style={[styles.legalLinks, rowDir]}>
      <Pressable onPress={() => router.push('/terms')} hitSlop={8} accessibilityRole="link">
        <Text style={styles.legalLink}>{termsLabel}</Text>
      </Pressable>
      <Text style={styles.legalDot}> · </Text>
      <Pressable onPress={() => router.push('/privacy')} hitSlop={8} accessibilityRole="link">
        <Text style={styles.legalLink}>{privacyLabel}</Text>
      </Pressable>
    </View>
  )
}

const makeStyles = (colors: ThemeColors, dark?: boolean) => StyleSheet.create({
  heading: { fontFamily: fonts.bold, fontSize: 22, color: colors.heading, marginBottom: spacing.xs },
  sub: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted, lineHeight: 20, marginBottom: spacing.md },
  statsRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  statCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  statValue: { fontFamily: fonts.bold, fontSize: 20, color: colors.heading },
  statLabel: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  loadingBox: { paddingVertical: spacing.xl, alignItems: 'center', gap: spacing.sm },
  mutedText: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  block: { gap: spacing.sm },
  packCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.md,
  },
  packCardSelected: { borderColor: colors.y, backgroundColor: colors.yellowBg },
  packTop: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, marginBottom: spacing.sm },
  packName: { fontFamily: fonts.semiBold, fontSize: 16, color: colors.heading, marginBottom: 2 },
  packDesc: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted, lineHeight: 18 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  price: { fontFamily: fonts.bold, fontSize: 18, color: colors.price },
  primaryCta: {
    marginTop: spacing.md,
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
  methodCardDisabled: { opacity: 0.55 },
  methodHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 4 },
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
  storeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.yellowBg,
  },
  storeTitle: { fontFamily: fonts.bold, fontSize: 14, color: colors.yellowText },
  storeBody: { fontFamily: fonts.regular, fontSize: 12.5, color: colors.yellowText, lineHeight: 19, marginTop: 2 },
  storeCta: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.yellowText, marginTop: 6 },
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

/** "4 زباين" / "20 زبون" / "4 buyers" — one credit opens one buyer's whole chat. */
function buyersLabel(n: number, ar: boolean): string {
  if (!ar) return `${n} ${n === 1 ? 'buyer' : 'buyers'}`
  if (n === 1) return 'زبون واحد'
  if (n === 2) return 'زبونين'
  return n >= 3 && n <= 10 ? `${n} زباين` : `${n} زبون`
}
