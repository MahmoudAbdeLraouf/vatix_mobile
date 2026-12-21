import { Redirect, useLocalSearchParams } from 'expo-router'

/** Website path (owner links) → the mobile directory claim screen. */
export default function RecommendedClaimRedirect() {
  const { id } = useLocalSearchParams<{ id: string }>()
  return <Redirect href={`/store-directory/${id}/claim` as never} />
}
