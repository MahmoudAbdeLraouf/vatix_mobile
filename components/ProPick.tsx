// The "Vatix Pro" pick shown beside extra-listings / extra-offers / store in the
// cap pitches, plus a wide banner for pages that sell leads/offers one pack at a
// time. Mirrors the website components/pro-pick.tsx.
import React, { useMemo } from 'react'
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native'
import { router } from 'expo-router'
import { fonts, type ThemeColors } from '@/constants/theme'
import { useTheme } from '@/contexts/theme'
import { useLocale } from '@/contexts/locale'
import { Button } from '@/components/ui/Button'
import { ProBolt } from '@/components/ProBolt'
import { useProStatus, useShowProPick } from '@/hooks/useProStatus'
import { useSiteSettings } from '@/hooks/useSiteSettings'
import { PAID_UI_ENABLED } from '@/lib/platform'
import { fmt, fmtPrice } from '@/lib/storeValue'

function useProCopy() {
  const { locale } = useLocale()
  const ar = locale === 'ar'
  const settings = useSiteSettings()
  const status = useProStatus()
  const offer = status?.offers.monthly
  return {
    ar,
    locale,
    tx: (a: string, e: string) => (ar ? a : e),
    dirStyle: { writingDirection: ar ? ('rtl' as const) : ('ltr' as const), textAlign: 'auto' as const },
    offer,
    full: settings?.proMonthlyPrice ?? offer?.price ?? 0,
    active: settings?.proActiveProducts ?? 20,
    offers: settings?.proOffersPerMonth ?? 150,
    leads: settings?.proLeadsPerMonth ?? 100,
  }
}

const openPro = (onNavigate?: () => void) => {
  onNavigate?.()
  router.push('/dashboard/pro')
}

export function ProPick({ onNavigate, style }: { onNavigate?: () => void; style?: StyleProp<ViewStyle> }) {
  const show = useShowProPick()
  const { colors, isDark } = useTheme()
  const styles = useMemo(() => makeStyles(colors, isDark), [colors, isDark])
  const { ar, locale, tx, dirStyle, offer, full, active, offers, leads } = useProCopy()
  if (!show || !offer) return null

  return (
    <View style={[styles.pick, style]}>
      <View style={[styles.titleRow, { flexDirection: ar ? 'row-reverse' : 'row' }]}>
        <ProBolt size={16} />
        <Text style={[styles.title, dirStyle]}>{tx('فاتكس برو', 'Vatix Pro')}</Text>
      </View>
      {PAID_UI_ENABLED ? (
        <Text style={[styles.pp, dirStyle]}>
          <Text style={styles.ppBig}>{fmtPrice(offer.price)}</Text> {ar ? 'ج.م/شهر' : 'EGP/month'}
          {offer.launch && full > offer.price ? (
            <>
              {' '}
              <Text style={styles.strike}>{fmtPrice(full)}</Text>
            </>
          ) : null}
        </Text>
      ) : null}
      {PAID_UI_ENABLED && offer.launch ? (
        <Text style={[styles.launch, dirStyle]}>🔥 {tx('سعر الإطلاق — أول شهر بس', 'Launch price — first month only')}</Text>
      ) : null}
      <Text style={[styles.meta, dirStyle]}>
        {ar
          ? `${fmt(active, locale)} إعلان شغال · ${fmt(offers, locale)} عرض/شهر · ${fmt(leads, locale)} مشتري/شهر`
          : `${active} active listings · ${offers} offers/mo · ${leads} buyers/mo`}
      </Text>
      <Button label={tx('اشترك في برو', 'Get Pro')} variant="outline" size="sm" onPress={() => openPro(onNavigate)} style={{ marginTop: 4 }} />
    </View>
  )
}

/** Wide one-row Pro card for buy-leads / buy-offers. */
export function ProBanner({ style }: { style?: StyleProp<ViewStyle> }) {
  const show = useShowProPick()
  const { colors, isDark } = useTheme()
  const styles = useMemo(() => makeStyles(colors, isDark), [colors, isDark])
  const { ar, locale, tx, dirStyle, offer, offers, leads } = useProCopy()
  if (!show || !offer) return null

  const price = PAID_UI_ENABLED
    ? ar
      ? `، بـ ${fmtPrice(offer.price)} ج.م/شهر${offer.launch ? ' (سعر الإطلاق — أول شهر بس)' : ''}`
      : `, for ${offer.price} EGP/month${offer.launch ? ' (launch price — first month only)' : ''}`
    : ''

  return (
    <View style={[styles.banner, ar ? { direction: 'ltr', flexDirection: 'row-reverse' } : null, style]}>
      <View style={styles.boltTile}><ProBolt size={20} color="#FFFFFF" /></View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.title, dirStyle]}>
          {ar ? `فاتكس برو — ${fmt(leads, locale)} مشتري كل شهر` : `Vatix Pro — ${leads} buyers every month`}
        </Text>
        <Text style={[styles.meta, dirStyle]}>
          {ar ? `و${fmt(offers, locale)} عرض في الشهر${price}.` : `Plus ${offers} offers a month${price}.`}
        </Text>
        <Button
          label={tx('اشترك في برو', 'Get Pro')}
          variant="outline"
          size="sm"
          fullWidth={false}
          onPress={() => openPro()}
          style={{ marginTop: 8, alignSelf: ar ? 'flex-end' : 'flex-start' }}
        />
      </View>
    </View>
  )
}

function makeStyles(c: ThemeColors, isDark: boolean) {
  return StyleSheet.create({
    pick: {
      borderWidth: 1.5,
      borderColor: '#E9C46A',
      borderRadius: 16,
      padding: 14,
      gap: 6,
      backgroundColor: c.card,
    },
    banner: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 12,
      borderWidth: 1.5,
      borderColor: '#E9C46A',
      borderRadius: 16,
      padding: 14,
      backgroundColor: c.card,
    },
    boltTile: { width: 38, height: 38, borderRadius: 12, backgroundColor: '#F5B800', alignItems: 'center', justifyContent: 'center' },
    titleRow: { direction: 'ltr', alignItems: 'center', gap: 6 },
    title: { fontFamily: fonts.black, fontSize: 14.5, color: c.heading },
    pp: { fontFamily: fonts.bold, fontSize: 13, color: isDark ? c.muted : c.g600 },
    ppBig: { fontFamily: fonts.black, fontSize: 16, color: c.heading },
    strike: { textDecorationLine: 'line-through', color: c.subtle },
    launch: { fontFamily: fonts.extraBold, fontSize: 11.5, color: isDark ? '#F3A27F' : '#B4380B' },
    meta: { fontFamily: fonts.semiBold, fontSize: 12, color: isDark ? c.muted : c.g600, lineHeight: 19 },
  })
}
