import React, { useCallback, useEffect, useState } from 'react'
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import * as Clipboard from 'expo-clipboard'
import { DashboardLayout } from '@/components/DashboardLayout'
import { darkColors, fonts, lightColors, radius, spacing, type ThemeColors } from '@/constants/theme'
import { useTheme } from '@/contexts/theme'
import { useLocale } from '@/contexts/locale'
import { authErrorMessage } from '@/lib/auth'
import { createInvite, getMyInvites, inviteCapLeft, type MyInvites } from '@/lib/invites'
import type { Translations } from '@/lib/i18n'
import { Input } from '@/components/ui/Input'

/** Backend invite errors → current locale. */
function inviteErrorMessage(e: unknown, t: Translations): string {
  const msg = e instanceof Error ? e.message : ''
  if (msg === 'This number already has a Vatix account') return t.invites.errAlreadyUser
  if (msg === 'You cannot invite yourself') return t.invites.errSelf
  if (msg === 'Invites are not available right now') return t.invites.unavailable
  if (/phone/i.test(msg)) return t.invites.errPhone
  return authErrorMessage(e, t)
}

export default function InviteScreen() {
  const { t, locale } = useLocale()
  const I = t.invites
  const ar = locale === 'ar'
  const rowDir = ar ? ({ direction: 'ltr' as const, flexDirection: 'row-reverse' as const }) : null
  const colDir = ar ? ({ direction: 'rtl' as const }) : null
  const dirStyle = { writingDirection: ar ? ('rtl' as const) : ('ltr' as const), textAlign: 'auto' as const }
  const { colors } = useTheme()
  const styles = useStyles()

  const [data, setData] = useState<MyInvites | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [phone, setPhone] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  const load = useCallback(async () => {
    try {
      setData(await getMyInvites())
      setLoadFailed(false)
    } catch {
      setLoadFailed(true)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function send() {
    const digits = phone.replace(/\D/g, '')
    if (digits.length < 10) {
      setError(I.errPhone)
      return
    }
    setError('')
    setSending(true)
    try {
      const res = await createInvite(phone.trim())
      await Linking.openURL(res.waUrl)
      setPhone('')
      load()
    } catch (e) {
      setError(inviteErrorMessage(e, t))
    } finally {
      setSending(false)
    }
  }

  async function copyCode() {
    if (!data) return
    await Clipboard.setStringAsync(data.code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const capLeft = data ? inviteCapLeft(data) : null
  const capReached = capLeft === 0

  const reasonLabel = (r: string | null) =>
    r === 'phone_used' ? I.reasonPhoneUsed
      : r === 'not_verified' ? I.reasonNotVerified
        : r === 'monthly_cap' ? I.reasonMonthlyCap
          : r === 'other_inviter' ? I.reasonOtherInviter
            : null

  return (
    <DashboardLayout title={I.title}>
      <View style={colDir}>
        <Text style={[styles.heading, dirStyle]}>{I.title} 🎁</Text>
        <Text style={[styles.sub, dirStyle]}>{I.subtitle}</Text>
      </View>

      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator color={colors.heading} />
        </View>
      ) : loadFailed || !data ? (
        <View style={styles.loadingBox}>
          <Text style={[styles.mutedText, dirStyle]}>{t.serverError}</Text>
        </View>
      ) : !data.enabled ? (
        <View style={styles.loadingBox}>
          <Text style={[styles.mutedText, dirStyle]}>{I.unavailable}</Text>
        </View>
      ) : (
        <View style={styles.block}>
          <View style={[styles.card, colDir]}>
            <Text style={[styles.sectionTitle, dirStyle]}>{I.howTitle}</Text>
            {[
              I.step1,
              I.step2.replace('{leads}', String(data.leadsPerFriend)),
              I.step3.replace('{days}', String(data.inviteePromoDays)),
            ].map((s, i) => (
              <View key={i} style={[styles.stepRow, rowDir]}>
                <View style={styles.stepNum}>
                  <Text style={styles.stepNumText}>{i + 1}</Text>
                </View>
                <Text style={[styles.stepText, dirStyle]}>{s}</Text>
              </View>
            ))}
            <Text style={[styles.capNote, dirStyle]}>
              {data.monthlyCap > 0
                ? I.capNote.replace('{used}', String(data.usedThisMonth)).replace('{cap}', String(data.monthlyCap))
                : I.noCap}
            </Text>
          </View>

          {capReached ? (
            <View style={[styles.card, styles.cappedCard, rowDir]}>
              <Ionicons name="lock-closed-outline" size={20} color={colors.yellowText} />
              <Text style={[styles.cappedText, dirStyle]}>
                {I.capReached.replace('{cap}', String(data.monthlyCap))}
              </Text>
            </View>
          ) : (
          <View style={[styles.card, colDir]}>
            {data.monthlyCap > 0 ? (
              <Text style={[styles.capNote, dirStyle]}>
                {I.capHint
                  .replace('{cap}', String(data.monthlyCap))
                  .replace('{left}', String(capLeft))}
              </Text>
            ) : null}
            <Input
              label={I.phoneLabel}
              placeholder={I.phonePlaceholder}
              keyboardType="phone-pad"
              value={phone}
              onChangeText={(v) => {
                setPhone(v)
                if (error) setError('')
              }}
              error={error || undefined}
              maxLength={16}
            />
            <Pressable
              style={[styles.primaryCta, (sending || !phone.trim()) && styles.primaryCtaDisabled]}
              disabled={sending || !phone.trim()}
              onPress={send}
              accessibilityRole="button"
            >
              <Ionicons name="logo-whatsapp" size={18} color={colors.dk} />
              <Text style={styles.primaryCtaText}>{sending ? I.sending : I.send}</Text>
            </Pressable>
          </View>
          )}

          {capReached ? null : (
          <View style={[styles.card, colDir]}>
            <Text style={[styles.sectionTitle, dirStyle]}>{I.yourCode}</Text>
            <View style={[styles.codeRow, rowDir]}>
              <Text style={styles.code}>{data.code}</Text>
              <Pressable onPress={copyCode} style={styles.copyBtn} accessibilityRole="button" hitSlop={6}>
                <Ionicons name={copied ? 'checkmark' : 'copy-outline'} size={16} color={colors.dk} />
                <Text style={styles.copyText}>{copied ? I.copied : I.copy}</Text>
              </Pressable>
            </View>
            <Text style={[styles.mutedText, dirStyle]}>{I.codeHint}</Text>
          </View>
          )}

          <View style={[styles.statsRow, rowDir]}>
            {[
              [data.totals.sent, I.statsSent],
              [data.totals.joined, I.statsJoined],
              [data.totals.credits, I.statsCredits],
            ].map(([v, label]) => (
              <View key={String(label)} style={styles.statCard}>
                <Text style={styles.statValue}>{v}</Text>
                <Text style={[styles.statLabel, dirStyle]}>{label}</Text>
              </View>
            ))}
          </View>

          <Text style={[styles.sectionTitle, dirStyle, colDir]}>{I.recentTitle}</Text>
          {data.recent.length === 0 ? (
            <Text style={[styles.mutedText, dirStyle, colDir]}>{I.empty}</Text>
          ) : (
            data.recent.map((r) => {
              const reason = reasonLabel(r.rejectReason)
              const status =
                r.status === 'registered' ? I.statusRegistered
                  : r.status === 'rejected' ? I.statusRejected
                    : I.statusPending
              const tone =
                r.status === 'registered' && r.rewardCredits > 0 ? styles.toneGreen
                  : r.status === 'pending' ? styles.toneYellow
                    : styles.toneMuted
              return (
                <View key={r.id} style={[styles.inviteRow, rowDir]}>
                  <View style={[{ flex: 1 }, colDir]}>
                    <Text style={styles.invitePhone}>{r.phone}</Text>
                    {reason ? <Text style={[styles.mutedText, dirStyle]}>{reason}</Text> : null}
                  </View>
                  <View style={{ alignItems: 'center' }}>
                    <Text style={[styles.badge, tone]}>{status}</Text>
                    {r.rewardCredits > 0 ? (
                      <Text style={styles.earned}>{I.creditsEarned.replace('{n}', String(r.rewardCredits))}</Text>
                    ) : null}
                  </View>
                </View>
              )
            })
          )}
        </View>
      )}
    </DashboardLayout>
  )
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  heading: { fontFamily: fonts.bold, fontSize: 22, color: colors.heading, marginBottom: spacing.xs },
  sub: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted, lineHeight: 20, marginBottom: spacing.md },
  loadingBox: { paddingVertical: spacing.xl, alignItems: 'center', gap: spacing.sm },
  mutedText: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted, lineHeight: 18 },
  block: { gap: spacing.sm },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
  },
  sectionTitle: { fontFamily: fonts.semiBold, fontSize: 15, color: colors.heading, marginTop: spacing.xs },
  stepRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  stepNum: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.y,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepNumText: { fontFamily: fonts.bold, fontSize: 12, color: colors.dk, lineHeight: 16 },
  stepText: { flex: 1, fontFamily: fonts.regular, fontSize: 13, color: colors.text, lineHeight: 20 },
  capNote: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.yellowText },
  cappedCard: { alignItems: 'center', gap: spacing.sm, backgroundColor: colors.yellowBg },
  cappedText: { flex: 1, fontFamily: fonts.semiBold, fontSize: 13, color: colors.yellowText, lineHeight: 20 },
  primaryCta: {
    backgroundColor: colors.y,
    borderRadius: radius.md,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  primaryCtaDisabled: { opacity: 0.45 },
  primaryCtaText: { fontFamily: fonts.bold, fontSize: 15, color: colors.dk },
  codeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  code: { fontFamily: fonts.extraBold, fontSize: 24, color: colors.heading, letterSpacing: 1, writingDirection: 'ltr' },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.y,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  copyText: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.dk },
  statsRow: { flexDirection: 'row', gap: spacing.sm },
  statCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  statValue: { fontFamily: fonts.bold, fontSize: 20, color: colors.heading },
  statLabel: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  inviteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
  },
  invitePhone: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.heading, writingDirection: 'ltr' },
  badge: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    overflow: 'hidden',
  },
  toneGreen: { backgroundColor: colors.greenBg, color: colors.success },
  toneYellow: { backgroundColor: colors.yellowBg, color: colors.yellowText },
  toneMuted: { backgroundColor: colors.bg, color: colors.muted },
  earned: { fontFamily: fonts.bold, fontSize: 12, color: colors.success, marginTop: 2 },
})

const themedStyles = { light: makeStyles(lightColors), dark: makeStyles(darkColors) }

function useStyles() {
  return themedStyles[useTheme().mode]
}
