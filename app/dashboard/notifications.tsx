import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useLocale } from '@/contexts/locale'
import { Notification } from '@/lib/api'
import { authFetch, authPatch } from '@/lib/auth'
import { mobileBroRoute } from '@/lib/notifications'
import { fonts, radius, spacing, type ThemeColors } from '@/constants/theme'
import { useTheme } from '@/contexts/theme'
import { SkeletonRow } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'

export default function NotificationsScreen() {
  const { t, locale } = useLocale()
  const ar = locale === 'ar'
  const { colors, isDark } = useTheme()
  const styles = useMemo(() => makeStyles(colors, isDark), [colors, isDark])
  const dirContainer = ar ? { direction: 'rtl' as const } : null
  const dirStyle = {
    textAlign: ar ? ('right' as const) : ('left' as const),
    writingDirection: ar ? ('rtl' as const) : ('ltr' as const),
  }
  const [notifications, setNotifications] = useState<Notification[] | null>(null)
  const [error, setError] = useState<Error | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async () => {
    setError(null)
    try {
      const data = await authFetch<Notification[]>('/notifications')
      setNotifications(data ?? [])
    } catch (e) {
      setError(e as Error)
      setNotifications([])
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const onRefresh = useCallback(async () => {
    setRefreshing(true)
    await load()
    setRefreshing(false)
  }, [load])

  async function markRead(id: number) {
    // Optimistic update — revert + alert if the mutation actually fails so the
    // dot doesn't lie about the read state.
    setNotifications(prev =>
      prev ? prev.map(n => (n.id === id ? { ...n, isRead: true } : n)) : prev,
    )
    try {
      await authPatch(`/notifications/${id}/read`, {})
    } catch {
      setNotifications(prev =>
        prev ? prev.map(n => (n.id === id ? { ...n, isRead: false } : n)) : prev,
      )
      Alert.alert(t.error, t.errorRetryHint)
    }
  }

  // Links are website paths; only the Bro request, store-verification, promo-gift, subscription, Pro and store-name-review ones have a matching mobile screen, so follow those.
  function open(item: Notification) {
    if (!item.isRead) markRead(item.id)
    if (item.link?.startsWith('/bro/requests/')) router.push(mobileBroRoute(item.link) as never)
    else if (item.type?.startsWith('store_verification_') || item.link?.startsWith('/dashboard/verify')) {
      router.push('/dashboard/verify' as never)
    } else if (item.type === 'promo_gift' || item.link === '/dashboard/myads') {
      router.push('/dashboard/my-ads' as never)
    } else if (item.type?.startsWith('subscription_') || item.link?.startsWith('/dashboard/subscription')) {
      router.push('/dashboard/subscription' as never)
    } else if (item.type?.startsWith('usage_') || item.link === '/dashboard/pro') {
      router.push('/dashboard/pro' as never)
    } else if (item.type === 'store_name_review' || item.type === 'store_identity_review') {
      router.push('/dashboard/store' as never)
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={[styles.header, dirContainer]}>
        <Pressable style={styles.iconBtn} onPress={() => router.back()}>
          <Ionicons
            name={ar ? 'chevron-forward-outline' : 'chevron-back-outline'}
            size={22}
            color={colors.white}
          />
        </Pressable>
        <Text style={styles.headerTitle}>{t.notifications}</Text>
        {/* Spacer mirroring iconBtn width so the title stays visually centered. */}
        <View style={styles.headerSpacer} />
      </View>

      {/* Content */}
      <View style={styles.content}>
        {notifications === null && !error ? (
          <View style={styles.skeletonWrap}>
            {Array.from({ length: 5 }).map((_, i) => (
              <SkeletonRow key={i} />
            ))}
          </View>
        ) : error ? (
          <View style={styles.errorWrap}>
            <ErrorState kind="network" onRetry={load} />
          </View>
        ) : (
          <FlatList
            data={notifications ?? []}
            keyExtractor={item => String(item.id)}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.y} />
            }
            ListEmptyComponent={
              <EmptyState
                icon={<Ionicons name="notifications-off-outline" size={28} color={colors.subtle} />}
                title={t.notifications}
                subtitle={t.noNotifications}
              />
            }
            renderItem={({ item }) => (
              <Pressable
                style={({ pressed }) => [
                  styles.item,
                  dirContainer,
                  !item.isRead && styles.itemUnread,
                  pressed && { opacity: 0.75 },
                ]}
                onPress={() => open(item)}
              >
                <View style={[styles.iconWrap, !item.isRead && styles.iconWrapUnread]}>
                  <Ionicons
                    name="notifications-outline"
                    size={20}
                    color={item.isRead ? colors.subtle : colors.seeAllText}
                  />
                </View>
                <View style={styles.itemContent}>
                  <View style={[styles.itemTop, dirContainer]}>
                    <Text style={[styles.itemTitle, dirStyle, !item.isRead && styles.itemTitleUnread]} numberOfLines={1}>
                      {item.title}
                    </Text>
                    {!item.isRead && <View style={styles.dot} />}
                  </View>
                  <Text style={[styles.itemBody, dirStyle]}>{item.body}</Text>
                  <Text style={[styles.itemDate, dirStyle]}>
                    {new Date(item.createdAt).toLocaleDateString(ar ? 'ar-EG' : 'en-EG')}
                  </Text>
                </View>
              </Pressable>
            )}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            contentContainerStyle={(notifications ?? []).length === 0 ? styles.emptyContainer : styles.list}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>
    </SafeAreaView>
  )
}

const makeStyles = (colors: ThemeColors, dark: boolean) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.hero },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSpacer: {
    width: 36,
    height: 36,
  },
  headerTitle: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: 18,
    color: colors.white,
    textAlign: 'center',
  },

  content: {
    flex: 1,
    backgroundColor: colors.bg,
    borderTopStartRadius: radius.xl,
    borderTopEndRadius: radius.xl,
    overflow: 'hidden',
  },
  skeletonWrap: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  errorWrap: {
    flex: 1,
    justifyContent: 'center',
  },

  list: { paddingBottom: spacing.xl },

  item: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.md,
    backgroundColor: colors.card,
  },
  itemUnread: { backgroundColor: dark ? colors.yellowBg : '#fffcee' },

  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.placeholder,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  iconWrapUnread: {
    backgroundColor: colors.yellowBg,
  },

  itemContent: { flex: 1 },
  itemTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 3,
  },
  itemTitle: {
    flex: 1,
    fontFamily: fonts.semiBold,
    fontSize: 14,
    color: colors.text,
  },
  itemTitleUnread: {
    color: colors.text,
    fontFamily: fonts.bold,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.y,
    marginStart: spacing.xs,
  },
  itemBody: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.muted,
    lineHeight: 19,
    marginBottom: 4,
  },
  itemDate: {
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.subtle,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginStart: spacing.lg + 42 + spacing.md,
  },

  emptyContainer: { flexGrow: 1, justifyContent: 'center' },
})
