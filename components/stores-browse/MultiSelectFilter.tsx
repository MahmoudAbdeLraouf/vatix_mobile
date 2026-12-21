import { useMemo, useState } from 'react'
import { FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useLocale } from '@/contexts/locale'
import { useTheme } from '@/contexts/theme'
import { fonts, type ThemeColors } from '@/constants/theme'

export interface FilterOption {
  id: number
  label: string
  /** Indented under its parent category. */
  sub?: boolean
  /** Lowercased names in every locale, for the in-sheet search. */
  search: string
  /** Facet count; undefined when the counts didn't load. */
  count?: number
}

interface Props {
  label: string
  icon: string
  placeholder: string
  options: FilterOption[]
  selected: number[]
  onApply: (ids: number[]) => void
  /** Result count with nothing picked — shown on the apply button. */
  total: number
}

/** Trigger button + bottom sheet with search and checkboxes (mirrors the website's multi-select-filter). */
export function MultiSelectFilter({ label, icon, placeholder, options, selected, onApply, total }: Props) {
  const { locale } = useLocale()
  const ar = locale === 'ar'
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  const styles = useMemo(() => makeStyles(colors), [colors])
  const dirStyle = { textAlign: 'auto' as const, writingDirection: ar ? ('rtl' as const) : ('ltr' as const) }
  const rowDir = ar ? { direction: 'ltr' as const, flexDirection: 'row-reverse' as const } : null

  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<number[]>([])
  const [term, setTerm] = useState('')

  const show = () => { setDraft(selected); setTerm(''); setOpen(true) }
  const close = () => setOpen(false)
  const apply = () => { onApply(draft); setOpen(false) }
  const toggle = (id: number) => setDraft((d) => (d.includes(id) ? d.filter((x) => x !== id) : [...d, id]))

  const byId = useMemo(() => new Map(options.map((o) => [o.id, o])), [options])
  const shown = useMemo(() => {
    const q = term.trim().toLowerCase()
    return q ? options.filter((o) => o.search.includes(q)) : options
  }, [options, term])

  const hasCounts = options.some((o) => o.count !== undefined)
  const estimate = draft.length
    ? (hasCounts ? draft.reduce((s, id) => s + (byId.get(id)?.count ?? 0), 0) : null)
    : total
  const active = selected.length > 0

  return (
    <>
      <Pressable
        onPress={show}
        style={({ pressed }) => [styles.trigger, rowDir, active && styles.triggerActive, pressed && styles.pressed]}
      >
        <Text style={styles.triggerText} numberOfLines={1}>{`${icon} ${label}`}</Text>
        {active && (
          <View style={styles.badge}><Text style={styles.badgeText}>{selected.length}</Text></View>
        )}
        <Text style={styles.caret}>▾</Text>
      </Pressable>

      <Modal visible={open} transparent animationType="slide" onRequestClose={close}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel={ar ? 'قفل' : 'Close'} />
          <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 12) }]}>
            <View style={[styles.sheetHead, rowDir]}>
              <Text style={[styles.sheetTitle, dirStyle]}>{`${icon} ${label}`}</Text>
              <Pressable onPress={close} hitSlop={10}>
                <Text style={styles.close}>✕</Text>
              </Pressable>
            </View>
            <View style={[styles.search, rowDir]}>
              <Ionicons name="search" size={16} color={colors.muted} />
              <TextInput
                value={term}
                onChangeText={setTerm}
                placeholder={placeholder}
                placeholderTextColor={colors.subtle}
                style={[styles.searchInput, dirStyle]}
              />
            </View>
            {draft.length > 0 && (
              <View style={styles.picked}>
                <Text style={[styles.pickedLabel, dirStyle]}>{ar ? 'مختار' : 'Selected'}</Text>
                <View style={[styles.pickedRow, rowDir]}>
                  {draft.map((id) => (
                    <Pressable key={id} onPress={() => toggle(id)} style={[styles.pickedChip, rowDir]}>
                      <Text style={styles.pickedText} numberOfLines={1}>{byId.get(id)?.label ?? id}</Text>
                      <Text style={styles.pickedX}>✕</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            )}
            <FlatList
              data={shown}
              keyExtractor={(o) => String(o.id)}
              keyboardShouldPersistTaps="handled"
              style={styles.list}
              ListEmptyComponent={<Text style={[styles.empty, dirStyle]}>{ar ? 'مفيش نتايج' : 'No results'}</Text>}
              renderItem={({ item }) => {
                const on = draft.includes(item.id)
                return (
                  <Pressable
                    onPress={() => toggle(item.id)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on }}
                    style={({ pressed }) => [styles.row, rowDir, item.sub && (ar ? { paddingRight: 38 } : { paddingLeft: 38 }), pressed && styles.pressed]}
                  >
                    <View style={[styles.box, on && styles.boxOn]}>
                      {on && <Ionicons name="checkmark" size={14} color={colors.dk} />}
                    </View>
                    <Text style={[styles.rowText, dirStyle, on && styles.rowTextOn]} numberOfLines={1}>{item.label}</Text>
                    {item.count !== undefined && <Text style={styles.count}>{item.count}</Text>}
                  </Pressable>
                )
              }}
            />
            <View style={[styles.footer, rowDir]}>
              <Pressable
                onPress={() => setDraft([])}
                disabled={!draft.length}
                style={({ pressed }) => [styles.clearBtn, !draft.length && { opacity: 0.5 }, pressed && styles.pressed]}
              >
                <Text style={styles.clearText}>{ar ? 'مسح' : 'Clear'}</Text>
              </Pressable>
              <Pressable onPress={apply} style={({ pressed }) => [styles.applyBtn, pressed && styles.pressed]}>
                <Text style={styles.applyText}>
                  {estimate === null
                    ? (ar ? 'اعرض المحلات' : 'Show stores')
                    : (ar ? `اعرض ${estimate} محل` : `Show ${estimate} ${estimate === 1 ? 'store' : 'stores'}`)}
                </Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  )
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  trigger: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    minHeight: 40, paddingHorizontal: 12, borderRadius: 12,
    borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.card,
  },
  triggerActive: { borderColor: colors.y, backgroundColor: colors.yl },
  triggerText: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 13, color: colors.heading },
  badge: { minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5, backgroundColor: colors.dk, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontFamily: fonts.extraBold, fontSize: 11, color: colors.y },
  caret: { fontFamily: fonts.bold, fontSize: 12, color: colors.muted },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: {
    maxHeight: '85%', backgroundColor: colors.card,
    borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingTop: 14, paddingHorizontal: 16, gap: 10,
  },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sheetTitle: { flex: 1, fontFamily: fonts.extraBold, fontSize: 16, color: colors.heading },
  close: { fontFamily: fonts.bold, fontSize: 16, color: colors.muted },
  search: {
    flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, minHeight: 42,
    borderRadius: 12, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.inputBg,
  },
  searchInput: { flex: 1, fontFamily: fonts.regular, fontSize: 14, color: colors.text, paddingVertical: 8 },
  picked: { gap: 6 },
  pickedLabel: { fontFamily: fonts.bold, fontSize: 12, color: colors.muted },
  pickedRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  pickedChip: {
    flexDirection: 'row', alignItems: 'center', gap: 5, maxWidth: 200,
    backgroundColor: colors.yl, borderColor: colors.y, borderWidth: 1, borderRadius: 30, paddingHorizontal: 9, paddingVertical: 3,
  },
  pickedText: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 12, color: colors.dk },
  pickedX: { fontFamily: fonts.bold, fontSize: 10.5, color: colors.dk },
  list: { flexGrow: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: colors.y, borderColor: colors.y },
  rowText: { flex: 1, fontFamily: fonts.regular, fontSize: 14, color: colors.text },
  rowTextOn: { fontFamily: fonts.bold, color: colors.heading },
  count: { fontFamily: fonts.bold, fontSize: 12, color: colors.muted },
  empty: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted, paddingVertical: 20, textAlign: 'center' },
  footer: { flexDirection: 'row', gap: 10, paddingTop: 6 },
  clearBtn: {
    minHeight: 46, paddingHorizontal: 20, borderRadius: 12, borderWidth: 1.5, borderColor: colors.border,
    alignItems: 'center', justifyContent: 'center',
  },
  clearText: { fontFamily: fonts.bold, fontSize: 14, color: colors.heading },
  applyBtn: { flex: 1, minHeight: 46, borderRadius: 12, backgroundColor: colors.y, alignItems: 'center', justifyContent: 'center' },
  applyText: { fontFamily: fonts.extraBold, fontSize: 14, color: colors.dk },
  pressed: { opacity: 0.85 },
})
