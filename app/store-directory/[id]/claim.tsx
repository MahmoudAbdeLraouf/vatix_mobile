import { useCallback, useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useLocalSearchParams } from 'expo-router'
import { useLocale } from '@/contexts/locale'
import { useTheme } from '@/contexts/theme'
import { useAuth } from '@/contexts/auth'
import { AppTopBar } from '@/components/DashboardLayout'
import { StoreLogo } from '@/components/store-directory/DirectoryCards'
import { ApiError, getSiteSettings } from '@/lib/api'
import { getDirectoryClaim, markNotMine, recommendErrorText, type DirectoryClaim } from '@/lib/recommend'
import { fonts, radius, spacing, type ThemeColors } from '@/constants/theme'

type Phase = 'loading' | 'missing' | 'error' | 'ready'

/** «ده محلك؟» — the owner landing for a directory store. Mirrors the website's /stores/recommended/[id]/claim. */
export default function DirectoryClaimScreen() {
  const { id: idParam } = useLocalSearchParams<{ id: string }>()
  const id = Number(idParam)
  const { locale } = useLocale()
  const ar = locale === 'ar'
  const { colors } = useTheme()
  const { isAuthenticated } = useAuth()
  const styles = useMemo(() => makeStyles(colors), [colors])
  const dirStyle = { textAlign: 'auto' as const, writingDirection: ar ? ('rtl' as const) : ('ltr' as const) }
  const rowDir = ar ? { direction: 'ltr' as const, flexDirection: 'row-reverse' as const } : null

  const [phase, setPhase] = useState<Phase>('loading')
  const [claim, setClaim] = useState<DirectoryClaim | null>(null)
  const [notMine, setNotMine] = useState<'idle' | 'busy' | 'done'>('idle')
  const [notMineError, setNotMineError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!Number.isInteger(id) || id <= 0) { setPhase('missing'); return }
    setPhase('loading')
    try {
      const [s, c] = await Promise.all([getSiteSettings(), getDirectoryClaim(id)])
      if (!s.storeDirectoryEnabled) { setPhase('missing'); return }
      setClaim(c)
      setPhase('ready')
    } catch (err) {
      setPhase(err instanceof ApiError && err.status === 404 ? 'missing' : 'error')
    }
  }, [id])

  useEffect(() => { load() }, [load])

  const onNotMine = async () => {
    if (!isAuthenticated) {
      router.push({ pathname: '/(auth)/login', params: { redirect: `/store-directory/${id}/claim` } } as never)
      return
    }
    setNotMine('busy')
    setNotMineError(null)
    try {
      await markNotMine(id)
      setNotMine('done')
    } catch (err) {
      setNotMine('idle')
      setNotMineError(recommendErrorText(err, ar))
    }
  }

  const goBack = () => (router.canGoBack() ? router.back() : router.replace(`/store-directory/${id}` as never))
  const header = <AppTopBar title={ar ? 'ده محلك؟' : 'Is this your store?'} onBack={goBack} />

  if (phase !== 'ready' || !claim) {
    return (
      <SafeAreaView edges={['top']} style={styles.safe}>
        {header}
        <View style={styles.body}>
          {phase === 'loading' ? (
            <View style={styles.loader}><ActivityIndicator color={colors.y} /></View>
          ) : (
            <View style={styles.message}>
              <Text style={[styles.messageTitle, styles.center]}>
                {phase === 'missing'
                  ? (ar ? 'المحل ده مش موجود' : 'This store isn’t here')
                  : (ar ? 'معرفناش نجيب بيانات المحل دلوقتي' : 'We couldn’t load this store right now')}
              </Text>
              {phase === 'error' ? (
                <Pressable onPress={load} style={({ pressed }) => [styles.retry, pressed && styles.pressed]}>
                  <Text style={styles.retryText}>{ar ? '↻ جرّب تاني' : '↻ Try again'}</Text>
                </Pressable>
              ) : (
                <Pressable onPress={() => router.replace('/store-directory' as never)} hitSlop={6}>
                  <Text style={styles.link}>{ar ? 'كل المحلات المرشّحة' : 'All recommended stores'}</Text>
                </Pressable>
              )}
            </View>
          )}
        </View>
      </SafeAreaView>
    )
  }

  const c = claim
  const former = c.isFormer
  const n = c.interestCount

  const stats: { value: number; label: string }[] = [
    { value: n, label: former ? (ar ? 'عايزينك ترجع' : 'want you back') : (ar ? 'عايزين يشوفوا منتجاتك' : 'want your products') },
    { value: c.recommendCount, label: ar ? 'رشّحوا محلك' : 'recommended you' },
  ]
  if (c.viewCount30d != null) stats.push({ value: c.viewCount30d, label: ar ? 'زيارة آخر 30 يوم' : 'views, last 30 days' })

  const steps = ar
    ? ['اعمل حساب برقم موبايلك', 'ابعت طلب تحويل حسابك لمحل', 'نزّل منتجاتك، وكل اللي طلبوا هيوصلهم إشعار']
    : ['Sign up with your phone number', 'Ask to turn your account into a store', 'Add your products — everyone who asked gets notified']

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      {header}
      <ScrollView style={styles.body} contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <View style={[styles.heroHead, rowDir]}>
            <StoreLogo name={c.name} logo={c.logo} variant={former ? 'former' : 'pending'} size={52} />
            <Text style={[styles.heroName, dirStyle, styles.flex]} numberOfLines={2}>{c.name}</Text>
          </View>
          {former && <Text style={[styles.heroHello, dirStyle]}>{ar ? 'أهلاً تاني 👋' : 'Welcome back 👋'}</Text>}
          <Text style={[styles.heroTitle, dirStyle]}>
            {n > 0
              ? (former
                ? (ar ? `${n} واحد عايزينك ترجع على فاتكس` : `${n} people want you back on Vatix`)
                : (ar ? `${n} واحد عايزين يشوفوا منتجاتك على فاتكس` : `${n} people want to see your products on Vatix`))
              : (former
                ? (ar ? 'الناس بتدوّر على محلك على فاتكس' : 'People are looking for your store on Vatix')
                : (ar ? 'الناس بتدوّر على محلك على فاتكس' : 'People are looking for your store on Vatix'))}
          </Text>
          {former && (
            <Text style={[styles.heroSub, dirStyle]}>
              {ar ? 'حسابك ومنتجاتك القديمة لسه محفوظين — سجّل دخول وكمّل من مكانك' : 'Your account and old listings are still saved — log in and pick up where you left off'}
            </Text>
          )}
        </View>

        <View style={[styles.stats, rowDir]}>
          {stats.map((s) => (
            <View key={s.label} style={styles.stat}>
              <Text style={styles.statValue}>{s.value}</Text>
              <Text style={[styles.statLabel, styles.center]}>{s.label}</Text>
            </View>
          ))}
        </View>

        {c.isOnVatix ? (
          <View style={styles.card}>
            <Text style={[styles.cardTitle, dirStyle]}>
              {ar ? 'المحل ده فتح على فاتكس خلاص 🎉' : 'This store is already on Vatix 🎉'}
            </Text>
            <Pressable onPress={() => router.replace(`/store-directory/${c.id}` as never)} hitSlop={6}>
              <Text style={[styles.link, dirStyle]}>{ar ? 'افتح صفحة المحل' : 'Open the store page'}</Text>
            </Pressable>
          </View>
        ) : former ? (
          <View style={styles.card}>
            <Pressable
              onPress={() => router.push({ pathname: '/(auth)/login', params: { redirect: '/(tabs)/dashboard' } } as never)}
              style={({ pressed }) => [styles.cta, pressed && styles.pressed]}
            >
              <Text style={styles.ctaText}>{ar ? 'سجّل دخول ورجّع محلك ←' : 'Log in and bring your store back →'}</Text>
            </Pressable>
            {!!c.loginPhoneHint && (
              <Text style={[styles.hint, dirStyle]}>
                {ar ? `حسابك على الرقم ${c.loginPhoneHint}` : `Your account is on ${c.loginPhoneHint}`}
              </Text>
            )}
            <Pressable onPress={() => router.push('/(auth)/forgot' as never)} hitSlop={6}>
              <Text style={[styles.link, dirStyle]}>{ar ? 'نسيت كلمة السر؟ رجّعها برقمك' : 'Forgot your password? Reset it with your phone'}</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.card}>
            <Text style={[styles.cardTitle, dirStyle]}>{ar ? 'تفتح محلك في 3 خطوات' : 'Open your store in 3 steps'}</Text>
            {steps.map((s, i) => (
              <View key={i} style={[styles.step, rowDir]}>
                <View style={styles.stepNum}><Text style={styles.stepNumText}>{i + 1}</Text></View>
                <Text style={[styles.stepText, dirStyle, styles.flex]}>{s}</Text>
              </View>
            ))}
            <Pressable
              onPress={() => router.push('/(auth)/register' as never)}
              style={({ pressed }) => [styles.cta, pressed && styles.pressed]}
            >
              <Text style={styles.ctaText}>{ar ? 'افتح محلك مجاناً ←' : 'Open your store for free →'}</Text>
            </Pressable>
          </View>
        )}

        {!c.isOnVatix && (
          notMine === 'done' ? (
            <Text style={[styles.notMineDone, styles.center]}>
              {ar ? 'تمام، شكراً إنك قلتلنا 🙏' : 'Got it, thanks for telling us 🙏'}
            </Text>
          ) : (
            <View style={styles.notMineBox}>
              <Pressable onPress={onNotMine} disabled={notMine === 'busy'} hitSlop={6}>
                {notMine === 'busy'
                  ? <ActivityIndicator size="small" color={colors.muted} />
                  : <Text style={[styles.notMine, styles.center]}>{ar ? 'ده مش محلي' : "This isn't my store"}</Text>}
              </Pressable>
              {!!notMineError && <Text style={[styles.error, styles.center]}>{notMineError}</Text>}
            </View>
          )
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.hero },
  body: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.md, paddingBottom: 48, gap: 12 },
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  message: {
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
    margin: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  messageTitle: { fontFamily: fonts.black, fontSize: 17, color: colors.heading },
  center: { textAlign: 'center' },
  flex: { flex: 1, minWidth: 0 },
  link: { fontFamily: fonts.bold, fontSize: 13, color: colors.heading, textDecorationLine: 'underline' },
  retry: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 12, backgroundColor: colors.dk },
  retryText: { fontFamily: fonts.bold, fontSize: 14, color: colors.white },
  pressed: { opacity: 0.85 },
  hero: { backgroundColor: colors.dk, borderRadius: 18, padding: spacing.md, gap: 10 },
  heroHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroName: { fontFamily: fonts.extraBold, fontSize: 16, color: colors.white },
  heroHello: { fontFamily: fonts.bold, fontSize: 14, color: colors.y },
  heroTitle: { fontFamily: fonts.black, fontSize: 21, color: colors.white, lineHeight: 32 },
  heroSub: { fontFamily: fonts.regular, fontSize: 13, color: '#c9d2e6' },
  stats: { flexDirection: 'row', gap: 8 },
  stat: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: 12,
    paddingHorizontal: 6,
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  statValue: { fontFamily: fonts.black, fontSize: 22, color: colors.heading },
  statLabel: { fontFamily: fonts.regular, fontSize: 11, color: colors.muted },
  card: { backgroundColor: colors.card, borderRadius: 16, padding: spacing.md, borderWidth: 1.5, borderColor: colors.border, gap: 12 },
  cardTitle: { fontFamily: fonts.extraBold, fontSize: 16, color: colors.heading },
  step: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepNum: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.yl, alignItems: 'center', justifyContent: 'center' },
  stepNumText: { fontFamily: fonts.black, fontSize: 13, color: colors.dk },
  stepText: { fontFamily: fonts.bold, fontSize: 14, color: colors.g700 },
  cta: { minHeight: 50, borderRadius: 12, backgroundColor: colors.y, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  ctaText: { fontFamily: fonts.black, fontSize: 15, color: colors.dk, textAlign: 'center' },
  hint: { fontFamily: fonts.bold, fontSize: 13, color: colors.muted },
  notMineBox: { alignItems: 'center', gap: 6, paddingVertical: 4 },
  notMine: { fontFamily: fonts.bold, fontSize: 13, color: colors.muted, textDecorationLine: 'underline' },
  notMineDone: { fontFamily: fonts.bold, fontSize: 13, color: colors.muted },
  error: { fontFamily: fonts.regular, fontSize: 12, color: colors.red },
})
