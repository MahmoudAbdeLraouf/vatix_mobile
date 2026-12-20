import { useMemo, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useLocale } from '@/contexts/locale'
import { useTheme } from '@/contexts/theme'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import type { SelectOption } from '@/components/ui/SearchableSelect'
import {
  BranchFields,
  branchError,
  branchFromLocation,
  branchInput,
  EMPTY_BRANCH,
  type BranchDraft,
} from '@/components/recommend/BranchFields'
import type { LocationNode } from '@/lib/api'
import {
  detectPlatform,
  isValidEgPhone,
  KNOW_FROM_OPTIONS,
  knowFromLabel,
  normalizeEgPhone,
  recommendErrorText,
  submitRecommendation,
  type PagePlatform,
  type RecommendKnowFrom,
  type RecommendResult,
  type RecommendSource,
} from '@/lib/recommend'
import { colors as raw, fonts, radius, spacing, type ThemeColors } from '@/constants/theme'

const PLATFORM_BADGE: Record<PagePlatform, { glyph: string; color: string }> = {
  facebook: { glyph: 'f', color: '#1877F2' },
  instagram: { glyph: '◎', color: '#E1306C' },
  tiktok: { glyph: '♪', color: '#000000' },
}

export interface RecommendPrefill {
  name?: string
  locationId?: number
  categoryId?: number
  comment?: string
  source?: RecommendSource
}

interface Props {
  categoryOptions: SelectOption[]
  /** Active locations; the form builds the governorate → district pickers from them. */
  locations: LocationNode[]
  onSubmitted: (result: RecommendResult) => void
  /** Initial values when opened from the store directory. */
  prefill?: RecommendPrefill
}

export function RecommendForm({ categoryOptions, locations, onSubmitted, prefill }: Props) {
  const { locale } = useLocale()
  const ar = locale === 'ar'
  const { colors } = useTheme()
  const styles = useMemo(() => makeStyles(colors), [colors])
  const dirStyle = { textAlign: 'auto' as const, writingDirection: ar ? ('rtl' as const) : ('ltr' as const) }
  const wrapDir = ar ? ({ direction: 'ltr' as const, flexDirection: 'row-reverse' as const }) : null

  const [name, setName] = useState(prefill?.name ?? '')
  const [pageUrl, setPageUrl] = useState('')
  const [phone, setPhone] = useState('')
  const [branches, setBranches] = useState<BranchDraft[]>(() =>
    [prefill?.locationId ? branchFromLocation(locations, prefill.locationId) : EMPTY_BRANCH],
  )
  const [categoryIds, setCategoryIds] = useState<number[]>(() => (prefill?.categoryId ? [prefill.categoryId] : []))
  const [knowFrom, setKnowFrom] = useState<RecommendKnowFrom | null>(null)
  const [comment, setComment] = useState(prefill?.comment ?? '')
  // Only the first submit came from the directory; later ones are plain recommendations.
  const [source, setSource] = useState<RecommendSource | undefined>(prefill?.source)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const platform = pageUrl.trim() ? detectPlatform(pageUrl.trim()) : null

  const toggleCategory = (id: number) =>
    setCategoryIds((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]))

  const validate = (): string => {
    const url = pageUrl.trim()
    const tel = phone.trim()
    if (name.trim().length < 2) return ar ? 'اكتب اسم المحل' : 'Enter the store name'
    if (!url && !tel) return ar ? 'حط لينك الصفحة أو رقم التليفون' : 'Add the page link or phone number'
    if (url && !detectPlatform(url))
      return ar
        ? 'لينك الصفحة مش مظبوط — حط لينك فيسبوك أو إنستجرام أو تيك توك'
        : 'Invalid page link — use a Facebook, Instagram or TikTok link'
    if (tel && !isValidEgPhone(tel)) return ar ? 'رقم التليفون مش مظبوط' : 'Invalid phone number'
    for (const b of branches) {
      const err = branchError(b, locations, ar)
      if (err) return err
    }
    if (categoryIds.length === 0) return ar ? 'اختار المحل بيبيع إيه' : 'Choose what the store sells'
    return ''
  }

  const submit = async () => {
    const msg = validate()
    setError(msg)
    if (msg) return
    setBusy(true)
    try {
      const url = pageUrl.trim()
      const tel = phone.trim()
      const result = await submitRecommendation({
        name: name.trim(),
        pageUrl: url || undefined,
        phone: tel ? normalizeEgPhone(tel) : undefined,
        branches: branches.map(branchInput),
        categoryIds,
        knowFrom: knowFrom ?? undefined,
        comment: comment.trim() || undefined,
        source,
      })
      setSource(undefined)
      setName('')
      setPageUrl('')
      setPhone('')
      setBranches([EMPTY_BRANCH])
      setCategoryIds([])
      setKnowFrom(null)
      setComment('')
      onSubmitted(result)
    } catch (err) {
      setError(recommendErrorText(err, ar))
    } finally {
      setBusy(false)
    }
  }

  return (
    <View style={styles.card}>
      <Input
        label={ar ? 'اسم المحل' : 'Store name'}
        required
        value={name}
        onChangeText={setName}
        placeholder={ar ? 'مثلاً: الأمل للموبايلات' : 'e.g. Al Amal Mobiles'}
        maxLength={150}
      />

      <View>
        <Input
          label={ar ? 'لينك صفحة المحل' : 'Store page link'}
          value={pageUrl}
          onChangeText={setPageUrl}
          placeholder="facebook.com/…"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          rightIcon={
            platform ? (
              <View style={[styles.badge, { backgroundColor: PLATFORM_BADGE[platform].color }]}>
                <Text style={styles.badgeText}>{PLATFORM_BADGE[platform].glyph}</Text>
              </View>
            ) : undefined
          }
        />
      </View>

      <View style={{ gap: 4 }}>
        <Input
          label={ar ? 'رقم تليفون المحل' : 'Store phone'}
          value={phone}
          onChangeText={setPhone}
          placeholder="01xxxxxxxxx"
          keyboardType="phone-pad"
          maxLength={14}
        />
        <Text style={[styles.hint, dirStyle]}>
          {ar ? 'حط اللينك أو الرقم (واحد منهم على الأقل)' : 'Add the link or the number (at least one)'}
        </Text>
      </View>

      <BranchFields branches={branches} onChange={setBranches} locations={locations} />

      <View>
        <Text style={[styles.label, dirStyle]}>
          {ar ? 'بيبيع إيه؟' : 'What does it sell?'} <Text style={{ color: colors.red }}>*</Text>
        </Text>
        <Text style={[styles.hint, dirStyle, { marginBottom: spacing.sm }]}>
          {ar ? 'اختار كل اللي بيبيعه' : 'Choose everything it sells'}
        </Text>
        <View style={[styles.chips, wrapDir]}>
          {categoryOptions.map((c) => {
            const id = Number(c.value)
            const on = categoryIds.includes(id)
            return (
              <Pressable key={c.value} onPress={() => toggleCategory(id)} style={[styles.chip, on && styles.chipOn]}>
                <Text style={[styles.chipText, on && styles.chipTextOn]}>{c.label}</Text>
              </Pressable>
            )
          })}
        </View>
      </View>

      <View>
        <Text style={[styles.label, dirStyle]}>{ar ? 'تعرفه منين؟' : 'How do you know it?'}</Text>
        <View style={[styles.chips, wrapDir]}>
          {KNOW_FROM_OPTIONS.map((k) => {
            const on = knowFrom === k
            return (
              <Pressable key={k} onPress={() => setKnowFrom(on ? null : k)} style={[styles.chip, on && styles.chipOn]}>
                <Text style={[styles.chipText, on && styles.chipTextOn]}>{knowFromLabel(k, ar)}</Text>
              </Pressable>
            )
          })}
        </View>
      </View>

      <View style={{ gap: 4 }}>
        <Input
          label={ar ? 'تعليق (اختياري)' : 'Comment (optional)'}
          value={comment}
          onChangeText={setComment}
          placeholder={ar ? 'إيه اللي يميّزه؟' : 'What makes it stand out?'}
          maxLength={500}
          multiline
        />
        <Text style={[styles.hint, dirStyle]}>{`${comment.length}/500`}</Text>
      </View>

      {!!error && (
        <View style={styles.errorBox}>
          <Text style={[styles.errorText, dirStyle]}>{error}</Text>
        </View>
      )}

      <Button
        label={busy ? (ar ? 'جاري الإرسال…' : 'Sending…') : ar ? 'ابعت الترشيح' : 'Send recommendation'}
        loading={busy}
        onPress={submit}
      />
    </View>
  )
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.card,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.md,
      gap: spacing.md,
    },
    label: { fontFamily: fonts.bold, fontSize: 14, color: colors.heading, marginBottom: 4 },
    hint: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    chip: {
      paddingVertical: 6,
      paddingHorizontal: 12,
      borderRadius: 999,
      borderWidth: 1.5,
      borderColor: raw.g300,
      backgroundColor: colors.card,
    },
    chipOn: { borderColor: raw.y, backgroundColor: colors.yellowBg },
    chipText: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.text },
    chipTextOn: { fontFamily: fonts.bold, color: colors.heading },
    badge: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
    badgeText: { color: '#fff', fontFamily: fonts.black, fontSize: 12, lineHeight: 16 },
    errorBox: { backgroundColor: '#FEF2F2', borderRadius: radius.sm, padding: 10 },
    errorText: { fontFamily: fonts.bold, fontSize: 13, color: '#B91C1C' },
  })
