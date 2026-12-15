/**
 * Day + month of a usage reset instant (`resetsAt` from the API), e.g. "20 يناير" / "January 20".
 * Each user's free limits renew on their own anchor day at 00:00 Cairo, so the date is read in
 * Cairo time — a phone outside Egypt would otherwise show the day before.
 * Returns null for a missing or invalid value.
 */
export function formatResetDate(resetsAt: string | null | undefined, locale: string): string | null {
  if (!resetsAt) return null
  const d = new Date(resetsAt)
  if (Number.isNaN(d.getTime())) return null
  const tag = locale === 'ar' ? 'ar-EG' : 'en-US'
  try {
    return d.toLocaleDateString(tag, { day: 'numeric', month: 'long', timeZone: 'Africa/Cairo' })
  } catch {
    // Older Hermes builds without time-zone data: Cairo is UTC+2/+3, so shifting by 3h lands on the right day.
    return new Date(d.getTime() + 3 * 3_600_000).toLocaleDateString(tag, { day: 'numeric', month: 'long', timeZone: 'UTC' })
  }
}
