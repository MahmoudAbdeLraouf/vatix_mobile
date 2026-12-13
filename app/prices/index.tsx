import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, View,
} from 'react-native'
import { router } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import {
  getCategories, getModelPrices, localeName, modelPriceHref, type Category, type ModelPrice,
} from '@/lib/api'
import { useLocale } from '@/contexts/locale'
import { childrenOf, rootIdOf, topLevel } from '@/lib/category-tree'
import { useTheme } from '@/contexts/theme'
import { Button } from '@/components/ui/Button'
import { SuggestPrice } from '@/components/model-price/SuggestPrice'
import { ModelSearch } from '@/components/model-price/ModelSearch'
import { fmtKRange, fmtPrice } from '@/components/model-price/format'
import { darkColors, fonts, lightColors, radius, shadow, spacing, type ThemeColors } from '@/constants/theme'

/** Price guide index: every priced model, filterable by category, with the "suggest a price" box at the end. */
export default function PriceGuideScreen() {
  const { locale } = useLocale()
  const ar = locale === 'ar'
  const { colors, mode } = useTheme()
  const s = themedStyles[mode]
  const [categories, setCategories] = useState<Category[]>([])
  const [categoryId, setCategoryId] = useState<number | undefined>()
  const [items, setItems] = useState<ModelPrice[]>([])
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [more, setMore] = useState(false)
  const [error, setError] = useState(false)
  const seq = useRef(0)

  useEffect(() => {
    getCategories(true).then(cs => setCategories(cs.filter(c => c.isActive))).catch(() => {})
  }, [])

  const load = useCallback((p: number) => {
    const id = ++seq.current
    if (p === 1) { setLoading(true); setError(false) } else setMore(true)
    getModelPrices({ categoryId, page: p }, locale)
      .then(list => {
        if (id !== seq.current) return
        setItems(prev => (p === 1 ? list.items : [...prev, ...list.items]))
        setPage(p)
        setPages(Math.max(1, Math.ceil(list.total / list.limit)))
      })
      .catch(() => { if (id === seq.current && p === 1) setError(true) })
      .finally(() => { if (id === seq.current) { setLoading(false); setMore(false) } })
  }, [categoryId, locale])

  useEffect(() => { load(1) }, [load])

  // 'auto' for blocks under the rtl screen root (RN flips an explicit 'right' there to the left edge);
  // `cell` for text inside rowAr rows, which are direction:ltr so 'right' really is right.
  const dir = { textAlign: 'auto', writingDirection: ar ? 'rtl' : 'ltr' } as const
  const cell = { textAlign: ar ? 'right' : 'left', writingDirection: ar ? 'rtl' : 'ltr' } as const
  const row = ar ? s.rowAr : null

  // Subcategories: top row = top-level; a parent with children (active, or the parent of
  // the active child) gets a second row of "all" + its children.
  const rootId = rootIdOf(categories, categoryId)
  const subs = rootId != null ? childrenOf(categories, rootId) : []
  const chip = (id: number | undefined, label: string, on = categoryId === id, key: string | number = id ?? 0) => {
    return (
      <Pressable key={key} style={[s.chip, on && s.chipOn]} onPress={() => setCategoryId(id)}>
        <Text style={[s.chipText, on && s.chipTextOn]}>{label}</Text>
      </Pressable>
    )
  }

  const header = (
    <View style={s.gap}>
      <View style={s.hero}>
        <Text style={[s.heroTitle, dir]}>
          {ar ? <>دليل أسعار الأجهزة في <Text style={s.em}>مصر</Text></> : <>Device price guide — <Text style={s.em}>Egypt</Text></>}
        </Text>
        <Text style={[s.heroSub, dir]}>
          {ar ? 'جديد ومستعمل · المرجع الأول لأسعار الإلكترونيات في مصر' : 'New & used · Egypt’s electronics price reference'}
        </Text>
        <ModelSearch />
      </View>
      {categories.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[s.chips, row]}>
          {chip(undefined, ar ? 'الكل' : 'All')}
          {topLevel(categories).map(c => chip(c.id, localeName(c.translations, locale), rootId === c.id))}
        </ScrollView>
      )}
      {subs.length > 0 && rootId != null && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[s.chips, row]}>
          {chip(rootId, ar ? 'الكل' : 'All', categoryId === rootId, 'sub-all')}
          {subs.map(c => chip(c.id, localeName(c.translations, locale)))}
        </ScrollView>
      )}
      {!loading && items.length > 0 && (
        <>
          <View style={[s.hint, row]}>
            <Ionicons name="hand-left-outline" size={14} color={colors.muted} />
            <Text style={[s.hintText, cell]}>{ar ? 'اضغط على أي جهاز تشوف تفاصيل سعره' : 'Tap any device to see its price details'}</Text>
          </View>
          <View style={[s.thead, row]}>
            <Text style={[s.th, s.flex, cell]}>{ar ? 'الموديل' : 'Model'}</Text>
            <Text style={[s.th, s.colNew]}>{ar ? 'جديد' : 'New'}</Text>
            <Text style={[s.th, s.colUsed]}>{ar ? 'مستعمل' : 'Used'}</Text>
            <View style={s.chev} />
          </View>
        </>
      )}
    </View>
  )

  const footer = (
    <View style={s.gap}>
      {loading ? (
        <ActivityIndicator color={colors.heading} style={s.loader} />
      ) : error ? (
        <View style={s.gap}>
          <Text style={s.empty}>{ar ? 'حصلت مشكلة في تحميل الأسعار' : 'Couldn’t load prices'}</Text>
          <Button label={ar ? 'جرب تاني' : 'Try again'} variant="outline" size="sm" onPress={() => load(1)} />
        </View>
      ) : items.length === 0 ? (
        <Text style={s.empty}>{ar ? 'لسه مفيش أسعار في القسم ده.' : 'No prices in this category yet.'}</Text>
      ) : page < pages ? (
        <Button
          label={more ? '…' : (ar ? 'عرض المزيد' : 'Show more')}
          variant="outline"
          size="sm"
          disabled={more}
          onPress={() => load(page + 1)}
        />
      ) : null}
      <SuggestPrice />
    </View>
  )

  return (
    <SafeAreaView edges={['bottom']} style={s.screen}>
      {/* Native inset adjustment keeps the focused input (search, suggest-price form) above the keyboard. */}
      <FlatList
        data={loading || error ? [] : items}
        keyExtractor={m => String(m.modelId)}
        contentContainerStyle={s.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets
        ListHeaderComponent={header}
        ListFooterComponent={footer}
        renderItem={({ item: m, index }) => (
          <Pressable
            style={({ pressed }) => [s.row, row, index === 0 && s.rowFirst, index === items.length - 1 && s.rowLast, pressed && s.pressed]}
            onPress={() => router.navigate(modelPriceHref(m) as never)}
          >
            {({ pressed }) => (
              <>
                <View style={s.flex}>
                  <Text style={[s.name, cell]} numberOfLines={2}>{m.name}</Text>
                  {m.brand ? <Text style={[s.brand, cell]}>{m.brand}</Text> : null}
                </View>
                <Text style={[s.colNew, m.newPrice != null ? s.nw : s.na]}>
                  {m.newPrice != null ? fmtPrice(m.newPrice) : '—'}
                </Text>
                <Text style={[s.colUsed, m.used ? s.us : s.na]}>
                  {m.used ? fmtKRange(m.used) : '—'}
                </Text>
                {/* Chevron = "this opens"; it points toward the reading end (left in Arabic) */}
                <View style={[s.chev, s.chevDot, pressed && s.chevDotOn]}>
                  <Ionicons name={ar ? 'chevron-back' : 'chevron-forward'} size={14} color={pressed ? lightColors.dk : colors.muted} />
                </View>
              </>
            )}
          </Pressable>
        )}
      />
    </SafeAreaView>
  )
}

const makeStyles = (colors: ThemeColors, dark = false) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.md, paddingBottom: spacing.xl * 2 },
  rowAr: { direction: 'ltr', flexDirection: 'row-reverse' },
  flex: { flex: 1 },
  gap: { gap: spacing.md },
  loader: { marginVertical: spacing.lg },
  hero: { backgroundColor: colors.hero, borderRadius: radius.xl, padding: spacing.lg },
  heroTitle: { fontFamily: fonts.black, fontSize: 22, lineHeight: 34, color: lightColors.card },
  em: { color: colors.y },
  heroSub: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 22, color: '#DEE2E8' },
  chips: { flexDirection: 'row', gap: spacing.xs, flexGrow: 1 },
  chip: {
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: radius.full,
    backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border,
  },
  chipOn: { backgroundColor: colors.dk, borderColor: colors.dk },
  chipText: { fontFamily: fonts.bold, fontSize: 13, color: colors.text },
  chipTextOn: { color: lightColors.card },
  thead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md, marginBottom: -spacing.sm },
  th: { fontFamily: fonts.black, fontSize: 12, color: colors.muted },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: 12,
    backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.border,
    ...(dark ? { borderLeftWidth: 1, borderRightWidth: 1, borderLeftColor: colors.border, borderRightColor: colors.border } : null),
  },
  rowFirst: {
    marginTop: spacing.md, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg,
    ...(dark ? { borderTopWidth: 1, borderTopColor: colors.border } : null),
  },
  rowLast: { borderBottomLeftRadius: radius.lg, borderBottomRightRadius: radius.lg, marginBottom: spacing.md, ...(dark ? null : shadow.ss) },
  pressed: { backgroundColor: colors.seeAllBg },
  hint: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: spacing.xs, marginBottom: -spacing.xs },
  hintText: { fontFamily: fonts.bold, fontSize: 12, color: colors.muted },
  chev: { width: 24 },
  chevDot: { height: 24, borderRadius: 12, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  chevDotOn: { backgroundColor: colors.y },
  name: { fontFamily: fonts.black, fontSize: 14, color: colors.heading },
  brand: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.muted },
  colNew: { width: 68, textAlign: 'center', fontSize: 13 },
  colUsed: { width: 86, textAlign: 'center', fontSize: 13 },
  nw: { fontFamily: fonts.black, color: colors.heading },
  us: { fontFamily: fonts.black, color: colors.yd },
  na: { fontFamily: fonts.bold, color: colors.muted },
  empty: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.muted, textAlign: 'center', paddingVertical: spacing.lg },
})

const themedStyles = { light: makeStyles(lightColors), dark: makeStyles(darkColors, true) }
