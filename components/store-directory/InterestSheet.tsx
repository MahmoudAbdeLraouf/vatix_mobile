import { useCallback, useEffect, useRef, useState } from 'react'
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { useAuth } from '@/contexts/auth'
import { markDirectoryInterest, recommendErrorText, type DirectoryCard, type DirectoryInterestResult } from '@/lib/recommend'
import { fonts, type ThemeColors } from '@/constants/theme'
import { useCardStyles, DemandMeter } from './DirectoryCards'
import { shareDirectoryStore } from './shared'

const WHATSAPP = '#25D366'

export interface InterestSheetState {
  card: DirectoryCard
  rank: number | null
}

/**
 * «عايز أشوف منتجاته» runner shared by the list and the detail screen.
 * Guests go to login with `redirect` and the screen re-runs it from its `interest` param.
 */
export function useDirectoryInterest(opts: {
  patchCard: (id: number, patch: Partial<DirectoryCard>) => void
  /** Where login should send the guest back to, for this card. */
  redirectFor: (card: DirectoryCard) => string
  ar: boolean
}) {
  const { isAuthenticated } = useAuth()
  const [busy, setBusy] = useState<Record<number, boolean>>({})
  const [errors, setErrors] = useState<Record<number, string | null>>({})
  const [sheet, setSheet] = useState<InterestSheetState | null>(null)
  const optsRef = useRef(opts)
  optsRef.current = opts
  const inFlight = useRef(new Set<number>())

  const run = useCallback(async (card: DirectoryCard) => {
    const { patchCard, redirectFor, ar } = optsRef.current
    if (!isAuthenticated) {
      router.push({ pathname: '/(auth)/login', params: { redirect: redirectFor(card) } } as never)
      return
    }
    if (inFlight.current.has(card.id)) return
    inFlight.current.add(card.id)
    setBusy((b) => ({ ...b, [card.id]: true }))
    setErrors((e) => ({ ...e, [card.id]: null }))
    try {
      const r: DirectoryInterestResult = await markDirectoryInterest(card.id)
      const patch = { interested: r.interested, interestCount: r.interestCount, heat: r.heat, nextMilestone: r.nextMilestone }
      patchCard(card.id, patch)
      if (!card.interested && r.interested) setSheet({ card: { ...card, ...patch }, rank: r.rank })
    } catch (err) {
      setErrors((e) => ({ ...e, [card.id]: recommendErrorText(err, ar) }))
    } finally {
      inFlight.current.delete(card.id)
      setBusy((b) => ({ ...b, [card.id]: false }))
    }
  }, [isAuthenticated])

  return { run, busy, errors, sheet, closeSheet: () => setSheet(null) }
}

/**
 * Runs the interest once when the screen comes back from login with `interest` set,
 * then clears the param so a re-render or back-navigation doesn't repeat it.
 */
export function useAutoInterest(param: string | undefined, card: DirectoryCard | null, run: (card: DirectoryCard) => void) {
  const { isAuthenticated, loading } = useAuth()
  const done = useRef<string | null>(null)
  useEffect(() => {
    if (!param || !card || loading || !isAuthenticated) return
    if (done.current === param) return
    done.current = param
    router.setParams({ interest: undefined } as never)
    if (!card.interested) run(card)
  }, [param, card, loading, isAuthenticated, run])
}

export function InterestSheet({ state, onClose }: { state: InterestSheetState | null; onClose: () => void }) {
  const { colors, styles: cardStyles, ar, rowDir, dirStyle } = useCardStyles()
  const insets = useSafeAreaInsets()
  const s = makeStyles(colors)
  const card = state?.card
  const n = card?.interestCount ?? 0
  const rank = state?.rank ?? n
  const left = card?.nextMilestone != null ? Math.max(0, card.nextMilestone - n) : null

  return (
    <Modal visible={!!card} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={s.backdrop} onPress={onClose} />
      {card && (
        <View style={[s.sheet, { paddingBottom: 16 + insets.bottom }]}>
          <View style={s.handle} />
          <Text style={s.emoji}>🙌</Text>
          <Text style={[s.title, s.center]}>
            {ar ? `تمام، إنت رقم ${rank}!` : `Done, you're number ${rank}!`}
          </Text>
          <Text style={[s.sub, s.center]}>
            {ar ? `بقى فيه ${n} عايزين يشوفوا منتجات ${card.name}` : `${n} people now want to see ${card.name}'s products`}
          </Text>
          <DemandMeter card={card} mine />
          {card.nextMilestone != null && (
            <View style={[s.milestone, rowDir]}>
              <Text style={[s.milestoneText, dirStyle, cardStyles.flex]}>
                {ar ? `لما نوصل ${card.nextMilestone} هنبعت للمحل تاني` : `At ${card.nextMilestone} we'll message the store again`}
              </Text>
              <Text style={s.milestoneLeft}>{ar ? `فاضل ${left}` : `${left} to go`}</Text>
            </View>
          )}
          <View style={[s.follow, rowDir]}>
            <View style={s.check}><Text style={s.tick}>✓</Text></View>
            <View style={cardStyles.flex}>
              <Text style={[s.followTitle, dirStyle]}>
                {ar ? 'بلّغني أول ما المحل يفتح على فاتكس' : 'Tell me when the store opens on Vatix'}
              </Text>
              <Text style={[s.followSub, dirStyle]}>
                {ar ? 'هيوصلك إشعار، ومش هنبعتلك أي حاجة تانية' : "You'll get one notification, nothing else"}
              </Text>
            </View>
          </View>
          <Pressable
            onPress={() => { void shareDirectoryStore(card.id, card.name, ar) }}
            style={({ pressed }) => [s.btn, { backgroundColor: WHATSAPP }, pressed && s.pressed]}
          >
            <Text style={[s.btnText, { color: '#fff' }]}>
              {ar ? 'قول لصحابك على واتساب، كل واحد بيقرّب المحل' : 'Tell friends on WhatsApp — each one brings it closer'}
            </Text>
          </Pressable>
          <Pressable onPress={onClose} style={({ pressed }) => [s.btn, s.btnGhost, pressed && s.pressed]}>
            <Text style={[s.btnText, { color: colors.heading }]}>{ar ? 'تمام' : 'OK'}</Text>
          </Pressable>
        </View>
      )}
    </Modal>
  )
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(10,16,32,0.45)' },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 16,
    paddingTop: 10,
    gap: 11,
  },
  handle: { alignSelf: 'center', width: 42, height: 5, borderRadius: 3, backgroundColor: colors.g300 },
  emoji: { fontSize: 34, textAlign: 'center' },
  center: { textAlign: 'center' },
  title: { fontFamily: fonts.black, fontSize: 19, color: colors.heading },
  sub: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted, marginTop: -6 },
  milestone: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 12, backgroundColor: colors.yl },
  milestoneText: { fontFamily: fonts.bold, fontSize: 13, color: colors.dk },
  milestoneLeft: { fontFamily: fonts.extraBold, fontSize: 13, color: colors.dk },
  follow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 12, borderWidth: 1.5, borderColor: colors.border },
  check: { width: 22, height: 22, borderRadius: 6, backgroundColor: colors.dk, alignItems: 'center', justifyContent: 'center' },
  tick: { color: colors.y, fontFamily: fonts.black, fontSize: 13 },
  followTitle: { fontFamily: fonts.bold, fontSize: 14, color: colors.heading },
  followSub: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  btn: { minHeight: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  btnGhost: { borderWidth: 1.5, borderColor: colors.border },
  btnText: { fontFamily: fonts.extraBold, fontSize: 14, textAlign: 'center' },
  pressed: { opacity: 0.85 },
})
