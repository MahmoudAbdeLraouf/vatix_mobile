import type { IosProductType } from './iap'

// App Store product IDs. Must match the SKUs configured in App Store Connect
// exactly. Reverse-DNS off the iOS bundle identifier (com.vatix.app).
export const SKU_SUBSCRIPTION_STORE = 'com.vatix.app.subscription.store'
export const SKU_PROMOTION_1AD = 'com.vatix.app.promo.1ad'
export const SKU_PROMOTION_3ADS = 'com.vatix.app.promo.3ads'
export const SKU_PROMOTION_5ADS = 'com.vatix.app.promo.5ads'
export const SKU_SLOTS_1 = 'com.vatix.slots.1'
export const SKU_SLOTS_5 = 'com.vatix.slots.5'
export const SKU_SLOTS_10 = 'com.vatix.slots.10'
export const SKU_OFFERS_50 = 'com.vatix.offers.50'
export const SKU_OFFERS_100 = 'com.vatix.offers.100'
export const SKU_LEADS_4 = 'com.vatix.leads.4'
export const SKU_LEADS_10 = 'com.vatix.leads.10'
export const SKU_LEADS_20 = 'com.vatix.leads.20'
export const SKU_PRO_MONTHLY = 'com.vatix.pro.monthly'

// Backend PaymentType values (mirrors PaymentType in vatix_backend
// src/payments/entities/payment.entity.ts). The verify endpoint keys off these
// to record the Payment row and grant entitlement.
export type BackendPaymentType =
  | 'subscription_store'
  | 'promotion_1ad'
  | 'promotion_3ads'
  | 'promotion_5ads'
  | 'client_slot_bundle'
  | 'client_offer_pack'
  | 'promotion_store'
  | 'lead_pack'
  | 'subscription_pro'
  | 'promotion_request'

export type IapProduct = {
  sku: string
  type: IosProductType
  paymentType: BackendPaymentType
  // Consumables (promotions) must be finished with isConsumable=true so they
  // can be repurchased. Subscriptions are non-consumable and finished with false.
  isConsumable: boolean
}

export const IAP_PRODUCTS: Record<string, IapProduct> = {
  [SKU_SUBSCRIPTION_STORE]: {
    sku: SKU_SUBSCRIPTION_STORE,
    type: 'subs',
    paymentType: 'subscription_store',
    isConsumable: false,
  },
  [SKU_PROMOTION_1AD]: {
    sku: SKU_PROMOTION_1AD,
    type: 'in-app',
    paymentType: 'promotion_1ad',
    isConsumable: true,
  },
  [SKU_PROMOTION_3ADS]: {
    sku: SKU_PROMOTION_3ADS,
    type: 'in-app',
    paymentType: 'promotion_3ads',
    isConsumable: true,
  },
  [SKU_PROMOTION_5ADS]: {
    sku: SKU_PROMOTION_5ADS,
    type: 'in-app',
    paymentType: 'promotion_5ads',
    isConsumable: true,
  },
  [SKU_SLOTS_1]: {
    sku: SKU_SLOTS_1,
    type: 'in-app',
    paymentType: 'client_slot_bundle',
    isConsumable: true,
  },
  [SKU_SLOTS_5]: {
    sku: SKU_SLOTS_5,
    type: 'in-app',
    paymentType: 'client_slot_bundle',
    isConsumable: true,
  },
  [SKU_SLOTS_10]: {
    sku: SKU_SLOTS_10,
    type: 'in-app',
    paymentType: 'client_slot_bundle',
    isConsumable: true,
  },
  [SKU_OFFERS_50]: {
    sku: SKU_OFFERS_50,
    type: 'in-app',
    paymentType: 'client_offer_pack',
    isConsumable: true,
  },
  [SKU_OFFERS_100]: {
    sku: SKU_OFFERS_100,
    type: 'in-app',
    paymentType: 'client_offer_pack',
    isConsumable: true,
  },
  [SKU_LEADS_4]: {
    sku: SKU_LEADS_4,
    type: 'in-app',
    paymentType: 'lead_pack',
    isConsumable: true,
  },
  [SKU_LEADS_10]: {
    sku: SKU_LEADS_10,
    type: 'in-app',
    paymentType: 'lead_pack',
    isConsumable: true,
  },
  [SKU_LEADS_20]: {
    sku: SKU_LEADS_20,
    type: 'in-app',
    paymentType: 'lead_pack',
    isConsumable: true,
  },
}

export const SUBSCRIPTION_SKUS: string[] = [
  SKU_SUBSCRIPTION_STORE,
]

export const PROMOTION_SKUS: string[] = [
  SKU_PROMOTION_1AD,
  SKU_PROMOTION_3ADS,
  SKU_PROMOTION_5ADS,
]

export const SLOT_SKUS: string[] = [
  SKU_SLOTS_1,
  SKU_SLOTS_5,
  SKU_SLOTS_10,
]

export const OFFER_SKUS: string[] = [
  SKU_OFFERS_50,
  SKU_OFFERS_100,
]

export const LEAD_SKUS: string[] = [
  SKU_LEADS_4,
  SKU_LEADS_10,
  SKU_LEADS_20,
]

export function getIapProduct(sku: string): IapProduct | undefined {
  return IAP_PRODUCTS[sku]
}

// The store-promotion SKU is configured at runtime (site setting
// `storePromotionAppleProductId`), so it is not part of the static IAP_PRODUCTS
// map. It is a consumable: it can be bought again to extend the promotion.
export function storePromotionIapProduct(sku: string): IapProduct {
  return { sku, type: 'in-app', paymentType: 'promotion_store', isConsumable: true }
}

// Urgent buyer request (site setting `requestPromotionAppleProductId`, served as
// /bro/status requestPromotion.appleProductId). Consumable: buying again extends it.
export function requestPromotionIapProduct(sku: string): IapProduct {
  return { sku, type: 'in-app', paymentType: 'promotion_request', isConsumable: true }
}

// The Pro SKU is configured at runtime too (site setting `proAppleProductId`,
// served as offers.monthly.appleProductId). Auto-renewing subscription.
export function proIapProduct(sku: string): IapProduct {
  return { sku, type: 'subs', paymentType: 'subscription_pro', isConsumable: false }
}

export function promotionSkuForCount(count: 1 | 3 | 5): string {
  if (count === 5) return SKU_PROMOTION_5ADS
  if (count === 3) return SKU_PROMOTION_3ADS
  return SKU_PROMOTION_1AD
}

export function slotSkuForCount(count: 1 | 5 | 10): string {
  if (count === 10) return SKU_SLOTS_10
  if (count === 5) return SKU_SLOTS_5
  return SKU_SLOTS_1
}

export function offerSkuForCount(count: 50 | 100): string {
  return count === 100 ? SKU_OFFERS_100 : SKU_OFFERS_50
}

// EGP prices matching the tiers configured in App Store Connect.
// Why: Apple takes ~25.4% commission in Egypt (proceeds/customerPrice ≈ 0.7456),
// so tiers are chosen where proceeds roughly equal the backend price
// (150/390/500 promo). The store subscription is priced at 450 like web/Android
// (Apple fee absorbed, 2026-12-16). These values are the UI fallback whenever
// StoreKit is unreachable (Expo Go, dev builds, offline, or before an SKU is
// Approved) — they prevent sticker-shock later when the App Store price replaces them.
export const IOS_FALLBACK_PRICE_EGP: Record<string, number> = {
  [SKU_SUBSCRIPTION_STORE]: 450,
  [SKU_PROMOTION_1AD]: 199.99,
  [SKU_PROMOTION_3ADS]: 519.99,
  [SKU_PROMOTION_5ADS]: 699.99,
  [SKU_SLOTS_1]: 40,
  [SKU_SLOTS_5]: 150,
  [SKU_SLOTS_10]: 250,
  [SKU_OFFERS_50]: 200,
  [SKU_OFFERS_100]: 300,
  // Lead packs: same price as web/Android (50/100/150); Apple fee absorbed (2026-12-13).
  [SKU_LEADS_4]: 49.99,
  [SKU_LEADS_10]: 99.99,
  [SKU_LEADS_20]: 149.99,
  [SKU_PRO_MONTHLY]: 249.99,
}

export function iosFallbackDisplayPrice(sku: string): string | undefined {
  const v = IOS_FALLBACK_PRICE_EGP[sku]
  return v === undefined ? undefined : `${v} EGP`
}
