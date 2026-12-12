import React, { useState } from 'react'
import { Pressable, StyleSheet, Text, ViewStyle } from 'react-native'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { Product } from '@/lib/api'
import { useAuth } from '@/contexts/auth'
import { useLocale } from '@/contexts/locale'
import { useLoginGate } from '@/contexts/loginGate'
import { useTheme } from '@/contexts/theme'
import { track } from '@/lib/analytics'
import { bumpEngagement } from '@/lib/rate-app-engagement'
import { useMyOffer } from '@/lib/offers'
import { OfferSheet } from '@/components/OfferSheet'
import { darkColors, fonts, lightColors, radius, type ThemeColors } from '@/constants/theme'

interface OfferButtonProps {
  product: Product
  // 'row': full-width pill under the card contact row. 'round': 44px icon for
  // the row-card footer. 'bar': taller full-width button on the details page.
  variant?: 'row' | 'round' | 'bar'
  style?: ViewStyle
  onSent?: () => void
}

// «اعرض سعرك». Hidden on the viewer's own, sold, inactive or unpriced listings.
// After an offer it turns into a disabled «عرضت X ج ✓» (one offer per product).
export function OfferButton({ product, variant = 'row', style, onSent }: OfferButtonProps) {
  const { t, locale } = useLocale()
  const { user } = useAuth()
  const { requireLogin } = useLoginGate()
  const { mode, colors } = useTheme()
  const styles = themedStyles[mode]
  const [open, setOpen] = useState(false)
  const offered = useMyOffer(product.id)

  const owner = product.owner
  const price = Number(product.price)
  if (!owner?.id || user?.id === owner.id) return null
  if (!product.isActive || product.soldAt || !price || price <= 0) return null

  const fmt = (n: number) => n.toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-US')
  const label = offered != null ? t.offer.offered.replace('{amount}', fmt(offered)) : t.offer.button
  const round = variant === 'round'

  const onPress = () => {
    if (offered != null) return
    if (!requireLogin()) return
    setOpen(true)
  }

  const onSheetSent = (conversationId: number) => {
    setOpen(false)
    void track({ name: 'contact_seller', params: { product_id: product.id, channel: 'chat' } })
    void bumpEngagement('inquiry')
    onSent?.()
    router.push(`/dashboard/messages/${conversationId}`)
  }

  return (
    <>
      <Pressable
        onPress={onPress}
        disabled={offered != null}
        style={({ pressed }) => [
          round ? styles.round : styles.btn,
          variant === 'bar' && styles.bar,
          offered != null && styles.done,
          style,
          pressed && styles.pressed,
        ]}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: offered != null }}
        hitSlop={4}
      >
        <Ionicons
          name={offered != null ? 'checkmark-circle' : 'pricetag-outline'}
          size={round ? 20 : variant === 'bar' ? 18 : 15}
          color={offered != null ? colors.green : mode === 'dark' ? colors.y : colors.dk}
        />
        {round ? null : (
          <Text
            style={[styles.label, variant === 'bar' && styles.labelBar, offered != null && styles.labelDone]}
            numberOfLines={1}
          >
            {label}
          </Text>
        )}
      </Pressable>
      <OfferSheet
        visible={open}
        productId={product.id}
        price={price}
        onClose={() => setOpen(false)}
        onSent={onSheetSent}
      />
    </>
  )
}

const ROUND = 44

const makeStyles = (colors: ThemeColors, dark: boolean) => StyleSheet.create({
  btn: {
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 8,
    borderRadius: radius.sm,
    backgroundColor: colors.yellowBg,
    borderWidth: 1,
    borderColor: colors.y,
  },
  bar: {
    minHeight: 46,
    borderRadius: radius.lg,
  },
  round: {
    width: ROUND,
    height: ROUND,
    borderRadius: ROUND / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.yellowBg,
    borderWidth: 1.5,
    borderColor: colors.y,
  },
  done: {
    backgroundColor: colors.greenBg,
    borderColor: colors.green,
  },
  pressed: {
    opacity: 0.85,
  },
  label: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: dark ? colors.y : colors.dk,
    flexShrink: 1,
  },
  labelBar: {
    fontSize: 15,
  },
  labelDone: {
    color: colors.green,
  },
})

const themedStyles = { light: makeStyles(lightColors, false), dark: makeStyles(darkColors, true) }
