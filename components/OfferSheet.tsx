import React, { useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { darkColors, fonts, lightColors, radius, spacing, type ThemeColors } from '@/constants/theme'
import { useTheme } from '@/contexts/theme'
import { useLocale } from '@/contexts/locale'
import { minOffer, OfferError, sendOffer } from '@/lib/api'
import { authErrorMessage } from '@/lib/auth'
import { uuidv4 } from '@/lib/chat/thread'
import { rememberOffer } from '@/lib/offers'

// 0 = the full asking price: a ready buyer shouldn't have to haggle to send an offer.
const CHIPS = [0, 5, 10, 20]

/** «اعرض سعرك» bottom sheet. The server re-checks the 60% floor and the one-offer-per-product rule. */
export function OfferSheet({
  visible,
  productId,
  price,
  onClose,
  onSent,
}: {
  visible: boolean
  productId: number
  price: number
  onClose: () => void
  onSent: (conversationId: number, amount: number) => void
}) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      {visible ? <SheetBody productId={productId} price={price} onClose={onClose} onSent={onSent} /> : null}
    </Modal>
  )
}

function SheetBody({
  productId,
  price,
  onClose,
  onSent,
}: {
  productId: number
  price: number
  onClose: () => void
  onSent: (conversationId: number, amount: number) => void
}) {
  const { t, locale } = useLocale()
  const { mode, colors } = useTheme()
  const styles = themedStyles[mode]
  const insets = useSafeAreaInsets()
  const ar = locale === 'ar'
  // Under the sheet's own `direction`, textAlign 'right' double-flips to the left;
  // 'auto' aligns to the start edge instead (same as WalletTopupModal's useDir).
  const dirStyle = { writingDirection: ar ? ('rtl' as const) : ('ltr' as const), textAlign: 'auto' as const }
  const inputAlign = { textAlign: ar ? ('right' as const) : ('left' as const) }
  const fmt = (n: number) => n.toLocaleString(ar ? 'ar-EG' : 'en-US')

  const min = minOffer(price)
  const [value, setValue] = useState(String(Math.max(min, Math.round(price * 0.95))))
  const [sending, setSending] = useState(false)
  // One id per sheet: a retried tap after a dropped response is deduped by the server.
  const [clientMsgId] = useState(uuidv4)

  const amount = Number(value.replace(/[^\d]/g, ''))
  const invalid = !amount
    ? ''
    : amount < min
      ? t.offer.tooLow.replace('{min}', fmt(min))
      : amount > price
        ? t.offer.tooHigh
        : ''

  const submit = async () => {
    if (!amount || invalid || sending) return
    setSending(true)
    try {
      const res = await sendOffer(productId, amount, clientMsgId)
      rememberOffer(productId, amount)
      onSent(res.conversationId, amount)
    } catch (e: unknown) {
      if (e instanceof OfferError && e.code === 'OFFER_EXISTS') {
        const prior = e.amount ?? amount
        rememberOffer(productId, prior)
        onClose()
        Alert.alert(t.offer.title, t.offer.exists.replace('{amount}', fmt(prior)))
      } else if (e instanceof OfferError && e.code === 'BUYER_DAILY_CHATS_CAP') {
        Alert.alert(t.offer.title, t.leads.dailyCap)
      } else {
        Alert.alert(t.offer.title, authErrorMessage(e, t))
      }
    } finally {
      setSending(false)
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.backdrop}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" />
      {/* The Modal sits outside the locale root view, so it needs its own direction. */}
      <View style={[styles.sheet, { direction: ar ? 'rtl' : 'ltr', paddingBottom: Math.max(insets.bottom, spacing.md) + spacing.sm }]}>
        <View style={styles.head}>
          <Text style={[styles.title, dirStyle]}>💰 {t.offer.title}</Text>
          <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button">
            <Ionicons name="close" size={22} color={colors.muted} />
          </Pressable>
        </View>

        <Text style={[styles.listPrice, dirStyle]}>
          {t.offer.listPrice}: <Text style={styles.bold}>{fmt(price)} {t.egp}</Text>
        </Text>

        <Text style={[styles.label, dirStyle]}>{t.offer.yourPrice}</Text>
        <View style={[styles.inputRow, !!invalid && styles.inputBad]}>
          <TextInput
            value={value}
            onChangeText={v => setValue(v.replace(/[^\d]/g, ''))}
            keyboardType="number-pad"
            autoFocus
            maxLength={9}
            style={[styles.input, inputAlign]}
            placeholderTextColor={colors.subtle}
          />
          <Text style={styles.unit}>{t.egp}</Text>
        </View>

        <View style={styles.chips}>
          {CHIPS.map(pct => {
            const v = Math.max(min, Math.round(price * (1 - pct / 100)))
            const on = amount === v
            return (
              <Pressable
                key={pct}
                onPress={() => setValue(String(v))}
                style={({ pressed }) => [styles.chip, on && styles.chipOn, pressed && styles.pressed]}
                accessibilityRole="button"
              >
                <Text style={[styles.chipText, on && styles.chipTextOn]}>{pct ? `-${pct}%` : t.offer.askingChip}</Text>
              </Pressable>
            )
          })}
        </View>

        <Text style={[styles.min, dirStyle]}>{t.offer.minLine.replace('{min}', fmt(min))}</Text>
        {invalid ? <Text style={[styles.err, dirStyle]}>{invalid}</Text> : null}

        <Pressable
          onPress={submit}
          disabled={!amount || !!invalid || sending}
          style={({ pressed }) => [
            styles.send,
            (!amount || !!invalid) && styles.sendOff,
            pressed && styles.pressed,
          ]}
          accessibilityRole="button"
        >
          {sending ? (
            <ActivityIndicator size="small" color={colors.dk} />
          ) : (
            <Text style={styles.sendText}>{t.offer.send}</Text>
          )}
        </Pressable>
        <Text style={[dirStyle, styles.hint]}>{t.offer.hint}</Text>
      </View>
    </KeyboardAvoidingView>
  )
}

const makeStyles = (colors: ThemeColors, dark: boolean) =>
  StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: colors.backdrop, justifyContent: 'flex-end' },
    sheet: {
      backgroundColor: colors.card,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.md,
    },
    head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
    title: { fontFamily: fonts.bold, fontSize: 18, color: colors.text },
    listPrice: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted, marginBottom: spacing.md },
    bold: { fontFamily: fonts.bold, color: colors.text },
    label: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.text, marginBottom: 6 },
    inputRow: {
      flexDirection: 'row',
      alignItems: 'center',
      borderWidth: 1.5,
      borderColor: colors.y,
      borderRadius: radius.md,
      paddingHorizontal: spacing.md,
      backgroundColor: dark ? colors.bg : colors.white,
    },
    inputBad: { borderColor: colors.red },
    input: { flex: 1, fontFamily: fonts.bold, fontSize: 22, color: colors.text, paddingVertical: 10 },
    unit: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.muted, marginHorizontal: 6 },
    chips: { flexDirection: 'row', gap: 8, marginTop: spacing.sm },
    chip: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: 8,
      borderRadius: radius.sm,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
    },
    chipOn: { backgroundColor: colors.yellowBg, borderColor: colors.y },
    chipText: { fontFamily: fonts.bold, fontSize: 13, color: colors.text, writingDirection: 'ltr' },
    chipTextOn: { color: dark ? colors.y : colors.dk },
    min: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted, marginTop: spacing.sm },
    err: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.red, marginTop: 4 },
    send: {
      marginTop: spacing.md,
      minHeight: 50,
      borderRadius: radius.md,
      backgroundColor: colors.y,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sendOff: { opacity: 0.5 },
    sendText: { fontFamily: fonts.bold, fontSize: 16, color: colors.dk },
    hint: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted, marginTop: spacing.sm, textAlign: 'center' },
    pressed: { opacity: 0.85 },
  })

const themedStyles = { light: makeStyles(lightColors, false), dark: makeStyles(darkColors, true) }
