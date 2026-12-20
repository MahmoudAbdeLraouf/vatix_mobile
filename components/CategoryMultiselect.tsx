import React, { useEffect, useMemo, useState } from 'react'
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { fonts, radius, shadow, spacing, type ThemeColors } from '@/constants/theme'
import { useTheme } from '@/contexts/theme'
import { useLocale } from '@/contexts/locale'
import { getCategories, localeName, type Category } from '@/lib/api'
import { groupByParent } from '@/lib/category-tree'

// Mirrors vatix_website/components/category-multiselect.tsx: "what do you sell?"
// picker for store signup. Trigger shows up to 3 tags + "+N"; the sheet lists
// active categories grouped by parent (children indented) with checkboxes.

interface Row {
  id: number
  label: string
  child: boolean
}

interface Props {
  value: number[]
  onChange: (ids: number[]) => void
  label?: string
  hint?: string
  error?: boolean
}

const MAX_TAGS = 3

export function CategoryMultiselect({ value, onChange, label, hint, error }: Props) {
  const { locale } = useLocale()
  const ar = locale === 'ar'
  const dirStyle = {
    textAlign: ar ? ('right' as const) : ('left' as const),
    writingDirection: ar ? ('rtl' as const) : ('ltr' as const),
  }
  const sheetDir = { direction: 'ltr' as const }
  const rowDir = ar ? { direction: 'ltr' as const, flexDirection: 'row-reverse' as const } : null
  const [cats, setCats] = useState<Category[]>([])
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const insets = useSafeAreaInsets()
  const { colors, isDark } = useTheme()
  const styles = useMemo(() => makeStyles(colors, isDark), [colors, isDark])

  useEffect(() => {
    getCategories(true)
      .then(list => setCats(list.filter(c => c.isActive)))
      .catch(() => setCats([]))
  }, [])

  const rows = useMemo<Row[]>(() => {
    const out: Row[] = []
    for (const g of groupByParent(cats)) {
      out.push({ id: g.parent.id, label: localeName(g.parent.translations, locale), child: false })
      for (const c of g.children) out.push({ id: c.id, label: localeName(c.translations, locale), child: true })
    }
    return out
  }, [cats, locale])

  const names = useMemo(() => new Map(rows.map(r => [r.id, r.label])), [rows])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? rows.filter(r => r.label.toLowerCase().includes(q)) : rows
  }, [rows, query])

  const selected = new Set(value)

  function toggle(id: number) {
    onChange(selected.has(id) ? value.filter(v => v !== id) : [...value, id])
  }

  function close() {
    setOpen(false)
    setQuery('')
  }

  const tags = value.slice(0, MAX_TAGS)
  const more = value.length - tags.length

  return (
    <View style={styles.wrapper}>
      {label ? <Text style={[styles.label, dirStyle]}>{label}</Text> : null}

      <Pressable
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.trigger, rowDir, (pressed || open) && styles.triggerPressed, error && styles.triggerError]}
        accessibilityRole="button"
      >
        {value.length ? (
          <View style={[styles.tags, rowDir]}>
            {tags.map(id => (
              <View key={id} style={styles.tag}>
                <Text style={styles.tagText} numberOfLines={1}>{names.get(id) ?? `#${id}`}</Text>
              </View>
            ))}
            {more > 0 ? (
              <View style={styles.tag}>
                <Text style={styles.tagText}>+{more}</Text>
              </View>
            ) : null}
          </View>
        ) : (
          <Text style={[styles.placeholder, dirStyle]} numberOfLines={1}>
            {ar ? 'اختار الأقسام اللي بتبيع فيها' : 'Pick the categories you sell'}
          </Text>
        )}
        <Text style={styles.caret}>▼</Text>
      </Pressable>
      {hint ? <Text style={[styles.hint, dirStyle]}>{hint}</Text> : null}

      <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
        <Pressable style={styles.backdrop} onPress={close} />
        <View style={[styles.sheet, sheetDir, { paddingBottom: insets.bottom + spacing.md, marginTop: insets.top + 60 }]}>
          <View style={[styles.sheetHeader, rowDir]}>
            <Text style={[styles.sheetTitle, dirStyle]} numberOfLines={1}>
              {ar ? 'بتبيع إيه؟' : 'What do you sell?'}
            </Text>
            <Pressable onPress={close} hitSlop={10} style={styles.closeBtn} accessibilityRole="button">
              <Text style={styles.closeGlyph}>✕</Text>
            </Pressable>
          </View>
          <View style={styles.searchWrap}>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={ar ? 'ابحث...' : 'Search...'}
              placeholderTextColor={colors.subtle}
              style={[styles.searchInput, { textAlign: dirStyle.textAlign }]}
              autoCorrect={false}
              autoCapitalize="none"
            />
          </View>

          <FlatList
            data={filtered}
            keyExtractor={r => String(r.id)}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={<Text style={styles.empty}>{ar ? 'لا توجد نتائج' : 'No results'}</Text>}
            renderItem={({ item }) => {
              const on = selected.has(item.id)
              return (
                <Pressable
                  onPress={() => toggle(item.id)}
                  style={({ pressed }) => [
                    styles.option,
                    rowDir,
                    item.child && (ar ? { paddingRight: spacing.xl } : { paddingLeft: spacing.xl }),
                    on && styles.optionActive,
                    pressed && !on && styles.optionPressed,
                  ]}
                >
                  <View style={[styles.box, on && styles.boxOn]}>
                    {on ? <Text style={styles.tick}>✓</Text> : null}
                  </View>
                  <Text
                    style={[styles.optionLabel, dirStyle, !item.child && styles.optionParent, on && styles.optionLabelActive]}
                    numberOfLines={1}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              )
            }}
          />

          <View style={[styles.footer, rowDir]}>
            <Pressable onPress={() => onChange([])} style={styles.clearBtn} disabled={!value.length}>
              <Text style={[styles.clearText, !value.length && { opacity: 0.4 }]}>{ar ? 'مسح الكل' : 'Clear all'}</Text>
            </Pressable>
            <Pressable onPress={close} style={styles.doneBtn} accessibilityRole="button">
              <Text style={styles.doneText}>
                {ar ? 'تم ✓' : 'Done ✓'}{value.length ? ` (${value.length})` : ''}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  )
}

const makeStyles = (colors: ThemeColors, dark: boolean) => StyleSheet.create({
  wrapper: { width: '100%', marginBottom: spacing.md },
  label: { width: '100%', marginBottom: spacing.xs, fontFamily: fonts.semiBold, fontSize: 14, color: colors.text },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.inputBg,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
  },
  triggerPressed: { borderColor: colors.y },
  triggerError: { borderColor: colors.error },
  tags: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: {
    maxWidth: 140,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: colors.yellowBg,
  },
  tagText: { fontFamily: fonts.semiBold, fontSize: 12, color: dark ? colors.y : colors.yd },
  placeholder: { flex: 1, fontFamily: fonts.regular, fontSize: 15, color: colors.subtle },
  caret: { marginStart: spacing.sm, fontSize: 10, color: colors.subtle },
  hint: { width: '100%', marginTop: 4, fontFamily: fonts.regular, fontSize: 12, color: colors.subtle },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: colors.backdrop },
  sheet: {
    flex: 1,
    backgroundColor: colors.card,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    overflow: 'hidden',
    ...(dark ? null : shadow.sl),
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  sheetTitle: { flex: 1, fontFamily: fonts.bold, fontSize: 16, color: colors.heading },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.inputBg,
    marginStart: spacing.sm,
  },
  closeGlyph: { fontSize: 16, color: colors.text },
  searchWrap: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  searchInput: {
    height: 44,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.inputBg,
    paddingHorizontal: spacing.md,
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.text,
  },
  empty: { padding: spacing.md, textAlign: 'center', fontFamily: fonts.regular, fontSize: 13, color: colors.subtle },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 12,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.card,
  },
  optionActive: { backgroundColor: colors.yellowBg },
  optionPressed: { backgroundColor: colors.pressed },
  box: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: { backgroundColor: colors.y, borderColor: colors.y },
  tick: { fontSize: 12, fontFamily: fonts.bold, color: '#1A2540' },
  optionLabel: { flex: 1, fontFamily: fonts.regular, fontSize: 14, color: colors.text },
  optionParent: { fontFamily: fonts.semiBold },
  optionLabelActive: { fontFamily: fonts.bold, color: dark ? colors.y : colors.yd },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  clearBtn: { paddingVertical: 12, paddingHorizontal: spacing.md },
  clearText: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.subtle },
  doneBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: radius.md,
    backgroundColor: colors.y,
  },
  doneText: { fontFamily: fonts.bold, fontSize: 15, color: '#1A2540' },
})
