import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { DashboardLayout } from '@/components/DashboardLayout'
import { ErrorState } from '@/components/ui/ErrorState'
import { useLocale } from '@/contexts/locale'
import { useTheme } from '@/contexts/theme'
import { useAuth } from '@/contexts/auth'
import { Button } from '@/components/ui/Button'
import { StoreApplicationStatusCard } from '@/components/StoreApplicationStatusCard'
import { useMyStoreApplication } from '@/hooks/useMyStoreApplication'
import { SUBSCRIPTION_UI_ENABLED } from '@/lib/platform'
import { authFetch } from '@/lib/auth'
import { useChatOnlyContact } from '@/hooks/useSiteSettings'
import { fonts, radius, shadow, spacing, type ThemeColors } from '@/constants/theme'

interface ProductRow {
  id: number
  title: string
  isActive: boolean
  reach: number
  views: number
  phoneClicks: number
  whatsappClicks: number
  chats: number
  contacts: number
  favorites: number
  promotedUntil?: string | null
  createdAt: string
}

interface DayRow {
  date: string
  count: number
}

interface Analytics {
  /** 'promoted' = client view, limited to listings they have promoted */
  scope?: 'store' | 'promoted'
  totalReach: number
  totalViews: number
  totalPhoneClicks: number
  totalWhatsappClicks?: number
  totalChats?: number
  totalContacts: number
  storePhoneClicks?: number
  storeWhatsappClicks?: number
  storeChats?: number
  storeContacts?: number
  totalFavorites: number
  totalProducts: number
  activeProducts: number
  products: ProductRow[]
  viewsByDay: DayRow[]
  reachByDay: DayRow[]
}

function shortDate(iso: string) {
  const d = new Date(iso)
  return `${d.getDate()}/${d.getMonth() + 1}`
}

type IconName = React.ComponentProps<typeof Ionicons>['name']

export default function AnalyticsScreen() {
  const { t, locale } = useLocale()
  const { colors, isDark } = useTheme()
  const styles = useMemo(() => makeStyles(colors, isDark), [colors, isDark])
  const ar = locale === 'ar'
  const { user } = useAuth()
  // Clients don't get store-page contacts — show the locked teaser (§8 analytics row).
  const showStoreLock = user?.type === 'client' && SUBSCRIPTION_UI_ENABLED
  const { app: application, open: applied, loaded: appLoaded } = useMyStoreApplication()
  const sv = t.storeValue
  const pa = t.promotedAnalytics

  // LocaleProvider applies `direction: 'rtl'` at the tree root. Under inherited
  // RTL, `textAlign: 'right'` and `flexDirection: 'row-reverse'` resolve visually
  // BACKWARDS (double-flip). `rowDir` forces LTR + reversed row so the first
  // child anchors to the physical right. `colDir` restores RTL context inside
  // those rows so nested text uses `textAlign: 'auto'` = start alignment.
  const rowDir = ar
    ? { direction: 'ltr' as const, flexDirection: 'row-reverse' as const }
    : null
  const colDir = ar ? { direction: 'rtl' as const } : null
  const dirStyle = {
    writingDirection: ar ? ('rtl' as const) : ('ltr' as const),
    textAlign: 'auto' as const,
  }
  const trailAlign = {
    alignItems: (ar ? 'flex-start' : 'flex-end') as 'flex-start' | 'flex-end',
  }

  const [data, setData] = useState<Analytics | null>(null)
  const promotedOnly = data?.scope === 'promoted'
  // Chat-only contact: call/WhatsApp buttons are gone, so hide their click cards.
  const chatOnly = useChatOnlyContact()
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [range, setRange] = useState<7 | 14 | 30>(30)

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError(false)
    try {
      const d = await authFetch<Analytics>('/user/analytics')
      setData(d ?? null)
    } catch {
      setLoadError(true)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const fmt = (n: number) => n.toLocaleString(ar ? 'ar-EG' : 'en-EG')

  const interactDays = useMemo(
    () => data?.viewsByDay.slice(-range) ?? [],
    [data, range],
  )

  const reachDays = useMemo(
    () => data?.reachByDay?.slice(-range) ?? [],
    [data, range],
  )

  const maxInteract = useMemo(
    () => Math.max(...interactDays.map(d => d.count), 1),
    [interactDays],
  )

  const maxReach = useMemo(
    () => Math.max(...reachDays.map(d => d.count), 1),
    [reachDays],
  )

  const totalInteractRange = useMemo(
    () => interactDays.reduce((s, d) => s + d.count, 0),
    [interactDays],
  )

  const totalReachRange = useMemo(
    () => reachDays.reduce((s, d) => s + d.count, 0),
    [reachDays],
  )

  const productMax = useMemo(
    () => Math.max(...(data?.products ?? []).map(p => p.views), 1),
    [data],
  )

  const SUMMARY: {
    label: string
    value: number
    icon: IconName
    color: string
    bg: string
  }[] = data
    ? [
        {
          label: t.totalReach,
          value: data.totalReach ?? 0,
          icon: 'radio-outline',
          color: colors.heading,
          bg: colors.placeholder,
        },
        {
          label: t.totalViews,
          value: data.totalViews,
          icon: 'eye-outline',
          color: colors.blue,
          bg: colors.blueBg,
        },
        {
          label: t.totalContact,
          value: data.totalContacts,
          icon: 'chatbubbles-outline',
          color: colors.green,
          bg: colors.greenBg,
        },
        {
          label: t.totalFavorites,
          value: data.totalFavorites,
          icon: 'heart-outline',
          color: colors.red,
          bg: colors.redBg,
        },
        {
          label: promotedOnly ? pa.tileLabel : t.totalProducts,
          value: data.totalProducts,
          icon: 'list-outline',
          color: colors.heading,
          bg: colors.placeholder,
        },
        {
          label: t.activeProducts,
          value: data.activeProducts,
          icon: 'checkmark-circle-outline',
          color: colors.green,
          bg: colors.greenBg,
        },
      ]
    : []

  const RANGES: (7 | 14 | 30)[] = [7, 14, 30]
  const rangeLabel: Record<7 | 14 | 30, string> = {
    7: t.last7Days,
    14: t.last14Days,
    30: t.last30Days,
  }

  return (
    <DashboardLayout title={t.analytics}>
      {loading ? (
        <View style={styles.loader}>
          <ActivityIndicator color={colors.heading} />
        </View>
      ) : loadError ? (
        <ErrorState kind="network" onRetry={load} />
      ) : (
        <View style={{ gap: spacing.md }}>
          {/* Clients only see their promoted ads */}
          {promotedOnly && (
            <View style={[styles.card, styles.lockCard]}>
              <View style={[styles.lockHead, rowDir]}>
                <View style={styles.lockIcon}>
                  <Ionicons name="star" size={16} color={colors.yellowText} />
                </View>
                <View style={[{ flex: 1 }, colDir]}>
                  <Text style={[styles.cardTitle, dirStyle]}>{pa.title}</Text>
                  <Text style={[styles.lockBody, dirStyle]}>{pa.body}</Text>
                </View>
              </View>
              <Button
                label={pa.cta}
                variant="y"
                size="sm"
                onPress={() => router.push('/dashboard/promote' as never)}
              />
            </View>
          )}

          {/* Summary grid */}
          <View style={styles.summaryGrid}>
            {SUMMARY.map(s => (
              <View
                key={s.label}
                style={[styles.summaryCard, { backgroundColor: s.bg }]}
              >
                <View
                  style={[
                    styles.summaryIcon,
                    { backgroundColor: colors.card },
                  ]}
                >
                  <Ionicons name={s.icon} size={18} color={s.color} />
                </View>
                <Text style={[styles.summaryValue, { color: s.color }]}>
                  {fmt(s.value)}
                </Text>
                <Text style={[styles.summaryLabel, dirStyle]}>
                  {s.label}
                </Text>
              </View>
            ))}
          </View>

          {/* Contact breakdown */}
          {data && (
            <View style={styles.card}>
              <Text
                style={[styles.cardTitle, dirStyle, { marginBottom: spacing.sm }]}
              >
                {t.totalContact}
              </Text>
              <View style={styles.breakdownRow}>
                {!chatOnly && (
                <>
                <View style={styles.breakdownItem}>
                  <Ionicons name="call-outline" size={16} color={colors.green} />
                  <Text style={[styles.breakdownValue, { color: colors.green }]}>
                    {fmt(data.totalPhoneClicks)}
                  </Text>
                  <Text style={styles.breakdownLabel}>{t.totalPhoneClicks}</Text>
                </View>
                <View style={styles.breakdownItem}>
                  <Ionicons name="logo-whatsapp" size={16} color="#25D366" />
                  <Text style={[styles.breakdownValue, { color: '#25D366' }]}>
                    {fmt(data.totalWhatsappClicks ?? 0)}
                  </Text>
                  <Text style={styles.breakdownLabel}>
                    {t.totalWhatsappClicks}
                  </Text>
                </View>
                </>
                )}
                <View style={styles.breakdownItem}>
                  <Ionicons
                    name="chatbubbles-outline"
                    size={16}
                    color={colors.blue}
                  />
                  <Text style={[styles.breakdownValue, { color: colors.blue }]}>
                    {fmt(data.totalChats ?? 0)}
                  </Text>
                  <Text style={styles.breakdownLabel}>
                    {t.totalChatContacts}
                  </Text>
                </View>
              </View>

              {data.storeContacts !== undefined &&
                data.storeContacts !== null &&
                data.storeContacts > 0 && (
                  <View style={styles.storeCallout}>
                    <Ionicons
                      name="storefront-outline"
                      size={16}
                      color={colors.heading}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.storeCalloutTitle, dirStyle]}>
                        {t.storeContacts} · {fmt(data.storeContacts)}
                      </Text>
                      <Text style={[styles.storeCalloutHint, dirStyle]}>
                        {t.storeContactsHint}
                      </Text>
                    </View>
                  </View>
                )}
            </View>
          )}

          {/* Store-page analytics — locked for clients */}
          {showStoreLock && (
            <View style={[styles.card, styles.lockCard]}>
              <View style={[styles.lockHead, rowDir]}>
                <View style={styles.lockIcon}>
                  <Ionicons name="lock-closed" size={16} color={colors.yellowText} />
                </View>
                <View style={[{ flex: 1 }, colDir]}>
                  <Text style={[styles.cardTitle, dirStyle]}>{sv.analyticsLockTitle}</Text>
                  <Text style={[styles.lockBody, dirStyle]}>{sv.analyticsLockBody}</Text>
                </View>
              </View>
              <View style={[styles.lockStats, rowDir]}>
                {(['call-outline', 'logo-whatsapp', 'chatbubbles-outline'] as const).filter((icon) => !chatOnly || icon === 'chatbubbles-outline').map((icon) => (
                  <View key={icon} style={styles.lockStat}>
                    <Ionicons name={icon} size={16} color={colors.subtle} />
                    <Text style={styles.lockStatValue}>••</Text>
                  </View>
                ))}
              </View>
              {!appLoaded ? null : applied && application ? (
                <StoreApplicationStatusCard app={application} />
              ) : (
                <Button
                  label={sv.analyticsLockCta}
                  variant="y"
                  size="sm"
                  onPress={() =>
                    router.push({ pathname: '/dashboard/subscription', params: { upgrade: 'store' } } as never)
                  }
                />
              )}
            </View>
          )}

          {/* Daily reach chart */}
          <View style={styles.card}>
            <View style={styles.chartHead}>
              <Text style={[styles.cardTitle, dirStyle]}>
                {t.reachByDay}
              </Text>
              <View style={styles.rangeRow}>
                {RANGES.map(r => {
                  const active = range === r
                  return (
                    <Pressable
                      key={r}
                      onPress={() => setRange(r)}
                      style={({ pressed }) => [
                        styles.rangePill,
                        active && styles.rangePillActive,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text
                        style={[
                          styles.rangePillText,
                          active && styles.rangePillTextActive,
                        ]}
                      >
                        {r} {ar ? 'يوم' : 'd'}
                      </Text>
                    </Pressable>
                  )
                })}
              </View>
            </View>

            {reachDays.length === 0 || reachDays.every(d => d.count === 0) ? (
              <Text style={styles.chartEmpty}>
                {ar
                  ? 'لا يوجد وصول بعد. شارك إعلاناتك لزيادة الظهور!'
                  : 'No reach yet. Share your listings to boost visibility!'}
              </Text>
            ) : (
              <View>
                <View style={styles.chartArea}>
                  {reachDays.map(d => {
                    const h = Math.max(4, (d.count / maxReach) * 100)
                    return (
                      <View
                        key={d.date}
                        style={[
                          styles.bar,
                          {
                            height: `${h}%`,
                            backgroundColor:
                              d.count > 0 ? (isDark ? colors.y : colors.dk) : colors.dot,
                            opacity:
                              d.count > 0
                                ? 0.75 + (d.count / maxReach) * 0.25
                                : 1,
                          },
                        ]}
                      />
                    )
                  })}
                </View>
                <View style={styles.chartAxis}>
                  {reachDays.map((d, i) => {
                    const show =
                      i === 0 ||
                      i === Math.floor(reachDays.length / 2) ||
                      i === reachDays.length - 1
                    return (
                      <Text key={d.date} style={styles.axisLabel}>
                        {show ? shortDate(d.date) : ''}
                      </Text>
                    )
                  })}
                </View>
                <Text style={styles.chartFooter}>
                  {ar
                    ? `المجموع: ${fmt(totalReachRange)} وصول في ${rangeLabel[range]}`
                    : `Total: ${fmt(totalReachRange)} reach · ${rangeLabel[range]}`}
                </Text>
              </View>
            )}
          </View>

          {/* Daily interact chart */}
          <View style={styles.card}>
            <View style={styles.chartHead}>
              <Text style={[styles.cardTitle, dirStyle]}>
                {t.viewsByDay}
              </Text>
              <View style={styles.rangeRow}>
                {RANGES.map(r => {
                  const active = range === r
                  return (
                    <Pressable
                      key={r}
                      onPress={() => setRange(r)}
                      style={({ pressed }) => [
                        styles.rangePill,
                        active && styles.rangePillActive,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text
                        style={[
                          styles.rangePillText,
                          active && styles.rangePillTextActive,
                        ]}
                      >
                        {r} {ar ? 'يوم' : 'd'}
                      </Text>
                    </Pressable>
                  )
                })}
              </View>
            </View>

            {interactDays.length === 0 || interactDays.every(d => d.count === 0) ? (
              <Text style={styles.chartEmpty}>
                {ar
                  ? 'لا يوجد تفاعل بعد. عندما يتفاعل المستخدمون مع إعلاناتك سيظهر هنا.'
                  : 'No interactions yet. Once users engage with your listings it will show here.'}
              </Text>
            ) : (
              <View>
                <View style={styles.chartArea}>
                  {interactDays.map(d => {
                    const h = Math.max(4, (d.count / maxInteract) * 100)
                    return (
                      <View
                        key={d.date}
                        style={[
                          styles.bar,
                          {
                            height: `${h}%`,
                            backgroundColor:
                              d.count > 0 ? colors.blue : colors.dot,
                            opacity:
                              d.count > 0
                                ? 0.75 + (d.count / maxInteract) * 0.25
                                : 1,
                          },
                        ]}
                      />
                    )
                  })}
                </View>
                <View style={styles.chartAxis}>
                  {interactDays.map((d, i) => {
                    const show =
                      i === 0 ||
                      i === Math.floor(interactDays.length / 2) ||
                      i === interactDays.length - 1
                    return (
                      <Text key={d.date} style={styles.axisLabel}>
                        {show ? shortDate(d.date) : ''}
                      </Text>
                    )
                  })}
                </View>
                <Text style={styles.chartFooter}>
                  {ar
                    ? `المجموع: ${fmt(totalInteractRange)} تفاعل في ${rangeLabel[range]}`
                    : `Total: ${fmt(totalInteractRange)} interactions · ${rangeLabel[range]}`}
                </Text>
              </View>
            )}
          </View>

          {/* Products performance */}
          <View style={styles.card}>
            <Text
              style={[styles.cardTitle, dirStyle, { marginBottom: spacing.md }]}
            >
              {t.productsPerformance}
            </Text>

            {!data?.products.length ? (
              <Text style={[styles.chartEmpty, dirStyle]}>
                {promotedOnly
                  ? pa.empty
                  : ar
                    ? 'لا توجد إعلانات بعد. أضف إعلانك الأول.'
                    : 'No listings yet. Post your first ad.'}
              </Text>
            ) : (
              <View style={{ gap: spacing.sm }}>
                {data.products.map(p => {
                  const barW = Math.max(
                    4,
                    Math.round((p.views / productMax) * 100),
                  )
                  return (
                    <View key={p.id} style={styles.pRow}>
                      <View style={styles.pHead}>
                        <Text
                          numberOfLines={1}
                          style={[styles.pTitle, dirStyle]}
                        >
                          {p.title}
                        </Text>
                        {!!p.promotedUntil && new Date(p.promotedUntil).getTime() > Date.now() && (
                          <View style={[styles.statusPill, { backgroundColor: colors.yellowBg }]}>
                            <Text style={[styles.statusPillText, { color: colors.yellowText }]}>
                              ★ {pa.pill}
                            </Text>
                          </View>
                        )}
                        <View
                          style={[
                            styles.statusPill,
                            {
                              backgroundColor: p.isActive
                                ? colors.greenBg
                                : colors.redBg,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.statusPillText,
                              {
                                color: p.isActive ? colors.green : colors.red,
                              },
                            ]}
                          >
                            {p.isActive
                              ? ar
                                ? 'نشط'
                                : 'Active'
                              : ar
                                ? 'مخفي'
                                : 'Hidden'}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.pBarTrack}>
                        <View
                          style={[styles.pBarFill, { width: `${barW}%` }]}
                        />
                      </View>

                      <View style={styles.pStatsRow}>
                        <View style={styles.pStat}>
                          <Ionicons
                            name="radio-outline"
                            size={14}
                            color={colors.heading}
                          />
                          <Text
                            style={[styles.pStatValue, { color: colors.heading }]}
                          >
                            {fmt(p.reach ?? 0)}
                          </Text>
                        </View>
                        <View style={styles.pStat}>
                          <Ionicons
                            name="eye-outline"
                            size={14}
                            color={colors.blue}
                          />
                          <Text
                            style={[styles.pStatValue, { color: colors.blue }]}
                          >
                            {fmt(p.views)}
                          </Text>
                        </View>
                        {!chatOnly && (
                        <>
                        <View style={styles.pStat}>
                          <Ionicons
                            name="call-outline"
                            size={14}
                            color={colors.green}
                          />
                          <Text
                            style={[
                              styles.pStatValue,
                              { color: colors.green },
                            ]}
                          >
                            {fmt(p.phoneClicks)}
                          </Text>
                        </View>
                        <View style={styles.pStat}>
                          <Ionicons
                            name="logo-whatsapp"
                            size={14}
                            color="#25D366"
                          />
                          <Text
                            style={[styles.pStatValue, { color: '#25D366' }]}
                          >
                            {fmt(p.whatsappClicks ?? 0)}
                          </Text>
                        </View>
                        </>
                        )}
                        <View style={styles.pStat}>
                          <Ionicons
                            name="chatbubbles-outline"
                            size={14}
                            color={colors.heading}
                          />
                          <Text
                            style={[styles.pStatValue, { color: colors.heading }]}
                          >
                            {fmt(p.chats ?? 0)}
                          </Text>
                        </View>
                        <View style={styles.pStat}>
                          <Ionicons
                            name="heart-outline"
                            size={14}
                            color={colors.red}
                          />
                          <Text
                            style={[styles.pStatValue, { color: colors.red }]}
                          >
                            {fmt(p.favorites)}
                          </Text>
                        </View>
                        <Pressable
                          onPress={() => router.push(`/products/${p.id}`)}
                          style={({ pressed }) => [
                            styles.viewBtn,
                            pressed && styles.pressed,
                          ]}
                        >
                          <Text style={styles.viewBtnText}>
                            {ar ? 'عرض' : 'View'}
                          </Text>
                          <Ionicons
                            name={ar ? 'chevron-back' : 'chevron-forward'}
                            size={14}
                            color={colors.heading}
                          />
                        </Pressable>
                      </View>
                    </View>
                  )
                })}
              </View>
            )}
          </View>
        </View>
      )}
    </DashboardLayout>
  )
}

const makeStyles = (colors: ThemeColors, dark: boolean) => StyleSheet.create({
  lockCard: { gap: spacing.sm, borderWidth: 1.5, borderColor: colors.y, borderStyle: 'dashed' },
  lockHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  lockIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.yellowBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockBody: { fontFamily: fonts.semiBold, fontSize: 12.5, color: colors.muted, marginTop: 2 },
  lockStats: { flexDirection: 'row', gap: spacing.sm },
  lockStat: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: 8,
    borderRadius: radius.md,
    backgroundColor: dark ? colors.pressed : colors.g100,
  },
  lockStatValue: { fontFamily: fonts.black, fontSize: 15, color: colors.subtle, letterSpacing: 2 },
  loader: {
    paddingVertical: spacing.xxl,
    alignItems: 'center',
  },
  pressed: {
    opacity: 0.85,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  summaryCard: {
    flexGrow: 1,
    flexBasis: '47%',
    borderRadius: radius.lg,
    padding: spacing.md,
    ...(dark ? { borderWidth: 1, borderColor: colors.border } : shadow.ss),
  },
  summaryIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  summaryValue: {
    fontFamily: fonts.extraBold,
    fontSize: 20,
    lineHeight: 24,
  },
  summaryLabel: {
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.muted,
    marginTop: 2,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...(dark ? null : shadow.ss),
  },
  cardTitle: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.heading,
  },
  chartHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  rangeRow: {
    flexDirection: 'row',
    gap: 6,
  },
  rangePill: {
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  rangePillActive: {
    backgroundColor: colors.fab,
    borderColor: colors.fab,
  },
  rangePillText: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
    color: colors.text,
  },
  rangePillTextActive: {
    color: colors.y,
  },
  chartEmpty: {
    paddingVertical: spacing.lg,
    textAlign: 'center',
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.muted,
  },
  chartArea: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 3,
    height: 120,
    paddingHorizontal: 2,
  },
  bar: {
    flex: 1,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    minHeight: 4,
  },
  chartAxis: {
    flexDirection: 'row',
    gap: 3,
    marginTop: 6,
    paddingHorizontal: 2,
  },
  axisLabel: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 9,
    color: colors.muted,
    textAlign: 'center',
  },
  chartFooter: {
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.muted,
    marginTop: 6,
    textAlign: 'center',
  },
  pRow: {
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 8,
  },
  pHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  pTitle: {
    flex: 1,
    fontFamily: fonts.semiBold,
    fontSize: 13,
    color: colors.heading,
  },
  statusPill: {
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: radius.full,
  },
  statusPillText: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
  },
  pBarTrack: {
    height: 4,
    backgroundColor: colors.dot,
    borderRadius: 2,
    overflow: 'hidden',
  },
  pBarFill: {
    height: '100%',
    backgroundColor: colors.blue,
    borderRadius: 2,
  },
  breakdownRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  breakdownItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.placeholder,
  },
  breakdownValue: {
    fontFamily: fonts.extraBold,
    fontSize: 16,
  },
  breakdownLabel: {
    fontFamily: fonts.regular,
    fontSize: 10,
    color: colors.muted,
  },
  storeCallout: {
    marginTop: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.yellowBg,
    borderWidth: 1,
    borderColor: colors.y,
  },
  storeCalloutTitle: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: colors.heading,
  },
  storeCalloutHint: {
    fontFamily: fonts.regular,
    fontSize: 10,
    color: colors.text,
    marginTop: 2,
  },
  pStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flexWrap: 'wrap',
  },
  pStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  pStatValue: {
    fontFamily: fonts.bold,
    fontSize: 13,
  },
  viewBtn: {
    marginStart: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  viewBtnText: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
    color: colors.heading,
  },
})
