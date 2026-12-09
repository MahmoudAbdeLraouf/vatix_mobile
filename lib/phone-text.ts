// Mirrors vatix_backend/src/common/utils/phone-text.util.ts — keep the two in sync.

/** Digit runs (ASCII / Arabic-Indic / Persian), optionally split by up to three spaces, dashes, dots, brackets. */
const DIGIT_RUN = /\+?[\d٠-٩۰-۹](?:[\s\-.()\/_]{0,3}[\d٠-٩۰-۹])+/g
const MOBILE_EXACT = /^(?:00)?(?:20)?0?1[0125]\d{8}$/
const MOBILE_SUB = /(?:0|20)1[0125]\d{8}/

function runIsPhone(run: string): boolean {
  const digits = run
    .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x06f0))
    .replace(/\D/g, '')
  if (digits.length < 10) return false
  // Unseparated long runs (IMEI, serials) only count when the whole run is a mobile number.
  if (/^\+?[\d٠-٩۰-۹]+$/.test(run)) return MOBILE_EXACT.test(digits)
  return MOBILE_SUB.test(digits)
}

/** True when the text contains an Egyptian mobile number (any digit script or spacing). */
export function containsPhone(text: string | null | undefined): boolean {
  if (!text) return false
  for (const m of text.matchAll(DIGIT_RUN)) if (runIsPhone(m[0])) return true
  return false
}

/** Shown when an ad's title or description carries a phone while contact is chat-only. */
export function phoneInAdMessage(ar: boolean): string {
  return ar
    ? 'من فضلك احذف رقم التليفون من عنوان أو وصف الإعلان — التواصل مع المشترين بيتم عن طريق الشات بس'
    : 'Please remove the phone number from the ad title or description — buyers contact you through chat only'
}
