import { Platform } from 'react-native'
import * as Application from 'expo-application'
import * as SecureStore from 'expo-secure-store'
import { visitorIdHeader } from '@/lib/visitor-id'
import { getToken } from '@/lib/auth'

const API = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3005'
const SENT_KEY = 'vatix_install_attr_v1'

let started = false

// Reports this install's acquisition source once per install. Android sends the
// Play install referrer (utm_* + click_id from /apps or a tagged Play link);
// iOS has no referrer, so the backend falls back to an IP match against recent
// /apps clicks. The flag is only set on a 2xx so a failed send retries on the
// next launch.
export function reportInstallAttribution() {
  if (started) return
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') return
  started = true
  void (async () => {
    try {
      if (await SecureStore.getItemAsync(SENT_KEY)) return

      let installReferrer: string | undefined
      if (Platform.OS === 'android') {
        installReferrer = await Application.getInstallReferrerAsync().catch(() => undefined)
      }
      const installedAt = await Application.getInstallationTimeAsync()
        .then((d) => d.toISOString())
        .catch(() => undefined)

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Client-Platform': Platform.OS,
        ...(await visitorIdHeader()),
      }
      const token = await getToken()
      if (token) headers.Authorization = `Bearer ${token}`

      const res = await fetch(`${API}/acquisition/install`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          installReferrer: installReferrer || undefined,
          installedAt,
          appVersion: Application.nativeApplicationVersion ?? undefined,
        }),
      })
      if (res.ok) await SecureStore.setItemAsync(SENT_KEY, '1')
    } catch {
      // attribution is non-critical — retry on next launch
    }
  })()
}
