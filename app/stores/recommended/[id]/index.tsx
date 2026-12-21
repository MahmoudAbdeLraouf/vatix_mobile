import { Redirect, useLocalSearchParams } from 'expo-router'

/** Website path (shared links, notifications) → the mobile directory detail. */
export default function RecommendedStoreRedirect() {
  const { id } = useLocalSearchParams<{ id: string }>()
  return <Redirect href={`/store-directory/${id}` as never} />
}
