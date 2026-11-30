import { Pressable, StyleSheet, Text, View } from 'react-native'
import { router } from 'expo-router'
import { modelPriceHref, type ModelPrice } from '@/lib/api'
import { useLocale } from '@/contexts/locale'
import { useTheme } from '@/contexts/theme'
import { fonts, lightColors, darkColors, radius, spacing, type ThemeColors } from '@/constants/theme'
import { NewPriceLine } from './PriceRangeBar'
import { fmtKRange, fmtPrice } from './format'

/**
 * Geeko search answer (M4): the used range as text only — no bar here.
 * `search` is the shopper's query, reused for "listings in range".
 */
export function GeekoPriceCard({ price, search }: { price: ModelPrice; search: string }) {
  const { locale } = useLocale()
  const ar = locale === 'ar'
  const s = useStyles()
  const used = price.used
  if (!used) return null
  // 'auto', not 'right': outside rowAr rows the root is direction:rtl, where RN flips an explicit 'right' to the left edge.
  const dir = { textAlign: 'auto', writingDirection: ar ? 'rtl' : 'ltr' } as const
  const row = ar ? s.rowAr : null

  return (
    <View style={s.wrap}>
      <Text style={[s.lead, dir]}>
        {ar ? `النهارده الـ ${price.name} المستعمل بيتباع بين:` : `Today a used ${price.name} sells for:`}
      </Text>
      <View style={s.box}>
        <Text style={[s.range, dir]}>{fmtKRange(used)} {ar ? 'ج' : 'EGP'}</Text>
        <View style={[s.meta, row]}>
          <Text style={s.avg}>
            {ar ? 'المتوسط ' : 'Avg '}<Text style={s.avgNum}>{fmtPrice(used.avg)}</Text>
          </Text>
          <NewPriceLine newPrice={price.newPrice} ar={ar} />
        </View>
      </View>
      <View style={[s.btns, row]}>
        <Pressable style={({ pressed }) => [s.btn, pressed && s.pressed]} onPress={() => router.push(modelPriceHref(price) as never)}>
          <Text style={s.btnText}>{ar ? 'صفحة السعر ›' : 'Price page ›'}</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [s.btn, pressed && s.pressed]}
          onPress={() => router.push({ pathname: '/(tabs)/products', params: { search: search || price.name } } as never)}
        >
          <Text style={s.btnText}>{ar ? 'إعلانات في الرينج ›' : 'Listings in range ›'}</Text>
        </Pressable>
      </View>
    </View>
  )
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  wrap: { gap: spacing.sm },
  rowAr: { direction: 'ltr', flexDirection: 'row-reverse' },
  lead: { fontFamily: fonts.bold, fontSize: 13.5, lineHeight: 22, color: colors.text },
  box: { backgroundColor: colors.g100, borderRadius: radius.md, padding: spacing.md, gap: 4 },
  range: { fontFamily: fonts.black, fontSize: 20, color: colors.yd },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: spacing.sm },
  avg: { fontFamily: fonts.bold, fontSize: 12, color: colors.muted },
  avgNum: { fontFamily: fonts.black, color: colors.heading },
  btns: { flexDirection: 'row', gap: spacing.sm },
  btn: {
    flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: radius.sm,
    backgroundColor: colors.yl, borderWidth: 1, borderColor: colors.y,
  },
  btnText: { fontFamily: fonts.black, fontSize: 12.5, color: lightColors.dk },
  pressed: { opacity: 0.8 },
})

const themedStyles = { light: makeStyles(lightColors), dark: makeStyles(darkColors) }
function useStyles() {
  return themedStyles[useTheme().mode]
}
