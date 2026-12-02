import { useState } from 'react'
import { View, Text, StyleSheet } from 'react-native'
import type { UsedPriceRange } from '@/lib/api'
import { fonts, lightColors, darkColors, type ThemeColors } from '@/constants/theme'
import { useTheme } from '@/contexts/theme'
import { fmtK, fmtPrice, ltr } from './format'

const TICK_W = 64
const ME_W = 110
const WIDE_W = 130
const SOFT_ORANGE = '#F59E0B'
/** Min px between tick label centers ("53,500" is ~40px wide at 11px) */
const TICK_GAP = 50
/** A price outside the range stretches the scale by at most this × the band, so the band keeps ≥ ~55% of the track */
const MAX_STRETCH = 0.8
const POP_BG = '#062B5B'
const POP_OUT = '#B45309'

/**
 * Used-price range bar. In Arabic the cheap end sits on the right (reading order).
 * `me` adds the seller's own price as a green dot; the scale widens to fit it.
 * Only for the model page and the add-product hint — never Geeko or the first screen.
 */
export function PriceRangeBar({ used, me, short = false, ar, meLabel, meAlways = false, mePop, noAvg = false }: {
  used: UsedPriceRange
  me?: number | null
  /** "17.5K" instead of "17,500" — for narrow cards */
  short?: boolean
  ar: boolean
  /** Label + value over the seller's dot ("سعر الإعلان 17.5K"); default is a bare "سعرك" */
  meLabel?: string
  /** Label the seller's price even when it sits inside the used range */
  meAlways?: boolean
  /** Seller's price in a navy popover above the dot ("سعر الإعلان 21,000") instead of the meLabel text */
  mePop?: string
  /** Leave the average off the bar (callers show it as a text line) — stops it colliding with a narrow low/high */
  noAvg?: boolean
}) {
  const s = useStyles()
  const [w, setW] = useState(0)
  const [popW, setPopW] = useState(0)
  const hasMe = me != null && me > 0
  // A far-off price (4,000 vs 50K) would squash the band and pile its labels up — pin it near the edge instead.
  const reach = Math.max(used.high - used.low, used.avg * 0.1) * MAX_STRETCH
  const meAt = hasMe ? Math.min(used.high + reach, Math.max(used.low - reach, me)) : 0
  const min = hasMe ? Math.min(used.low, meAt) : used.low
  const max = hasMe ? Math.max(used.high, meAt) : used.high
  const span = max - min
  // Map a price onto 6%..94% of the track, measured from the start edge.
  const pos = (v: number) => (span > 0 ? 6 + ((v - min) / span) * 88 : 50)
  const atPct = (p: number) => (ar ? { right: `${p}%` as const } : { left: `${p}%` as const })
  const at = (v: number) => atPct(pos(v))
  const center = ar ? { marginRight: -TICK_W / 2 } : { marginLeft: -TICK_W / 2 }
  const f = short ? fmtK : fmtPrice
  const lo = pos(used.low)
  const hi = pos(used.high)
  const mid = pos(used.avg)
  // Nudge the low/high labels outward when they'd overlap the avg label (median near an edge).
  const gap = w > 0 ? (TICK_GAP / w) * 100 : 0
  const loTick = noAvg ? lo : Math.min(lo, mid - gap)
  const hiTick = noAvg ? hi : Math.max(hi, mid + gap)
  // Without the avg in between, low/high too close to fit apart become one "low – high" label.
  const merged = noAvg && w > 0 && hiTick - loTick < gap
  const meOutside = hasMe && (me < used.low || me > used.high)
  const showMe = hasMe && !mePop && (meOutside || meAlways)
  const showPop = hasMe && !!mePop
  // Popover centered on the dot, clamped inside the bar (start-edge px); hidden until both widths are measured.
  const popX = w > 0 && popW > 0 ? Math.min(w - popW, Math.max(0, (w * pos(meAt)) / 100 - popW / 2)) : 0
  const popColor = { backgroundColor: meOutside ? POP_OUT : POP_BG }
  const wideCenter = ar ? { marginRight: -WIDE_W / 2 } : { marginLeft: -WIDE_W / 2 }
  const meCenter = ar ? { marginRight: -ME_W / 2 } : { marginLeft: -ME_W / 2 }

  return (
    <View>
    {showPop && (
      <View style={s.popRow}>
        <View
          onLayout={e => setPopW(e.nativeEvent.layout.width)}
          style={[s.pop, popColor, ar ? { right: popX } : { left: popX }, ar && s.rowAr, !(w > 0 && popW > 0) && s.hidden]}
        >
          <Text style={[s.popLabel, meOutside && s.popLabelOut]}>{mePop}</Text>
          <Text style={s.popNum}>{fmtPrice(me)}</Text>
        </View>
        <View style={[s.popArrow, { borderTopColor: meOutside ? POP_OUT : POP_BG }, at(meAt)]} />
      </View>
    )}
    <View style={[s.wrap, noAvg && s.wrapShort]} onLayout={e => setW(e.nativeEvent.layout.width)} accessibilityLabel={`${f(used.low)} – ${f(used.high)}`}>
      {showMe && (
        <Text
          numberOfLines={1}
          style={[s.tick, s.meLabel, at(meAt), meCenter, { color: meOutside ? '#B45309' : '#0B7A59' }]}
        >
          {meLabel ? `${meLabel} ${f(me)}` : ar ? 'سعرك' : 'You'}
        </Text>
      )}
      <View style={s.track} />
      <View style={[s.used, ar ? { right: `${lo}%`, left: `${100 - hi}%` } : { left: `${lo}%`, right: `${100 - hi}%` }]} />
      {!noAvg && <View style={[s.mid, at(used.avg)]} />}
      {hasMe && <View style={[s.me, at(meAt), meOutside && { borderColor: SOFT_ORANGE }]} />}
      {merged ? (
        <Text style={[s.tick, s.tickRow, s.tickWide, atPct((loTick + hiTick) / 2), wideCenter]}>
          {ltr(`${f(used.low)} – ${f(used.high)}`)}
        </Text>
      ) : (
        <>
          <Text style={[s.tick, s.tickRow, atPct(loTick), center]}>{f(used.low)}</Text>
          <Text style={[s.tick, s.tickRow, atPct(hiTick), center]}>{f(used.high)}</Text>
        </>
      )}
      {!noAvg && (
        <View style={[s.avgBox, at(used.avg), center]}>
          <Text style={[s.tick, s.tickDk]}>{f(used.avg)}</Text>
          <Text style={[s.tick, s.avgLabel]}>{ar ? 'المتوسط' : 'Avg'}</Text>
        </View>
      )}
    </View>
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

/** "متوسط السوق: X ج" — the average as text under a noAvg bar (yellow dot, like the bar's band) */
export function AvgPriceLine({ avg, ar }: { avg: number; ar: boolean }) {
  const s = useStyles()
  return (
    <View style={[s.nh, ar && s.rowAr]}>
      <View style={[s.nhDot, s.avgDot]} />
      <Text style={s.nhText}>
        {ar ? 'متوسط السوق: ' : 'Market average: '}
        <Text style={s.nhNum}>{`${fmtPrice(avg)} ${ar ? 'ج' : 'EGP'}`}</Text>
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
  wrapShort: { height: 52 },
  popRow: { height: 40, marginTop: 6, marginBottom: -10, direction: 'ltr' },
  pop: {
    position: 'absolute', top: 0, height: 32, paddingHorizontal: 12, borderRadius: 9,
    flexDirection: 'row', alignItems: 'center', gap: 6,
    shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 3,
  },
  hidden: { opacity: 0 },
  popLabel: { fontFamily: fonts.black, fontSize: 11.5, color: '#C9D3E3' },
  popLabelOut: { color: '#FDE7C7' },
  popNum: { fontFamily: fonts.black, fontSize: 13.5, color: '#fff' },
  popArrow: {
    position: 'absolute', top: 31, width: 0, height: 0, marginHorizontal: -7,
    borderLeftWidth: 7, borderRightWidth: 7, borderTopWidth: 7,
    borderLeftColor: 'transparent', borderRightColor: 'transparent',
  },
  tickWide: { width: WIDE_W },
  avgDot: { backgroundColor: colors.y },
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
