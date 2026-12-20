import { useMemo, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useLocale } from '@/contexts/locale'
import { useTheme } from '@/contexts/theme'
import { Button } from '@/components/ui/Button'
import { SearchableSelect } from '@/components/ui/SearchableSelect'
import {
  claimRecommendReward,
  formatRecommendDate,
  GIFT_ICON,
  giftLabel,
  giftUnavailableText,
  recommendErrorText,
  type RecommendGift,
  type RecommendGiftType,
  type RecommendStatus,
} from '@/lib/recommend'
import { colors as raw, fonts, radius, spacing, type ThemeColors } from '@/constants/theme'

export function GiftPicker({ status, onClaimed }: { status: RecommendStatus; onClaimed: () => void }) {
  const { locale } = useLocale()
  const ar = locale === 'ar'
  const { colors } = useTheme()
  const styles = useMemo(() => makeStyles(colors), [colors])
  const dirStyle = { textAlign: 'auto' as const, writingDirection: ar ? ('rtl' as const) : ('ltr' as const) }
  const wrapDir = ar ? ({ direction: 'ltr' as const, flexDirection: 'row-reverse' as const }) : null

  const [picked, setPicked] = useState<RecommendGiftType | null>(null)
  const [requestId, setRequestId] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState<Pick<RecommendGift, 'type' | 'amount'> | null>(null)

  const reward = status.claimableRewards[0]
  if (!reward) return null
  const extra = status.claimableRewards.length - 1

  if (done) {
    return (
      <View style={styles.card}>
        <Text style={[styles.title, dirStyle]}>
          {ar ? `تمام! خدت ${giftLabel(done, ar)} 🎉` : `Done! You got ${giftLabel(done, ar)} 🎉`}
        </Text>
        <Button label={ar ? 'تمام' : 'OK'} onPress={onClaimed} />
      </View>
    )
  }

  const confirm = async () => {
    if (!picked) return
    if (picked === 'urgent' && !requestId) {
      setError(ar ? 'اختار الطلب اللي هيبقى مستعجل' : 'Choose the request to make urgent')
      return
    }
    setError('')
    setBusy(true)
    try {
      const res = await claimRecommendReward(picked, picked === 'urgent' ? Number(requestId) : undefined)
      setDone(res.gift)
    } catch (err) {
      setError(recommendErrorText(err, ar))
    } finally {
      setBusy(false)
    }
  }

  return (
    <View style={styles.card}>
      <Text style={[styles.title, dirStyle]}>
        {ar ? `كمّلت ${status.required} ترشيحات! اختار هديتك 🎉` : `You reached ${status.required} recommendations! Pick your gift 🎉`}
      </Text>
      <Text style={[styles.sub, dirStyle]}>
        {ar ? `اختارها قبل ${formatRecommendDate(reward.expiresAt, ar)}` : `Pick it before ${formatRecommendDate(reward.expiresAt, ar)}`}
        {extra > 0 ? (ar ? ` · عندك ${extra} هدية كمان` : ` · ${extra} more gift(s) waiting`) : ''}
      </Text>

      <View style={[styles.grid, wrapDir]}>
        {status.gifts.map((g) => {
          const on = picked === g.type
          return (
            <Pressable
              key={g.type}
              disabled={!g.available}
              onPress={() => {
                setPicked(g.type)
                setError('')
              }}
              style={[styles.tile, on && styles.tileOn, !g.available && { opacity: 0.5 }]}
            >
              <Text style={styles.icon}>{GIFT_ICON[g.type]}</Text>
              <Text style={styles.tileLabel}>{giftLabel(g, ar)}</Text>
              {!g.available && <Text style={styles.tileNote}>{giftUnavailableText(g.reason, ar)}</Text>}
            </Pressable>
          )
        })}
      </View>

      {picked === 'urgent' && (
        <SearchableSelect
          label={ar ? 'الطلب اللي هيبقى مستعجل' : 'Request to make urgent'}
          placeholder={ar ? 'اختار طلب' : 'Choose a request'}
          options={status.eligibleRequests.map((r) => ({ value: String(r.id), label: r.modelText }))}
          value={requestId}
          onChange={setRequestId}
        />
      )}

      {!!error && (
        <View style={styles.errorBox}>
          <Text style={[styles.errorText, dirStyle]}>{error}</Text>
        </View>
      )}

      <Button
        label={busy ? (ar ? 'جاري التأكيد…' : 'Confirming…') : ar ? 'أكّد الهدية' : 'Confirm gift'}
        loading={busy}
        disabled={!picked}
        onPress={confirm}
      />
    </View>
  )
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.card,
      borderRadius: radius.lg,
      borderWidth: 2,
      borderColor: raw.y,
      padding: spacing.md,
      gap: spacing.md,
    },
    title: { fontFamily: fonts.black, fontSize: 16, color: colors.heading },
    sub: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted, marginTop: -spacing.sm },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    tile: {
      width: '31%',
      flexGrow: 1,
      alignItems: 'center',
      gap: 4,
      paddingVertical: 12,
      paddingHorizontal: 6,
      borderRadius: radius.md,
      borderWidth: 1.5,
      borderColor: colors.border,
      backgroundColor: colors.card,
    },
    tileOn: { borderColor: raw.y, backgroundColor: colors.yellowBg },
    icon: { fontSize: 24 },
    tileLabel: { fontFamily: fonts.bold, fontSize: 12, color: colors.heading, textAlign: 'center' },
    tileNote: { fontFamily: fonts.regular, fontSize: 11, color: colors.muted, textAlign: 'center' },
    errorBox: { backgroundColor: '#FEF2F2', borderRadius: radius.sm, padding: 10 },
    errorText: { fontFamily: fonts.bold, fontSize: 13, color: '#B91C1C' },
  })
