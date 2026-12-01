import { useState } from 'react'
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { ApiError, sendModelPriceFeedback } from '@/lib/api'
import { useLocale } from '@/contexts/locale'
import { useTheme } from '@/contexts/theme'
import { darkColors, fonts, lightColors, radius, shadow, spacing, type ThemeColors } from '@/constants/theme'
import { fmtPrice } from './format'

type Kind = 'used' | 'new'
type Mode = 'single' | 'range'

/** "١٥٬٠٠٠" / "15,000" / "15k" / "15 ألف" → 15000; null when it isn't a price */
function parsePrice(raw: string): number | null {
  let s = raw.trim().toLowerCase()
    .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660))
    .replace(/[,٬\s]/g, '')
  let mult = 1
  if (/(k|ألف|الف)$/.test(s)) { mult = 1000; s = s.replace(/(k|ألف|الف)$/, '') }
  const n = Number(s)
  return Number.isFinite(n) && n > 0 ? Math.round(n * mult) : null
}

interface Props {
  modelId: number
  storage?: string
  shownLow?: number
  shownHigh?: number
  shownNew: number | null
  /** Rendered inside another box (SuggestPrice): starts open, no own box/title */
  embedded?: boolean
  /** Asking for a used price the guide doesn't have yet: default to Used + Range like a shown range would */
  askUsed?: boolean
  onCancel?: () => void
}

/** "This price looks wrong?" — users send their own price or range + an optional source link for admin review. */
export function PriceFeedback({ modelId, storage, shownLow, shownHigh, shownNew, embedded, askUsed, onCancel }: Props) {
  const { locale } = useLocale()
  const ar = locale === 'ar'
  const s = themedStyles[useTheme().mode]
  const hasUsed = shownLow != null || !!askUsed
  const [open, setOpen] = useState(!!embedded)
  const [kind, setKind] = useState<Kind>(hasUsed ? 'used' : 'new')
  const [mode, setMode] = useState<Mode>(hasUsed ? 'range' : 'single')
  const [low, setLow] = useState('')
  const [high, setHigh] = useState('')
  const [link, setLink] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  const lowN = parsePrice(low)
  const highN = mode === 'range' ? parsePrice(high) : null
  const cur = ar ? 'ج' : 'EGP'
  // 'auto', not 'right': outside rowAr rows the root is direction:rtl, where RN flips an explicit 'right' to the left edge.
  const dir = { textAlign: 'auto', writingDirection: ar ? 'rtl' : 'ltr' } as const
  // Inside rowAr rows (direction:ltr) an explicit 'right' means right.
  const cell = { textAlign: ar ? 'right' : 'left', writingDirection: ar ? 'rtl' : 'ltr' } as const
  const row = ar ? s.rowAr : null

  async function submit() {
    setError(null)
    // Range with an empty "to" is just a single price; a typed-but-invalid "to" is still an error.
    if (!lowN || (mode === 'range' && high.trim() && !highN)) {
      setError(ar ? 'اكتب السعر بالأرقام' : 'Enter the price in numbers')
      return
    }
    const hi = highN && highN !== lowN ? highN : null
    if (hi && Math.max(lowN, hi) > Math.min(lowN, hi) * 10) {
      setError(ar ? 'الفرق بين السعرين كبير قوي' : 'The range is too wide')
      return
    }
    const url = link.trim()
    if (url && !/^https?:\/\/\S+\.\S+/i.test(url)) {
      setError(ar ? 'اللينك لازم يبدأ بـ https://' : 'The link must start with https://')
      return
    }
    // The API wants whole numbers and "512GB"; the shown used range can be fractional and storage can read "512 GB".
    const int = (n?: number | null) => (n != null && Number.isFinite(n) ? Math.round(n) : undefined)
    const st = storage?.replace(/\s/g, '').toUpperCase()
    setBusy(true)
    try {
      await sendModelPriceFeedback(modelId, {
        kind,
        low: hi ? Math.min(lowN, hi) : lowN,
        high: hi ? Math.max(lowN, hi) : undefined,
        link: url || undefined,
        note: note.trim() || undefined,
        storage: st && /^\d{1,4}(GB|TB)$/.test(st) ? st : undefined,
        shownLow: int(shownLow),
        shownHigh: int(shownHigh),
        shownNew: int(shownNew),
      })
      setDone(true)
    } catch (err) {
      const status = err instanceof ApiError ? err.status : 0
      const msg = err instanceof Error ? err.message : ''
      setError(
        status === 429 ? (ar ? 'بعت كذا مرة، جرب كمان شوية' : 'Too many reports — try again later')
        : status === 400 && /too wide/i.test(msg) ? (ar ? 'الفرق بين السعرين كبير قوي' : 'The range is too wide')
        : status === 400 ? (ar ? 'راجع الأرقام واللينك وجرب تاني' : 'Check the numbers and link, then try again')
        : (ar ? 'حصلت مشكلة، جرب تاني' : 'Something went wrong, try again'))
    } finally {
      setBusy(false)
    }
  }

  if (done) {
    return (
      <View style={embedded ? null : s.box}>
        <View style={[s.doneRow, row]}>
          <Text style={s.doneIc}>✓</Text>
          <View style={s.flex}>
            <Text style={[s.b, cell]}>{ar ? 'شكراً، وصلنا رأيك' : 'Thanks, we got it'}</Text>
            <Text style={[s.small, cell]}>
              {ar ? 'فريقنا هيراجعه ويستخدمه علشان يحسّن دقة الأسعار.' : 'Our team will review it to make the prices more accurate.'}
            </Text>
          </View>
        </View>
      </View>
    )
  }

  if (!open) {
    return (
      <View style={s.box}>
        <View style={[s.askRow, row]}>
          <View style={s.flex}>
            <Text style={[s.b, cell]}>{ar ? 'السعر ده مش مظبوط؟' : 'Price looks off?'}</Text>
            <Text style={[s.small, cell]}>
              {ar ? 'قولنا السعر اللي تعرفه وساعدنا نحسّن الدقة.' : 'Tell us the price you know and help us get it right.'}
            </Text>
          </View>
          <Pressable style={({ pressed }) => [s.btn, pressed && s.pressed]} onPress={() => setOpen(true)}>
            <Text style={s.btnText}>{ar ? 'اقترح سعر' : 'Suggest a price'}</Text>
          </Pressable>
        </View>
      </View>
    )
  }

  const seg = <T extends string>(value: T, cur: T, label: string, set: (v: T) => void) => (
    <Pressable key={value} style={[s.segBtn, value === cur && s.segOn]} onPress={() => set(value)}>
      <Text style={[s.segText, value === cur && s.segTextOn]}>{label}</Text>
    </Pressable>
  )

  return (
    <View style={embedded ? s.form : [s.box, s.form]}>
      {!embedded && (
        <Text style={[s.h2, dir]}>
          {ar ? 'اقترح سعر أدق' : 'Suggest a better price'}
          {storage ? <Text style={s.h2Sub}> · {storage}</Text> : null}
        </Text>
      )}

      <View style={[s.segRow, row]}>
        <View style={[s.seg, row]}>
          {seg<Kind>('used', kind, ar ? 'مستعمل' : 'Used', setKind)}
          {seg<Kind>('new', kind, ar ? 'جديد' : 'New', setKind)}
        </View>
        <View style={[s.seg, row]}>
          {seg<Mode>('single', mode, ar ? 'سعر واحد' : 'One price', setMode)}
          {seg<Mode>('range', mode, ar ? 'من – إلى' : 'Range', setMode)}
        </View>
      </View>

      <View style={[s.prices, row]}>
        <View style={s.flex}>
          <Text style={[s.label, cell]}>{mode === 'range' ? (ar ? 'من' : 'From') : (ar ? 'السعر' : 'Price')}</Text>
          <TextInput style={s.input} keyboardType="numeric" placeholder="15,000" placeholderTextColor={s.ph.color}
            value={low} onChangeText={setLow} />
          {lowN != null && <Text style={[s.echo, cell]}>{fmtPrice(lowN)} {cur}</Text>}
        </View>
        {mode === 'range' && (
          <View style={s.flex}>
            <Text style={[s.label, cell]}>{ar ? 'إلى' : 'To'}</Text>
            <TextInput style={s.input} keyboardType="numeric" placeholder="40,000" placeholderTextColor={s.ph.color}
              value={high} onChangeText={setHigh} />
            {highN != null && <Text style={[s.echo, cell]}>{fmtPrice(highN)} {cur}</Text>}
          </View>
        )}
      </View>

      <View>
        <Text style={[s.label, dir]}>{ar ? 'لينك مرجع (اختياري)' : 'Reference link (optional)'}</Text>
        <TextInput style={s.input} keyboardType="url" autoCapitalize="none" autoCorrect={false} placeholder="https://"
          placeholderTextColor={s.ph.color} value={link} onChangeText={setLink} maxLength={500} />
      </View>

      <View>
        <Text style={[s.label, dir]}>{ar ? 'ملاحظة (اختياري)' : 'Note (optional)'}</Text>
        <TextInput style={[s.input, dir]} value={note} onChangeText={setNote} maxLength={300}
          placeholder={ar ? 'مثلاً: ده سعر المحلات في وسط البلد' : 'e.g. this is what shops downtown charge'}
          placeholderTextColor={s.ph.color} />
      </View>

      {error && <Text style={[s.err, dir]}>{error}</Text>}

      <View style={[s.actions, row]}>
        <Pressable style={({ pressed }) => [s.btn, (pressed || busy) && s.pressed]} disabled={busy} onPress={submit}>
          <Text style={s.btnText}>{busy ? '…' : (ar ? 'ابعت' : 'Send')}</Text>
        </Pressable>
        <Pressable style={s.cancel} onPress={() => (onCancel ? onCancel() : setOpen(false))}>
          <Text style={s.cancelText}>{ar ? 'إلغاء' : 'Cancel'}</Text>
        </Pressable>
      </View>
    </View>
  )
}

const makeStyles = (colors: ThemeColors, dark = false) => StyleSheet.create({
  rowAr: { direction: 'ltr', flexDirection: 'row-reverse' },
  flex: { flex: 1 },
  box: {
    backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md,
    ...(dark ? { borderWidth: 1, borderColor: colors.border } : shadow.ss),
  },
  form: { gap: spacing.sm },
  askRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  doneRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  doneIc: {
    width: 32, height: 32, borderRadius: 16, overflow: 'hidden', textAlign: 'center', lineHeight: 32,
    backgroundColor: colors.greenBg, color: '#0B7A59', fontFamily: fonts.black, fontSize: 16,
  },
  b: { fontFamily: fonts.black, fontSize: 14, color: colors.heading },
  small: { fontFamily: fonts.semiBold, fontSize: 12, lineHeight: 18, color: colors.muted },
  h2: { fontFamily: fonts.black, fontSize: 15, color: colors.heading },
  h2Sub: { fontFamily: fonts.bold, fontSize: 14, color: colors.muted },
  btn: { backgroundColor: colors.dk, borderRadius: radius.md, paddingHorizontal: 16, paddingVertical: 10 },
  btnText: { fontFamily: fonts.black, fontSize: 13.5, color: lightColors.card, textAlign: 'center' },
  pressed: { opacity: 0.7 },
  segRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  seg: {
    flexDirection: 'row', borderRadius: radius.md, borderWidth: 1, borderColor: colors.border,
    backgroundColor: colors.bg, padding: 3, gap: 3,
  },
  segBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.sm },
  segOn: { backgroundColor: colors.card, ...(dark ? { borderWidth: 1, borderColor: colors.border } : shadow.ss) },
  segText: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.muted },
  segTextOn: { color: colors.heading, fontFamily: fonts.black },
  prices: { flexDirection: 'row', gap: spacing.sm },
  label: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.text, marginBottom: 4 },
  input: {
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, backgroundColor: colors.bg,
    paddingHorizontal: 12, paddingVertical: 9, fontFamily: fonts.semiBold, fontSize: 14, color: colors.heading,
  },
  ph: { color: colors.muted },
  echo: { fontFamily: fonts.bold, fontSize: 11.5, color: colors.muted, marginTop: 3 },
  err: { fontFamily: fonts.bold, fontSize: 12.5, color: '#B42318' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  cancel: { paddingHorizontal: 12, paddingVertical: 10 },
  cancelText: { fontFamily: fonts.bold, fontSize: 13, color: colors.muted },
})

const themedStyles = { light: makeStyles(lightColors), dark: makeStyles(darkColors, true) }
