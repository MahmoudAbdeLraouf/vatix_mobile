// Vatix Pro mark — a lightning bolt (replaces the old 👑 emoji on Pro surfaces).
import React from 'react'
import Svg, { Path } from 'react-native-svg'

const BOLT = 'M13.2 2 4.8 13.1c-.3.4 0 .9.5.9h5.2l-1.3 7.3c-.1.6.6.9 1 .4l8.4-11.1c.3-.4 0-.9-.5-.9h-5.2l1.3-7.3c.1-.6-.6-.9-1-.4Z'

export function ProBolt({ size = 16, color = '#F5B800' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={BOLT} fill={color} />
    </Svg>
  )
}
