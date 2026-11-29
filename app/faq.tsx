import { useState } from 'react'
import { ScrollView, View, Text, StyleSheet, Pressable } from 'react-native'
import { Stack, router } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useLocale } from '@/contexts/locale'
import { fonts, spacing, radius, shadow, lightColors, darkColors, type ThemeColors } from '@/constants/theme'
import { useTheme } from '@/contexts/theme'
import { Button } from '@/components/ui/Button'
import { useStoreValueParams } from '@/lib/storeValue'
import { PAID_UI_ENABLED } from '@/lib/platform'

interface QA {
  q: string
  a: string
}

const FAQS_AR: QA[] = [
  { q: 'كيف أضيف إعلاناً؟', a: 'اضغط على "إضافة إعلان" من القائمة العلوية، ثم اتبع خطوات النموذج السهل.' },
  { q: 'هل النشر مجاني؟', a: 'نعم، النشر مجاني. الحساب العادي له {cap} إعلانات مجانية مدى الحياة (الإعلان المحذوف أو المباع بيتحسب)، وبعدها تقدر تشتري إعلانات إضافية أو تحوّل حسابك لمتجر بإعلانات غير محدودة. وتقدر تروّج إعلانك للوصول لأكبر عدد.' },
  { q: 'كيف أتواصل مع البائع؟', a: 'من خلال زر الاتصال أو المراسلة في صفحة الإعلان.' },
  { q: 'كيف أحوّل حسابي إلى متجر؟', a: 'من تبويب لوحة التحكم اضغط «افتح متجرك على ڤاتيكس»، أو من خلال صفحة الأسعار. {trial}' },
  { q: 'ما هو ترويج المتجر؟', a: 'كل المتاجر تحصل على نفس الميزات. ترويج المتجر خدمة مدفوعة لفترة محدودة تمنح متجرك شارة «مميز» وترتيباً أعلى في قوائم المتاجر. يظهر السعر والمدة في صفحة الأسعار.' },
  { q: 'كيف أشحن المحفظة؟', a: 'من لوحة التحكم > المحفظة > شحن الرصيد، حوّل المبلغ عن طريق InstaPay أو المحفظة الإلكترونية (فودافون كاش وغيرها) وارفع صورة التحويل، وبيتضاف الرصيد بعد مراجعة الفريق.' },
  { q: 'كيف أبلّغ عن إعلان مخالف؟', a: 'اكتب شكوى لـ Geeko (المساعد في التطبيق)، أو من صفحة «تواصل معنا» اختر موضوع «شكوى إعلان» وابعت رابط الإعلان، وفريقنا هيراجعه.' },
]

const FAQS_EN: QA[] = [
  { q: 'How do I post an ad?', a: 'Tap "Add Ad" from the top menu, then follow the simple form steps.' },
  { q: 'Is posting free?', a: 'Yes, posting is free. A regular account gets {cap} free listings for its lifetime (deleted or sold listings still count). After that you can buy extra listings or convert to a store with unlimited listings. You can also promote your ad to reach more people.' },
  { q: 'How do I contact the seller?', a: 'Use the call or message button on the product page.' },
  { q: 'How do I convert my account to a store?', a: 'In the Dashboard tab tap "Open Your Store on Vatix", or via the Pricing page. {trial}' },
  { q: 'What is store promotion?', a: 'All stores get the same features. Store promotion is a paid, time-limited service that gives your store a "Featured" badge and higher placement in store listings. See the pricing page for the current price and duration.' },
  { q: 'How do I top up my wallet?', a: 'From Dashboard > Wallet > Top Up. Transfer via InstaPay or a mobile wallet (Vodafone Cash, etc.) and upload the transfer screenshot. The balance is added after our team reviews it.' },
  { q: 'How do I report a violating ad?', a: 'Send a complaint to Geeko (the in-app assistant), or on the Contact page pick the "Listing complaint" subject and include the listing link. Our team will review it.' },
]

function FAQItem({ q, a }: QA) {
  const [open, setOpen] = useState(false)
  const { colors, isDark } = useTheme()
  const s = useStyles()
  return (
    <View style={s.faqCard}>
      <Pressable onPress={() => setOpen((o) => !o)} style={s.faqHead}>
        <Text style={s.faqQ}>{q}</Text>
        <Ionicons name={open ? 'remove' : 'add'} size={22} color={isDark ? colors.y : colors.yd} />
      </Pressable>
      {open && (
        <View style={s.faqBody}>
          <Text style={s.faqA}>{a}</Text>
        </View>
      )}
    </View>
  )
}

export default function FAQScreen() {
  const { locale } = useLocale()
  const ar = locale === 'ar'
  const p = useStoreValueParams()
  // Cap and trial come from live settings; wallet top-up is Android-only, so iOS skips that entry.
  const faqs = (ar ? FAQS_AR : FAQS_EN)
    .filter((f) => PAID_UI_ENABLED || !f.a.includes('InstaPay'))
    .map((f) => ({
      ...f,
      a: f.a
        .replace('{cap}', String(p.cap))
        .replace('{trial}', p.trialDays > 0 ? (ar ? `أول ${p.trialDays} يوم مجاناً.` : `Your first ${p.trialDays} days are free.`) : ''),
    }))
  const { colors } = useTheme()
  const s = useStyles()

  return (
    <SafeAreaView style={s.safe} edges={['bottom']}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: ar ? 'الأسئلة الشائعة' : 'FAQ',
          headerStyle: { backgroundColor: colors.card },
          headerTitleStyle: { fontFamily: fonts.black, color: colors.heading },
          headerTintColor: colors.heading,
        }}
      />
      <ScrollView contentContainerStyle={s.scroll}>
        <View style={s.hero}>
          <Text style={s.heroTitle}>{ar ? 'الأسئلة الشائعة ❓' : 'FAQ ❓'}</Text>
          <Text style={s.heroSub}>
            {ar ? 'هل لديك سؤال؟ قد تجد إجابته هنا.' : 'Have a question? You might find the answer here.'}
          </Text>
        </View>

        <View style={s.list}>
          {faqs.map((f, i) => (
            <FAQItem key={i} q={f.q} a={f.a} />
          ))}
        </View>

        <View style={s.ctaCard}>
          <Text style={s.ctaText}>{ar ? 'لم تجد إجابتك؟' : "Didn't find your answer?"}</Text>
          <Button
            label={ar ? 'تواصل مع الدعم' : 'Contact Support'}
            variant="y"
            size="md"
            onPress={() => router.push('/contact' as never)}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const makeStyles = (colors: ThemeColors, dark = false) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { paddingBottom: spacing.xl },
  hero: {
    backgroundColor: colors.hero,
    paddingVertical: 40,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
  },
  heroTitle: {
    fontFamily: fonts.black,
    fontSize: 26,
    color: colors.white,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  heroSub: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: 'rgba(255,255,255,0.65)',
    textAlign: 'center',
  },
  list: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  faqCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...(dark ? null : shadow.ss),
  },
  faqHead: {
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  faqQ: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.heading,
    flex: 1,
  },
  faqBody: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
  },
  faqA: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.muted,
    lineHeight: 24,
  },
  ctaCard: {
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    padding: spacing.lg,
    backgroundColor: colors.yellowBg,
    borderWidth: 1.5,
    borderColor: colors.y,
    borderRadius: radius.lg,
    alignItems: 'center',
    gap: spacing.sm,
  },
  ctaText: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.heading,
    textAlign: 'center',
  },
})

const themedStyles = { light: makeStyles(lightColors), dark: makeStyles(darkColors, true) }
function useStyles() {
  return themedStyles[useTheme().mode]
}
