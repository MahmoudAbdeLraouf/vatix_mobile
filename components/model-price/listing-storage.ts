// Mirrors vatix_backend/src/model-prices/listing-storage.ts — keep the two in step.

/** Sizes devices actually ship with — anything else ("8GB" RAM, "265GB" free space) is noise */
const STANDARD = new Set(['32GB', '64GB', '128GB', '256GB', '500GB', '512GB', '825GB', '1TB', '2TB'])
// "128GB", "256 جيجا", "1TB", "1 تيرا", "128G" — a bare "G" only from 16 up so "5G" stays a network label
const STORAGE_RE =
  /(\d+)\s*(GB|TB|G(?![\p{L}\d])|T(?![\p{L}\d])|جيجا\s*بايت|جيجابايت|جيجا|جيجه|جيجة|تيرا\s*بايت|تيرا)/giu
// "ايفون 13 128" — a bare common size in the title
const BARE_TITLE_RE = /(?<![\d.,])(64|128|256|512)(?![\d.,])/
// "مساحة ١٢٨" in a description
const BARE_DESC_RE = /(?:مساح[ةه]|ذاكر[ةه]|storage)\s*:?\s*(64|128|256|512)(?![\d.,])/iu

const digits = (s: string) =>
  s
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))

/** Largest stated size wins — RAM is always smaller than the storage it ships with */
function parseStorage(text: string): string | null {
  let best: { label: string; gb: number } | null = null
  for (const m of text.matchAll(STORAGE_RE)) {
    const value = Number(m[1])
    const raw = m[2]
    const tb = /^(TB|T|تيرا.*)$/i.test(raw)
    if (/^G$/i.test(raw) && value < 16) continue
    if (/^T$/i.test(raw) && ![1, 2, 4, 8].includes(value)) continue
    const gb = tb ? value * 1024 : value
    if (!best || gb > best.gb) best = { label: `${value}${tb ? 'TB' : 'GB'}`, gb }
  }
  return best && STANDARD.has(best.label) ? best.label : null
}

/** The storage a listing states, as '256GB' / '1TB', or null — title first, then the description */
export function listingStorage(title: string, description?: string | null): string | null {
  const t = digits(title ?? '')
  const d = digits(description ?? '')
  const bareTitle = t.match(BARE_TITLE_RE)
  const bareDesc = d.match(BARE_DESC_RE)
  return (
    parseStorage(t) ??
    (bareTitle ? `${bareTitle[1]}GB` : null) ??
    parseStorage(d) ??
    (bareDesc ? `${bareDesc[1]}GB` : null)
  )
}
