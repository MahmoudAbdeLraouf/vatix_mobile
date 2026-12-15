import { useEffect, useRef, useState } from 'react'
import { I18nManager, StyleSheet, Text, View } from 'react-native'
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated'
import Svg, { Circle, Path, Rect } from 'react-native-svg'
import { StatusBar } from 'expo-status-bar'
import * as SecureStore from 'expo-secure-store'
import * as Updates from 'expo-updates'
import { colors, fonts } from '@/constants/theme'
import { haptic, hasAudioModule } from '@/lib/chat/nativeCaps'

// expo-updates checks the OTA server natively on every cold start and, by
// default, downloads in the background and only applies the update on the
// *next* launch. This gate holds the app on startup while that native check
// runs, shows a loading screen while a new update downloads, then reloads into
// it — so users get the update on the first open instead of after a restart.
// Both waits are capped: on a slow or offline connection the app opens as
// before and the update applies on the next launch.
const CHECK_TIMEOUT_MS = 5_000
const DOWNLOAD_TIMEOUT_MS = 30_000

export type StartupUpdatePhase = 'checking' | 'downloading' | 'done'

const gateEnabled = Updates.isEnabled && !__DEV__

export function useStartupUpdateGate(): StartupUpdatePhase {
  const { isStartupProcedureRunning, isDownloading, isUpdatePending } = Updates.useUpdates()
  const [checkTimedOut, setCheckTimedOut] = useState(false)
  const [downloadTimedOut, setDownloadTimedOut] = useState(false)
  const [reloading, setReloading] = useState(false)
  // Latched: once the app has opened, later update events must never swap the
  // whole tree back out for the loading screen.
  const [released, setReleased] = useState(!gateEnabled)

  useEffect(() => {
    if (!gateEnabled) return
    const t1 = setTimeout(() => setCheckTimedOut(true), CHECK_TIMEOUT_MS)
    const t2 = setTimeout(() => setDownloadTimedOut(true), DOWNLOAD_TIMEOUT_MS)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
    }
  }, [])

  const expired = downloadTimedOut || (checkTimedOut && !isDownloading)

  useEffect(() => {
    if (released || !isUpdatePending || expired || reloading) return
    setReloading(true)
    markIntroSeen()
    Updates.reloadAsync().catch(() => setReleased(true))
  }, [released, isUpdatePending, expired, reloading])

  let phase: StartupUpdatePhase = 'done'
  if (released) phase = 'done'
  else if (reloading) phase = 'downloading'
  else if (expired) phase = 'done'
  else if (isDownloading || isUpdatePending) phase = 'downloading'
  else if (isStartupProcedureRunning) phase = 'checking'

  useEffect(() => {
    if (phase === 'done' && !released) setReleased(true)
  }, [phase, released])

  return phase
}

// The brand intro plays on every cold start. When the gate reloads into a fresh
// update the user has just watched it, so the relaunch shows its final frame
// silently instead of replaying it.
const SKIP_KEY = 'vatix_intro_seen_at'
const SKIP_WINDOW_MS = 60_000

function markIntroSeen() {
  try {
    SecureStore.setItem(SKIP_KEY, String(Date.now()))
  } catch {}
}

function consumeIntroSkip(): boolean {
  try {
    const at = Number(SecureStore.getItem(SKIP_KEY))
    if (!at) return false
    SecureStore.deleteItemAsync(SKIP_KEY).catch(() => {})
    return Date.now() - at < SKIP_WINDOW_MS
  } catch {
    return false
  }
}

const NAVY = '#1A2540'
const TILE_STAGGER_MS = 300
const DROP_MS = 450
// Each tile lands on its own device sound in assets/sounds/startup.m4a.
const LANDED_MS = 1_750
const NAME_IN_MS = 1_470
const TAG_IN_MS = 1_630
// Shortest the intro stays up; past this it waits only for the update gate.
const MIN_SHOW_MS = 2_450
const EXIT_MS = 300

type IconProps = { stroke: string; width: number }
const ICONS: ((p: IconProps) => React.ReactElement)[] = [
  ({ stroke, width }) => (
    <Svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth={width} strokeLinecap="round">
      <Rect x={6} y={2.5} width={12} height={19} rx={2.5} />
      <Path d="M10.5 18.5h3" />
    </Svg>
  ),
  ({ stroke, width }) => (
    <Svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth={width} strokeLinecap="round">
      <Rect x={4} y={5} width={16} height={11} rx={1.5} />
      <Path d="M2 19h20" />
    </Svg>
  ),
  ({ stroke, width }) => (
    <Svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth={width} strokeLinecap="round">
      <Path d="M4 15v-3a8 8 0 0 1 16 0v3" />
      <Rect x={3} y={14} width={4} height={6} rx={1.5} />
      <Rect x={17} y={14} width={4} height={6} rx={1.5} />
    </Svg>
  ),
  ({ stroke, width }) => (
    <Svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth={width} strokeLinecap="round">
      <Rect x={6.5} y={6.5} width={11} height={11} rx={3} />
      <Path d="M9 6.5 9.5 3h5l.5 3.5M9 17.5l.5 3.5h5l.5-3.5" />
    </Svg>
  ),
  ({ stroke, width }) => (
    <Svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth={width} strokeLinecap="round">
      <Rect x={2.5} y={5} width={19} height={12} rx={1.5} />
      <Path d="M8 20.5h8" />
    </Svg>
  ),
  ({ stroke, width }) => (
    <Svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth={width} strokeLinecap="round">
      <Path d="M3 8.5h3.5L8 6h8l1.5 2.5H21V19H3z" />
      <Circle cx={12} cy={13.5} r={3.2} />
    </Svg>
  ),
]

const bounce = Easing.bezier(0.34, 1.56, 0.64, 1)
const HIGHLIGHT = 1

function Tile({ index, still }: { index: number; still: boolean }) {
  const p = useSharedValue(still ? 1 : 0)
  const pulse = useSharedValue(1)
  useEffect(() => {
    if (still) return
    p.value = withDelay(index * TILE_STAGGER_MS, withTiming(1, { duration: DROP_MS, easing: bounce }))
    if (index === HIGHLIGHT) {
      pulse.value = withDelay(
        LANDED_MS,
        withSequence(
          withTiming(1.12, { duration: 140, easing: Easing.out(Easing.quad) }),
          withTiming(1, { duration: 320, easing: Easing.inOut(Easing.quad) }),
        ),
      )
    }
  }, [index, still, p, pulse])
  const style = useAnimatedStyle(() => ({
    opacity: Math.min(1, p.value * 1.6),
    transform: [{ translateY: (1 - p.value) * -70 }, { scale: (0.8 + 0.2 * p.value) * pulse.value }],
  }))
  const highlighted = index === HIGHLIGHT
  const Icon = ICONS[index]
  return (
    <Animated.View style={[styles.tile, highlighted && styles.tileHl, style]}>
      <Icon stroke={highlighted ? NAVY : '#FFFFFF'} width={highlighted ? 1.9 : 1.7} />
    </Animated.View>
  )
}

// Soft yellow glow that blooms behind the grid on the landing beat.
function Glow({ still }: { still: boolean }) {
  const p = useSharedValue(still ? 0.5 : 0)
  useEffect(() => {
    if (still) return
    p.value = withDelay(
      LANDED_MS - 60,
      withSequence(withTiming(1, { duration: 220 }), withTiming(0.5, { duration: 700, easing: Easing.out(Easing.quad) })),
    )
  }, [still, p])
  const style = useAnimatedStyle(() => ({ opacity: 0.16 * p.value, transform: [{ scale: 0.85 + 0.25 * p.value }] }))
  return <Animated.View pointerEvents="none" style={[styles.glow, style]} />
}

function FadeIn({ delay, still, children }: { delay: number; still: boolean; children: React.ReactNode }) {
  const p = useSharedValue(still ? 1 : 0)
  useEffect(() => {
    if (still) return
    p.value = withDelay(delay, withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) }))
  }, [delay, still, p])
  const style = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ translateY: (1 - p.value) * 8 }] }))
  return <Animated.View style={[styles.center, style]}>{children}</Animated.View>
}

function Dot({ index }: { index: number }) {
  const p = useSharedValue(0)
  useEffect(() => {
    p.value = withDelay(
      index * 200,
      withRepeat(withSequence(withTiming(1, { duration: 480 }), withTiming(0, { duration: 720 })), -1),
    )
  }, [index, p])
  const style = useAnimatedStyle(() => ({
    backgroundColor: p.value > 0.5 ? colors.y : 'rgba(255,255,255,0.3)',
    opacity: 0.6 + 0.4 * p.value,
  }))
  return <Animated.View style={[styles.dot, style]} />
}

// expo-audio exists only on 1.3.8+ binaries and throws on import below that, so
// it is probed and required lazily. iOS keeps the silent switch respected by
// default; mixWithOthers stops Android from pausing the user's music for it.
function playSignature() {
  if (!hasAudioModule()) return
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const A = require('expo-audio') as typeof import('expo-audio')
    A.setAudioModeAsync({ interruptionMode: 'mixWithOthers' }).catch(() => {})
    const player = A.createAudioPlayer(require('@/assets/sounds/startup.m4a'))
    player.volume = 0.7
    player.play()
    setTimeout(() => {
      try {
        player.remove()
      } catch {}
    }, 4_500)
  } catch {
    // the signature sound is decoration only
  }
}

/**
 * Full-screen brand intro laid over the app on every cold start while the app
 * mounts underneath. It stays at least MIN_SHOW_MS, then until `ready` (the
 * update gate is done), and fades out before calling `onDone`.
 */
export function BrandIntro({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const ar = I18nManager.isRTL
  const [still] = useState(consumeIntroSkip)
  const [minElapsed, setMinElapsed] = useState(still)
  const [waiting, setWaiting] = useState(false)
  const exit = useSharedValue(0)
  const exiting = useRef(false)

  useEffect(() => {
    if (still) return
    playSignature()
    const tHaptic = setTimeout(() => haptic('light'), LANDED_MS)
    const tMin = setTimeout(() => setMinElapsed(true), MIN_SHOW_MS)
    return () => {
      clearTimeout(tHaptic)
      clearTimeout(tMin)
    }
  }, [still])

  useEffect(() => {
    if (!minElapsed) return
    if (!ready) {
      setWaiting(true)
      return
    }
    if (exiting.current) return
    exiting.current = true
    exit.value = withTiming(1, { duration: EXIT_MS, easing: Easing.in(Easing.quad) }, (finished) => {
      if (finished) runOnJS(onDone)()
    })
  }, [minElapsed, ready, exit, onDone])

  const rootStyle = useAnimatedStyle(() => ({ opacity: 1 - exit.value }))
  const contentStyle = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.06 * exit.value }] }))

  return (
    <Animated.View style={[styles.root, rootStyle]}>
      <StatusBar style="light" />
      <Animated.View style={[styles.center, contentStyle]}>
        <View style={styles.stage}>
          <Glow still={still} />
          <View style={styles.grid}>
            {ICONS.map((_, i) => (
              <Tile key={i} index={i} still={still} />
            ))}
          </View>
        </View>
        <FadeIn delay={NAME_IN_MS} still={still}>
          <Text style={styles.name}>
            {ar ? 'فاتي' : 'Vat'}
            <Text style={styles.accent}>{ar ? 'كس' : 'ix'}</Text>
          </Text>
        </FadeIn>
        <FadeIn delay={TAG_IN_MS} still={still}>
          <Text style={styles.tag}>{ar ? 'كل الإلكترونيات، في مكان واحد' : 'All electronics, one place'}</Text>
        </FadeIn>
        <View style={styles.dots}>
          {waiting && (
            <FadeIn delay={0} still={false}>
              <View style={styles.dotsRow}>
                {[0, 1, 2].map((i) => (
                  <Dot key={i} index={i} />
                ))}
              </View>
            </FadeIn>
          )}
        </View>
      </Animated.View>
    </Animated.View>
  )
}

const GRID = 3 * 52 + 2 * 14

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1000,
    elevation: 1000,
    backgroundColor: NAVY,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  stage: { width: GRID, alignItems: 'center', justifyContent: 'center' },
  glow: {
    position: 'absolute',
    width: GRID + 80,
    height: GRID + 80,
    borderRadius: (GRID + 80) / 2,
    backgroundColor: colors.y,
  },
  grid: { width: GRID, flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  tile: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.07)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileHl: { backgroundColor: colors.y },
  center: { alignItems: 'center' },
  name: { marginTop: 30, color: '#FFFFFF', fontFamily: fonts.black, fontSize: 26 },
  accent: { color: colors.y },
  tag: { marginTop: 2, color: 'rgba(255,255,255,0.62)', fontFamily: fonts.regular, fontSize: 13 },
  // Fixed height so the dots appearing never shifts the wordmark.
  dots: { marginTop: 22, height: 6 },
  dotsRow: { flexDirection: 'row', gap: 7 },
  dot: { width: 6, height: 6, borderRadius: 3 },
})
