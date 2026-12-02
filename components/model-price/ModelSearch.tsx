import { useEffect, useRef, useState } from 'react'
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { router } from 'expo-router'
import { modelPriceHref, searchProductModels } from '@/lib/api'
import { useLocale } from '@/contexts/locale'
import { useTheme } from '@/contexts/theme'
import { darkColors, fonts, lightColors, radius, type ThemeColors } from '@/constants/theme'

interface ModelOpt { id: number; name: string }

/** Price-guide hero search: live model dropdown, picking a model opens its price page. */
export function ModelSearch() {
  const { locale } = useLocale()
  const ar = locale === 'ar'
  const s = themedStyles[useTheme().mode]
  const [q, setQ] = useState('')
  const [results, setResults] = useState<ModelOpt[]>([])
  const [loading, setLoading] = useState(false)
  /** Term of the last finished search — "no match" only shows once the current term was actually searched */
  const [searched, setSearched] = useState('')
  const seq = useRef(0)

  useEffect(() => {
    const term = q.trim()
    if (term.length < 2) return
    const id = ++seq.current
    const t = setTimeout(() => {
      setLoading(true)
      searchProductModels(term)
        .then(rows => { if (id === seq.current) setResults(rows.map(m => ({ id: m.id, name: m.name }))) })
        .catch(() => { if (id === seq.current) setResults([]) })
        .finally(() => { if (id === seq.current) { setLoading(false); setSearched(term) } })
    }, 250)
    return () => clearTimeout(t)
  }, [q])

  // 'auto', not 'right': the screen root is direction:rtl, where RN flips an explicit 'right' to the left edge.
  const dir = { textAlign: 'auto', writingDirection: ar ? 'rtl' : 'ltr' } as const
  const term = q.trim()
  const showList = term.length >= 2

  function pick(m: ModelOpt) {
    setQ(''); setResults([]); setSearched('')
    router.navigate(modelPriceHref({ modelId: m.id }) as never)
  }

  return (
    <View style={s.wrap}>
      <TextInput
        style={[s.input, dir]}
        value={q}
        onChangeText={v => {
          setQ(v)
          if (v.trim().length < 2) setResults([])
        }}
        placeholder={ar ? 'ابحث عن موديل… مثلاً iPhone 15 Pro' : 'Search a model… e.g. iPhone 15 Pro'}
        placeholderTextColor={s.ph.color}
        autoCorrect={false}
        returnKeyType="search"
        onSubmitEditing={() => { if (results[0]) pick(results[0]) }}
      />
      {showList && (
        <View style={s.list}>
          {results.map(m => (
            <Pressable key={m.id} style={({ pressed }) => [s.item, pressed && s.itemPressed]} onPress={() => pick(m)}>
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
  )
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  wrap: { marginTop: 14 },
  input: {
    borderRadius: radius.md, backgroundColor: colors.card,
    paddingHorizontal: 14, paddingVertical: 11, fontFamily: fonts.semiBold, fontSize: 14, color: colors.heading,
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
})

const themedStyles = { light: makeStyles(lightColors), dark: makeStyles(darkColors) }
