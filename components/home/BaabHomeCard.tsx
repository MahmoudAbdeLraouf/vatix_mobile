import React, { useEffect, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Image } from 'expo-image'
import * as WebBrowser from 'expo-web-browser'
import { Ionicons } from '@expo/vector-icons'
import { useLocale } from '@/contexts/locale'
import { useTheme } from '@/contexts/theme'
import { apiFetch } from '@/lib/api'
import { colors, fonts, radius, spacing } from '@/constants/theme'

const SITE_URL = process.env.EXPO_PUBLIC_SITE_URL ?? 'https://vatix.store'

// Baab (real estate) brand teal — matches the website's Baab pages.
const TEAL = '#0B7A6F'
const TEAL_DARK_MODE = '#0A5F57'

// Share one config request across home remounts. A rejection drops the cache so the next mount retries.
const CONFIG_TTL_MS = 60_000
let configCache: { promise: Promise<{ enabled: boolean }>; at: number } | null = null

function getCachedBaabConfig(): Promise<{ enabled: boolean }> {
  if (configCache && Date.now() - configCache.at < CONFIG_TTL_MS) return configCache.promise
  const entry = { promise: apiFetch<{ enabled: boolean }>('/baab/config'), at: Date.now() }
  configCache = entry
  entry.promise.catch(() => {
    if (configCache === entry) configCache = null
  })
  return entry.promise
}

/** Hidden until /baab/config says Baab is on; a failed request keeps it hidden. */
function useBaabEnabled(): boolean {
  const [enabled, setEnabled] = useState(false)
  useEffect(() => {
    let cancelled = false
    getCachedBaabConfig()
      .then(c => {
        if (!cancelled) setEnabled(c.enabled === true)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])
  return enabled
}

/** Home card that opens the website's Baab page — there are no Baab screens in the app. */
export function BaabHomeCard() {
  const enabled = useBaabEnabled()
  const { locale, isRtl } = useLocale()
  const { mode } = useTheme()
  if (!enabled) return null

  const ar = locale === 'ar'
  const dark = mode === 'dark'

  return (
    <Pressable
      onPress={() => {
        WebBrowser.openBrowserAsync(`${SITE_URL}/baab`).catch(() => {})
      }}
      accessibilityRole="link"
      accessibilityLabel={ar ? 'افتح باب على موقع Vatix' : 'Open Baab on the Vatix website'}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: dark ? TEAL_DARK_MODE : TEAL },
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.art}>
        <View style={[styles.door, dark && styles.doorDark]}>
          <Image
            source={require('@/assets/home/baab-door.jpg')}
            style={[styles.photo, dark && styles.photoDark]}
            contentFit="cover"
          />
        </View>
        <View style={styles.knob} />
        <View style={styles.bubble}>
          <Text style={styles.bubbleText} numberOfLines={2}>
            {ar ? '«لسه متاحة؟ عايز أعاين السبت»' : '"Still available? Can I view it Saturday?"'}
          </Text>
          <Text style={styles.bubbleMeta}>{ar ? 'رسالة جديدة' : 'New message'}</Text>
        </View>
      </View>

      <View style={styles.body}>
        <View style={styles.eyebrow}>
          <View style={styles.eyebrowDoor} />
          <Text style={styles.eyebrowText}>{ar ? 'جديد على Vatix · باب' : 'New on Vatix · Baab'}</Text>
        </View>

        {ar ? (
          <Text style={styles.title}>
            عندك شقة <Text style={styles.em}>للإيجار</Text>
            {'\n'}أو <Text style={styles.em}>للبيع</Text>؟
          </Text>
        ) : (
          <Text style={styles.title}>
            Got a flat <Text style={styles.em}>for rent</Text>
            {'\n'}or <Text style={styles.em}>for sale</Text>?
          </Text>
        )}

        <Text style={styles.sub}>
          {ar ? 'اعرضها ببلاش · رقمك مخفي · شات جوه Vatix' : 'List it free · Number hidden · Chat in Vatix'}
        </Text>

        <View style={styles.cta}>
          <Text style={styles.ctaText}>{ar ? 'افتح باب' : 'Open Baab'}</Text>
          <Ionicons name={isRtl ? 'chevron-back' : 'chevron-forward'} size={18} color={colors.dk} />
        </View>
        <Text style={styles.web}>{ar ? 'بيفتح على vatix.store' : 'Opens on vatix.store'}</Text>
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  card: {
    marginTop: 28,
    marginHorizontal: spacing.lg,
    borderRadius: radius.xl,
    overflow: 'hidden',
  },
  pressed: { opacity: 0.92 },
  art: { height: 150, paddingTop: 14, paddingHorizontal: spacing.md },
  door: {
    flex: 1,
    borderTopLeftRadius: 70,
    borderTopRightRadius: 70,
    borderWidth: 4,
    borderBottomWidth: 0,
    borderColor: 'rgba(255,255,255,0.9)',
    overflow: 'hidden',
  },
  doorDark: { borderColor: 'rgba(255,255,255,0.75)' },
  photo: { width: '100%', height: '100%' },
  photoDark: { opacity: 0.88 },
  knob: {
    position: 'absolute',
    top: 88,
    start: 30,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.y,
    borderWidth: 3,
    borderColor: 'rgba(245,184,0,0.35)',
  },
  bubble: {
    position: 'absolute',
    bottom: -14,
    end: 26,
    maxWidth: 210,
    backgroundColor: '#fff',
    borderRadius: 14,
    borderBottomEndRadius: 4,
    paddingVertical: 6,
    paddingHorizontal: 11,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
    elevation: 6,
  },
  bubbleText: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 18, color: '#1a202c', textAlign: 'left' },
  bubbleMeta: { fontFamily: fonts.regular, fontSize: 10.5, lineHeight: 15, color: '#6b7687', textAlign: 'left' },
  body: { paddingTop: spacing.lg, paddingHorizontal: 18, paddingBottom: 18 },
  eyebrow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 999,
    paddingVertical: 2,
    paddingHorizontal: 10,
  },
  eyebrowDoor: {
    width: 9,
    height: 12,
    borderWidth: 2,
    borderBottomWidth: 0,
    borderColor: colors.y,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
  },
  eyebrowText: { fontFamily: fonts.bold, fontSize: 11.5, lineHeight: 20, color: '#fff' },
  title: {
    marginTop: spacing.sm,
    marginBottom: 4,
    fontFamily: fonts.black,
    fontSize: 22,
    lineHeight: 32,
    color: '#fff',
    textAlign: 'left',
  },
  em: { color: colors.y },
  sub: {
    marginBottom: 14,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 22,
    color: 'rgba(255,255,255,0.85)',
    textAlign: 'left',
  },
  cta: {
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.y,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  ctaText: { fontFamily: fonts.black, fontSize: 15, color: colors.dk },
  web: {
    marginTop: spacing.sm,
    fontFamily: fonts.regular,
    fontSize: 11,
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'center',
  },
})
