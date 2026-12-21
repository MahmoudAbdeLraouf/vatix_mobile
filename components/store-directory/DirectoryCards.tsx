import { useMemo, useState } from 'react'
import { ActivityIndicator, Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native'
import { router } from 'expo-router'
import { useLocale } from '@/contexts/locale'
import { useAuth } from '@/contexts/auth'
import { useLoginGate } from '@/contexts/loginGate'
import { useTheme } from '@/contexts/theme'
import { authErrorMessage, authPost } from '@/lib/auth'
import { imgUrl, type ConversationListItem } from '@/lib/api'
import { markDirectoryInterest, recommendErrorText, type DirectoryCard } from '@/lib/recommend'
import { fonts, type ThemeColors } from '@/constants/theme'
import { GREEN, GREEN_BG, initials, metaLine, recommendRoute, type DirectoryFilter } from './shared'

function useCardStyles() {
  const { colors } = useTheme()
  const { locale } = useLocale()
  const ar = locale === 'ar'
  const styles = useMemo(() => makeStyles(colors), [colors])
  const dirStyle = { textAlign: 'auto' as const, writingDirection: ar ? ('rtl' as const) : ('ltr' as const) }
  const rowDir = ar ? { direction: 'ltr' as const, flexDirection: 'row-reverse' as const } : null
  return { colors, styles, ar, dirStyle, rowDir }
}

function Pill({ bg, fg, label }: { bg: string; fg: string; label: string }) {
  const { styles } = useCardStyles()
  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      <Text style={[styles.pillText, { color: fg }]}>{label}</Text>
    </View>
  )
}

function Comment({ card }: { card: DirectoryCard }) {
  const { styles, ar, dirStyle } = useCardStyles()
  if (!card.comment) return null
  return (
    <View>
      <View style={[styles.quote, ar ? styles.quoteRtl : styles.quoteLtr]}>
        <Text style={[styles.quoteText, dirStyle]}>«{card.comment}»</Text>
      </View>
      {card.moreComments > 0 && (
        <Text style={[styles.more, dirStyle]}>{ar ? `+${card.moreComments} كمان` : `+${card.moreComments} more`}</Text>
      )}
    </View>
  )
}

function Head({ card, name, logo, joined }: { card: DirectoryCard; name: string; logo: string | null; joined: boolean }) {
  const { styles, rowDir, dirStyle } = useCardStyles()
  return (
    <View style={[styles.head, rowDir]}>
      {logo ? (
        <Image source={{ uri: logo }} style={styles.avatar} />
      ) : (
        <View style={[styles.avatar, joined ? styles.avatarJoined : styles.avatarPending]}>
          <Text style={[styles.avatarText, joined ? styles.avatarTextJoined : styles.avatarTextPending]}>{initials(name)}</Text>
        </View>
      )}
      <View style={styles.headText}>
        <Text style={[styles.name, dirStyle]} numberOfLines={1}>{name}</Text>
        <Text style={[styles.meta, dirStyle]} numberOfLines={1}>{metaLine(card)}</Text>
      </View>
    </View>
  )
}

export function JoinedCard({ card }: { card: DirectoryCard }) {
  const { colors, styles, ar, rowDir } = useCardStyles()
  const { t } = useLocale()
  const { requireLogin } = useLoginGate()
  const [chatting, setChatting] = useState(false)
  const store = card.store!
  const name = store.name || card.name

  const startChat = async () => {
    if (!requireLogin() || chatting) return
    setChatting(true)
    try {
      const conv = await authPost<ConversationListItem>('/conversations', { recipientId: store.userId })
      router.push(`/dashboard/messages/${conv.id}`)
    } catch (e: unknown) {
      Alert.alert(t.startChat, authErrorMessage(e, t))
    } finally {
      setChatting(false)
    }
  }

  return (
    <View style={[styles.card, styles.cardJoined]}>
      <Head card={card} name={name} logo={imgUrl(store.logo, { w: 120 })} joined />
      <View style={[styles.pills, rowDir]}>
        <Pill bg={GREEN_BG} fg={GREEN} label={`✔ ${ar ? 'على فاتكس' : 'On Vatix'}`} />
        <Pill bg={colors.bg} fg={colors.text} label={`📦 ${ar ? `${store.productCount} منتج` : `${store.productCount} products`}`} />
        {card.recommendCount > 0 && (
          <Pill bg={colors.yellowBg} fg={colors.heading} label={`⭐ ${ar ? `${card.recommendCount} رشّحوه` : `${card.recommendCount} recommended`}`} />
        )}
      </View>
      <Comment card={card} />
      <View style={[styles.actions, rowDir]}>
        <Pressable
          onPress={() => router.push(`/store/${store.userId}`)}
          style={({ pressed }) => [styles.btn, styles.btnDark, pressed && styles.pressed]}
        >
          <Text style={[styles.btnText, styles.btnTextLight]}>🏪 {ar ? 'افتح المحل' : 'Open store'}</Text>
        </Pressable>
        <Pressable
          onPress={startChat}
          disabled={chatting}
          style={({ pressed }) => [styles.btn, styles.btnOutline, pressed && styles.pressed]}
        >
          {chatting ? (
            <ActivityIndicator size="small" color={colors.heading} />
          ) : (
            <Text style={[styles.btnText, { color: colors.heading }]}>💬 {ar ? 'شات' : 'Chat'}</Text>
          )}
        </Pressable>
      </View>
    </View>
  )
}

interface PendingProps {
  card: DirectoryCard
  filter: DirectoryFilter
  recommendOn: boolean
  onChange: (patch: Partial<DirectoryCard>) => void
}

export function PendingCard({ card, filter, recommendOn, onChange }: PendingProps) {
  const { colors, styles, ar, rowDir, dirStyle } = useCardStyles()
  const { isAuthenticated, user } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const goLogin = () =>
    router.push({ pathname: '/(auth)/login', params: { redirect: '/store-directory' } } as never)

  const notifyMe = async () => {
    if (!isAuthenticated) { goLogin(); return }
    setBusy(true)
    setError('')
    try {
      const r = await markDirectoryInterest(card.id)
      onChange({ interested: r.interested, interestCount: r.interestCount })
    } catch (err) {
      setError(recommendErrorText(err, ar))
    } finally {
      setBusy(false)
    }
  }

  // Stores already have a storefront; clients upgrade, guests sign in first.
  const isStore = user?.isStore || user?.type === 'store'
  const openStore = () => {
    if (!isAuthenticated) { goLogin(); return }
    router.push({ pathname: '/dashboard/subscription', params: { upgrade: 'store' } } as never)
  }

  // Prefer a filter area the store actually has, else its first one.
  const locationId = card.areas.find((a) => a.locationId === filter.locationId)?.locationId ?? card.areas[0]?.locationId
  const categoryId = card.categories.find((c) => c.id === filter.categoryId)?.id ?? card.categories[0]?.id

  return (
    <View style={styles.card}>
      <Head card={card} name={card.name} logo={imgUrl(card.logo, { w: 120 })} joined={false} />
      <View style={[styles.pills, rowDir]}>
        <Pill bg={colors.yellowBg} fg={colors.heading} label={`⭐ ${ar ? `${card.recommendCount} رشّحوه` : `${card.recommendCount} recommended`}`} />
        {card.interestCount > 0 && (
          <Pill bg={colors.bg} fg={colors.text} label={`🔔 ${ar ? `${card.interestCount} مستنيينه` : `${card.interestCount} waiting`}`} />
        )}
        <Pill bg="#f1f3f6" fg="#6b7489" label={ar ? 'مش على فاتكس' : 'Not on Vatix'} />
      </View>
      <Comment card={card} />
      <View style={[styles.actions, rowDir]}>
        <Pressable
          onPress={notifyMe}
          disabled={busy || card.interested}
          style={({ pressed }) => [
            styles.btn,
            card.interested ? styles.btnDone : styles.btnYellow,
            busy && styles.busy,
            pressed && styles.pressed,
          ]}
        >
          {busy ? (
            <ActivityIndicator size="small" color={colors.dk} />
          ) : (
            <Text style={[styles.btnText, { color: card.interested ? GREEN : colors.dk }]}>
              {card.interested ? (ar ? '✓ هنبلّغك' : "✓ We'll tell you") : (ar ? '🔔 بلّغني لما ينضم' : '🔔 Tell me when it joins')}
            </Text>
          )}
        </Pressable>
        {recommendOn && (
          <Pressable
            onPress={() => router.push(recommendRoute({ directoryStoreId: card.id, name: card.name, locationId, categoryId, src: 'directory' }))}
            style={({ pressed }) => [styles.btn, styles.btnOutline, pressed && styles.pressed]}
          >
            <Text style={[styles.btnText, { color: colors.heading }]}>👍 {ar ? 'رشّحه' : 'Recommend'}</Text>
          </Pressable>
        )}
      </View>
      {!!error && <Text style={[styles.error, dirStyle]}>{error}</Text>}
      {!isStore && (
        <Pressable onPress={openStore} hitSlop={6} style={styles.ownerLink}>
          <Text style={styles.ownerText}>{ar ? 'ده محلك؟ افتحه على فاتكس' : 'Is this your store? Open it on Vatix'}</Text>
        </Pressable>
      )}
    </View>
  )
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
    gap: 9,
  },
  cardJoined: { borderColor: '#bfe5cd' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headText: { flex: 1, minWidth: 0 },
  avatar: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  avatarJoined: { backgroundColor: colors.dk },
  avatarPending: { backgroundColor: '#f1f3f6' },
  avatarText: { fontFamily: fonts.extraBold, fontSize: 15 },
  avatarTextJoined: { color: colors.y },
  avatarTextPending: { color: '#6b7489' },
  name: { fontFamily: fonts.bold, fontSize: 15, color: colors.heading },
  meta: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  pill: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 30 },
  pillText: { fontFamily: fonts.bold, fontSize: 12 },
  quote: { borderColor: colors.y },
  quoteRtl: { borderRightWidth: 3, paddingRight: 8 },
  quoteLtr: { borderLeftWidth: 3, paddingLeft: 8 },
  quoteText: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 21, color: colors.text },
  more: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted, marginTop: 4 },
  actions: { flexDirection: 'row', gap: 8 },
  btn: {
    flex: 1,
    minHeight: 36,
    borderRadius: 11,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnDark: { backgroundColor: colors.dk },
  btnOutline: { backgroundColor: colors.card, borderWidth: 1.5, borderColor: colors.border },
  btnYellow: { backgroundColor: colors.y },
  btnDone: { backgroundColor: GREEN_BG },
  btnText: { fontFamily: fonts.bold, fontSize: 13 },
  btnTextLight: { color: colors.white },
  busy: { opacity: 0.6 },
  pressed: { opacity: 0.85 },
  error: { fontFamily: fonts.regular, fontSize: 12, color: colors.red },
  ownerLink: { alignSelf: 'center' },
  ownerText: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted, textDecorationLine: 'underline' },
})
