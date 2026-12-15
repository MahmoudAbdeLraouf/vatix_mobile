import React, { useEffect, useMemo, useState } from 'react'
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { darkColors, fonts, lightColors, radius, shadow, spacing, type ThemeColors } from '@/constants/theme'
import { useTheme } from '@/contexts/theme'
import { useLocale } from '@/contexts/locale'
import { authErrorMessage, authPost } from '@/lib/auth'
import { getSiteSettings, SiteSettings } from '@/lib/api'
import { PAID_UI_ENABLED } from '@/lib/platform'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { PaymentScreenshotUpload } from '@/components/ui/PaymentScreenshotUpload'
import { InstapayQrCard } from '@/components/InstapayQrCard'
import { MobileWalletCard } from '@/components/MobileWalletCard'

// Mirrors vatix_website/components/wallet-topup-modal.tsx
// InstaPay + Mobile Wallet flows: manual transfer + screenshot proof, admin-reviewed.

type Step =
  | 'amount'
  | 'instapay'
  | 'instapay-done'
  | 'mobile-wallet'
  | 'mobile-wallet-done'

const PRESETS = [50, 100, 200, 500] as const
const DEFAULT_MIN_AMOUNT = 10

interface Props {
  visible: boolean
  onClose: () => void
  onSuccess?: () => void
}

// Canonical RTL helper — mirrors UpgradeModal's useDir(). Under inherited
// RTL, `textAlign: 'right'` and `flexDirection: 'row-reverse'` resolve
// visually BACKWARDS (double-flip). `rowDir` forces LTR + reversed row so
// the first child anchors to the physical right. `colDir` restores RTL
// context inside those rows so nested text uses `textAlign: 'auto'` =
// start alignment.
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
  }
}

export function WalletTopupModal({ visible, onClose, onSuccess }: Props) {
  const { t } = useLocale()
  const { ar, rowDir } = useDir()
  const insets = useSafeAreaInsets()
  const { colors } = useTheme()
  const styles = useStyles()

  const [step, setStep] = useState<Step>('amount')
  const [amount, setAmount] = useState<string>('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const [settings, setSettings] = useState<SiteSettings | null>(null)
  const [screenshotKey, setScreenshotKey] = useState('')
  const [buyerPhone, setBuyerPhone] = useState('')

  useEffect(() => {
    if (!visible) return
    setStep('amount')
    setAmount('')
    setErr('')
    setBusy(false)
    setScreenshotKey('')
    setBuyerPhone('')
  }, [visible])

  useEffect(() => {
    if (!visible) return
    let live = true
    ;(async () => {
      const s = await getSiteSettings().catch(() => null)
      if (live) setSettings(s)
    })()
    return () => {
      live = false
    }
  }, [visible])

  const parsedAmount = useMemo(() => {
    const n = Number(amount)
    return Number.isFinite(n) ? n : 0
  }, [amount])
  const minAmount = settings?.walletMinTopup ?? DEFAULT_MIN_AMOUNT
  const amountValid = parsedAmount >= minAmount

  async function handleInstapay() {
    if (!screenshotKey) {
      setErr(ar ? 'صورة التحويل مطلوبة' : 'Screenshot required')
      return
    }
    if (!buyerPhone.trim()) {
      setErr(ar ? 'رقم الهاتف مطلوب' : 'Phone number required')
      return
    }
    setBusy(true)
    setErr('')
    try {
      await authPost('/payments/wallet/topup/instapay', {
        amount: parsedAmount,
        screenshotKey,
        buyerPhone: buyerPhone.trim(),
      })
      setStep('instapay-done')
    } catch (e: unknown) {
      setErr(authErrorMessage(e, t))
    } finally {
      setBusy(false)
    }
  }

  async function handleMobileWallet() {
    if (!screenshotKey) {
      setErr(ar ? 'صورة التحويل مطلوبة' : 'Screenshot required')
      return
    }
    if (!buyerPhone.trim()) {
      setErr(ar ? 'رقم الهاتف مطلوب' : 'Phone number required')
      return
    }
    setBusy(true)
    setErr('')
    try {
      await authPost('/payments/wallet/topup/mobile-wallet', {
        amount: parsedAmount,
        screenshotKey,
        buyerPhone: buyerPhone.trim(),
      })
      setStep('mobile-wallet-done')
    } catch (e: unknown) {
      setErr(authErrorMessage(e, t))
    } finally {
      setBusy(false)
    }
  }

  // App Store §3.1.1: iOS cannot expose paid wallet top-up without Apple IAP.
  if (!PAID_UI_ENABLED) return null

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}
          onPress={e => e.stopPropagation()}
        >
          <View style={[styles.sheetHeader, rowDir]}>
            <Text style={styles.sheetTitle}>{t.topUpWallet}</Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <Ionicons name="close" size={22} color={colors.white} />
            </Pressable>
          </View>

          <KeyboardAvoidingView
            behavior="padding"
            enabled={Platform.OS === 'ios'}
            keyboardVerticalOffset={20}
          >
            <ScrollView
              contentContainerStyle={{ padding: spacing.lg }}
              keyboardShouldPersistTaps="handled"
            >
              {step === 'amount' ? (
                <AmountPanel
                  amount={amount}
                  onAmountChange={setAmount}
                  parsedAmount={parsedAmount}
                  amountValid={amountValid}
                  settings={settings}
                  err={err}
                  busy={busy}
                  onClose={onClose}
                  onInstapay={() => {
                    if (!amountValid) {
                      setErr(
                        ar
                          ? `الحد الأدنى ${minAmount} ج.م`
                          : `Minimum is ${minAmount} EGP`,
                      )
                      return
                    }
                    setErr('')
                    setStep('instapay')
                  }}
                  onMobileWallet={() => {
                    if (!amountValid) {
                      setErr(
                        ar
                          ? `الحد الأدنى ${minAmount} ج.م`
                          : `Minimum is ${minAmount} EGP`,
                      )
                      return
                    }
                    setErr('')
                    setStep('mobile-wallet')
                  }}
                />
              ) : step === 'instapay' ? (
                <InstapayPanel
                  settings={settings}
                  amount={parsedAmount}
                  screenshotKey={screenshotKey}
                  onScreenshotChange={setScreenshotKey}
                  buyerPhone={buyerPhone}
                  onBuyerPhoneChange={setBuyerPhone}
                  err={err}
                  busy={busy}
                  onBack={() => setStep('amount')}
                  onSubmit={handleInstapay}
                />
              ) : step === 'instapay-done' ? (
                <DonePanel
                  amount={parsedAmount}
                  onClose={() => {
                    onSuccess?.()
                    onClose()
                  }}
                />
              ) : step === 'mobile-wallet' ? (
                <MobileWalletPanel
                  settings={settings}
                  amount={parsedAmount}
                  screenshotKey={screenshotKey}
                  onScreenshotChange={setScreenshotKey}
                  buyerPhone={buyerPhone}
                  onBuyerPhoneChange={setBuyerPhone}
                  err={err}
                  busy={busy}
                  onBack={() => setStep('amount')}
                  onSubmit={handleMobileWallet}
                />
              ) : step === 'mobile-wallet-done' ? (
                <DonePanel
                  amount={parsedAmount}
                  variant="mobile-wallet"
                  onClose={() => {
                    onSuccess?.()
                    onClose()
                  }}
                />
              ) : null}
            </ScrollView>
          </KeyboardAvoidingView>
        </Pressable>
      </Pressable>
    </Modal>
  )
}

// ─── Sub-panels ──────────────────────────────────────────────────────────────

function ErrorBox({ err }: { err: string }) {
  const { rowDir, colDir, dirStyle } = useDir()
  const { colors } = useTheme()
  const styles = useStyles()
  if (!err) return null
  return (
    <View style={[styles.errorBox, rowDir]}>
      <Ionicons name="alert-circle-outline" size={16} color={colors.red} />
      <View style={[{ flex: 1, minWidth: 0 }, colDir]}>
        <Text style={[styles.errorText, dirStyle]}>{err}</Text>
      </View>
    </View>
  )
}

function AmountPanel(props: {
  amount: string
  onAmountChange: (v: string) => void
  parsedAmount: number
  amountValid: boolean
  settings: SiteSettings | null
  err: string
  busy: boolean
  onClose: () => void
  onInstapay: () => void
  onMobileWallet: () => void
}) {
  const { t } = useLocale()
  const { ar, rowDir, colDir, dirStyle } = useDir()
  const { colors } = useTheme()
  const styles = useStyles()
  const { amount, onAmountChange, parsedAmount, amountValid, settings } = props
  const instapayOn = settings?.instapayEnabled ?? false
  const mobileWalletOn = settings?.mobileWalletEnabled ?? false

  return (
    <View>
      <View style={colDir}>
        <Text style={[styles.stepHeading, dirStyle]}>{t.topUpAmount}</Text>
      </View>

      <View style={colDir}>
        <Text style={[styles.sectionLabel, dirStyle]}>
          {ar ? 'اختر مبلغاً سريعاً' : 'Choose a quick amount'}
        </Text>
      </View>
      <View style={[styles.presetGrid, rowDir]}>
        {PRESETS.map(v => {
          const active = String(v) === amount
          return (
            <Pressable
              key={v}
              onPress={() => onAmountChange(String(v))}
              style={[
                styles.presetCard,
                active && { borderColor: colors.y, backgroundColor: colors.yellowBg },
              ]}
            >
              <Text style={[styles.presetValue, active && { color: colors.heading }]}>
                {v}
              </Text>
              <Text style={[styles.presetUnit, active && { color: colors.heading }]}>
                {ar ? 'ج.م' : 'EGP'}
              </Text>
            </Pressable>
          )
        })}
      </View>

      <View style={colDir}>
        <Text style={[styles.sectionLabel, dirStyle, { marginTop: spacing.md }]}>
          {ar ? 'أو أدخل مبلغاً مخصصاً' : 'Or enter a custom amount'}
        </Text>
      </View>
      <View style={[styles.customAmountWrap, rowDir]}>
        <TextInput
          value={amount}
          onChangeText={onAmountChange}
          keyboardType="numeric"
          placeholder="0"
          placeholderTextColor={colors.subtle}
          style={styles.customAmountInput}
        />
        <Text style={styles.customAmountSuffix}>{ar ? 'ج.م' : 'EGP'}</Text>
      </View>
      <View style={colDir}>
        <Text style={[styles.helpText, dirStyle, { marginTop: spacing.xs }]}>
          {ar ? `الحد الأدنى ${settings?.walletMinTopup ?? DEFAULT_MIN_AMOUNT} ج.م` : `Minimum is ${settings?.walletMinTopup ?? DEFAULT_MIN_AMOUNT} EGP`}
        </Text>
      </View>

      {amountValid ? (
        <View style={[styles.confirmBanner, rowDir]}>
          <Ionicons name="checkmark-circle" size={18} color={colors.green} />
          <View style={[{ flex: 1, minWidth: 0 }, colDir]}>
            <Text style={[styles.confirmBannerText, dirStyle]}>
              {ar
                ? `سيُضاف ${parsedAmount} ج.م إلى رصيد محفظتك`
                : `${parsedAmount} EGP will be added to your wallet`}
            </Text>
          </View>
        </View>
      ) : null}

      <View style={colDir}>
        <Text style={[styles.sectionLabel, dirStyle, { marginTop: spacing.md }]}>
          {t.choosePaymentMethod}
        </Text>
      </View>
      <View style={styles.methodList}>
        {instapayOn ? (
          <MethodCard
            icon="phone-portrait-outline"
            iconColor={'#7B2FBE'}
            title={t.payWithInstapay}
            subtitle={ar ? 'تحويل يدوي + إثبات' : 'Manual transfer + proof'}
            onPress={props.onInstapay}
            disabled={props.busy || !amountValid}
            gradientBg="instapay"
          />
        ) : null}
        {mobileWalletOn ? (
          <MethodCard
            icon="wallet-outline"
            iconColor={'#10b981'}
            title={t.payWithMobileWallet}
            subtitle={ar ? 'تحويل من محفظة الموبايل + إثبات' : 'Mobile wallet transfer + proof'}
            onPress={props.onMobileWallet}
            disabled={props.busy || !amountValid}
            gradientBg="mobile-wallet"
          />
        ) : null}
      </View>

      <ErrorBox err={props.err} />

      <View style={[styles.actions, rowDir]}>
        <View style={{ flex: 1 }}>
          <Button
            label={ar ? 'إغلاق' : 'Close'}
            variant="outline"
            size="md"
            onPress={props.onClose}
            disabled={props.busy}
          />
        </View>
      </View>
    </View>
  )
}

function MethodCard({
  icon,
  iconColor,
  title,
  subtitle,
  onPress,
  disabled,
  gradientBg,
}: {
  icon: keyof typeof Ionicons.glyphMap
  iconColor: string
  title: string
  subtitle: string
  onPress: () => void
  disabled?: boolean
  gradientBg?: 'instapay' | 'mobile-wallet'
}) {
  const { ar, rowDir, colDir, dirStyle } = useDir()
  const { colors, isDark } = useTheme()
  const styles = useStyles()
  const gradientStyle =
    gradientBg === 'instapay'
      ? isDark
        ? { backgroundColor: 'rgba(123,47,190,0.16)', borderColor: 'rgba(168,110,224,0.45)' }
        : { backgroundColor: '#F6EFFB', borderColor: '#D6BCEF' }
      : gradientBg === 'mobile-wallet'
      ? isDark
        ? { backgroundColor: 'rgba(16,185,129,0.14)', borderColor: 'rgba(16,185,129,0.45)' }
        : { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' }
      : null
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.methodCard,
        rowDir,
        gradientStyle,
        pressed && !disabled && { opacity: 0.9 },
        disabled && { opacity: 0.5 },
      ]}
    >
      <View style={[styles.methodIconWrap, { backgroundColor: colors.card }]}>
        <Ionicons name={icon} size={22} color={iconColor} />
      </View>
      <View style={[{ flex: 1, minWidth: 0 }, colDir]}>
        <Text style={[styles.methodTitle, dirStyle]} numberOfLines={1}>{title}</Text>
        <Text style={[styles.methodSubtitle, dirStyle]} numberOfLines={2}>{subtitle}</Text>
      </View>
      <Ionicons
        name={ar ? 'chevron-back' : 'chevron-forward'}
        size={20}
        color={colors.subtle}
      />
    </Pressable>
  )
}

function InstapayPanel(props: {
  settings: SiteSettings | null
  amount: number
  screenshotKey: string
  onScreenshotChange: (v: string) => void
  buyerPhone: string
  onBuyerPhoneChange: (v: string) => void
  err: string
  busy: boolean
  onBack: () => void
  onSubmit: () => void
}) {
  const { t } = useLocale()
  const { ar, rowDir, colDir, dirStyle } = useDir()
  const styles = useStyles()
  const { amount } = props

  return (
    <View>
      <InstapayQrCard amount={amount} />

      <View style={{ marginTop: spacing.md }}>
        <PaymentScreenshotUpload
          label={t.uploadScreenshot}
          value={props.screenshotKey}
          onChange={props.onScreenshotChange}
          aspect="wide"
          hint={t.screenshotRequired}
          context="wallet-topup-instapay"
        />
      </View>

      <Input
        label={t.buyerPhone}
        value={props.buyerPhone}
        onChangeText={props.onBuyerPhoneChange}
        placeholder="01012345678"
        keyboardType="phone-pad"
        autoCapitalize="none"
        autoCorrect={false}
        // Phone numbers render LTR regardless of UI locale.
        style={{ textAlign: 'left', writingDirection: 'ltr' }}
      />
      <View style={colDir}>
        <Text style={[styles.helpText, dirStyle, { marginTop: -spacing.sm }]}>
          {t.buyerPhoneHint}
        </Text>
      </View>

      <ErrorBox err={props.err} />

      <View style={[styles.actions, rowDir]}>
        <View style={{ flex: 1 }}>
          <Button
            label={ar ? 'رجوع' : 'Back'}
            variant="outline"
            size="md"
            onPress={props.onBack}
            disabled={props.busy}
          />
        </View>
        <View style={{ flex: 2 }}>
          <Button
            label={t.submitPayment}
            variant="y"
            size="md"
            onPress={props.onSubmit}
            loading={props.busy}
          />
        </View>
      </View>
    </View>
  )
}

function MobileWalletPanel(props: {
  settings: SiteSettings | null
  amount: number
  screenshotKey: string
  onScreenshotChange: (v: string) => void
  buyerPhone: string
  onBuyerPhoneChange: (v: string) => void
  err: string
  busy: boolean
  onBack: () => void
  onSubmit: () => void
}) {
  const { t } = useLocale()
  const { ar, rowDir, colDir, dirStyle } = useDir()
  const styles = useStyles()
  const { amount, settings } = props

  return (
    <View>
      <MobileWalletCard
        amount={amount}
        walletNumber={settings?.mobileWalletAccount ?? ''}
        walletName={settings?.mobileWalletName ?? null}
      />

      <View style={{ marginTop: spacing.md }}>
        <PaymentScreenshotUpload
          label={t.uploadScreenshot}
          value={props.screenshotKey}
          onChange={props.onScreenshotChange}
          aspect="wide"
          hint={t.screenshotRequired}
          context="wallet-topup-mobile-wallet"
        />
      </View>

      <Input
        label={t.buyerPhone}
        value={props.buyerPhone}
        onChangeText={props.onBuyerPhoneChange}
        placeholder="01012345678"
        keyboardType="phone-pad"
        autoCapitalize="none"
        autoCorrect={false}
        style={{ textAlign: 'left', writingDirection: 'ltr' }}
      />
      <View style={colDir}>
        <Text style={[styles.helpText, dirStyle, { marginTop: -spacing.sm }]}>
          {t.buyerPhoneHint}
        </Text>
      </View>

      <ErrorBox err={props.err} />

      <View style={[styles.actions, rowDir]}>
        <View style={{ flex: 1 }}>
          <Button
            label={ar ? 'رجوع' : 'Back'}
            variant="outline"
            size="md"
            onPress={props.onBack}
            disabled={props.busy}
          />
        </View>
        <View style={{ flex: 2 }}>
          <Button
            label={t.submitPayment}
            variant="y"
            size="md"
            onPress={props.onSubmit}
            loading={props.busy}
          />
        </View>
      </View>
    </View>
  )
}

function DonePanel({
  amount,
  onClose,
  variant = 'instapay',
}: {
  amount: number
  onClose: () => void
  variant?: 'instapay' | 'mobile-wallet'
}) {
  const { t } = useLocale()
  const { ar } = useDir()
  const { colors } = useTheme()
  const styles = useStyles()
  const heading = variant === 'mobile-wallet' ? t.mobileWalletSubmitted : t.instapaySubmitted
  return (
    <View style={{ alignItems: 'center', paddingVertical: spacing.xl }}>
      <View style={styles.successCircle}>
        <Ionicons name="checkmark" size={40} color={colors.white} />
      </View>
      <Text style={[styles.stepHeading, { marginTop: spacing.md, textAlign: 'center' }]}>
        {heading}
      </Text>
      <Text style={[styles.helpText, { textAlign: 'center', marginTop: spacing.sm }]}>
        {ar
          ? `سيقوم فريق Vatix بمراجعة التحويل وإضافة ${amount} ج.م إلى محفظتك خلال 24 ساعة`
          : `The Vatix team will review the transfer and add ${amount} EGP to your wallet within 24 hours.`}
      </Text>
      <View style={{ marginTop: spacing.lg, alignSelf: 'stretch' }}>
        <Button
          label={ar ? 'تم' : 'Done'}
          variant="y"
          size="md"
          onPress={onClose}
        />
      </View>
    </View>
  )
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const makeStyles = (colors: ThemeColors, dark = false) => StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.backdrop,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    maxHeight: '92%',
    ...shadow.sl,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.hero,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
  },
  sheetTitle: {
    fontFamily: fonts.black,
    fontSize: 16,
    color: colors.white,
  },
  sectionLabel: {
    fontFamily: fonts.semiBold,
    fontSize: 13,
    color: colors.heading,
    marginBottom: spacing.xs,
  },
  stepHeading: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.heading,
    marginBottom: spacing.md,
  },
  presetGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  presetCard: {
    flex: 1,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    gap: 2,
  },
  presetValue: {
    fontFamily: fonts.black,
    fontSize: 18,
    color: colors.heading,
  },
  presetUnit: {
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.muted,
  },
  customAmountWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.inputBg,
    paddingHorizontal: spacing.md,
    height: 52,
  },
  customAmountInput: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: 20,
    color: colors.text,
    textAlign: 'left',
    writingDirection: 'ltr',
  },
  customAmountSuffix: {
    fontFamily: fonts.semiBold,
    fontSize: 14,
    color: colors.muted,
    marginStart: spacing.sm,
  },
  confirmBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.greenBg,
    borderColor: colors.green,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.sm,
    marginTop: spacing.sm,
  },
  confirmBannerText: {
    flex: 1,
    fontFamily: fonts.semiBold,
    fontSize: 13,
    color: colors.green,
  },
  methodList: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  methodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  methodIconWrap: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  methodTitle: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.heading,
  },
  methodSubtitle: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  instapayBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: dark ? 'rgba(123,47,190,0.16)' : '#F6EFFB',
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  instapayBannerText: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: '#7B2FBE',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  detailLabel: {
    fontFamily: fonts.semiBold,
    fontSize: 13,
    color: colors.muted,
    flex: 1,
  },
  detailValue: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.heading,
  },
  ltrValue: {
    letterSpacing: 2,
  },
  helpText: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
    lineHeight: 18,
    marginBottom: spacing.sm,
  },
  successCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.redBg,
    borderColor: colors.red,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.sm,
    marginTop: spacing.md,
  },
  errorText: {
    flex: 1,
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.red,
  },
})

const themedStyles = { light: makeStyles(lightColors), dark: makeStyles(darkColors, true) }
function useStyles() {
  return themedStyles[useTheme().mode]
}
