import React, { useEffect, useRef } from 'react'
import { Animated, Easing, StyleSheet, TouchableOpacity, type StyleProp, type ViewStyle } from 'react-native'
import { router } from 'expo-router'
import { BroMark } from '@/components/bro/BroAvatar'
import { useAssistantStatus } from '@/lib/assistant'
import { useLocale } from '@/contexts/locale'
import { colors } from '@/constants/theme'

/**
 * Header Geeko button with a yellow ring that keeps pulsing out so it catches the eye.
 * Takes the page's own icon-button style so it matches the bell/messages next to it.
 * Renders nothing while the assistant is off.
 */
export function GeekoHeaderButton({
  entry,
  productId,
  from,
  style,
  iconSize = 24,
}: {
  entry: string
  productId?: number
  from?: string
  style?: StyleProp<ViewStyle>
  iconSize?: number
}) {
  const { t } = useLocale()
  const enabled = !!useAssistantStatus()?.enabled
  const pulse = useRef(new Animated.Value(0)).current

  useEffect(() => {
    if (!enabled) return
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 1400, easing: Easing.out(Easing.ease), useNativeDriver: true }),
        Animated.delay(300),
      ]),
    )
    loop.start()
    return () => loop.stop()
  }, [pulse, enabled])

  if (!enabled) return null

  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.45] })
  const opacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.8, 0] })

  const open = () => {
    let href = `/geeko?entry=${entry}`
    if (productId) href += `&productId=${productId}`
    if (from) href += `&from=${encodeURIComponent(from)}`
    router.push(href as never)
  }

  return (
    <TouchableOpacity
      style={[style, styles.ring]}
      onPress={open}
      accessibilityRole="button"
      accessibilityLabel={t.assistant.pageTitle}
      activeOpacity={0.7}
    >
      <Animated.View pointerEvents="none" style={[styles.pulse, { opacity, transform: [{ scale }] }]} />
      <BroMark size={iconSize} />
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  ring: { borderWidth: 1.5, borderColor: colors.y, alignItems: 'center', justifyContent: 'center' },
  pulse: {
    position: 'absolute',
    top: -1.5,
    left: -1.5,
    right: -1.5,
    bottom: -1.5,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: colors.y,
    backgroundColor: 'rgba(245,184,0,0.18)',
  },
})
