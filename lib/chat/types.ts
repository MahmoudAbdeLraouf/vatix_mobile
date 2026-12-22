// Mirrors vatix_backend/src/chat/message-view.ts and chat.service.ts.
// Kept free of runtime code and path aliases so node's type-stripping test runner can import it.

export type ChatAttachment = {
  id: number
  kind: 'image' | 'voice'
  url: string
  thumbUrl: string | null
  width: number | null
  height: number | null
  durationMs: number | null
  waveform: number[] | null
  position: number
}

export type ChatMessageType = 'text' | 'image' | 'voice' | 'offer'

export type BroStep = 'ask' | 'form' | 'thanks' | 'sold_confirm' | 'price_update'

export type ChatMessage = {
  id: number
  conversationId: number
  senderId: number
  type: ChatMessageType
  /** Always non-empty for image/voice (legacy-client text). */
  content: string
  /** Raw stored text (image caption / text body). */
  caption: string
  attachments: ChatAttachment[]
  clientMsgId: string | null
  isRead: boolean
  meta: {
    bro?: { inquiryId: number; step: BroStep; actions: string[] }
    /** «اعرض سعرك» offer; null on a locked offer (amount hidden until the seller unlocks). */
    offer?: { amount: number; listPrice: number }
  } | null
  /** Buyer message the seller hasn't unlocked yet: content is a server placeholder, attachments stripped. */
  locked?: boolean
  /** With `locked`: real buyer content shown as a lead preview (contacts masked, no attachments). */
  preview?: boolean
  /** ISO string over JSON. */
  createdAt: string
}

/** Paid-leads state of a conversation, as seen by the viewer (null status = not a lead / legacy / free). */
export type LeadInfo = {
  status: 'locked' | 'unlocked' | null
  unlockSource: 'free' | 'credit' | 'store' | 'promoted' | null
  creditsLeft: number
  freeLeft: number
}

/**
 * A file picked/recorded locally and not yet confirmed by the server. `uri` is a local
 * `file://` (or `ph://`) uri from the picker / recorder: nothing to free once the bubble is
 * confirmed. `mergeMessages` drops confirmed pending bubbles (and their local files).
 */
export type LocalUpload = {
  uri: string
  mime: string
  kind: 'image' | 'voice'
  width?: number
  height?: number
  durationMs?: number
  waveform?: number[]
}

/** Optimistic message: negative temp `id` until the server echo replaces it. */
export type LocalMessage = ChatMessage & {
  localState?: 'sending' | 'failed'
  localFiles?: LocalUpload[]
}

export type ChatProductSummary = {
  id: number
  slug: string | null
  title: string
  image: string | null
  ownerId: number
}

export type ChatOtherUser = {
  id: number
  displayName: string
  isBro: boolean
  isStore: boolean
  logo: string | null
}

export type InboxItem = {
  id: number
  productId: number | null
  product: ChatProductSummary | null
  createdAt: string
  updatedAt: string
  otherUser: ChatOtherUser
  lastMessage: {
    id: number
    type: ChatMessageType
    content: string
    senderId: number
    createdAt: string
    isRead: boolean
    locked?: boolean
  } | null
  unreadCount: number
  lead?: LeadInfo | null
}

export type InboxPage = { items: InboxItem[]; nextCursor: string | null }

/** Conversation as returned alongside a page of messages (entity fields + product + otherUser). */
export type ChatConversation = {
  id: number
  user1Id: number
  user2Id: number
  productId: number | null
  lastMessageId: number | null
  /** Where the conversation was started from (null on historical rows). */
  platform: 'web' | 'mobile' | null
  appPlatform: 'web' | 'ios' | 'android' | null
  createdAt: string
  updatedAt: string
  product: ChatProductSummary | null
  otherUser: ChatOtherUser
  lead?: LeadInfo | null
  /** Buyer-only "I'm in a hurry" nudge state; null when not offered. */
  urgent?: UrgentInfo | null
}

export type UrgentInfo = { available: boolean; availableAt: string | null; requested: boolean }

export type QuickReply = { ar: string; en: string }

export type TypingKind = 'text' | 'voice'

/** Server -> client socket events. */
export type ChatEventMap = {
  'message:new': { message: ChatMessage; conversation: InboxItem }
  'conversation:updated': { conversation: InboxItem }
  'unread:count': { count: number }
  typing: { conversationId: number; userId: number; kind: TypingKind; on: boolean }
  presence: { userId: number; online: boolean }
}
