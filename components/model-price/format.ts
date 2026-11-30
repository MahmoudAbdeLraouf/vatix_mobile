import type { UsedPriceRange } from '@/lib/api'

/** Guide prices stay in Western digits in both locales, like the design. */
export const fmtPrice = (n: number) => Math.round(n).toLocaleString('en-US')

/** 41000 → "41K", 17500 → "17.5K". */
export function fmtK(n: number): string {
  if (n < 1000) return String(Math.round(n))
  const k = Math.round(n / 100) / 10
  return `${Number.isInteger(k) ? k : k.toFixed(1)}K`
}

/** 41000–48000 → "41 – 48K"; falls back to two full K values below 1000. */
export function fmtKRange(r: UsedPriceRange): string {
  if (r.low < 1000) return `${fmtK(r.low)} – ${fmtK(r.high)}`
  return `${fmtK(r.low).replace(/K$/, '')} – ${fmtK(r.high)}`
}

/** "Used saves X%" against the new price; null when it would be meaningless. */
export function savePct(used: UsedPriceRange | null, newPrice: number | null): number | null {
  if (!used || !newPrice || newPrice <= 0) return null
  const pct = Math.round((1 - used.avg / newPrice) * 100)
  return pct > 0 ? pct : null
}
