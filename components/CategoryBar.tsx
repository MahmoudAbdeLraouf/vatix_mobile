import React from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { darkColors, fonts, lightColors, radius, spacing, type ThemeColors } from '@/constants/theme'
import { useTheme } from '@/contexts/theme'
import type { Category } from '@/lib/api'
import { localeName } from '@/lib/api'
import { useLocale } from '@/contexts/locale'
import { childrenOf, rootIdOf, topLevel } from '@/lib/category-tree'

// Mirrors vatix_website/components/category-bar.tsx + .catbar / .catbar-in / .ci CSS.
// Website uses <Link href="/products?categoryId=X">; mobile uses an onSelect callback.
// Mobile drops the emoji icons in favour of plain pill chips.
// Subcategories: the top row shows top-level categories only. When the active category
// (or the parent of an active subcategory) has children, a second row shows
// "all of <parent>" + its children. Without `parentId` data everything is top-level.

interface Props {
  categories: Category[]
  activeCategoryId?: number | null
  onSelect: (id: number | null) => void
  allLabel: string
}

export function CategoryBar({ categories, activeCategoryId, onSelect, allLabel }: Props) {
  const { locale } = useLocale()
  const styles = useStyles()
  const isAllActive = activeCategoryId == null
  const tops = topLevel(categories)
  const rootId = rootIdOf(categories, activeCategoryId)
  const subs = rootId != null ? childrenOf(categories, rootId) : []

  return (
    <View style={styles.bar}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.inner, subs.length > 0 && styles.innerTight]}
      >
        <Chip label={allLabel} active={isAllActive} onPress={() => onSelect(null)} />
        {tops.map(cat => (
          <Chip
            key={cat.id}
            label={localeName(cat.translations, locale)}
            active={rootId === cat.id}
            onPress={() => onSelect(cat.id)}
          />
        ))}
      </ScrollView>
      {subs.length > 0 && rootId != null && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.inner}
        >
          <Chip
            label={locale === 'ar' ? 'الكل' : 'All'}
            active={activeCategoryId === rootId}
            onPress={() => onSelect(rootId)}
            small
          />
          {subs.map(cat => (
            <Chip
              key={cat.id}
              label={localeName(cat.translations, locale)}
              active={activeCategoryId === cat.id}
              onPress={() => onSelect(cat.id)}
              small
            />
          ))}
        </ScrollView>
      )}
    </View>
  )
}

interface ChipProps {
  label: string
  active: boolean
  onPress: () => void
  small?: boolean
}

function Chip({ label, active, onPress, small }: ChipProps) {
  const styles = useStyles()
  return (
    <Pressable
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [
        styles.chip,
        small && styles.chipSmall,
        active && styles.chipActive,
        pressed && !active && styles.chipPressed,
      ]}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
    >
      <Text style={[styles.chipLabel, small && styles.chipLabelSmall, active && styles.chipLabelActive]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  )
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  // Matches the tab header background (colors.hero) so it reads as part of the header.
  bar: {
    backgroundColor: colors.hero,
  },
  inner: {
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  innerTight: {
    paddingBottom: spacing.xs,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 7,
    paddingHorizontal: 18,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  // .ci.on { background: var(--y); color: var(--dk) }
  chipSmall: {
    paddingVertical: 5,
    paddingHorizontal: 14,
  },
  chipActive: {
    backgroundColor: colors.y,
  },
  chipPressed: {
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  chipLabel: {
    fontFamily: fonts.bold,
    fontSize: 13,
    color: colors.white,
  },
  chipLabelSmall: {
    fontSize: 12,
  },
  chipLabelActive: {
    color: colors.dk,
  },
})

const themedStyles = { light: makeStyles(lightColors), dark: makeStyles(darkColors) }
function useStyles() { return themedStyles[useTheme().mode] }
