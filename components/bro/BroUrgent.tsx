import { useCallback, useEffect, useRef, useState } from 'react'
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useFocusEffect } from 'expo-router'
import { useLocale } from '@/contexts/locale'
import { useTheme } from '@/contexts/theme'
import { darkColors, fonts, lightColors, radius, spacing, type ThemeColors } from '@/constants/theme'
import { getBroStatusAuthed, type BroBoardItem, type BroRequest, type RequestPromotionInfo } from '@/lib/bro'
import { BroBoardCard } from '@/components/bro/BroBoardCard'
import { useBroDir } from '@/components/bro/BroCardParts'

type UrgentStrings = ReturnType<typeof useLocale>['t']['urgent']

/** "2 days 5 hours" style countdown to `until` (at least one minute). */
export function urgentTimeLeft(until: string | Date, now: number, u: UrgentStrings, locale: string): string {
  const ms = new Date(until).getTime() - now
  const mins = Math.max(1, Math.ceil(ms / 60_000))
  const d = Math.floor(mins / 1440)
  const h = Math.floor((mins % 1440) / 60)
  const m = mins % 60
  const fmt = (n: number) => n.toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-US')
  const part = (tpl: string, n: number) => tpl.replace('{n}', fmt(n))
  if (d > 0) return h > 0 ? `${part(u.days, d)} ${part(u.hours, h)}` : part(u.days, d)
  if (h > 0) return m > 0 ? `${part(u.hours, h)} ${part(u.minutes, m)}` : part(u.hours, h)
  return part(u.minutes, m)
}

/** Re-renders every minute so countdowns stay fresh. */
export function useMinuteClock(): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000)
    return () => clearInterval(timer)
  }, [])
  return now
}

/** The viewer's urgent offer (price/days/eligibility); null when off, signed out or the call failed. Refreshed on focus. */
export function useBroRequestPromotion(): { promo: RequestPromotionInfo | null; refresh: () => void } {
  const [promo, setPromo] = useState<RequestPromotionInfo | null>(null)
  const seq = useRef(0)
  const refresh = useCallback(() => {
    const ticket = ++seq.current
    getBroStatusAuthed()
      .then(s => {
        const p = s?.enabled ? s.requestPromotion : undefined
        if (ticket === seq.current) setPromo(p?.enabled ? p : null)
      })
      .catch(() => {
        if (ticket === seq.current) setPromo(null)
      })
  }, [])
  useFocusEffect(refresh)
  return { promo, refresh }
}

export function urgentCheckoutPath(id: number): string {
  return `/bro/requests/urgent/${id}`
}

/** Mirrors the backend `canPromote`: searching, still on the board, tied to a catalog model. */
export function canUrgent(
  request: Pick<BroRequest, 'status' | 'productModelId'>,
  boardExpiresAt: string,
  promo: RequestPromotionInfo | null,
  now: number,
): boolean {
  return (
    !!promo?.eligible &&
    request.status === 'searching' &&
    new Date(boardExpiresAt).getTime() > now &&
    request.productModelId != null
  )
}

/** Post-publish sheet: previews the request as an urgent board card. */
export function UrgentUpsellSheet({
  visible,
  request,
  boardExpiresAt,
  promo,
  onBuy,
  onClose,
}: {
  visible: boolean
  request: BroRequest
  boardExpiresAt: string
  promo: RequestPromotionInfo
  onBuy: () => void
  onClose: () => void
}) {
  const { t } = useLocale()
  const u = t.urgent
  const styles = useStyles()
  const { dirStyle, rowDir } = useBroDir()
  const num = (v: number | string | null) => (v == null || v === '' ? null : Number(v))
  const preview: BroBoardItem = {
    id: request.id,
    modelText: request.modelText,
    storage: request.storage,
    categoryName: null,
    brandName: null,
    locationName: null,
    budgetMin: num(request.budgetMin),
    budgetMax: num(request.budgetMax),
    wants: request.wants,
    offerCount: 0,
    broSearching: false,
    createdAt: request.createdAt,
    boardExpiresAt,
    isMine: true,
    myOffer: null,
    isPromoted: true,
  }
  const days = String(promo.days)
  const bullets = [u.upsellB1, u.upsellB2, u.upsellB3.replace('{days}', days)]

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <ScrollView contentContainerStyle={styles.sheetContent}>
            <View style={[styles.sheetHead, rowDir]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.sheetTitle, dirStyle]}>{u.upsellTitle}</Text>
                <Text style={[styles.sheetSub, dirStyle]}>{u.upsellSub}</Text>
              </View>
              <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel={u.dismiss}>
                <Text style={styles.close}>✕</Text>
              </Pressable>
            </View>

            <View style={styles.previewBox}>
              <Text style={styles.previewLabel}>{u.previewLabel}</Text>
              <View pointerEvents="none">
                <BroBoardCard item={preview} onMakeOffer={() => {}} />
              </View>
            </View>

            <View style={styles.bullets}>
              {bullets.map(line => (
                <View key={line} style={[styles.bulletRow, rowDir]}>
                  <Text style={styles.bolt}>⚡</Text>
                  <Text style={[styles.bulletText, dirStyle]}>{line}</Text>
                </View>
              ))}
            </View>

            <View style={[styles.priceRow, rowDir]}>
              <Text style={styles.price}>{u.price.replace('{price}', String(promo.price))}</Text>
              <Text style={styles.perDays}>{u.perDays.replace('{days}', days)}</Text>
            </View>

            <Pressable style={styles.yellowBtn} onPress={onBuy} accessibilityRole="button">
              <Text style={styles.yellowBtnText}>{`${u.upsellCta} ⚡`}</Text>
            </Pressable>
            <Pressable style={styles.skipBtn} onPress={onClose} accessibilityRole="button">
              <Text style={styles.skipText}>{u.upsellSkip}</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  )
}

/** Shown while the request is urgent: time left + offers so far (never reach). */
export function UrgentStrip({
  promotedUntil,
  offerCount,
  canExtend,
  onExtend,
}: {
  promotedUntil: string
  offerCount: number
  canExtend: boolean
  onExtend: () => void
}) {
  const { t, locale } = useLocale()
  const u = t.urgent
  const styles = useStyles()
  const { dirStyle, rowDir } = useBroDir()
  const now = useMinuteClock()
  return (
    <View style={[styles.strip, rowDir]}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[styles.stripTitle, dirStyle]}>{u.stripTitle}</Text>
        <Text style={[styles.stripMeta, dirStyle]}>
          {`${u.stripLeft.replace('{time}', urgentTimeLeft(promotedUntil, now, u, locale))} · ${u.stripOffers.replace(
            '{n}',
            offerCount.toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-US'),
          )}`}
        </Text>
      </View>
      {canExtend ? (
        <Pressable style={styles.outlineBtn} onPress={onExtend} accessibilityRole="button">
          <Text style={styles.outlineBtnText}>{u.extend}</Text>
        </Pressable>
      ) : null}
    </View>
  )
}

/** Small yellow call to action under the request header. */
export function UrgentCta({ price, onPress }: { price: number; onPress: () => void }) {
  const { t } = useLocale()
  const styles = useStyles()
  return (
    <Pressable style={styles.cta} onPress={onPress} accessibilityRole="button">
      <Text style={styles.ctaText}>{t.urgent.ctaSmall.replace('{price}', String(price))}</Text>
    </Pressable>
  )
}

/** Low-offer nudge card; dismissable. */
export function UrgentNudge({ onBuy, onDismiss }: { onBuy: () => void; onDismiss: () => void }) {
  const { t } = useLocale()
  const u = t.urgent
  const styles = useStyles()
  const { dirStyle, rowDir, colDir } = useBroDir()
  return (
    <View style={styles.nudge}>
      <View style={[styles.nudgeRow, rowDir]}>
        <Text style={styles.nudgeBolt}>⚡</Text>
        <View style={[{ flex: 1, gap: 2 }, colDir]}>
          <Text style={[styles.nudgeTitle, dirStyle]}>{u.nudgeTitle}</Text>
          <Text style={[styles.nudgeBody, dirStyle]}>{u.nudgeBody}</Text>
        </View>
        <Pressable onPress={onDismiss} hitSlop={10} accessibilityRole="button" accessibilityLabel={u.dismiss}>
          <Text style={styles.close}>✕</Text>
        </Pressable>
      </View>
      <Pressable style={styles.yellowBtn} onPress={onBuy} accessibilityRole="button">
        <Text style={styles.yellowBtnText}>{u.nudgeCta}</Text>
      </Pressable>
    </View>
  )
}

const makeStyles = (colors: ThemeColors, dark: boolean) => {
  const tint = dark ? 'rgba(245,184,0,0.12)' : '#FFF6D6'
  const amber = dark ? colors.y : '#8a6500'
  return StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: colors.backdrop, justifyContent: 'center', padding: spacing.md },
    sheet: { backgroundColor: colors.card, borderRadius: radius.lg, maxHeight: '90%', overflow: 'hidden' },
    sheetContent: { padding: spacing.md, gap: 14 },
    sheetHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
    sheetTitle: { fontFamily: fonts.extraBold, fontSize: 19, color: colors.heading },
    sheetSub: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted, marginTop: 2 },
    close: { fontFamily: fonts.bold, fontSize: 16, color: colors.muted, padding: 2 },
    previewBox: { backgroundColor: tint, borderRadius: 16, padding: 12, gap: 8 },
    previewLabel: { fontFamily: fonts.extraBold, fontSize: 11.5, color: amber, textAlign: 'center' },
    bullets: { gap: 8 },
    bulletRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
    bolt: { fontSize: 14 },
    bulletText: { flex: 1, fontFamily: fonts.semiBold, fontSize: 13.5, color: colors.text },
    priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, justifyContent: 'center' },
    price: { fontFamily: fonts.black, fontSize: 24, color: colors.heading },
    perDays: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.muted },
    yellowBtn: { backgroundColor: colors.y, borderRadius: radius.md, paddingVertical: 12, alignItems: 'center' },
    yellowBtnText: { fontFamily: fonts.extraBold, fontSize: 15, color: colors.dk },
    skipBtn: { paddingVertical: 6, alignItems: 'center' },
    skipText: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.muted },
    strip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: tint,
      borderWidth: 1.5,
      borderColor: colors.y,
      borderRadius: radius.lg,
      padding: 12,
    },
    stripTitle: { fontFamily: fonts.extraBold, fontSize: 14, color: colors.heading },
    stripMeta: { fontFamily: fonts.semiBold, fontSize: 12.5, color: amber },
    outlineBtn: { borderWidth: 1.5, borderColor: colors.y, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 7 },
    outlineBtnText: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.heading },
    cta: {
      backgroundColor: tint,
      borderWidth: 1.5,
      borderColor: colors.y,
      borderRadius: radius.md,
      paddingVertical: 10,
      paddingHorizontal: 12,
      alignItems: 'center',
    },
    ctaText: { fontFamily: fonts.extraBold, fontSize: 13.5, color: colors.heading },
    nudge: { backgroundColor: tint, borderWidth: 1.5, borderColor: colors.y, borderRadius: 18, padding: 14, gap: 12 },
    nudgeRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
    nudgeBolt: { fontSize: 24 },
    nudgeTitle: { fontFamily: fonts.extraBold, fontSize: 15, color: colors.heading },
    nudgeBody: { fontFamily: fonts.regular, fontSize: 13, color: colors.text },
  })
}

const themedStyles = { light: makeStyles(lightColors, false), dark: makeStyles(darkColors, true) }
function useStyles() {
  return themedStyles[useTheme().mode]
}
