import { authFetch, authPost } from './auth'

export type InviteStatus = 'pending' | 'registered' | 'rejected'
export type InviteRejectReason = 'phone_used' | 'not_verified' | 'other_inviter' | 'monthly_cap' | 'disabled'

export type MyInvites = {
  enabled: boolean
  leadsPerFriend: number
  monthlyCap: number
  inviteePromoDays: number
  usedThisMonth: number
  code: string
  link: string
  totals: { sent: number; joined: number; credits: number }
  recent: {
    id: number
    phone: string
    status: InviteStatus
    rejectReason: InviteRejectReason | null
    rewardCredits: number
    createdAt: string
  }[]
}

export type CreateInviteResult = { code: string; link: string; message: string; waUrl: string }

export function getMyInvites(): Promise<MyInvites | null> {
  return authFetch<MyInvites>('/invites/me')
}

export function createInvite(phone: string): Promise<CreateInviteResult> {
  return authPost<CreateInviteResult>('/invites', { phone })
}

/** Rewarded invites left this month; `null` when there is no monthly cap. */
export function inviteCapLeft(d: Pick<MyInvites, 'monthlyCap' | 'usedThisMonth'>): number | null {
  if (d.monthlyCap <= 0) return null
  return Math.max(0, d.monthlyCap - d.usedThisMonth)
}
