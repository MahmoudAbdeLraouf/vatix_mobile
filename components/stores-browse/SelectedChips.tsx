import { useMemo } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useLocale } from '@/contexts/locale'
import { useTheme } from '@/contexts/theme'
import { fonts, type ThemeColors } from '@/constants/theme'

export interface SelectedChip { key: string; label: string; onRemove: () => void }

/** Active filters as removable yellow chips, plus «مسح الكل». Renders nothing when empty. */
export function SelectedChips({ chips, onClearAll }: { chips: SelectedChip[]; onClearAll: () => void }) {
  const { locale } = useLocale()
  const ar = locale === 'ar'
  const { colors } = useTheme()
  const styles = useMemo(() => makeStyles(colors), [colors])
  const rowDir = ar ? { direction: 'ltr' as const, flexDirection: 'row-reverse' as const } : null
  if (!chips.length) return null
  return (
    <View style={[styles.wrap, rowDir]}>
      {chips.map((c) => (
        <Pressable
          key={c.key}
          onPress={c.onRemove}
          hitSlop={4}
          accessibilityLabel={ar ? `شيل ${c.label}` : `Remove ${c.label}`}
          style={({ pressed }) => [styles.chip, rowDir, pressed && styles.pressed]}
        >
          <Text style={styles.chipText} numberOfLines={1}>{c.label}</Text>
          <Text style={styles.x}>✕</Text>
        </Pressable>
      ))}
      <Pressable onPress={onClearAll} hitSlop={6}>
        <Text style={styles.clear}>{ar ? 'مسح الكل' : 'Clear all'}</Text>
      </Pressable>
    </View>
  )
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: 220,
    backgroundColor: colors.yl, borderColor: colors.y, borderWidth: 1, borderRadius: 30,
    paddingHorizontal: 10, paddingVertical: 4,
  },
  chipText: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 12.5, color: colors.dk },
  x: { fontFamily: fonts.bold, fontSize: 11, color: colors.dk },
  clear: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.muted, textDecorationLine: 'underline' },
  pressed: { opacity: 0.8 },
})
