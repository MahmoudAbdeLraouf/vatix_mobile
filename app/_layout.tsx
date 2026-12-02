import { useEffect, useState } from 'react'
import { AppState, I18nManager } from 'react-native'
import { router, Stack, usePathname } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import * as SplashScreen from 'expo-splash-screen'
import * as Linking from 'expo-linking'
import { useFonts } from 'expo-font'
import {
  Cairo_400Regular,
  Cairo_600SemiBold,
  Cairo_700Bold,
  Cairo_800ExtraBold,
  Cairo_900Black,
} from '@expo-google-fonts/cairo'
import {
  Tajawal_400Regular,
  Tajawal_700Bold,
} from '@expo-google-fonts/tajawal'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import * as Sentry from '@sentry/react-native'
import { AuthProvider } from '@/contexts/auth'
import { LocaleProvider, useLocale } from '@/contexts/locale'
import { LoginGateProvider } from '@/contexts/loginGate'
import { ThemeProvider, useTheme } from '@/contexts/theme'
import { pageKeyForPath, trackHomepageView, trackPageView, trackPulse } from '@/lib/analytics'
import { attachNotificationTapHandler } from '@/lib/notifications'
import { getSiteSettings, type SiteSettings } from '@/lib/api'
import { UpdatePrompt } from '@/components/UpdatePrompt'
import { StoreShareDialogTrigger } from '@/components/StoreShareDialogTrigger'
import { UsePromoCreditsDialogTrigger } from '@/components/UsePromoCreditsDialogTrigger'
import { CategoriesBrandsDialogTrigger } from '@/components/CategoriesBrandsDialogTrigger'
import { StoreVerifyDialogTrigger } from '@/components/StoreVerifyDialogTrigger'
import { PromoGiftOfferDialogTrigger } from '@/components/PromoGiftOfferDialogTrigger'
import { StoreNudgeCard } from '@/components/StoreNudge'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { installGlobalErrorHandler } from '@/lib/globalErrorHandler'
import { beforeSend } from '@/lib/sentryScrub'
import { fonts } from '@/constants/theme'

const SENTRY_DSN = process.env.EXPO_PUBLIC_SENTRY_DSN
if (SENTRY_DSN) {
  Sentry.init({
    dsn: SENTRY_DSN,
    environment: process.env.EXPO_PUBLIC_SENTRY_ENV ?? (__DEV__ ? 'development' : 'production'),
    debug: false,
    sendDefaultPii: false,
    tracesSampleRate: Number(process.env.EXPO_PUBLIC_SENTRY_TRACES_SAMPLE_RATE ?? '0.1'),
    beforeSend,
  })
}

installGlobalErrorHandler()

SplashScreen.preventAutoHideAsync()

// Persist the RTL preference for standalone / dev-client builds. In Expo Go
// this is a no-op for the current session (Expo Go always launches LTR
// regardless), but does no harm — the actual layout mirroring is done in JS
// by RootStack's contentStyle below.
I18nManager.allowRTL(true)

function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Cairo_400Regular,
    Cairo_600SemiBold,
    Cairo_700Bold,
    Cairo_800ExtraBold,
    Cairo_900Black,
    Tajawal_400Regular,
    Tajawal_700Bold,
  })

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync()
    }
  }, [fontsLoaded, fontError])

  useEffect(() => {
    const routePaymentUrl = (url: string) => {
      const parsed = Linking.parse(url)
      const path = parsed.path ?? ''
      if (!path.startsWith('payment/')) return
      const params: Record<string, string> = {}
      for (const [k, v] of Object.entries(parsed.queryParams ?? {})) {
        if (typeof v === 'string' && v.length > 0) params[k] = v
        else if (Array.isArray(v) && v.length > 0 && typeof v[0] === 'string') params[k] = v[0]
      }
      router.replace({ pathname: ('/' + path) as never, params })
    }

    const sub = Linking.addEventListener('url', (event) => routePaymentUrl(event.url))
    Linking.getInitialURL().then((url) => {
      if (url) routePaymentUrl(url)
    })
    return () => sub.remove()
  }, [])

  useEffect(() => {
    trackHomepageView()
  }, [])

  // Per-page daily visitors (product, requests, price guide, pricing).
  const pathname = usePathname()
  useEffect(() => {
    const page = pageKeyForPath(pathname)
    if (page) trackPageView(page)
  }, [pathname])

  // Daily-active pulse: fire on mount and every time the app returns to the
  // foreground. Mirrors the website's visibilitychange handler so a device
  // that stayed open across midnight still gets counted on the new day.
  useEffect(() => {
    trackPulse()
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') trackPulse()
    })
    return () => sub.remove()
  }, [])

  useEffect(() => {
    const detach = attachNotificationTapHandler()
    return () => detach()
  }, [])

  const [siteSettings, setSiteSettings] = useState<SiteSettings | null>(null)
  useEffect(() => {
    getSiteSettings()
      .then(setSiteSettings)
      .catch(() => {})
  }, [])

  if (!fontsLoaded && !fontError) return null

  const tree = (
    <SafeAreaProvider style={{ backgroundColor: '#1A2540' }}>
      <LocaleProvider>
        <ThemeProvider>
          <AuthProvider>
            <LoginGateProvider>
              <ThemedStatusBar />
              <RootStack />
              <UpdatePrompt settings={siteSettings} />
              <StoreShareDialogTrigger />
              <UsePromoCreditsDialogTrigger />
              <CategoriesBrandsDialogTrigger />
              <StoreVerifyDialogTrigger />
              <PromoGiftOfferDialogTrigger />
              <StoreNudgeCard />
            </LoginGateProvider>
          </AuthProvider>
        </ThemeProvider>
      </LocaleProvider>
    </SafeAreaProvider>
  )

  return __DEV__ ? <ErrorBoundary>{tree}</ErrorBoundary> : tree
}

export default Sentry.wrap(RootLayout)

// Nested so useLocale() can see LocaleProvider. `contentStyle.direction` sets
// direction on each screen's native content root — this is the surface Yoga
// actually mirrors from, since react-native-screens creates a fresh native
// container per screen that doesn't inherit direction from React parents.
// `key={locale}` re-mounts the whole nav on language change.
function RootStack() {
  const { locale, isRtl } = useLocale()
  const { isDark, colors } = useTheme()
  const priceGuideHeader = {
    headerShown: true,
    title: isRtl ? 'دليل الأسعار' : 'Price guide',
    headerStyle: { backgroundColor: colors.card },
    headerTitleStyle: { fontFamily: fonts.black, color: colors.heading },
    headerTintColor: colors.heading,
  }
  return (
    <Stack
      key={locale}
      screenOptions={{
        headerShown: false,
        // Chevron only — otherwise iOS labels it with the group name, e.g. "(tabs)".
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { direction: isRtl ? 'rtl' : 'ltr', backgroundColor: isDark ? colors.bg : '#1A2540' },
      }}
    >
      {/* Price guide headers are declared here, not via <Stack.Screen> inside the screens: re-applying
          options on every render (search keystrokes, list loads) swapped the native header mid-tap and
          the back button intermittently ignored presses. */}
      <Stack.Screen name="prices/index" options={priceGuideHeader} />
      <Stack.Screen name="prices/[model]" options={priceGuideHeader} />
    </Stack>
  )
}

function ThemedStatusBar() {
  const { isDark } = useTheme()
  return <StatusBar style={isDark ? 'light' : 'auto'} />
}
