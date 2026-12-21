import { useEffect, useMemo, useState } from 'react'
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { router } from 'expo-router'
import { useLocale } from '@/contexts/locale'
import { useTheme } from '@/contexts/theme'
import { Button } from '@/components/ui/Button'
import { fonts, spacing, type ThemeColors } from '@/constants/theme'
import { recommendRoute, type DirectoryFilter } from './shared'

interface Props {
  filter: DirectoryFilter
  areaName: string | null
  categoryName: string | null
  recommendOn: boolean
  /** Shown as «شيل الفلتر» while a search/area/category is set. */
  onClearFilter: () => void
}

/** Empty result: hands the filter + search off to the recommend form as a prefill. */
export function EmptyRecommend({ filter, areaName, categoryName, recommendOn, onClearFilter }: Props) {
  const { locale } = useLocale()
  const ar = locale === 'ar'
  const { colors } = useTheme()
  const styles = useMemo(() => makeStyles(colors), [colors])
  const dirStyle = { textAlign: 'auto' as const, writingDirection: ar ? ('rtl' as const) : ('ltr' as const) }
  const rowDir = ar ? { direction: 'ltr' as const, flexDirection: 'row-reverse' as const } : null

  const [name, setName] = useState(filter.q)
  const [comment, setComment] = useState('')
  useEffect(() => setName(filter.q), [filter.q])

  const where = [categoryName, areaName].filter(Boolean)
  const title = ar
    ? `لسه محدش رشّح محل${categoryName ? ` ${categoryName}` : ''}${areaName ? ` في ${areaName}` : ''}`
    : `No one has recommended a store${where.length ? ` (${where.join(', ')})` : ''} yet`
  const goStores = () => router.push('/(tabs)/stores' as never)
  const filtered = !!(filter.q.trim() || filter.locationId || filter.categoryId)
  const clearLink = filtered ? (
    <Pressable onPress={onClearFilter} hitSlop={6} style={styles.link}>
      <Text style={styles.linkText}>{ar ? 'شيل الفلتر' : 'Clear filter'}</Text>
    </Pressable>
  ) : null

  if (!recommendOn) {
    return (
      <View style={styles.card}>
        <Text style={[styles.title, dirStyle]}>{title}</Text>
        {clearLink}
        <Pressable onPress={goStores} hitSlop={6} style={styles.link}>
          <Text style={styles.linkText}>{ar ? 'شوف المحلات القريبة منك' : 'See stores near you'}</Text>
        </Pressable>
      </View>
    )
  }

  const tag = (text: string) => (
    <View style={styles.tag}>
      <Text style={styles.tagText}>{text}</Text>
    </View>
  )

  const fromFilter = (label: string, value: string) => (
    <View style={[styles.row, rowDir]}>
      <Text style={[styles.rowLabel, dirStyle]}>{label}</Text>
      <Text style={[styles.rowValue, dirStyle]} numberOfLines={1}>{value}</Text>
      {tag(ar ? '✓ من الفلتر' : '✓ From filter')}
    </View>
  )

  const submit = () =>
    router.push(recommendRoute({
      name,
      locationId: filter.locationId,
      categoryId: filter.categoryId,
      comment,
      src: 'directory_empty',
    }))

  return (
    <View style={styles.card}>
      <Text style={styles.icon}>🔎</Text>
      <Text style={[styles.title, dirStyle]}>{title}</Text>
      <Text style={[styles.sub, dirStyle]}>{ar ? 'تعرف محل كويس؟ كن أول واحد يرشّحه' : 'Know a good store? Be the first to recommend it'}</Text>

      {areaName ? fromFilter(ar ? 'المنطقة' : 'Area', areaName) : null}
      {categoryName ? fromFilter(ar ? 'القسم' : 'Category', categoryName) : null}

      <View style={styles.field}>
        <View style={[styles.labelRow, rowDir]}>
          <Text style={[styles.fieldLabel, dirStyle]}>{ar ? 'اسم المحل' : 'Store name'}</Text>
          {filter.q.trim() && name === filter.q ? tag(ar ? 'من البحث ✎' : 'From search ✎') : null}
        </View>
        <TextInput
          value={name}
          onChangeText={setName}
          maxLength={100}
          placeholder={ar ? 'مثلاً: موبايل كورنر' : 'e.g. Mobile Corner'}
          placeholderTextColor={colors.subtle}
          style={[styles.input, dirStyle]}
        />
      </View>

      <View style={styles.field}>
        <Text style={[styles.fieldLabel, dirStyle]}>{ar ? 'ليه ترشّحه؟ (اختياري)' : 'Why recommend it? (optional)'}</Text>
        <TextInput
          value={comment}
          onChangeText={setComment}
          maxLength={300}
          multiline
          placeholder={ar ? 'أسعاره كويسة، بيرد بسرعة…' : 'Fair prices, replies fast…'}
          placeholderTextColor={colors.subtle}
          style={[styles.input, styles.multiline, dirStyle]}
        />
      </View>

      <Button label={ar ? '＋ رشّح أول محل' : '＋ Recommend the first store'} variant="y" size="lg" fullWidth onPress={submit} />
      <Text style={[styles.note, styles.center]}>
        {ar ? 'الرقم واللينك والفروع التانية في الخطوة الجاية' : 'Phone, link and other branches come next'}
      </Text>
      {clearLink}
      <Pressable onPress={goStores} hitSlop={6} style={styles.link}>
        <Text style={styles.linkText}>{ar ? 'شوف المحلات القريبة منك' : 'See stores near you'}</Text>
      </Pressable>
    </View>
  )
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    gap: 12,
  },
  icon: { fontSize: 34, textAlign: 'center' },
  title: { fontFamily: fonts.extraBold, fontSize: 17, color: colors.heading },
  sub: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted, marginTop: -6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowLabel: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  rowValue: { flex: 1, fontFamily: fonts.bold, fontSize: 14, color: colors.heading },
  tag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 20, backgroundColor: colors.greenBg },
  tagText: { fontFamily: fonts.bold, fontSize: 11, color: '#17803d' },
  field: { gap: 6 },
  labelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  fieldLabel: { fontFamily: fonts.bold, fontSize: 13, color: colors.heading },
  input: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 11,
    backgroundColor: colors.inputBg,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.text,
  },
  multiline: { minHeight: 72, textAlignVertical: 'top' },
  note: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  center: { textAlign: 'center' },
  link: { alignSelf: 'center' },
  linkText: { fontFamily: fonts.bold, fontSize: 13, color: colors.heading, textDecorationLine: 'underline' },
})
