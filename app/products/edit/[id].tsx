import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { DashboardLayout } from '@/components/DashboardLayout'
import { MultiImageUpload, ImageItem } from '@/components/MultiImageUpload'
import { EMPTY_PICK, isPickComplete, pickToBody, ProductModelPicker, type ModelPick } from '@/components/ProductModelPicker'
import { SearchableSelect } from '@/components/ui/SearchableSelect'
import { Button } from '@/components/ui/Button'
import { useLocale } from '@/contexts/locale'
import {
  Brand,
  Category,
  CreateProductInput,
  LocationNode,
  getBrands,
  getCategories,
  getLocations,
  getProduct,
  isExpiredResource,
  localeName,
} from '@/lib/api'
import { authErrorMessage, authPatch } from '@/lib/auth'
import { containsPhone, phoneInAdMessage } from '@/lib/phone-text'
import { useChatOnlyContact } from '@/hooks/useSiteSettings'
import { fonts, radius, spacing, type ThemeColors } from '@/constants/theme'
import { useTheme } from '@/contexts/theme'

export default function EditProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const productId = Number(id)
  const { t, locale } = useLocale()
  const { colors } = useTheme()
  const styles = useMemo(() => makeStyles(colors), [colors])
  const ar = locale === 'ar'
  const dirStyle = {
    textAlign: ar ? ('right' as const) : ('left' as const),
    writingDirection: ar ? ('rtl' as const) : ('ltr' as const),
  }
  // Same as add.tsx: pin rows to LTR + row-reverse in Arabic so the text sits on the right
  // regardless of whether the RTL direction reaches inside the ScrollView.
  const rowDir = ar
    ? { direction: 'ltr' as const, flexDirection: 'row-reverse' as const }
    : null

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [price, setPrice] = useState('')
  const [condition, setCondition] = useState<string>('new')
  const [categoryId, setCategoryId] = useState<number | null>(null)
  const [pick, setPick] = useState<ModelPick>(EMPTY_PICK)
  const updatePick = useCallback((patch: Partial<ModelPick>) => setPick(p => ({ ...p, ...patch })), [])
  const [locationId, setLocationId] = useState<number | null>(null)
  const [images, setImages] = useState<ImageItem[]>([])
  const [showPhone, setShowPhone] = useState(true)
  // Chat is the only contact channel: hide the phone toggle and block phones typed into the ad text.
  const chatOnly = useChatOnlyContact()
  const textHasPhone = chatOnly && (containsPhone(title) || containsPhone(description))

  const [categories, setCategories] = useState<Category[]>([])
  const [brands, setBrands] = useState<Brand[]>([])
  const [locations, setLocations] = useState<LocationNode[]>([])

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!productId || Number.isNaN(productId)) {
      setLoading(false)
      return
    }
    let cancelled = false
    Promise.all([getCategories(), getBrands(), getLocations(), getProduct(productId)])
      .then(([cats, brs, locs, product]) => {
        if (cancelled) return
        setCategories(cats.filter(c => c.isActive))
        setBrands(brs.filter(b => b.isActive))
        setLocations(locs.filter(l => l.isActive))
        if (isExpiredResource(product)) {
          setError(t.subscriptionExpiredCannotEdit)
          return
        }
        setTitle(product.title)
        setDescription(product.description ?? '')
        setPrice(String(product.price))
        setCondition(product.condition || 'new')
        setCategoryId(product.category?.id ?? null)
        setPick({
          ...EMPTY_PICK,
          brandId: product.brand?.id ? String(product.brand.id) : '',
          modelId: product.productModel?.id ? String(product.productModel.id) : '',
          modelName: product.productModel?.name ?? '',
          variant: product.variant ?? '',
        })
        setLocationId(product.location?.id ?? null)
        setShowPhone(product.showPhone)
        setImages(
          [...product.images]
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map((pi) => ({ url: pi.url })),
        )
      })
      .catch(() => {
        if (!cancelled) setError(t.failedToLoadProduct)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [productId, t])

  const categoryOptions = categories.map(c => ({
    value: String(c.id),
    label: localeName(c.translations, locale),
  }))
  const locationOptions = locations.map(l => ({
    value: String(l.id),
    label: localeName(l.translations, locale),
  }))

  const uploading = images.some((i) => i.uploading)

  const handleSubmit = useCallback(async () => {
    setError('')
    if (!title.trim()) {
      setError(t.requiredField)
      return
    }
    if (textHasPhone) {
      setError(phoneInAdMessage(ar))
      return
    }
    const numPrice = parseFloat(price)
    if (!price || isNaN(numPrice) || numPrice <= 0) {
      setError(t.requiredField)
      return
    }
    if (!categoryId) {
      setError(t.requiredField)
      return
    }
    if (!isPickComplete(pick)) {
      setError(ar ? 'اختر العلامة التجارية والموديل' : 'Choose the brand and model')
      return
    }
    if (uploading) {
      setError(t.waitForUploadsToFinish)
      return
    }

    setSubmitting(true)
    try {
      const { modelWarning: _modelWarning, brandId, ...modelFields } = await pickToBody(pick, categoryId)
      const payload: CreateProductInput = {
        title: title.trim(),
        description: description.trim() || undefined,
        condition: condition as CreateProductInput['condition'],
        price: numPrice,
        categoryId,
        brandId: brandId ?? undefined,
        ...modelFields,
        locationId: locationId ?? undefined,
        showPhone,
        images: images
          .filter((img) => img.url && !img.uploading)
          .map((img, i) => ({ url: img.url, sortOrder: i })),
      }

      await authPatch(`/products/${productId}`, payload)
      router.back()
    } catch (e: unknown) {
      setError(authErrorMessage(e, t))
    } finally {
      setSubmitting(false)
    }
  }, [ar, categoryId, condition, description, images, locationId, pick, price, productId, showPhone, t, textHasPhone, title, uploading])

  const conditions: { key: string; label: string }[] = [
    { key: 'new', label: t.conditionNew },
    { key: 'used_excellent', label: t.conditionUsedExcellent },
    { key: 'used_good', label: t.conditionUsedGood },
    { key: 'used_acceptable', label: t.conditionUsedAcceptable },
  ]

  const screenTitle = ar ? 'تعديل المنتج' : 'Edit Product'

  if (loading) {
    return (
      <DashboardLayout title={screenTitle}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.y} size="large" />
        </View>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout title={screenTitle} scroll={false} contentPadding={false}>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
          <View style={styles.section}>
            <Text style={[styles.label, dirStyle]}>
              {t.addPhotos}
            </Text>
            <MultiImageUpload images={images} onChange={setImages} />
          </View>

          <View style={styles.section}>
            <Text style={[styles.label, dirStyle]}>
              {t.productTitle}
            </Text>
            <TextInput
              style={[styles.input, { textAlign: ar ? 'right' : 'left' }]}
              value={title}
              onChangeText={setTitle}
              placeholder={t.productTitle}
              placeholderTextColor={colors.subtle}
            />
          </View>

          <View style={styles.section}>
            <Text style={[styles.label, dirStyle]}>
              {t.price} ({t.egp})
            </Text>
            <TextInput
              style={[styles.input, { textAlign: ar ? 'right' : 'left' }]}
              value={price}
              onChangeText={setPrice}
              placeholder="0"
              placeholderTextColor={colors.subtle}
              keyboardType="numeric"
            />
          </View>

          <View style={styles.section}>
            <Text style={[styles.label, dirStyle]}>
              {t.condition}
            </Text>
            <View style={styles.conditionList}>
              {conditions.map((c, i) => (
                <Pressable
                  key={c.key}
                  style={[
                    styles.conditionRow,
                    rowDir,
                    condition === c.key && styles.conditionRowActive,
                    i < conditions.length - 1 && styles.conditionRowBorder,
                  ]}
                  onPress={() => setCondition(c.key)}
                >
                  <Text
                    style={[
                      styles.conditionRowText,
                      condition === c.key && styles.conditionRowTextActive,
                      dirStyle,
                    ]}
                  >
                    {c.label}
                  </Text>
                  {condition === c.key ? (
                    <Ionicons name="checkmark" size={18} color={colors.y} />
                  ) : null}
                </Pressable>
              ))}
            </View>
          </View>

          <SearchableSelect
            label={t.category}
            placeholder={t.selectCategory}
            options={categoryOptions}
            value={categoryId != null ? String(categoryId) : ''}
            onChange={(v) => setCategoryId(v ? Number(v) : null)}
            style={styles.section}
          />

          <ProductModelPicker categoryId={categoryId} brands={brands} value={pick} onChange={updatePick} />

          <SearchableSelect
            label={t.location}
            placeholder={t.selectLocation}
            options={locationOptions}
            value={locationId != null ? String(locationId) : ''}
            onChange={(v) => setLocationId(v ? Number(v) : null)}
            style={styles.section}
          />

          <View style={styles.section}>
            <Text style={[styles.label, dirStyle]}>
              {t.description}
            </Text>
            <TextInput
              style={[styles.input, styles.textarea, { textAlign: ar ? 'right' : 'left' }]}
              value={description}
              onChangeText={setDescription}
              placeholder={t.description}
              placeholderTextColor={colors.subtle}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </View>

          {textHasPhone && !error ? (
            <Text style={[styles.error, dirStyle]}>{phoneInAdMessage(ar)}</Text>
          ) : null}

          {!chatOnly && <View style={[styles.switchRow, rowDir]}>
            <Text style={[styles.switchLabel, dirStyle]}>
              {t.showPhone}
            </Text>
            <Switch
              value={showPhone}
              onValueChange={setShowPhone}
              trackColor={{ false: colors.dot, true: colors.y }}
              thumbColor={colors.white}
            />
          </View>}

          {error ? (
            <Text style={[styles.error, dirStyle]}>{error}</Text>
          ) : null}

          <Button
            label={ar ? 'حفظ التغييرات' : 'Save Changes'}
            onPress={handleSubmit}
            loading={submitting}
            disabled={submitting || uploading}
            style={styles.submitBtn}
          />
      </ScrollView>
    </DashboardLayout>
  )
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  flex: { flex: 1 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  section: { marginBottom: spacing.lg },
  label: {
    fontFamily: fonts.semiBold,
    fontSize: 13,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.text,
    backgroundColor: colors.inputBg,
  },
  textarea: {
    height: 100,
    paddingTop: spacing.sm,
  },
  conditionList: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: colors.card,
  },
  conditionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.card,
  },
  conditionRowActive: { backgroundColor: colors.yellowBg },
  conditionRowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  conditionRowText: {
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.text,
    flex: 1,
  },
  conditionRowTextActive: { fontFamily: fonts.semiBold, color: colors.heading },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.card,
    gap: spacing.md,
  },
  switchLabel: {
    fontFamily: fonts.semiBold,
    fontSize: 14,
    color: colors.text,
    flex: 1,
  },
  error: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.red,
    marginBottom: spacing.md,
  },
  submitBtn: { marginTop: spacing.sm },
})
