import type { UsedPriceRange } from '@/lib/api'

/** Guide prices stay in Western digits in both locales, like the design. */
export const fmtPrice = (n: number) => Math.round(n).toLocaleString('en-US')

/** 41000 → "41K", 17500 → "17.5K". */
export function fmtK(n: number): string {
  if (n < 1000) return String(Math.round(n))
  const k = Math.round(n / 100) / 10
  return `${Number.isInteger(k) ? k : k.toFixed(1)}K`
}

/** Left-to-right marks: keep a number run in reading order inside Arabic text. */
export const ltr = (s: string) => `\u200E${s}\u200E`

/** 41000–48000 → "41K – 48K", LTR-isolated so Arabic layout can't flip the ends. */
export function fmtKRange(r: { low: number; high: number }): string {
  return ltr(`${fmtK(r.low)} – ${fmtK(r.high)}`)
}

/** "Used saves X%" against the new price; null when it would be meaningless. */
export function savePct(used: UsedPriceRange | null, newPrice: number | null): number | null {
  if (!used || !newPrice || newPrice <= 0) return null
  const pct = Math.round((1 - used.avg / newPrice) * 100)
  return pct > 0 ? pct : null
}
