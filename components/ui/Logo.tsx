import React from 'react'
import { Image, StyleSheet, View } from 'react-native'

interface LogoProps {
  size?: 'sm' | 'header' | 'md' | 'lg'
  light?: boolean
}

const heights = {
  sm: 26,
  header: 34,
  md: 40,
  lg: 44,
}

export function Logo({ size = 'md' }: LogoProps) {
  const h = heights[size]
  return (
    <View style={styles.row}>
      <Image
        source={require('@/assets/logo_img.png')}
        style={{ height: h, width: h * 3 }}
        resizeMode="contain"
      />
    </View>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
})
