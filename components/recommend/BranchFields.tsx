import { useMemo } from 'react'
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native'
import * as Clipboard from 'expo-clipboard'
import { Ionicons } from '@expo/vector-icons'
import { useLocale } from '@/contexts/locale'
import { useTheme } from '@/contexts/theme'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { SearchableSelect, type SelectOption } from '@/components/ui/SearchableSelect'
import { MAX_RECOMMEND_BRANCHES } from '@/lib/recommend'
import { fonts, spacing, type ThemeColors } from '@/constants/theme'

export interface BranchDraft {
  locationId: string
  mapUrl: string
}

interface Props {
  branches: BranchDraft[]
  onChange: (next: BranchDraft[]) => void
  locationOptions: SelectOption[]
}

export function BranchFields({ branches, onChange, locationOptions }: Props) {
  const { locale } = useLocale()
  const ar = locale === 'ar'
  const { colors } = useTheme()
  const styles = useMemo(() => makeStyles(colors), [colors])
  const dirStyle = { textAlign: 'auto' as const, writingDirection: ar ? ('rtl' as const) : ('ltr' as const) }
  const rowDir = ar ? ({ direction: 'ltr' as const, flexDirection: 'row-reverse' as const }) : null

  const update = (i: number, patch: Partial<BranchDraft>) =>
    onChange(branches.map((b, j) => (j === i ? { ...b, ...patch } : b)))

  const pasteMap = async (i: number) => {
    const text = (await Clipboard.getStringAsync()).trim()
    if (text) update(i, { mapUrl: text.slice(0, 500) })
  }

  return (
    <View>
      <Text style={[styles.label, dirStyle]}>
        {ar ? 'الفروع' : 'Branches'} <Text style={{ color: colors.red }}>*</Text>
      </Text>

      {branches.map((b, i) => (
        <View key={i} style={styles.box}>
          <View style={[styles.boxHead, rowDir]}>
            <Text style={styles.boxTitle}>{ar ? `فرع ${i + 1}` : `Branch ${i + 1}`}</Text>
            {branches.length > 1 && (
              <Pressable onPress={() => onChange(branches.filter((_, j) => j !== i))} hitSlop={8}>
                <Text style={styles.remove}>{ar ? 'شيل' : 'Remove'}</Text>
              </Pressable>
            )}
          </View>

          <SearchableSelect
            options={locationOptions}
            value={b.locationId}
            onChange={(v) => update(i, { locationId: v })}
            placeholder={ar ? 'اختار المنطقة' : 'Choose area'}
          />

          <Input
            value={b.mapUrl}
            onChangeText={(v) => update(i, { mapUrl: v })}
            placeholder={ar ? 'لينك جوجل ماب (اختياري)' : 'Google Maps link (optional)'}
            maxLength={500}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
          />

          <View style={[styles.mapActions, rowDir]}>
            <Pressable style={styles.chip} onPress={() => Linking.openURL('https://maps.google.com')}>
              <Ionicons name="map-outline" size={14} color={colors.heading} />
              <Text style={styles.chipText}>{ar ? 'افتح جوجل ماب' : 'Open Google Maps'}</Text>
            </Pressable>
            <Pressable style={styles.chip} onPress={() => pasteMap(i)}>
              <Ionicons name="clipboard-outline" size={14} color={colors.heading} />
              <Text style={styles.chipText}>{ar ? 'الصق اللينك' : 'Paste link'}</Text>
            </Pressable>
          </View>
        </View>
      ))}

      {branches.length < MAX_RECOMMEND_BRANCHES && (
        <Button
          label={ar ? '+ فرع تاني' : '+ Another branch'}
          variant="outline"
          size="sm"
          fullWidth={false}
          style={{ alignSelf: ar ? 'flex-end' : 'flex-start' }}
          onPress={() => onChange([...branches, { locationId: '', mapUrl: '' }])}
        />
      )}
    </View>
  )
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    label: { fontFamily: fonts.bold, fontSize: 14, color: colors.heading, marginBottom: spacing.sm },
    box: {
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 10,
      padding: 12,
      marginBottom: 10,
      gap: spacing.sm,
    },
    boxHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    boxTitle: { fontFamily: fonts.bold, fontSize: 12, color: colors.muted },
    remove: { fontFamily: fonts.bold, fontSize: 12, color: colors.red },
    mapActions: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingVertical: 5,
      paddingHorizontal: 10,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
    },
    chipText: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.heading },
  })
