import { useEffect, useRef, useState } from 'react'
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { searchProductModels } from '@/lib/api'
import { useLocale } from '@/contexts/locale'
import { useTheme } from '@/contexts/theme'
import { darkColors, fonts, lightColors, radius, shadow, spacing, type ThemeColors } from '@/constants/theme'
import { PriceFeedback } from './PriceFeedback'

interface ModelOpt { id: number; name: string }

/**
 * "Know a price?" — pick any catalog model, then send a price/range + optional source (same admin queue as the model page).
 * Index by default; with `listing` it's the product-page card for ads not linked to a model yet
 * (the ad's storage goes along with the price).
 */
export function SuggestPrice({ listing }: { listing?: { storage?: string | null } } = {}) {
  const { locale } = useLocale()
  const ar = locale === 'ar'
  const s = themedStyles[useTheme().mode]
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [results, setResults] = useState<ModelOpt[]>([])
  const [loading, setLoading] = useState(false)
  /** Term of the last finished search — "no match" only shows once the current term was actually searched */
  const [searched, setSearched] = useState('')
  const [model, setModel] = useState<ModelOpt | null>(null)
  const seq = useRef(0)

  useEffect(() => {
    const term = q.trim()
    if (model || term.length < 2) return
    const id = ++seq.current
    const t = setTimeout(() => {
      setLoading(true)
      searchProductModels(term)
        .then(rows => { if (id === seq.current) setResults(rows.map(m => ({ id: m.id, name: m.name }))) })
        .catch(() => { if (id === seq.current) setResults([]) })
        .finally(() => { if (id === seq.current) { setLoading(false); setSearched(term) } })
    }, 250)
    return () => clearTimeout(t)
  }, [q, model])

  // 'auto', not 'right': outside rowAr rows the root is direction:rtl, where RN flips an explicit 'right' to the left edge.
  const dir = { textAlign: 'auto', writingDirection: ar ? 'rtl' : 'ltr' } as const
  // Inside rowAr rows (direction:ltr) an explicit 'right' means right.
  const cell = { textAlign: ar ? 'right' : 'left', writingDirection: ar ? 'rtl' : 'ltr' } as const
  const row = ar ? s.rowAr : null

  function reset() {
    setOpen(false); setModel(null); setQ(''); setResults([])
  }

  if (!open) {
    return (
      <View style={s.box}>
        <View style={[s.askRow, row]}>
          <View style={s.flex}>
            <Text style={[s.b, cell]}>
              {listing
                ? (ar ? 'ساعدنا نكمّل دليل الأسعار' : 'Help us build the price guide')
                : (ar ? 'تعرف سعر جهاز؟ ساعدنا' : 'Know a device price? Help us')}
            </Text>
            <Text style={[s.small, cell]}>
              {listing
                ? (ar ? 'لسه معندناش سعر استرشادي للجهاز ده. اختار الموديل وقولنا بكام بيتباع مستعمل، وهنراجعه ونضيفه.' : "We don't have a guide price for this device yet. Pick the model and tell us what it sells for used — we'll review it.")
                : (ar ? 'اختار الموديل واكتب السعر اللي تعرفه، ولو معاك لينك مرجع ضيفه.' : 'Pick the model, enter the price you know, and add a source link if you have one.')}
            </Text>
          </View>
          <Pressable style={({ pressed }) => [s.btn, pressed && s.pressed]} onPress={() => setOpen(true)}>
            <Text style={s.btnText}>{ar ? 'اقترح سعر' : 'Suggest a price'}</Text>
          </Pressable>
        </View>
      </View>
    )
  }

  const term = q.trim()
  const showList = !model && term.length >= 2

  return (
    <View style={[s.box, s.gap]}>
      <Text style={[s.h2, dir]}>{ar ? 'اقترح سعر جهاز' : 'Suggest a device price'}</Text>

      {model ? (
        <View style={[s.picked, row]}>
          <Text style={s.pickedK}>{ar ? 'الموديل' : 'Model'}</Text>
          <Text style={[s.pickedV, cell]} numberOfLines={1}>{model.name}</Text>
          <Pressable onPress={() => { setModel(null); setQ('') }} hitSlop={8}>
            <Text style={s.change}>{ar ? 'تغيير' : 'Change'}</Text>
          </Pressable>
        </View>
      ) : (
        <View>
          <Text style={[s.label, dir]}>{ar ? 'اختار الموديل' : 'Choose the model'}</Text>
          <TextInput
            autoFocus
            style={[s.input, dir]}
            value={q}
            onChangeText={v => {
              setQ(v)
              if (v.trim().length < 2) setResults([])
            }}
            placeholder={ar ? 'مثلاً: ايفون 15 برو' : 'e.g. iPhone 15 Pro'}
            placeholderTextColor={s.ph.color}
            autoCorrect={false}
          />
          {showList && (
            <View style={s.list}>
              {results.map(m => (
                <Pressable key={m.id} style={({ pressed }) => [s.item, pressed && s.itemPressed]} onPress={() => setModel(m)}>
                  <Text style={[s.itemText, dir]}>{m.name}</Text>
                </Pressable>
              ))}
              {!loading && searched === term && results.length === 0 && (
                <Text style={[s.none, dir]}>{ar ? 'مفيش موديل بالاسم ده' : 'No matching model'}</Text>
              )}
              {(loading || searched !== term) && results.length === 0 && <Text style={[s.none, dir]}>…</Text>}
            </View>
          )}
        </View>
      )}

      {model ? (
        <PriceFeedback
          key={model.id}
          modelId={model.id}
          storage={listing?.storage ?? undefined}
          shownNew={null}
          embedded
          askUsed={!!listing}
          onCancel={reset}
        />
      ) : (
        <View style={row}>
          <Pressable style={s.cancel} onPress={reset}>
            <Text style={s.cancelText}>{ar ? 'إلغاء' : 'Cancel'}</Text>
          </Pressable>
        </View>
      )}
    </View>
  )
}

const makeStyles = (colors: ThemeColors, dark = false) => StyleSheet.create({
  rowAr: { direction: 'ltr', flexDirection: 'row-reverse' },
  flex: { flex: 1 },
  gap: { gap: spacing.sm },
  box: {
    backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md,
    ...(dark ? { borderWidth: 1, borderColor: colors.border } : shadow.ss),
  },
  askRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  b: { fontFamily: fonts.black, fontSize: 14, color: colors.heading },
  small: { fontFamily: fonts.semiBold, fontSize: 12, lineHeight: 18, color: colors.muted },
  h2: { fontFamily: fonts.black, fontSize: 15, color: colors.heading },
  btn: { backgroundColor: colors.dk, borderRadius: radius.md, paddingHorizontal: 16, paddingVertical: 10 },
  btnText: { fontFamily: fonts.black, fontSize: 13.5, color: lightColors.card, textAlign: 'center' },
  pressed: { opacity: 0.7 },
  label: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.text, marginBottom: 4 },
  input: {
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, backgroundColor: colors.bg,
    paddingHorizontal: 12, paddingVertical: 9, fontFamily: fonts.semiBold, fontSize: 14, color: colors.heading,
  },
  ph: { color: colors.muted },
  list: {
    marginTop: 6, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md,
    backgroundColor: colors.card, overflow: 'hidden',
  },
  item: { paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
  itemPressed: { backgroundColor: colors.bg },
  itemText: { fontFamily: fonts.bold, fontSize: 13.5, color: colors.heading },
  none: { paddingHorizontal: 12, paddingVertical: 10, fontFamily: fonts.semiBold, fontSize: 13, color: colors.muted },
  picked: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: 10,
    borderRadius: radius.md, backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.border,
  },
  pickedK: { fontFamily: fonts.bold, fontSize: 12, color: colors.muted },
  pickedV: { flex: 1, fontFamily: fonts.black, fontSize: 14, color: colors.heading },
  change: { fontFamily: fonts.black, fontSize: 12.5, color: colors.yd },
  cancel: { paddingHorizontal: 12, paddingVertical: 10 },
  cancelText: { fontFamily: fonts.bold, fontSize: 13, color: colors.muted },
})

const themedStyles = { light: makeStyles(lightColors), dark: makeStyles(darkColors, true) }
