import { useMemo } from 'react'
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native'
import * as Clipboard from 'expo-clipboard'
import { Ionicons } from '@expo/vector-icons'
import { useLocale } from '@/contexts/locale'
import { useTheme } from '@/contexts/theme'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { SearchableSelect, type SelectOption } from '@/components/ui/SearchableSelect'
import { localeName, type LocationNode } from '@/lib/api'
import { MAX_RECOMMEND_BRANCHES, type RecommendBranchInput } from '@/lib/recommend'
import { fonts, spacing, type ThemeColors } from '@/constants/theme'

/** `districtId` value for «منطقتي مش موجودة» — the branch is saved on the governorate with `otherArea`. */
const OTHER = 'other'

export interface BranchDraft {
  govId: string
  /** District id, `OTHER`, or '' (none picked / governorate has no districts). */
  districtId: string
  otherArea: string
  mapUrl: string
}

export const EMPTY_BRANCH: BranchDraft = { govId: '', districtId: '', otherArea: '', mapUrl: '' }

function districtsOf(locations: LocationNode[], govId: string) {
  return locations.filter((l) => String(l.parentId) === govId && l.type !== 'governorate')
}

/** Split a governorate or district id (directory hand-off) into the two picker steps. */
export function branchFromLocation(locations: LocationNode[], id: number): BranchDraft {
  const loc = locations.find((l) => l.id === id)
  if (!loc) return EMPTY_BRANCH
  if (loc.type === 'governorate') return { ...EMPTY_BRANCH, govId: String(loc.id) }
  // Areas sit under a district — climb until the parent is the governorate.
  let district = loc
  for (
    let p = locations.find((l) => l.id === district.parentId);
    p && p.type !== 'governorate';
    p = locations.find((l) => l.id === p!.parentId)
  )
    district = p
  const gov = locations.find((l) => l.id === district.parentId)
  return gov ? { ...EMPTY_BRANCH, govId: String(gov.id), districtId: String(district.id) } : EMPTY_BRANCH
}

export function branchError(b: BranchDraft, locations: LocationNode[], ar: boolean): string | null {
  if (!b.govId) return ar ? 'اختار محافظة كل فرع' : 'Pick the governorate of each branch'
  if (b.districtId === OTHER) {
    return b.otherArea.trim().length < 2 ? (ar ? 'اكتب اسم المنطقة' : 'Type the area name') : null
  }
  if (!b.districtId && districtsOf(locations, b.govId).length)
    return ar ? 'اختار الحي لكل فرع' : 'Pick the district of each branch'
  return null
}

export function branchInput(b: BranchDraft): RecommendBranchInput {
  const other = b.districtId === OTHER
  return {
    locationId: Number(other || !b.districtId ? b.govId : b.districtId),
    otherArea: other ? b.otherArea.trim() : undefined,
    mapUrl: b.mapUrl.trim() || undefined,
  }
}

interface Props {
  branches: BranchDraft[]
  onChange: (next: BranchDraft[]) => void
  locations: LocationNode[]
}

export function BranchFields({ branches, onChange, locations }: Props) {
  const { locale } = useLocale()
  const ar = locale === 'ar'
  const { colors } = useTheme()
  const styles = useMemo(() => makeStyles(colors), [colors])
  const dirStyle = { textAlign: 'auto' as const, writingDirection: ar ? ('rtl' as const) : ('ltr' as const) }
  const rowDir = ar ? ({ direction: 'ltr' as const, flexDirection: 'row-reverse' as const }) : null

  const name = (l: LocationNode) => localeName(l.translations, locale)
  const governorateOptions = useMemo<SelectOption[]>(
    () =>
      locations
        .filter((l) => l.type === 'governorate')
        .map((g) => ({ value: String(g.id), label: localeName(g.translations, locale) })),
    [locations, locale],
  )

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

      {branches.map((b, i) => {
        const districts = districtsOf(locations, b.govId).sort((x, y) => name(x).localeCompare(name(y), locale))
        const districtOptions: SelectOption[] = [
          ...districts.map((d) => ({ value: String(d.id), label: name(d) })),
          { value: OTHER, label: ar ? 'منطقتي مش موجودة' : 'My area isn’t listed' },
        ]
        return (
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
              options={governorateOptions}
              value={b.govId}
              onChange={(v) => update(i, { govId: v, districtId: '', otherArea: '' })}
              placeholder={ar ? 'المحافظة' : 'Governorate'}
            />

            {!!b.govId && districts.length > 0 && (
              <SearchableSelect
                options={districtOptions}
                value={b.districtId}
                onChange={(v) => update(i, { districtId: v, otherArea: v === OTHER ? b.otherArea : '' })}
                placeholder={ar ? 'الحي / المنطقة' : 'District / area'}
              />
            )}

            {b.districtId === OTHER && (
              <Input
                value={b.otherArea}
                onChangeText={(v) => update(i, { otherArea: v })}
                placeholder={ar ? 'اكتب اسم المنطقة' : 'Type the area name'}
                maxLength={100}
              />
            )}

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
        )
      })}

      {branches.length < MAX_RECOMMEND_BRANCHES && (
        <Button
          label={ar ? '+ فرع تاني' : '+ Another branch'}
          variant="outline"
          size="sm"
          fullWidth={false}
          style={{ alignSelf: ar ? 'flex-end' : 'flex-start' }}
          onPress={() => onChange([...branches, EMPTY_BRANCH])}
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
