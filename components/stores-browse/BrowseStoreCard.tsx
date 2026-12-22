import { memo, useState } from 'react'
import { ActivityIndicator, Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native'
import { router } from 'expo-router'
import { useLocale } from '@/contexts/locale'
import { useLoginGate } from '@/contexts/loginGate'
import { authErrorMessage, authPost } from '@/lib/auth'
import { imgUrl, type ConversationListItem } from '@/lib/api'
import type { BrowseStore } from '@/lib/recommend'
import { VerifiedSeal } from '@/components/VerifiedBadge'
import { MeterBar, Pill, PromotedPill, StoreLogo, VerifiedPill, useCardStyles } from '@/components/store-directory/DirectoryCards'
import { GREEN, GREEN_BG, formatPrice } from '@/components/store-directory/shared'

const JOINED_BORDER = '#bfe5cc'
const JOIN_METER = '#2fb463'

/** A Vatix store in the stores tab (mirrors the website's browse-store-card). */
export const BrowseStoreCard = memo(function BrowseStoreCard({ store, width }: { store: BrowseStore; width?: number }) {
  const { colors, styles, ar, rowDir, dirStyle } = useCardStyles()
  const { t } = useLocale()
  const { requireLogin } = useLoginGate()
  const [chatting, setChatting] = useState(false)
  const promoted = store.isPromoted
  const meta = [
    store.areas.map((a) => a.name).filter(Boolean).slice(0, 2).join('، '),
    store.categories.map((c) => c.name).filter(Boolean).slice(0, 2).join('، '),
  ].filter(Boolean).join(' · ')
  const thumbs = !promoted && store.latestProducts.length >= 3 ? store.latestProducts.slice(0, 3) : []
  const thanks = !promoted && store.isNew && (store.interestAtJoin ?? 0) > 0
  const cover = promoted ? imgUrl(store.cover, { w: 600 }) : null

  const open = () => router.push(`/store/${store.id}`)
  const startChat = async () => {
    if (!requireLogin() || chatting) return
    setChatting(true)
    try {
      const conv = await authPost<ConversationListItem>('/conversations', { recipientId: store.id })
      router.push(`/dashboard/messages/${conv.id}`)
    } catch (e: unknown) {
      Alert.alert(t.startChat, authErrorMessage(e, t))
    } finally {
      setChatting(false)
    }
  }

  return (
    <Pressable
      onPress={open}
      style={({ pressed }) => [styles.card, promoted ? styles.cardPromoted : styles.cardJoined, width ? { width } : null, pressed && styles.pressedCard]}
    >
      {promoted && (
        <View style={[local.cover, { backgroundColor: colors.dk }]}>
          {cover ? <Image source={{ uri: cover }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
        </View>
      )}
      {store.isNew && (
        <View style={[styles.ribbon, ar ? { right: 0, borderTopLeftRadius: 8, borderBottomLeftRadius: 8 } : { left: 0, borderTopRightRadius: 8, borderBottomRightRadius: 8 }]}>
          <Text style={styles.ribbonText}>{ar ? 'جديد' : 'New'}</Text>
        </View>
      )}
      <View style={[styles.head, rowDir, store.isNew && !promoted ? (ar ? { paddingLeft: 44 } : { paddingRight: 44 }) : null]}>
        <StoreLogo name={store.name} logo={store.logo} variant="joined" />
        <View style={styles.flex}>
          <View style={[styles.nameRow, rowDir]}>
            <Text style={[styles.name, dirStyle, styles.flexShrink]} numberOfLines={1}>{store.name}</Text>
            {store.storeVerified && <VerifiedSeal size={15} />}
          </View>
          {!!meta && <Text style={[styles.meta, dirStyle]} numberOfLines={1}>{meta}</Text>}
        </View>
      </View>
      <View style={[styles.pills, rowDir]}>
        {promoted && <PromotedPill />}
        {store.storeVerified ? <VerifiedPill /> : (
          <Pill bg={GREEN_BG} fg={GREEN} border={JOINED_BORDER} label={ar ? '✔ على فاتكس' : '✔ On Vatix'} />
        )}
        {store.productCount > 0 && (
          <Pill bg={colors.g100} fg={colors.g700} label={ar ? `📦 ${store.productCount} منتج` : `📦 ${store.productCount} products`} />
        )}
        {store.recommendCount > 0 && (
          <Pill bg={colors.yl} fg={colors.yt} label={ar ? `👍 رشّحه ${store.recommendCount}` : `👍 ${store.recommendCount} recommended`} />
        )}
      </View>
      {thanks ? (
        <View style={styles.joinBox}>
          <Text style={[styles.joinTitle, dirStyle]}>
            {ar ? `✨ انضم بفضل ${store.interestAtJoin}` : `✨ Joined thanks to ${store.interestAtJoin}`}
          </Text>
          <MeterBar pct={100} fill={JOIN_METER} />
          <Text style={[styles.meterText, dirStyle]}>
            {ar ? `${store.interestAtJoin} طلبوا، والمحل وصل ✔` : `${store.interestAtJoin} asked, and the store arrived ✔`}
          </Text>
        </View>
      ) : thumbs.length > 0 ? (
        <View style={[styles.thumbs, rowDir]}>
          {thumbs.map((p) => {
            const uri = imgUrl(p.image, { w: 240 })
            const price = formatPrice(p.price, ar)
            return (
              <Pressable key={p.id} onPress={() => router.push(`/products/${p.id}`)} style={({ pressed }) => [styles.thumb, pressed && styles.pressed]}>
                {uri ? <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
                {price && (
                  <View style={[styles.price, ar ? { right: 4 } : { left: 4 }]}>
                    <Text style={styles.priceText}>{price}</Text>
                  </View>
                )}
              </Pressable>
            )
          })}
        </View>
      ) : null}
      <View style={[styles.actions, rowDir]}>
        <Pressable onPress={open} style={({ pressed }) => [styles.btn, styles.btnDark, pressed && styles.pressed]}>
          <Text style={[styles.btnText, styles.btnTextLight]}>{ar ? '🏪 افتح المحل' : '🏪 Open store'}</Text>
        </Pressable>
        <Pressable
          onPress={startChat}
          disabled={chatting}
          style={({ pressed }) => [styles.btn, styles.btnSmall, styles.btnOutline, pressed && styles.pressed]}
        >
          {chatting ? (
            <ActivityIndicator size="small" color={colors.heading} />
          ) : (
            <Text style={[styles.btnText, { color: colors.heading }]}>{ar ? '💬 شات' : '💬 Chat'}</Text>
          )}
        </Pressable>
      </View>
    </Pressable>
  )
})

const local = StyleSheet.create({
  cover: { height: 120, marginTop: -12, marginHorizontal: -12, marginBottom: 2, overflow: 'hidden' },
})
