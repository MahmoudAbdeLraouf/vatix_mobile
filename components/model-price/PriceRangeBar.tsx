import { View, Text, StyleSheet } from 'react-native'
import type { UsedPriceRange } from '@/lib/api'
import { fonts, lightColors, darkColors, type ThemeColors } from '@/constants/theme'
import { useTheme } from '@/contexts/theme'
import { fmtK, fmtPrice, ltr } from './format'

const TICK_W = 64
const ME_W = 110
const SOFT_ORANGE = '#F59E0B'

/**
 * Used-price range bar. In Arabic the cheap end sits on the right (reading order).
 * `me` adds the seller's own price as a green dot; the scale widens to fit it.
 * Only for the model page and the add-product hint — never Geeko or the first screen.
 */
export function PriceRangeBar({ used, me, short = false, ar, meLabel, meAlways = false }: {
  used: UsedPriceRange
  me?: number | null
  /** "17.5K" instead of "17,500" — for narrow cards */
  short?: boolean
  ar: boolean
  /** Label + value over the seller's dot ("سعر الإعلان 17.5K"); default is a bare "سعرك" */
  meLabel?: string
  /** Label the seller's price even when it sits inside the used range */
  meAlways?: boolean
}) {
  const s = useStyles()
  const hasMe = me != null && me > 0
  const min = hasMe ? Math.min(used.low, me) : used.low
  const max = hasMe ? Math.max(used.high, me) : used.high
  const span = max - min
  // Map a price onto 6%..94% of the track, measured from the start edge.
  const pos = (v: number) => (span > 0 ? 6 + ((v - min) / span) * 88 : 50)
  const at = (v: number) => (ar ? { right: `${pos(v)}%` as const } : { left: `${pos(v)}%` as const })
  const center = ar ? { marginRight: -TICK_W / 2 } : { marginLeft: -TICK_W / 2 }
  const f = short ? fmtK : fmtPrice
  const lo = pos(used.low)
  const hi = pos(used.high)
  const meOutside = hasMe && (me < used.low || me > used.high)
  const showMe = hasMe && (meOutside || meAlways)
  const meCenter = ar ? { marginRight: -ME_W / 2 } : { marginLeft: -ME_W / 2 }

  return (
    <View style={s.wrap} accessibilityLabel={`${f(used.low)} – ${f(used.high)}`}>
      {showMe && (
        <Text
          numberOfLines={1}
          style={[s.tick, s.meLabel, at(me), meCenter, { color: meOutside ? '#B45309' : '#0B7A59' }]}
        >
          {meLabel ? `${meLabel} ${f(me)}` : ar ? 'سعرك' : 'You'}
        </Text>
      )}
      <View style={s.track} />
      <View style={[s.used, ar ? { right: `${lo}%`, left: `${100 - hi}%` } : { left: `${lo}%`, right: `${100 - hi}%` }]} />
      <View style={[s.mid, at(used.avg)]} />
      {hasMe && <View style={[s.me, at(me), meOutside && { borderColor: SOFT_ORANGE }]} />}
      <Text style={[s.tick, s.tickRow, at(used.low), center]}>{f(used.low)}</Text>
      <View style={[s.avgBox, at(used.avg), center]}>
        <Text style={[s.tick, s.tickDk]}>{f(used.avg)}</Text>
        <Text style={[s.tick, s.avgLabel]}>{ar ? 'المتوسط' : 'Avg'}</Text>
      </View>
      <Text style={[s.tick, s.tickRow, at(used.high), center]}>{f(used.high)}</Text>
    </View>
  )
}

/** "سعره جديد: X ج" — the single new-price line; hidden when there's no fresh price. */
export function NewPriceLine({ newPrice, ar }: { newPrice: number | null; ar: boolean }) {
  const s = useStyles()
  if (!newPrice) return null
  return (
    <View style={[s.nh, ar && s.rowAr]}>
      <View style={[s.nhDot, !newPrice && s.nhDotOff]} />
      <Text style={s.nhText}>
        {ar ? 'سعره جديد: ' : 'New price: '}
        <Text style={[s.nhNum, !newPrice && s.nhNumOff]}>
          {newPrice ? `${fmtPrice(newPrice)} ${ar ? 'ج' : 'EGP'}` : '—'}
        </Text>
      </Text>
    </View>
  )
}

/** "أوفر X%" — only rendered by callers when a new price exists. */
export function SavePill({ pct, ar, long = false }: { pct: number; ar: boolean; long?: boolean }) {
  const s = useStyles()
  const label = long ? (ar ? 'المستعمل أوفر' : 'Used saves') : (ar ? 'أوفر' : 'Save')
  return (
    <View style={s.save}>
      <Text style={s.saveText}>{label} {ltr(`${pct}%`)}</Text>
    </View>
  )
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  wrap: { height: 72, marginTop: 8, direction: 'ltr' },
  track: { position: 'absolute', top: 18, left: 0, right: 0, height: 8, borderRadius: 4, backgroundColor: colors.border },
  used: { position: 'absolute', top: 18, height: 8, borderRadius: 4, backgroundColor: colors.y },
  mid: { position: 'absolute', top: 13, width: 3, height: 18, marginHorizontal: -1.5, borderRadius: 2, backgroundColor: colors.heading },
  me: {
    position: 'absolute', top: 14, width: 16, height: 16, marginHorizontal: -8, borderRadius: 8,
    backgroundColor: colors.green, borderWidth: 3, borderColor: colors.card,
  },
  tick: { width: TICK_W, textAlign: 'center', fontFamily: fonts.bold, fontSize: 11, color: colors.muted },
  tickRow: { position: 'absolute', top: 32 },
  tickDk: { fontFamily: fonts.black, color: colors.heading },
  avgBox: { position: 'absolute', top: 32, width: TICK_W, alignItems: 'center' },
  avgLabel: { fontSize: 9.5, lineHeight: 13, marginTop: -2 },
  meLabel: { position: 'absolute', top: -2, width: ME_W, fontFamily: fonts.black },
  nh: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rowAr: { direction: 'ltr', flexDirection: 'row-reverse' },
  nhDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.heading },
  nhDotOff: { backgroundColor: colors.subtle },
  nhText: { fontFamily: fonts.bold, fontSize: 12, color: colors.muted },
  nhNum: { fontFamily: fonts.black, color: colors.heading },
  nhNumOff: { color: colors.subtle },
  save: { backgroundColor: colors.greenBg, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 2 },
  saveText: { fontFamily: fonts.black, fontSize: 11, color: colors.green },
})

const themedStyles = { light: makeStyles(lightColors), dark: makeStyles(darkColors) }
function useStyles() {
  return themedStyles[useTheme().mode]
}
