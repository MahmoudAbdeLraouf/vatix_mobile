export type Locale = 'ar' | 'en'

export interface Translations {
  // Common
  appName: string
  loading: string
  error: string
  retry: string
  guestNudgeTitleCategory: string
  guestNudgeTitle: string
  guestNudgeCta: string
  guestNudgeClose: string
  cancel: string
  save: string
  delete: string
  edit: string
  done: string
  back: string
  next: string
  search: string
  filter: string
  all: string
  seeAll: string
  noResults: string
  expiredListing: string
  expiredListingHint: string
  expiredStore: string
  expiredStoreHint: string
  backToListings: string
  confirm: string
  yes: string
  no: string
  // Auth
  login: string
  logout: string
  register: string
  phone: string
  password: string
  or: string
  confirmPassword: string
  forgotPassword: string
  dontHaveAccount: string
  alreadyHaveAccount: string
  loginTitle: string
  loginSubtitle: string
  registerTitle: string
  registerSubtitle: string
  registerShopHint: string
  iAmClient: string
  iAmStore: string
  // Client signup
  firstName: string
  lastName: string
  contactPhone: string
  createClientAccount: string
  // Store signup
  storeName: string
  // OTP
  otpTitle: string
  otpSubtitle: string
  otpCode: string
  resendCode: string
  otpViaWhatsapp: string
  verify: string
  // Tabs
  home: string
  products: string
  stores: string
  dashboard: string
  moreTab: string
  // Home
  featured: string
  featuredStores: string
  clientRequests: string
  latestProducts: string
  welcomeBack: string
  categories: string
  // Products
  addProduct: string
  productTitle: string
  addPhotos: string
  publish: string
  selectCategory: string
  selectBrand: string
  selectLocation: string
  price: string
  condition: string
  conditionNew: string
  conditionUsed: string
  conditionUsedExcellent: string
  conditionUsedGood: string
  conditionUsedAcceptable: string
  category: string
  brand: string
  location: string
  description: string
  productDetails: string
  callSeller: string
  whatsappSeller: string
  startChat: string
  chatSubtitle: string
  shareProduct: string
  similarProducts: string
  // Safety tips (shown on product detail)
  safetyTipsTitle: string
  safetyTipsIntro: string
  safetyInspectDevice: string
  safetyMeetPublic: string
  safetyVerifyBeforePay: string
  safetyNeverShareOtp: string
  safetyReportSuspicious: string
  // Store
  followStore: string
  unfollowStore: string
  storeProducts: string
  contactStore: string
  storeWebsite: string
  websiteSubtitle: string
  // Dashboard
  myAds: string
  favorites: string
  following: string
  messages: string
  profile: string
  settings: string
  subscription: string
  plansPricing: string
  wallet: string
  analytics: string
  branches: string
  promotions: string
  invoices: string
  buySlotsNav: string
  buyOffersNav: string
  promoteStoreNav: string
  sectionActivity: string
  sectionAccount: string
  sectionGeneral: string
  // Misc
  currency: string
  egp: string
  from: string
  to: string
  sortBy: string
  sortNewest: string
  sortOldest: string
  sortPriceAsc: string
  sortPriceDesc: string
  clearFilters: string
  // Forgot password
  forgotPasswordTitle: string
  forgotPasswordSubtitle: string
  newPassword: string
  resetPassword: string
  passwordResetSuccess: string
  // Guest
  continueAsGuest: string
  loginRequired: string
  loginToAccess: string
  // Favorites
  addToFavorites: string
  removeFromFavorites: string
  favoritesHeroTitle: string
  favoritesHeroSubtitle: string
  favoritesEmptyTitle: string
  favoritesEmptySubtitle: string
  browseProducts: string
  view: string
  // showPhone
  showPhone: string
  // Notifications
  notifications: string
  noNotifications: string
  markAllRead: string
  // Following
  noFollowing: string
  followingHeroTitle: string
  followingHeroSubtitle: string
  followingEmptyTitle: string
  followingEmptySubtitle: string
  browseStores: string
  visitStore: string
  individualSeller: string
  // Promo banners
  promoGeekoTitle: string
  promoGeekoSubtitle: string
  promoGeekoCta: string
  promoAskTitle: string
  promoAskSubtitle: string
  promoAskCta: string
  promoOpenTitle: string
  promoOpenSubtitle: string
  promoOpenCta: string
  promoAddTitle: string
  promoAddSubtitle: string
  promoAddCta: string
  // Upgrade banner
  upgradeBannerTitle: string
  upgradeBannerSubtitle: string
  // Home sections
  featuredProducts: string
  brands: string
  allStores: string
  // Settings
  language: string
  darkMode: string
  // Messages
  typeMessage: string
  send: string
  noConversations: string
  noConversationMessages: string
  startConversation: string
  aboutProduct: string
  store: string
  user: string
  you: string
  generalChat: string
  // Errors
  requiredField: string
  invalidPhone: string
  phoneTaken: string
  otpCodeInvalid: string
  otpCodeExpired: string
  otpTooManyAttempts: string
  passwordTooShort: string
  passwordMismatch: string
  serverError: string
  networkError: string
  errorRetryHint: string
  forbiddenTitle: string
  forbiddenSubtitle: string
  notFoundHint: string
  unauthorizedError: string
  sessionExpiredError: string
  accountDeletionError: string
  walletNotAvailable: string
  iapProductUnavailable: string
  phoneRequired: string
  unsupportedOperation: string
  submissionFailed: string
  fillRequiredFields: string
  messageTooShort: string
  somethingWentWrong: string
  subscriptionExpiredCannotEdit: string
  failedToLoadProduct: string
  waitForUploadsToFinish: string
  maxAdsReached: (n: number) => string
  uploadFailed: string
  someImagesFailedUpload: string
  sessionExpiredLogIn: string
  permissionRequired: string
  allowPhotoAccess: string
  passwordUpdated: string
  settingsSaved: string
  enterPasswordToConfirm: string
  // Success
  registrationSuccess: string
  productAdded: string
  profileUpdated: string
  // Home hero
  heroBadge: string
  heroTitle: string
  heroSub: string
  heroSearchPlaceholder: string
  heroSearchBtn: string
  postFreeAd: string
  browseAll: string
  noAds: string
  // Hero stats
  activeAds: string
  verifiedStoresLabel: string
  usersLabel: string
  // Upgrade banner extended
  upgFeat1: string
  upgFeat2: string
  upgFeat3: string
  upgFeat4: string
  viewPlans: string
  // Store card
  visit: string
  // Coming soon banner
  appComingSoonBadge: string
  appComingSoonTitle: string
  appComingSoonSub: string
  // Dashboard shell
  dashboardHome: string
  welcomeName: string
  newProductCta: string
  quickStats: string
  instapayPendingTitle: string
  instapayPendingSubtitle: string
  pendingUpgradeTitle: string
  pendingUpgradeSubtitle: string
  upgClientToStoreTitle: string
  upgClientToStoreSubtitle: string
  manageSubscription: string
  storeInfo: string
  about: string
  viewMore: string
  viewLess: string
  chooseNumber: string
  mainPhone: string
  share: string
  socialMedia: string
  categoriesBrands: string
  promote: string
  menu: string
  close: string
  // Store share dialog
  storeShareTitle: string
  storeShareDescription: string
  storeShareUrlLabel: string
  storeShareCopy: string
  storeShareCopied: string
  storeShareShare: string
  storeShareGotIt: string
  storeShareText: (name: string) => string
  // Profile screen
  personalInfo: string
  changePhoto: string
  uploading: string
  photoUpdated: string
  photoUpdateFailed: string
  // Phase 4 — Subscription
  currentPlan: string
  trialActive: string
  activePlan: string
  expiredPlan: string
  freeClientPlan: string
  standardStorePlan: string
  trialEndsIn: string
  daysRemaining: string
  daysLeftLabel: string
  upgradeToStore: string
  upgradeNow: string
  cancelSubscription: string
  cancelStore: string
  cancelStoreConfirm: string
  cancelReasonPrompt: string
  cancelReasonRequired: string
  cancelReasonDetailRequired: string
  cancelReasonNext: string
  cancelReasonSummaryLabel: string
  cancelReasonExpensive: string
  cancelReasonNoLead: string
  cancelReasonWrongAccount: string
  cancelReasonNoNeed: string
  cancelReasonNeedFeature: string
  cancelReasonOther: string
  cancelReasonNeedFeatureDetail: string
  cancelReasonOtherDetail: string
  renewNow: string
  freeTrialBadge: string
  freeMonthFirst: string
  expiresOn: string
  paymentMethod: string
  choosePaymentMethod: string
  payWithCard: string
  payWithInstapay: string
  payWithWallet: string
  walletBalance: string
  insufficientBalance: string
  paymentSuccess: string
  paymentFailed: string
  paymentPending: string
  subscriptionHistory: string
  paymentHistory: string
  noHistory: string
  subUpgradeKicker: string
  subUpgradeTitle: string
  subCurrentClient: string
  subBenefitUnlimitedAds: string
  subBenefitUnlimitedOffers: string
  subBenefitStorePage: string
  subBenefitStats: string
  subUpgradeCta: string
  subTrialNote: string
  subStatusActive: string
  subStatusTrial: string
  subStatusExpiring: string
  subDaysLeft: string
  subEndsOn: string
  subRenewNow: string
  subRenewKeepsDays: string
  subAutoRenewTitle: string
  subAutoRenewWallet: string
  subAutoRenewIos: string
  subWalletYourBalance: string
  subWalletEnough: string
  subWalletShort: string
  subExpiringTitle: string
  subExpiringWalletShort: string
  subExpiringBody: string
  subTopupTip: string
  subCancelLink: string
  // Phase 4 — Wallet
  topUp: string
  topUpWallet: string
  topUpAmount: string
  amountLabel: string
  totalToppedUp: string
  totalSpent: string
  transactionHistory: string
  noTransactions: string
  minTopupAmount: string
  presetAmount: string
  // Phase 4 — Promotions
  promotionBundles: string
  activePromotions: string
  purchasedBundles: string
  selectBundle: string
  selectProduct: string
  promoteNow: string
  promotedUntil: string
  bundleAds: string
  bundleDuration: string
  bundleUsed: string
  bundleRemaining: string
  noBundles: string
  noPromotedProducts: string
  chooseProductToPromote: string
  promoteStep1: string
  promoteStep2: string
  promoteStep3: string
  promoteStep4: string
  promoteStep5: string
  // Phase 4 — Analytics
  totalProducts: string
  activeProducts: string
  totalViews: string
  totalReach: string
  totalPhoneClicks: string
  totalWhatsappClicks: string
  totalChatContacts: string
  totalContact: string
  storeContacts: string
  storeContactsHint: string
  totalFavorites: string
  viewsRange: string
  last7Days: string
  last14Days: string
  last30Days: string
  viewsByDay: string
  reachByDay: string
  productsPerformance: string
  noAnalyticsData: string
  // Phase 4 — Invoices
  invoiceType: string
  invoiceAmount: string
  invoiceStatus: string
  invoiceMethod: string
  invoiceDate: string
  invoiceId: string
  filterAll: string
  filterSubscriptions: string
  filterPromotions: string
  // Phase 4 — InstaPay
  uploadScreenshot: string
  buyerPhone: string
  buyerPhoneHint: string
  submitPayment: string
  instapayAccountLabel: string
  instapayNameLabel: string
  instapayInstructions: string
  instapaySubmitted: string
  screenshotRequired: string
  // Phase 4 — Mobile Wallet
  payWithMobileWallet: string
  mobileWalletAccountLabel: string
  mobileWalletNameLabel: string
  mobileWalletInstructions: string
  mobileWalletSubmitted: string
  mobileWalletPendingTitle: string
  mobileWalletPendingSubtitle: string
  // Phase 4 — Upgrade modal
  newStoreInfo: string
  storeType: string
  storeTypeStore: string
  clientDescription: string
  storeDescription: string
  storeLogo: string
  storeCover: string
  planCost: string
  monthlyBilling: string
  monthly: string
  yearly: string
  perMonthSuffix: string
  perYearSuffix: string
  fromPricePrefix: string
  paymentSuccessBody: string
  paymentPendingBody: string
  continueToStore: string
  // Update prompt
  updateRequiredTitle: string
  updateRequiredBody: string
  updateAvailableTitle: string
  updateAvailableBody: string
  updateNow: string
  updateLater: string
  // Reviews
  reviews: string
  noReviewsYet: string
  addReview: string
  editReview: string
  saveReview: string
  savingReview: string
  deleteReview: string
  reviewCommentPlaceholder: string
  selectStars: string
  reviewSaved: string
  reviewDeleted: string
  reviewSaveError: string
  signInToReview: string
  signIn: string
  starPoor: string
  starFair: string
  starGood: string
  starVeryGood: string
  starExcellent: string
  minutesAgo: (n: number) => string
  hoursAgo: (n: number) => string
  daysAgo: (n: number) => string
  reviewsCount: (n: number) => string
  // Onboarding
  onboarding: {
    skip: string
    next: string
    back: string
    getStarted: string
    slide1: { title: string; desc: string }
    slide2: { title: string; desc: string }
    slide3: { title: string; desc: string }
  }
  // User-action dialogs
  storeLogoDialog: {
    title: string
    body: string
    dismiss: string
    cta: string
  }
  addProductDialog: {
    title: string
    body: string
    dismiss: string
    cta: string
  }
  importProducts: {
    chooserTitle: string
    chooserSubtitle: string
    optManual: string
    optShopify: string
    optEasyOrders: string
    optExcel: string
    backToOptions: string
    bulkImportCta: string
    bulkImportTitle: string
    backToMyAds: string
    shopifyTitle: string
    easyOrdersTitle: string
    excelTitle: string
    loading: string
    connectedSince: string
    disconnect: string
    disconnectConfirmTitle: string
    disconnectConfirmBody: string
    cancel: string
    defaultCategory: string
    defaultBrand: string
    defaultsHint: string
    category: string
    brand: string
    selectCategory: string
    selectBrand: string
    removeRow: string
    rowLabel: string
    noTitle: string
    currency: string
    rowsCount: string
    noRows: string
    skippedExisting: string
    errorsHeading: string
    loadMore: string
    confirmBtn: string
    saving: string
    importedTitle: string
    importedBody: string
    pickCategoryForEachRow: string
    pickBrandForEachRow: string
    fixErrors: string
    loadFailed: string
    saveFailed: string
    rateLimited: string
    categoryNotFound: string
    brandNotFound: string
    capReached: string
    capReachedError: string
    capReachedErrorApplicant: string
    capTitle: string
    capUsed: string
    capRemaining: string
    capFull: string
    capHint: string
    capBuySlots: string
    capConvertStore: string
    capStoreTrialHint: string
    ok: string
    shopLabel: string
    shopPlaceholder: string
    shopHint: string
    shopInvalid: string
    shopConnectBtn: string
    shopConnectedTo: string
    shopLoadBtn: string
    shopReconnectNeeded: string
    shopFirstBatchHint: string
    eoConnectLabel: string
    eoApiKeyLabel: string
    eoApiKeyPlaceholder: string
    eoApiKeyRequired: string
    eoConnectBtn: string
    eoConnected: string
    eoLoadBtn: string
    eoReconnectNeeded: string
    eoInvalidKey: string
    eoMissingPermission: string
    eoUpstreamError: string
    eoStepsTitle: string
    eoStep1: string
    eoStep2: string
    eoStep3: string
    eoStep4: string
    eoStep5: string
    eoOpenDashboard: string
    excelSubtitle: string
    excelPickBtn: string
    excelChangeFile: string
    excelTemplate: string
    excelTemplateHint: string
    excelXlsUnsupported: string
    excelUnsupported: string
    excelReadFailed: string
    excelEmpty: string
    mapHeading: string
    mapTitle: string
    mapDescription: string
    mapPrice: string
    mapImages: string
    mapNone: string
    mapPlaceholder: string
    mapRequiredHint: string
    previewBtn: string
    uploadFailed: string
  }
  subscriptionExpiring: {
    title: string
    body: string
    walletBalance: string
    topUpCta: string
    laterCta: string
  }
  usePromoCreditsDialog: {
    title: string
    body: string
    creditsLabel: string
    cta: string
    dismiss: string
  }
  storeVerifyDialog: {
    title: string
    badge: string
    body: string
    cta: string
    dismiss: string
  }
  storeCategoriesBrandsDialog: {
    title: string
    hookLine: string
    body: string
    cta: string
    dismiss: string
  }
  categoriesBrandsPage: {
    headline: string
    description: string
    loading: string
    categoriesLabel: string
    brandsLabel: string
    selectedLabel: string
    noCategories: string
    noBrands: string
    saveButton: string
    saving: string
    savedSuccess: string
    saveError: string
  }
  rateApp: {
    title: string
    body: string
    positiveCta: string
    negativeCta: string
  }
  chat: {
    quickReplies: string
    photosSelected: string
    photo: string
    photos: string
    voiceMessage: string
    recording: string
    micDenied: string
    notSent: string
    urgentButton: string
    urgentSending: string
    urgentSent: string
    urgentFailed: string
    typing: string
    recordingVoice: string
    online: string
    loadOlder: string
    uploadFailed: string
    tooManyImages: string
    updateToListen: string
    attach: string
    camera: string
    gallery: string
    addCaption: string
    cameraDenied: string
    tooLarge: string
    removePhoto: string
    slideToCancel: string
    holdToRecord: string
    recordVoice: string
    discardVoice: string
    sendVoice: string
    playVoice: string
    pauseVoice: string
    playbackSpeed: string
  }
  offer: {
    button: string
    offered: string
    title: string
    listPrice: string
    yourPrice: string
    minLine: string
    send: string
    hint: string
    tooLow: string
    tooHigh: string
    askingChip: string
    exists: string
    bubbleTitle: string
    locked: string
  }
  leads: {
    lockedMessage: string
    lockedHint: string
    newBuyer: string
    bannerTitle: string
    bannerFree: string
    bannerCredits: string
    unlock: string
    unlocking: string
    buyPack: string
    orPro: string
    openedFree: string
    openedCredit: string
    unlockFailed: string
    filterLocked: string
    filterAll: string
    counter: string
    resetsOn: string
    pageTitle: string
    pageIntro: string
    owned: string
    freeLeft: string
    never: string
    none: string
    loadFailed: string
    leadsWord: string
    packSub: string
    pendingBody: string
    walletBody: string
    unlockedAfterBuy: string
    backToChat: string
    backToInbox: string
    storeUpgradeTitle: string
    storeUpgradeBody: string
    storeUpgradeCta: string
    menu: string
    introTitle: string
    introBody: string
    introOk: string
    dailyCap: string
  }
  invites: {
    menu: string
    cardTitle: string
    cardBody: string
    title: string
    subtitle: string
    unavailable: string
    howTitle: string
    step1: string
    step2: string
    step3: string
    capNote: string
    noCap: string
    capHint: string
    capReached: string
    phoneLabel: string
    phonePlaceholder: string
    send: string
    sending: string
    yourCode: string
    codeHint: string
    copy: string
    copied: string
    statsSent: string
    statsJoined: string
    statsCredits: string
    recentTitle: string
    empty: string
    statusPending: string
    statusRegistered: string
    statusRejected: string
    reasonPhoneUsed: string
    reasonNotVerified: string
    reasonMonthlyCap: string
    reasonOtherInviter: string
    errAlreadyUser: string
    errSelf: string
    errPhone: string
    giftTitle: string
    giftApplied: string
    giftPending: string
    codeLabel: string
    haveCode: string
    creditsEarned: string
  }
  buySlots: {
    navLabel: string
    heading: string
    description: string
    extraSlotsOwned: string
    permanentSlot: string
    walletBalance: string
    loading: string
    noBundles: string
    perSlotPermanent: string
    buyArrow: string
    extraSlotsPermanentSuffix: string
    capReachedTitle: string
    capReachedBody: string
    capReachedCta: string
    choosePaymentMethod: string
    payWithWallet: string
    payWithWalletNote: string
    insufficientWallet: string
    instantTransfer: string
    mobileWallet: string
    walletsListed: string
    applePayCta: string
    applePayProcessing: string
    cancelPayment: string
    yourPhone: string
    phonePlaceholder: string
    transferReceiptPhoto: string
    imageHint: string
    sendReceipt: string
    submitting: string
    missingScreenshot: string
    missingPhone: string
    requestReceivedTitle: string
    withinHours: string
    finishAfterApproval: string
    addListing: string
    buyAnotherPack: string
    paymentSuccessTitle: string
    walletDeductedBody: string
    appleSuccessBody: string
    extraSlotsOwnedLabel: string
    remainingWalletBalance: string
    redirectingToListing: string
    continueImporting: string
    redirectingToImport: string
    finishImportAfterApproval: string
    paymentFailed: string
  }
  promoteStore: {
    heading: string
    description: string
    offerSummary: string
    activeUntil: string
    notPromoted: string
    loadError: string
    retry: string
    storesOnly: string
    renewFirst: string
    unavailable: string
    promoteAgain: string
    promotedUntilLabel: string
    withinHours: string
    walletDeductedBody: string
    appleSuccessBody: string
    backToDashboard: string
    productsCount: string
    firstBadge: string
    featuredBadge: string
    stageTitle: string
    stageTitleEm: string
    stageSub: string
    equationTitle: string
    last30: string
    eqViews: string
    eqContact: string
    eqSales: string
    eqProfit: string
    eqBoost: string
    eqBoostGeneric: string
    viewsTitle: string
    axisFrom: string
    axisToday: string
    viewsToday: string
    whereTitle: string
    swipeHint: string
    place1Title: string
    place1Sub: string
    place2Title: string
    place2Sub: string
    place3Title: string
    place3Sub: string
    ticketTitle: string
    perDayUnit: string
    dayUnit: string
    ticketHint: string
    ctaPromote: string
    trustLine: string
    liveNow: string
    daysLeft: string
    promotedTitle: string
    promotedTitleEm: string
    runningUntil: string
    extendTitle: string
    extendPlus: string
    legendElapsed: string
    legendLeft: string
    legendAdded: string
    extendNote: string
    ctaExtend: string
    newEndLine: string
    reviewNote: string
  }
  expiredRecovery: {
    title: string
    subtitle: string
    optionInstapayTitle: string
    optionInstapayDesc: string
    optionConvertTitle: string
    optionConvertDesc: string
    convertConfirmTitle: string
    convertConfirmBody: string
    convertBtn: string
    converting: string
    back: string
    close: string
    instapayTitle: string
    instapayAccount: string
    instapayAmount: string
    instapayInstructions: string
    buyerPhone: string
    buyerPhonePlaceholder: string
    screenshot: string
    submitInstapay: string
    submitting: string
    missingScreenshot: string
    missingBuyerPhone: string
    instapayDoneTitle: string
    instapayDoneBody: string
    optionMobileWalletTitle: string
    optionMobileWalletDesc: string
    mobileWalletTitle: string
    mobileWalletAccount: string
    mobileWalletAmount: string
    mobileWalletInstructions: string
    submitMobileWallet: string
    mobileWalletDoneTitle: string
    mobileWalletDoneBody: string
    optionAppleTitle: string
    optionAppleDesc: string
    appleProcessing: string
    appleDoneTitle: string
    appleDoneBody: string
    planStore: string
    planPro: string
    proWarning: string
    autoConvertNotice: string
    proDoneBody: string
    proAppleDoneBody: string
  }
  assistant: {
    navLabel: string
    menuSub: string
    fabLabel: string
    pageTitle: string
    hello: string
    off: string
    soon: string
    searchTitle: string
    searchBody: string
    supportTitle: string
    supportBody: string
    complaintTitle: string
    complaintBody: string
    suggestionTitle: string
    suggestionBody: string
    requestsLink: string
    supportHours: string
    supportClosed: string
    loginNeeded: string
    loginBtn: string
    pickCategory: string
    writeText: string
    textPh: string
    textMin: string
    next: string
    back: string
    skip: string
    thinking: string
    answerPh: string
    confirmTitle: string
    send: string
    sending: string
    edit: string
    doneTitle: string
    doneSuggestion: string
    doneTicket: string
    doneAgain: string
    errorGeneric: string
    searchPh: string
    priceTitle: string
    priceBody: string
    pricePh: string
    priceAsk: string
    priceAgain: string
    priceCandidates: string
    priceGuideLink: string
    priceLabel: string
    priceAvg: string
    priceUsed: string
    priceNew: string
    searchBtn: string
    searching: string
    seeAll: string
    askSellers: string
    noResults: string
    reqTitle: string
    reqAnswerPh: string
    reqConfirmTitle: string
    reqDevice: string
    reqCategory: string
    reqArea: string
    reqBudget: string
    reqStorage: string
    reqAny: string
    reqSend: string
    reqDoneTitle: string
    reqDone: string
    reqView: string
    reqLogin: string
    reqStart: string
    sellerAsk: string
    sellerLinkPh: string
    sellerHint: string
    sellerLinkMin: string
    sellerConfirm: string
    sellerName: string
    sellerProduct: string
    sellerYes: string
    sellerChange: string
    aiResolved: string
    aiEscalate: string
    aiNote: string
    aiReplyPh: string
    aiReply: string
    aiFail: string
    aiYou: string
    aiBot: string
    escalateTitle: string
    mineTitle: string
    mineEmpty: string
    msgLink: string
    msgTitle: string
    msgCount: string
    msgNewCount: string
    msgEmpty: string
    msgEmptyBody: string
    msgAsk: string
    msgLoadFailed: string
    msgRetry: string
    msgNewReply: string
    msgNotFound: string
    msgAll: string
    stepSent: string
    stepReplied: string
    stepClosed: string
    msgTeam: string
    msgYou: string
    msgClose: string
    msgNeedMore: string
    msgReplyPh: string
    msgSend: string
    msgWaiting: string
    msgInChat: string
    msgClosed: string
    msgSuggestion: string
    helpRow: string
    helpRowSub: string
    kind: Record<string, string>
    status: Record<string, string>
    cat: Record<string, string>
  }
  bro: {
    name: string
    badge: string
    navLink: string
    pillLabel: string
    chipCheaper: string
    chipBetter: string
    chipBox: string
    ctaFind: string
    stickyCta: string
    soldTitle: string
    ctaFindAvailable: string
    heroStrip: string
    searchEmptyTitle: string
    searchEmptyBody: string
    searchEmptyCta: string
    intakeTitle: string
    stepCategory: string
    stepBrand: string
    stepModel: string
    stepStorage: string
    stepArea: string
    stepBudget: string
    optional: string
    required: string
    modelPlaceholder: string
    storagePlaceholder: string
    budgetMin: string
    budgetMax: string
    wantsLabel: string
    wantCheaper: string
    wantBetterCondition: string
    wantWithBox: string
    knownFromSearch: string
    edit: string
    submit: string
    submitting: string
    intakeFooter: string
    errModelRequired: string
    errAreaRequired: string
    errBudgetRange: string
    intakeLoadFailed: string
    errCategoryRequired: string
    areaPlaceholder: string
    intakeHeroTitle: string
    intakeHint: string
    sectionDevice: string
    sectionWhere: string
    categoryPlaceholder: string
    brandPlaceholder: string
    askingProgress: string
    pillAvailable: string
    pillSold: string
    pillPending: string
    sectionAvailable: string
    sectionSold: string
    cheapestRibbon: string
    priceDrop: string
    priceEgp: string
    chatSeller: string
    viewAd: string
    connecting: string
    stopSearch: string
    rerun: string
    foundButton: string
    searchingUntil: string
    noCandidatesYet: string
    emptyTitle: string
    widenArea: string
    dropBudget: string
    listTitle: string
    listSubtitle: string
    kpiSearching: string
    kpiOffers: string
    kpiFound: string
    foundBanner: string
    foundBannerCta: string
    filterAll: string
    filterSearching: string
    filterFound: string
    filterEnded: string
    countAsked: string
    countAvailable: string
    countPending: string
    leftDays: string
    leftHours: string
    bestOffersTitle: string
    fitInBudget: string
    fitUnder: string
    fitNearBudget: string
    allOffers: string
    foundShort: string
    foundConfirm: string
    expiredTip: string
    searchAgainBtn: string
    listEmptyTitle: string
    emptyStep1: string
    emptyStep2: string
    emptyStep3: string
    emptyCta: string
    noneInFilter: string
    offersSubtitle: string
    newRequestsBtn: string
    sentTab: string
    chipActive: string
    chipConnected: string
    chipClosed: string
    onRequest: string
    buyerConnected: string
    replyToBuyer: string
    offerElsewhere: string
    browseCtaTitle: string
    browseCtaBody: string
    newOffersBadge: string
    browseCtaNearby: string
    listSub: string
    myOffersSub: string
    connectedBadge: string
    offersStripActive: string
    offersStripConnected: string
    offersStripClosed: string
    seeMyOffers: string
    statSent: string
    statActive: string
    statConnected: string
    statCheapest: string
    statAverage: string
    statBudget: string
    budgetNone: string
    sortCheapestOpt: string
    sortNewestOpt: string
    filterVerified: string
    filterStores: string
    offersAvailableN: string
    unavailableSection: string
    foundBarTitle: string
    foundBarBtn: string
    waitingTitle: string
    waitingBody: string
    listEmpty: string
    tabLabel: string
    foundTitle: string
    foundSubtitle: string
    foundEmpty: string
    foundForRequest: string
    allRequests: string
    newRequest: string
    statusSearching: string
    statusDone: string
    statusExpired: string
    statusCancelled: string
    statusFound: string
    factAvailable: string
    factArea: string
    factWarranty: string
    scratchesNone: string
    scratchesMinor: string
    scratchesRepaired: string
    extraBox: string
    extraInvoice: string
    extraWarranty: string
    sellerQuote: string
    agoNow: string
    agoMinutes: string
    agoHours: string
    agoDays: string
    sellerDisclosure: string
    sellerAsk: string
    qrAvailable: string
    qrSold: string
    qrWrongModel: string
    qrOwnReply: string
    formIntro: string
    fieldLatestPrice: string
    fieldCheckArea: string
    fieldScratches: string
    fieldExtras: string
    fieldWarrantyNote: string
    fieldNote: string
    freeTextPlaceholder: string
    sellerSend: string
    formComposerHint: string
    sellerThanks: string
    priceUpdatePrompt: string
    soldConfirmPrompt: string
    yes: string
    no: string
    optOutPrompt: string
    optOutAction: string
    optOutDone: string
    optInAction: string
    sellerLoginRequired: string
    sellerNotFound: string
    sellerLinkNotYours: string
    sellerLoadFailed: string
    retry: string
    loading: string
    sellerPageTitle: string
    sellerBuyerArea: string
    sellerStatusAvailable: string
    sellerStatusSold: string
    sellerStatusClosed: string
    sellerYourReply: string
    sellerOpenChat: string
    notifStarted: string
    notifFound: string
    notifNone: string
    errRateLimit: string
    errSearchDown: string
    errDisabled: string
    errNotFound: string
    errFinished: string
    errStillRunning: string
    errNotConfirmed: string
    errNoLongerAvailable: string
    errGeneric: string
    errPrice: string
    unavailableTitle: string
    unavailableBody: string
    unavailableHome: string
    // Requests board + seller offers
    browseProducts: string
    foundNavLink: string
    requestsNav: string
    fabChooserTitle: string
    fabPostProduct: string
    fabPostProductSub: string
    fabPostRequest: string
    fabPostRequestSub: string
    makeOffer: string
    makeOfferAgain: string
    offerSent: string
    badgeSearching: string
    badgeOpen: string
    badgeNew: string
    tabFromProducts: string
    tabScratch: string
    tabSaved: string
    saveOffer: string
    offersSection: string
    tagOffer: string
    tagBro: string
    tagOfferBro: string
    cheapest: string
    unavailable: string
    broFoundSection: string
    stripDone: string
    markFound: string
    searchAgain: string
    stateActive: string
    stateClosed: string
    stateUnavailable: string
    stateWithdrawn: string
    myOffersTitle: string
    withdraw: string
    boardTitle: string
    boardAskGeeko: string
    boardSubtitle: string
    boardAllCategories: string
    boardAllAreas: string
    boardFilterAreaPlaceholder: string
    boardFilterCategoryPlaceholder: string
    boardAllBrands: string
    boardFilterBrandPlaceholder: string
    boardCountOne: string
    boardCountTwo: string
    boardCountFew: string
    boardCountMany: string
    boardClearFilters: string
    boardEmpty: string
    boardLoadFailed: string
    boardLoadMore: string
    boardLoadingMore: string
    budgetRange: string
    budgetUpTo: string
    budgetFrom: string
    offersCount: string
    offersCountOne: string
    offersCountNone: string
    cardInArea: string
    budgetLabel: string
    budgetAmtRange: string
    budgetAmtUpTo: string
    budgetAmtFrom: string
    budgetCurrency: string
    budgetOpen: string
    anyCondition: string
    firstOfferHint: string
    storageUnit: string
    sortNewest: string
    sortBudget: string
    allCategories: string
    sheetTitle: string
    sheetFor: string
    sheetClose: string
    tabNoOffers: string
    tabMatch: string
    tabAll: string
    tabAllShort: string
    interestsLabel: string
    interestsEdit: string
    interestsInferred: string
    interestsFromActivity: string
    interestsAllBrands: string
    interestsSetupTitle: string
    interestsSetupBody: string
    interestsSetupCta: string
    prefsTitle: string
    prefsCategories: string
    prefsBrands: string
    prefsBrandsHint: string
    prefsMax: string
    prefsSave: string
    prefsSaving: string
    prefsReset: string
    prefsSaveFailed: string
    prefsNeedCategory: string
    prefsCancel: string
    matchEmpty: string
    noOffersEmpty: string
    chipHaveProduct: string
    chipHaveSaved: string
    chipCategory: string
    chipBrand: string
    deskTitleA: string
    deskTitleHi: string
    deskTitleB: string
    deskSub: string
    mbarLabel: string
    interestsHintBold: string
    interestsHintAsk: string
    interestsConfirmYes: string
    interestsConfirmEdit: string
    setupTitle: string
    setupBody: string
    setupOpenCount: string
    setupSkip: string
    ribbonFirst: string
    customOffer: string
    noMatchProduct: string
    matchFromProducts: string
    matchFromSaved: string
    emptyMatchTitle: string
    emptyMatchBody: string
    emptyNoOffersTitle: string
    emptyNoOffersBody: string
    emptyAllTitle: string
    emptyWiden: string
    sheetSmall: string
    srcProducts: string
    srcSaved: string
    srcScratch: string
    srcMatched: string
    bestForThis: string
    bestTag: string
    otherOptions: string
    priceYourOffer: string
    inBudgetTag: string
    overBudgetTag: string
    afterSend: string
    saveAsProductTitle: string
    saveAsProductSub: string
    saveOfferTitle: string
    saveOfferSub: string
    scratchPrefillNote: string
    linkedPriceNote: string
    sendIt: string
    bestPick: string
    reasonModel: string
    reasonBrand: string
    reasonCategory: string
    fitIn: string
    fitNear: string
    fitOver: string
    budgetBarBuyer: string
    budgetBarYou: string
    overBudgetWarn: string
    sheetLoadFailed: string
    sheetNotFound: string
    offerOpenFailed: string
    pickProduct: string
    noProducts: string
    noSavedOffers: string
    useThis: string
    savedUnavailableHint: string
    linkedSold: string
    backToList: string
    viewOffers: string
    seeAll: string
    noOffersYet: string
    backToRequest: string
    offersPageTitle: string
    offerTitleLabel: string
    offerTitlePlaceholder: string
    offerPriceLabel: string
    offerAreaLabel: string
    offerAreaPlaceholder: string
    areasLoadFailed: string
    offerPhotosLabel: string
    offerPhotosHint: string
    addPhotos: string
    uploadingPhotos: string
    removePhoto: string
    photosUploadFailed: string
    offerSubmit: string
    offerSubmitting: string
    errOfferTitle: string
    errOfferPrice: string
    meterLabel: string
    capBlockTitle: string
    capUpgradeCta: string
    meterLeftRest: string
    capBannerTitle: string
    capBannerResets: string
    capBannerStore: string
    capFreeGoneTitle: string
    capFreeGoneBody: string
    packCardLabel: string
    buyOffersCta: string
    buyOffersTitle: string
    buyOffersIntro: string
    buyOffersOwned: string
    buyOffersFreeLeft: string
    buyOffersPerOffer: string
    buyOffersNever: string
    buyOffersClientsOnly: string
    buyOffersNone: string
    buyOffersLoadFailed: string
    buyOffersPendingBody: string
    buyOffersWalletBody: string
    buyOffersAppleBody: string
    buyOffersBackToBro: string
    offerSentToast: string
    saveAsProduct: string
    offerSentProductCreated: string
    offerSentProductFailed: string
    productCapSkipped: string
    productCapSkippedUpgrade: string
    upgradeToStore: string
    done: string
    loginToOffer: string
    savedTab: string
    myOffersEmpty: string
    myOffersLoadFailed: string
    savedLoadFailed: string
    offerNoArea: string
    withdrawConfirm: string
    withdrawing: string
    withdrawFailed: string
    editSaved: string
    editSavedTitle: string
    saveEditBtn: string
    savingEdit: string
    savedEditNote: string
    saveEditFailed: string
    deleteSaved: string
    deleteSavedConfirm: string
    deleteSavedFailed: string
    browseRequests: string
  }
  urgent: {
    pill: string
    filterChip: string
    hasMyModel: string
    ribbon: string
    ribbonSub: string
    footer: string
    upsellTitle: string
    upsellSub: string
    upsellB1: string
    upsellB2: string
    upsellB3: string
    price: string
    perDays: string
    upsellCta: string
    upsellSkip: string
    previewLabel: string
    stripTitle: string
    stripLeft: string
    stripOffers: string
    ctaSmall: string
    extend: string
    nudgeTitle: string
    nudgeBody: string
    nudgeCta: string
    dismiss: string
    checkoutTitle: string
    checkoutFor: string
    stackNote: string
    chooseMethod: string
    walletTab: string
    mobileWalletTab: string
    walletBalance: string
    walletDeduct: string
    insufficient: string
    topUp: string
    payWallet: string
    phoneLabel: string
    receiptLabel: string
    receiptHint: string
    sendReceipt: string
    errReceipt: string
    errPhone: string
    errGeneric: string
    successTitle: string
    successBody: string
    pendingTitle: string
    pendingBody: string
    backToRequest: string
    notEligible: string
    emptyTitle: string
    emptyBody: string
    days: string
    hours: string
    minutes: string
    iapTab: string
    payIap: string
  }
  verified: {
    badge: string
    badgeFull: string
    labels: Record<'phone' | 'storefront' | 'commercial_register' | 'facebook', string>
    tooltipTitle: string
    tips: Record<'phone' | 'storefront' | 'commercial_register' | 'facebook', string>
    renameWarning: string
    renameWarningOpenRequest: string
    page: {
      title: string
      rule: string
      intro: string
      loadError: string
      retry: string
      loading: string
      accepted: string
      reasonLabel: string
      pendingTitle: string
      pendingBody: string
      rejectedTitle: string
      rejectedBody: string
      verifiedTitle: string
      addCheck: string
      notSubmittedYet: string
      phoneDone: string
      phoneNeeded: string
      sendCode: string
      resendCode: string
      codePlaceholder: string
      smsHint: string
      whatsappHint: string
      crNumberChanged: string
      confirmCode: string
      crNumber: string
      crNumberHint: string
      crPhoto: string
      crNeedNumber: string
      signLine: string
      signPhoto: string
      photoHint: string
      fbPageUrl: string
      fbFallback: string
      saveLink: string
      linkSaved: string
      fbCodeSent: string
      fbCodeConfirmed: string
      fbCodeExpired: string
      expiresOn: string
      submit: string
      submitting: string
      submitted: string
      needPhone: string
      needTwo: string
      needNew: string
      error: string
      errWrongFbCode: string
      errNoFbCode: string
      errFbUrl: string
      choosePhoto: string
      replacePhoto: string
      photoUploaded: string
    }
  }
  // Store sales record ("باع N منتج عبر فاتكس"). Placeholders: {n} {products} {count} {remaining} {tier} {store}
  salesRecord: {
    pill: string
    cardSold: string
    sellerCard: string
    productOne: string
    productFew: string
    productMany: string
    sheetTitle: string
    soldLabel: string
    verifiedLabel: string
    howTitle: string
    howRegistered: string
    howConfirmed: string
    recentTitle: string
    tagConfirmed: string
    tagRegistered: string
    noCommission: string
    dashNoCommission: string
    empty: string
    loadFailed: string
    close: string
    tierActive: string
    tierTrusted: string
    tierTop: string
    dashTitle: string
    dashSold: string
    dashVerified: string
    dashNextTier: string
    dashPending: string
    dashCta: string
    soldRecorded: string
    step2Title: string
    step2Phone: string
    step2PhoneHint: string
    step2PhoneInvalid: string
    step2Explainer: string
    step2Preview: string
    step2Send: string
    step2Later: string
    step2OwnNumber: string
    toastSent: string
    toastNudge: string
    stateConfirmed: string
    statePending: string
    stateDenied: string
    stateConfirmAction: string
    downgradeLine: string
    downgradeCta: string
    tabActive: string
    tabSold: string
    soldTabEmpty: string
    stateConfirmWithBuyer: string
    step2Failed: string
    step2Sending: string
    previewIntro: string
    previewBody: string
    previewProduct: string
    previewAsk: string
    previewFooter: string
    previewYes: string
    previewNo: string
  }
  promotedAnalytics: {
    title: string
    body: string
    cta: string
    empty: string
    tileLabel: string
    pill: string
  }
  storeValue: {
    ribbon: string
    fullTitle: string
    perMonth: string
    perMonthShort: string
    currency: string
    savePct: string
    iosOneSub: string
    iosStoreSub: string
    trialFirst: string
    trialNoPay: string
    trialPill: string
    productsTitle: string
    productsSub: string
    offersTitle: string
    offersSub: string
    offersSubShort: string
    messagesTitle: string
    messagesSub: string
    messagesSubShort: string
    giftTitle: string
    giftSub: string
    giftSubShort: string
    pageTitle: string
    verifiedTitle: string
    verifiedSub: string
    verifiedSubShort: string
    analyticsTitle: string
    analyticsSub: string
    analyticsSubShort: string
    chipProducts: string
    chipOffers: string
    chipMessages: string
    chipGift: string
    chipGiftShort: string
    chipPage: string
    chipVerified: string
    chipVerifiedShort: string
    chipAnalytics: string
    chipAnalyticsShort: string
    receiptTitle: string
    rcProductsVal: string
    rcOffersVal: string
    rcMessagesVal: string
    rcGift: string
    rcGiftVal: string
    rcPage: string
    rcIncluded: string
    rcFree: string
    total: string
    totalNoteMonth: string
    totalNoteDays: string
    receiptNow: string
    lossTitle: string
    lossProducts: string
    lossOffers: string
    lossMessages: string
    lossPage: string
    lossVerified: string
    lossAnalytics: string
    lossGift: string
    signupTrial: string
    signupThen: string
    modalTitle: string
    modalUsed: string
    modalCta: string
    modalMicro: string
    capTitle: string
    capSaved: string
    capRibbon: string
    capConvertTitle: string
    capConvertCta: string
    capConvertCtaPlain: string
    capSlotsTitle: string
    capSlotsMeta: string
    capSlotsBuy: string
    capCompare: string
    offerCapTitle: string
    offerCapSub: string
    offerCapSubNoDate: string
    offerCapPacksTitle: string
    offerCapPackLine: string
    offerCapPackLineIos: string
    offerCapPacksNote: string
    offerCapPacksBuy: string
    offerCapConvertCta: string
    offerCapCompare: string
    offerCapCompareTrial: string
    bannerTitle: string
    bannerBody: string
    bannerOpenTitle: string
    bannerOpenBody: string
    bannerCapTitle: string
    bannerCapBody: string
    bannerMeter: string
    usedOf: string
    bannerCta: string
    bannerThen: string
    dismiss: string
    expTitle: string
    expSub: string
    expListings: string
    expGift: string
    expRenew: string
    expRenewIos: string
    expToClient: string
    convTitle: string
    convLose: string
    convListings: string
    convOffers: string
    convMessages: string
    convPage: string
    convVerified: string
    convAnalytics: string
    convKeep: string
    convConfirm: string
    analyticsLockTitle: string
    analyticsLockBody: string
    analyticsLockCta: string
    buySlotsStoreHint: string
    buySlotsStoreHintIos: string
  }
}

export const translations: Record<Locale, Translations> = {
  ar: {
    appName: 'ڤاتيكس',
    loading: 'جاري التحميل...',
    error: 'حدث خطأ',
    retry: 'إعادة المحاولة',
    guestNudgeTitleCategory: 'شايفك بتدوّر على {category} — سجّل وإحنا نبلغك لما ينزل اللي بتدوّر عليه بسعر أحسن',
    guestNudgeTitle: 'شايفك بتدوّر — سجّل وإحنا نبلغك لما ينزل اللي بتدوّر عليه بسعر أحسن',
    guestNudgeCta: 'سجّل دلوقتي',
    guestNudgeClose: 'إغلاق',
    cancel: 'إلغاء',
    save: 'حفظ',
    delete: 'حذف',
    edit: 'تعديل',
    done: 'تم',
    back: 'رجوع',
    next: 'التالي',
    search: 'بحث...',
    filter: 'تصفية',
    all: 'الكل',
    seeAll: 'عرض الكل',
    noResults: 'لا توجد نتائج',
    expiredListing: 'انتهى الإعلان',
    expiredListingHint: 'انتهى اشتراك صاحب هذا الإعلان — لم يعد متاحًا حاليًا.',
    expiredStore: 'المتجر غير متاح',
    expiredStoreHint: 'انتهى اشتراك هذا المتجر — لم يعد متاحًا حاليًا.',
    backToListings: 'العودة إلى الإعلانات',
    confirm: 'تأكيد',
    yes: 'نعم',
    no: 'لا',
    // Auth
    login: 'تسجيل الدخول',
    logout: 'تسجيل الخروج',
    register: 'إنشاء حساب',
    phone: 'رقم الهاتف',
    password: 'كلمة المرور',
    or: 'أو',
    confirmPassword: 'تأكيد كلمة المرور',
    forgotPassword: 'نسيت كلمة المرور؟',
    dontHaveAccount: 'ليس لديك حساب؟',
    alreadyHaveAccount: 'لديك حساب بالفعل؟',
    loginTitle: 'مرحباً بعودتك',
    loginSubtitle: 'سجّل دخولك للمتابعة',
    registerTitle: 'إنشاء حساب جديد',
    registerSubtitle: 'سجّل مجاناً — اشتري وبيع على ڤاتيكس',
    registerShopHint: '🏪 عندك محل؟ سجّل هنا، وبعدها اضغط «حوّل لمتجر» من حسابك.',
    iAmClient: 'أنا عميل',
    iAmStore: 'أنا متجر',
    firstName: 'الاسم الأول',
    lastName: 'الاسم الأخير',
    contactPhone: 'رقم التواصل',
    createClientAccount: 'إنشاء حساب عميل',
    storeName: 'اسم المتجر',
    otpTitle: 'التحقق من الهاتف',
    otpSubtitle: 'أدخل رمز التحقق المرسل على واتساب إلى',
    otpCode: 'رمز التحقق',
    resendCode: 'إعادة الإرسال',
    otpViaWhatsapp: 'سيصلك رمز التحقق في رسالة على واتساب',
    verify: 'تحقق',
    // Tabs
    home: 'الرئيسية',
    products: 'المنتجات',
    stores: 'المتاجر',
    dashboard: 'حسابي',
    moreTab: 'المزيد',
    // Home
    featured: 'مميز',
    featuredStores: 'متاجر مميزة',
    clientRequests: 'طلبات العملاء 🔎',
    latestProducts: 'أحدث المنتجات',
    welcomeBack: 'مرحباً',
    categories: 'الاقسام',
    // Products
    addProduct: 'إضافة منتج',
    productTitle: 'اسم المنتج',
    addPhotos: 'إضافة صور',
    publish: 'نشر المنتج',
    selectCategory: 'اختر الفئة',
    selectBrand: 'اختر الماركة',
    selectLocation: 'اختر الموقع',
    price: 'السعر',
    condition: 'الحالة',
    conditionNew: 'جديد',
    conditionUsed: 'مستعمل',
    conditionUsedExcellent: 'مستعمل - ممتاز',
    conditionUsedGood: 'مستعمل - جيد',
    conditionUsedAcceptable: 'مستعمل - مقبول',
    category: 'الفئة',
    brand: 'الماركة',
    location: 'الموقع',
    description: 'الوصف',
    productDetails: 'تفاصيل المنتج',
    callSeller: 'اتصال',
    whatsappSeller: 'واتساب',
    startChat: 'مراسلة',
    chatSubtitle: 'رد سريع خلال دقائق',
    shareProduct: 'مشاركة',
    similarProducts: 'منتجات مشابهة',
    // Safety tips
    safetyTipsTitle: 'نصائح للأمان',
    safetyTipsIntro: 'قبل أي دفع، افحص الجهاز جيداً وتحقّق منه. سلامتك أهم من أي صفقة.',
    safetyInspectDevice: 'افحص الجهاز وجرّبه بالكامل قبل تسليم أي مبلغ للبائع.',
    safetyMeetPublic: 'قابل البائع في مكان عام وآمن ويفضّل في وضح النهار.',
    safetyVerifyBeforePay: 'تأكد أن الجهاز يعمل ومطابق للوصف قبل إتمام الدفع.',
    safetyNeverShareOtp: 'لا تشارك أبداً كود التحقق (OTP) أو كلمة المرور أو بيانات بطاقتك مع أي بائع.',
    safetyReportSuspicious: 'إذا شككت في البائع، أوقف الصفقة فوراً وبلّغ فريق دعم Vatix.',
    // Store
    followStore: 'متابعة',
    unfollowStore: 'إلغاء المتابعة',
    storeProducts: 'منتجات المتجر',
    contactStore: 'تواصل مع المتجر',
    storeWebsite: 'زيارة الموقع',
    websiteSubtitle: 'تسوّق من الموقع الرسمي',
    // Dashboard
    myAds: 'إعلاناتي',
    favorites: 'المفضلة',
    following: 'المتابَعون',
    messages: 'الرسائل',
    profile: 'الملف الشخصي',
    settings: 'الإعدادات',
    subscription: 'الاشتراك',
    plansPricing: 'الأسعار والباقات',
    wallet: 'المحفظة',
    analytics: 'الإحصائيات',
    branches: 'الفروع',
    promotions: 'الترقيات',
    invoices: 'الفواتير',
    buySlotsNav: 'شراء خانات',
    buyOffersNav: 'شراء عروض',
    promoteStoreNav: 'تتويج المتجر',
    sectionActivity: 'نشاطي',
    sectionAccount: 'حسابي',
    sectionGeneral: 'عام',
    // Misc
    currency: 'جنيه',
    egp: 'ج.م',
    from: 'من',
    to: 'إلى',
    sortBy: 'ترتيب حسب',
    sortNewest: 'الأحدث',
    sortOldest: 'الأقدم',
    sortPriceAsc: 'السعر: الأقل',
    sortPriceDesc: 'السعر: الأعلى',
    clearFilters: 'مسح الكل',
    // Forgot password
    forgotPasswordTitle: 'إعادة تعيين كلمة المرور',
    forgotPasswordSubtitle: 'أدخل رقم هاتفك لاستعادة حسابك',
    newPassword: 'كلمة المرور الجديدة',
    resetPassword: 'تعيين كلمة المرور',
    passwordResetSuccess: 'تم تعيين كلمة المرور بنجاح',
    // Guest
    continueAsGuest: 'تصفح كزائر',
    loginRequired: 'تسجيل الدخول مطلوب',
    loginToAccess: 'يرجى تسجيل الدخول للوصول إلى هذه الميزة',
    // Favorites
    addToFavorites: 'إضافة للمفضلة',
    removeFromFavorites: 'إزالة من المفضلة',
    favoritesHeroTitle: 'إعلاناتك المحفوظة',
    favoritesHeroSubtitle: 'كل ما أعجبك في مكان واحد',
    favoritesEmptyTitle: 'لا توجد إعلانات محفوظة بعد',
    favoritesEmptySubtitle: 'اضغط على ♡ في أي إعلان لحفظه هنا والرجوع إليه لاحقاً.',
    browseProducts: 'تصفح الإعلانات',
    view: 'عرض',
    // showPhone
    showPhone: 'عرض رقم الهاتف للمشترين',
    // Notifications
    notifications: 'الإشعارات',
    noNotifications: 'لا توجد إشعارات',
    markAllRead: 'تعيين الكل كمقروء',
    // Following
    noFollowing: 'لا تتابع أي متاجر بعد',
    followingHeroTitle: 'المتاجر التي تتابعها',
    followingHeroSubtitle: 'اطّلع على جديد متاجرك المفضّلة أولاً',
    followingEmptyTitle: 'لا تتابع أي متجر بعد',
    followingEmptySubtitle: 'تابع المتاجر لتصلك آخر منتجاتها وعروضها هنا.',
    browseStores: 'تصفّح المتاجر',
    visitStore: 'زيارة المتجر',
    individualSeller: 'بائع فردي',
    // Promo banners
    promoGeekoTitle: 'خلّي جيكو يدوّرلك',
    promoGeekoSubtitle: 'قوله عايز إيه وهو يسأل البياعين',
    promoGeekoCta: 'اسأل جيكو',
    promoAskTitle: 'اطلب أي جهاز',
    promoAskSubtitle: 'والبياعين يبعتولك عروضهم',
    promoAskCta: 'اطلب الآن',
    promoOpenTitle: 'افتح متجرك',
    promoOpenSubtitle: 'منتجات بلا حد وصفحة خاصة لمتجرك',
    promoOpenCta: 'افتح متجرك',
    promoAddTitle: 'أضف منتجك الآن!',
    promoAddSubtitle: 'بع منتجاتك لآلاف المشترين في مصر',
    promoAddCta: 'أضف الآن',
    // Upgrade banner
    upgradeBannerTitle: 'افتح متجرك الآن!',
    upgradeBannerSubtitle: 'أضف منتجاتك وتواصل مع آلاف العملاء',
    // Home sections
    featuredProducts: 'منتجات مميزة',
    brands: 'الماركات',
    allStores: 'جميع المتاجر',
    // Settings
    language: 'اللغة',
    darkMode: 'الوضع الداكن',
    // Messages
    typeMessage: 'اكتب رسالة...',
    send: 'إرسال',
    noConversations: 'لا توجد محادثات',
    noConversationMessages: 'لا توجد رسائل بعد',
    startConversation: 'ابدأ المحادثة بإرسال رسالة',
    aboutProduct: 'المحادثة حول',
    store: 'متجر',
    user: 'مستخدم',
    you: 'أنت',
    generalChat: 'محادثة عامة',
    // Errors
    requiredField: 'هذا الحقل مطلوب',
    invalidPhone: 'رقم هاتف غير صحيح',
    phoneTaken: 'رقم الهاتف مسجّل بالفعل، يرجى تسجيل الدخول',
    otpCodeInvalid: 'رمز التحقق غير صحيح',
    otpCodeExpired: 'انتهت صلاحية رمز التحقق، يرجى طلب رمز جديد',
    otpTooManyAttempts: 'تم تجاوز عدد المحاولات المسموح بها، يرجى طلب رمز جديد',
    passwordTooShort: 'كلمة المرور قصيرة جداً (8 أحرف على الأقل)',
    passwordMismatch: 'كلمتا المرور غير متطابقتين',
    serverError: 'خطأ في الخادم، يرجى المحاولة لاحقاً',
    networkError: 'تعذّر الاتصال بالإنترنت',
    errorRetryHint: 'يرجى المحاولة بعد قليل.',
    forbiddenTitle: 'لا تملك صلاحية الوصول',
    forbiddenSubtitle: 'ليست لديك صلاحية لعرض هذا المحتوى.',
    notFoundHint: 'جرّب تعديل عوامل التصفية.',
    unauthorizedError: 'غير مصرّح',
    sessionExpiredError: 'انتهت الجلسة',
    accountDeletionError: 'تعذّر حذف الحساب',
    walletNotAvailable: 'المحفظة غير متاحة لهذه العملية',
    iapProductUnavailable: 'المنتج غير متاح حالياً في متجر التطبيقات، حاول مرة أخرى لاحقاً',
    phoneRequired: 'الرجاء إدخال رقم هاتفك',
    unsupportedOperation: 'العملية غير مدعومة',
    submissionFailed: 'فشل الإرسال',
    fillRequiredFields: 'يرجى ملء الحقول المطلوبة',
    messageTooShort: 'الرسالة قصيرة جداً',
    somethingWentWrong: 'حدث خطأ',
    subscriptionExpiredCannotEdit: 'انتهى اشتراكك — لا يمكن تعديل المنتج',
    failedToLoadProduct: 'تعذر تحميل المنتج',
    waitForUploadsToFinish: 'يرجى الانتظار حتى تكتمل الصور',
    maxAdsReached: (n: number) => `وصلت الحد الأقصى للإعلانات (${n})`,
    uploadFailed: 'فشل رفع الملف',
    someImagesFailedUpload: 'بعض الصور لم تُرفع، تأكد من الحجم (أقل من 5 MB) والصيغة (JPG/PNG/WebP)',
    sessionExpiredLogIn: 'انتهت الجلسة، يرجى تسجيل الدخول',
    permissionRequired: 'الأذونات مطلوبة',
    allowPhotoAccess: 'يرجى السماح بالوصول إلى الصور',
    passwordUpdated: 'تم تحديث كلمة المرور.',
    settingsSaved: 'تم حفظ الإعدادات.',
    enterPasswordToConfirm: 'يرجى إدخال كلمة المرور للتأكيد.',
    // Success
    registrationSuccess: 'تم إنشاء الحساب بنجاح',
    productAdded: 'تم إضافة المنتج بنجاح',
    profileUpdated: 'تم تحديث الملف الشخصي',
    // Home hero
    heroBadge: '⚡ سوق الإلكترونيات الأول في مصر',
    heroTitle: 'سوق الإلكترونيات الأول في مصر',
    heroSub: 'آلاف الإعلانات من متاجر موثوقة ومستخدمين. ابحث، قارن، واشترِ بأمان.',
    heroSearchPlaceholder: 'ابحث عن جوال، لابتوب، شاشة...',
    heroSearchBtn: '🔍 بحث',
    postFreeAd: 'إضافة إعلان مجاناً',
    browseAll: 'تصفح كل الإعلانات ←',
    noAds: 'لا توجد إعلانات بعد',
    // Hero stats
    activeAds: 'إعلان نشط',
    verifiedStoresLabel: 'متجر نشط',
    usersLabel: 'مستخدم',
    // Upgrade banner extended
    upgFeat1: 'صفحة متجر احترافية',
    upgFeat2: 'صفحة متجرك',
    upgFeat3: 'إحصائيات',
    upgFeat4: 'إعلانات غير محدودة',
    viewPlans: 'عرض الباقات',
    // Store card
    visit: 'زيارة المتجر',
    // Coming soon banner
    appComingSoonBadge: 'قريباً',
    appComingSoonTitle: '📱 تطبيق VATIX',
    appComingSoonSub: 'تطبيق الهاتف قادم قريباً على iOS و Android',
    // Dashboard shell
    dashboardHome: 'لوحة التحكم',
    welcomeName: 'مرحباً، {name} 👋',
    newProductCta: 'منتج جديد',
    quickStats: 'نظرة سريعة',
    instapayPendingTitle: 'دفعتك قيد المراجعة',
    instapayPendingSubtitle: 'لديك دفعة InstaPay في انتظار التأكيد. سنقوم بتفعيل خدمتك فور التحقق.',
    pendingUpgradeTitle: 'طلب الترقية قيد المراجعة',
    pendingUpgradeSubtitle: 'سيتم تفعيل الترقية فور موافقة الإدارة على الدفعة.',
    upgClientToStoreTitle: 'افتح متجرك على ڤاتيكس',
    upgClientToStoreSubtitle: 'أضف منتجاتك دون قيود، وتواصل مع آلاف العملاء يومياً.',
    manageSubscription: 'إدارة الاشتراك',
    storeInfo: 'بيانات المتجر',
    about: 'عن المتجر',
    viewMore: 'المزيد',
    viewLess: 'أقل',
    chooseNumber: 'اختر رقماً للاتصال',
    mainPhone: 'الرقم الرئيسي',
    share: 'مشاركة',
    socialMedia: 'التواصل الاجتماعي',
    categoriesBrands: 'الفئات والماركات',
    promote: 'إعلانات مروّجة',
    menu: 'القائمة',
    close: 'إغلاق',
    // Store share dialog
    storeShareTitle: 'شارك متجرك مع عملائك',
    storeShareDescription: 'كل ما تحتاج مشاركته هو رابط واحد. عملاؤك سيرون كل منتجاتك في مكان واحد.',
    storeShareUrlLabel: 'رابط متجرك',
    storeShareCopy: 'نسخ الرابط',
    storeShareCopied: 'تم النسخ',
    storeShareShare: 'مشاركة',
    storeShareGotIt: 'فهمت، شكراً',
    storeShareText: (name: string) => `تابع متجر ${name} على ڤاتيكس`,
    // Profile screen
    personalInfo: 'المعلومات الشخصية',
    changePhoto: 'تغيير الصورة',
    uploading: 'جاري الرفع...',
    photoUpdated: 'تم تحديث الصورة',
    photoUpdateFailed: 'تعذّر تحديث الصورة',
    // Phase 4 — Subscription
    currentPlan: 'الخطة الحالية',
    trialActive: 'فترة تجريبية',
    activePlan: 'اشتراك نشط',
    expiredPlan: 'اشتراك منتهي',
    freeClientPlan: 'حساب عميل مجاني',
    standardStorePlan: 'متجر',
    trialEndsIn: 'تنتهي التجربة خلال',
    daysRemaining: 'أيام متبقية',
    daysLeftLabel: 'يوم',
    upgradeToStore: 'ترقية إلى متجر',
    upgradeNow: 'ترقية الآن',
    cancelSubscription: 'إلغاء الاشتراك',
    cancelStore: 'إلغاء المتجر',
    cancelStoreConfirm: 'هل أنت متأكد من إلغاء المتجر؟ سيتم تحويل حسابك إلى عميل.',
    cancelReasonPrompt: 'قبل الإلغاء، ساعدنا نفهم السبب',
    cancelReasonRequired: 'برجاء اختيار سبب الإلغاء',
    cancelReasonDetailRequired: 'برجاء توضيح السبب (حرفين على الأقل)',
    cancelReasonNext: 'التالي',
    cancelReasonSummaryLabel: 'سبب الإلغاء',
    cancelReasonExpensive: 'غالي السعر',
    cancelReasonNoLead: 'لا يوجد عملاء محتملين',
    cancelReasonWrongAccount: 'أنشأت الحساب بالخطأ',
    cancelReasonNoNeed: 'لا أحتاجه الآن',
    cancelReasonNeedFeature: 'أحتاج ميزة إضافية',
    cancelReasonOther: 'سبب آخر',
    cancelReasonNeedFeatureDetail: 'ما هي الميزة التي تحتاجها؟',
    cancelReasonOtherDetail: 'من فضلك وضّح السبب',
    renewNow: 'تجديد الآن',
    freeTrialBadge: 'تجربة مجانية',
    freeMonthFirst: 'أول شهر مجاناً 🎁',
    expiresOn: 'ينتهي في',
    paymentMethod: 'طريقة الدفع',
    choosePaymentMethod: 'اختر طريقة الدفع',
    payWithCard: 'الدفع بالبطاقة',
    payWithInstapay: 'انستا باي',
    payWithWallet: 'المحفظة',
    walletBalance: 'رصيد المحفظة',
    insufficientBalance: 'الرصيد غير كافٍ',
    paymentSuccess: 'تم الدفع بنجاح',
    paymentFailed: 'فشلت عملية الدفع',
    paymentPending: 'الدفع قيد المراجعة',
    subscriptionHistory: 'سجل الاشتراكات',
    paymentHistory: 'سجل المدفوعات',
    noHistory: 'لا يوجد سجل بعد',
    subUpgradeKicker: '🏪 حوّل حسابك لمتجر',
    subUpgradeTitle: 'بيع أكثر مع حساب متجر',
    subCurrentClient: 'حسابك الحالي: عادي — حد أقصى {cap} إعلانات',
    subBenefitUnlimitedAds: 'إعلانات غير محدودة',
    subBenefitUnlimitedOffers: 'عروض غير محدودة على طلبات المشترين (بدل {n} في الشهر)',
    subBenefitStorePage: 'صفحة متجر احترافية برابط خاص',
    subBenefitStats: 'إحصائيات صفحة متجرك وأداء كل منتج',
    subUpgradeCta: 'ترقية إلى متجر ←',
    subTrialNote: 'تجربة مجانية {days} يوم لأول مرة — بدون دفع الآن',
    subStatusActive: 'نشط',
    subStatusTrial: 'تجربة',
    subStatusExpiring: 'ينتهي قريباً',
    subDaysLeft: 'باقي {days} يوم',
    subEndsOn: 'ينتهي {date}',
    subRenewNow: 'جدّد الآن',
    subRenewKeepsDays: 'المدة الجديدة تُضاف بعد {date} — مش هتخسر أي يوم',
    subAutoRenewTitle: 'التجديد التلقائي',
    subAutoRenewWallet: 'هيتجدد اشتراكك تلقائياً من المحفظة قبل الانتهاء بيوم لو الرصيد يكفي.',
    subAutoRenewIos: 'يتجدد اشتراكك تلقائياً عبر App Store. تقدر تدير الاشتراك من إعدادات Apple.',
    subWalletYourBalance: 'رصيدك:',
    subWalletEnough: 'يكفي ✓',
    subWalletShort: 'لا يكفي',
    subExpiringTitle: '⏰ اشتراكك ينتهي خلال {days} يوم',
    subExpiringWalletShort: 'رصيد محفظتك ({balance}) لا يكفي للتجديد التلقائي. جدّد دلوقتي عشان متجرك يفضل ظاهر.',
    subExpiringBody: 'جدّد دلوقتي عشان متجرك يفضل ظاهر.',
    subTopupTip: 'بدل الدفع كل شهر: اشحن محفظتك بـ {amount} وهيتجدد تلقائياً.',
    subCancelLink: 'إلغاء المتجر والرجوع لحساب عادي',
    // Phase 4 — Wallet
    topUp: 'شحن',
    topUpWallet: 'شحن المحفظة',
    topUpAmount: 'مبلغ الشحن',
    amountLabel: 'المبلغ',
    totalToppedUp: 'إجمالي المشحون',
    totalSpent: 'إجمالي المنفَق',
    transactionHistory: 'سجل المعاملات',
    noTransactions: 'لا توجد معاملات',
    minTopupAmount: 'الحد الأدنى 10 جنيه',
    presetAmount: 'اختر مبلغاً سريعاً',
    // Phase 4 — Promotions
    promotionBundles: 'باقات الترويج',
    activePromotions: 'الترويجات النشطة',
    purchasedBundles: 'الباقات المشتراة',
    selectBundle: 'اختر الباقة',
    selectProduct: 'اختر المنتج',
    promoteNow: 'روّج الآن',
    promotedUntil: 'مروَّج حتى',
    bundleAds: 'إعلانات',
    bundleDuration: 'أيام',
    bundleUsed: 'مستخدم',
    bundleRemaining: 'متبقي',
    noBundles: 'لا توجد باقات متاحة',
    noPromotedProducts: 'لا توجد منتجات مروَّجة',
    chooseProductToPromote: 'اختر منتجاً للترويج',
    promoteStep1: 'اختر الباقة',
    promoteStep2: 'اختر المنتج',
    promoteStep3: 'الدفع',
    promoteStep4: 'التأكيد',
    promoteStep5: 'تم',
    // Phase 4 — Analytics
    totalProducts: 'إجمالي المنتجات',
    activeProducts: 'المنتجات النشطة',
    totalViews: 'إجمالي التفاعل',
    totalReach: 'إجمالي الوصول',
    totalPhoneClicks: 'مكالمات الهاتف',
    totalWhatsappClicks: 'واتساب',
    totalChatContacts: 'محادثات',
    totalContact: 'إجمالي التواصل',
    storeContacts: 'تواصل عبر المتجر',
    storeContactsHint: 'تواصل تم مع صفحة متجرك مباشرة',
    totalFavorites: 'الإضافات للمفضلة',
    viewsRange: 'نطاق المشاهدات',
    last7Days: 'آخر ٧ أيام',
    last14Days: 'آخر ١٤ يوم',
    last30Days: 'آخر ٣٠ يوم',
    viewsByDay: 'التفاعل اليومي',
    reachByDay: 'الوصول اليومي',
    productsPerformance: 'أداء المنتجات',
    noAnalyticsData: 'لا توجد بيانات كافية بعد',
    // Phase 4 — Invoices
    invoiceType: 'النوع',
    invoiceAmount: 'المبلغ',
    invoiceStatus: 'الحالة',
    invoiceMethod: 'طريقة الدفع',
    invoiceDate: 'التاريخ',
    invoiceId: 'رقم الفاتورة',
    filterAll: 'الكل',
    filterSubscriptions: 'الاشتراكات',
    filterPromotions: 'الترويج',
    // Phase 4 — InstaPay
    uploadScreenshot: 'ارفع صورة إثبات التحويل',
    buyerPhone: 'رقم هاتف الدافع',
    buyerPhoneHint: 'رقم الهاتف المستخدم في التحويل',
    submitPayment: 'إرسال الإثبات',
    instapayAccountLabel: 'الحساب',
    instapayNameLabel: 'الاسم',
    instapayInstructions: 'حوّل المبلغ عبر انستا باي، ثم ارفع لقطة شاشة للتأكيد.',
    instapaySubmitted: 'تم استلام طلبك، سنقوم بالتحقق وتفعيل الخدمة قريباً.',
    screenshotRequired: 'يجب رفع صورة إثبات التحويل',
    // Phase 4 — Mobile Wallet
    payWithMobileWallet: 'الدفع عبر محفظة موبايل',
    mobileWalletAccountLabel: 'رقم المحفظة',
    mobileWalletNameLabel: 'اسم المستلم',
    mobileWalletInstructions: 'حوّل المبلغ إلى رقم محفظة الموبايل، ثم ارفع لقطة شاشة للتأكيد.',
    mobileWalletSubmitted: 'تم استلام طلبك، سنقوم بالتحقق وتفعيل الخدمة قريباً.',
    mobileWalletPendingTitle: 'دفعة محفظة موبايل قيد المراجعة',
    mobileWalletPendingSubtitle: 'ستُفعّل خدمتك بمجرد التحقق من التحويل.',
    // Phase 4 — Upgrade modal
    newStoreInfo: 'بيانات المتجر الجديد',
    storeType: 'نوع المتجر',
    storeTypeStore: 'متجر',
    clientDescription: 'شراء وبيع الإلكترونيات كفرد.',
    storeDescription: 'وصف المتجر (اختياري)',
    storeLogo: 'شعار المتجر',
    storeCover: 'صورة الغلاف (اختياري)',
    planCost: 'قيمة الخطة',
    monthlyBilling: 'شهرياً',
    monthly: 'شهري',
    yearly: 'سنوي',
    perMonthSuffix: '/شهر',
    perYearSuffix: '/سنة',
    fromPricePrefix: 'يبدأ من',
    paymentSuccessBody: 'تم تفعيل اشتراكك بنجاح.',
    paymentPendingBody: 'دفعتك قيد المراجعة، سنُفعّل الخدمة فور التحقق.',
    continueToStore: 'المتابعة إلى المتجر',
    // Update prompt
    updateRequiredTitle: 'حدّث ڤاتيكس للمتابعة',
    updateRequiredBody: 'نسخة جديدة من ڤاتيكس متاحة بتحسينات مهمة. حسابك وبياناتك محفوظة كما هي.',
    updateAvailableTitle: 'تحديث جديد متاح',
    updateAvailableBody: 'إصدار أحدث من ڤاتيكس أصبح متاحاً. حدّث الآن للحصول على أفضل تجربة.',
    updateNow: 'تحديث الآن',
    updateLater: 'لاحقاً',
    // Reviews
    reviews: 'التقييمات',
    noReviewsYet: 'لا يوجد تقييمات بعد',
    addReview: 'أضف تقييمك',
    editReview: 'تعديل تقييمك',
    saveReview: '✓ حفظ التقييم',
    savingReview: 'جاري الحفظ...',
    deleteReview: 'حذف',
    reviewCommentPlaceholder: 'شارك تجربتك مع هذا الإعلان (اختياري)...',
    selectStars: 'يرجى اختيار عدد النجوم',
    reviewSaved: 'تم حفظ تقييمك ✓',
    reviewDeleted: 'تم حذف تقييمك',
    reviewSaveError: 'تعذّر حفظ التقييم',
    signInToReview: 'لإضافة تقييم',
    signIn: 'سجّل الدخول',
    starPoor: 'سيء',
    starFair: 'مقبول',
    starGood: 'جيد',
    starVeryGood: 'جيد جداً',
    starExcellent: 'ممتاز',
    minutesAgo: (n) => `منذ ${n || 1} دقيقة`,
    hoursAgo: (n) => `منذ ${n} ساعة`,
    daysAgo: (n) => `منذ ${n} يوم`,
    reviewsCount: (n) => `${n} ${n === 1 ? 'تقييم' : 'تقييمات'}`,
    onboarding: {
      skip: 'تخطي',
      next: 'التالي',
      back: 'السابق',
      getStarted: 'ابدأ الآن',
      slide1: {
        title: 'أهلاً بك في ڤاتيكس',
        desc: 'سوق الإلكترونيات الأول في مصر — تصفّح أحدث المنتجات من متاجر موثوقة في كل المحافظات.',
      },
      slide2: {
        title: 'انشر إعلانك في دقائق',
        desc: 'صوّر منتجك، اكتب تفاصيله، وابدأ في استقبال رسايل المشترين مباشرة على الشات.',
      },
      slide3: {
        title: 'تواصل بأمان',
        desc: 'تقييمات حقيقية، تواصل مباشر، ودردشة داخل التطبيق تحفظ محادثاتك في مكان واحد.',
      },
    },
    storeLogoDialog: {
      title: '🎨 اكتمل شكل متجرك',
      body: 'المتاجر التي لديها شعار تحصل على ثقة أكبر من العملاء وتظهر بشكل احترافي في جميع الصفحات. أضف شعار متجرك في دقيقة واحدة.',
      dismiss: 'لاحقاً',
      cta: 'رفع الشعار',
    },
    addProductDialog: {
      title: '✨ ابدأ البيع اليوم',
      body: 'كل إعلان جديد يفتح لك باباً لعميل جديد. أضف منتجك الآن — الأمر لا يستغرق سوى دقائق، وسيظهر على فاتيكس مباشرة.',
      dismiss: 'لاحقاً',
      cta: 'إضافة إعلان',
    },
    importProducts: {
      chooserTitle: 'منتجاتك موجودة فين دلوقتي؟',
      chooserSubtitle: 'اختار الطريقة الأنسب ليك لإضافة منتجاتك.',
      optManual: 'مش موجودة في أي حتة، هضيفها بنفسي',
      optShopify: 'عندي متجر على Shopify',
      optEasyOrders: 'عندي متجر على EasyOrders',
      optExcel: 'عندي شيت Excel بالمنتجات',
      backToOptions: 'رجوع لاختيار طريقة الإضافة',
      bulkImportCta: 'استيراد بالجملة',
      bulkImportTitle: 'استيراد منتجات بالجملة',
      backToMyAds: 'رجوع لإعلاناتي',
      shopifyTitle: 'استيراد من Shopify',
      easyOrdersTitle: 'استيراد من Easy Orders',
      excelTitle: 'استيراد من Excel / CSV',
      loading: 'جارٍ التحميل…',
      connectedSince: 'متصل منذ {date}',
      disconnect: 'فصل',
      disconnectConfirmTitle: 'فصل الحساب؟',
      disconnectConfirmBody: 'لن تُحذف المنتجات التي استوردتها. يمكنك الربط مرة أخرى في أي وقت.',
      cancel: 'إلغاء',
      defaultCategory: 'التصنيف الافتراضي',
      defaultBrand: 'الماركة الافتراضية',
      defaultsHint: 'يُطبَّق على كل المنتجات، ويمكنك تغييره لكل منتج.',
      category: 'التصنيف',
      brand: 'الماركة',
      selectCategory: 'اختر التصنيف',
      selectBrand: 'اختر الماركة',
      removeRow: 'حذف من الاستيراد',
      rowLabel: 'الصف {row}',
      noTitle: '(بدون عنوان)',
      currency: 'ج.م',
      rowsCount: '{count} منتج جاهز للاستيراد',
      noRows: 'لا توجد منتجات للاستيراد.',
      skippedExisting: 'تم تخطي {n} منتج — مستورد بالفعل',
      errorsHeading: 'أخطاء',
      loadMore: 'تحميل المزيد',
      confirmBtn: 'تأكيد واستيراد {count} منتج',
      saving: 'جارٍ الحفظ…',
      importedTitle: 'تم الاستيراد',
      importedBody: 'تم استيراد {count} منتج بنجاح.',
      pickCategoryForEachRow: 'يرجى اختيار تصنيف لكل منتج للمتابعة.',
      pickBrandForEachRow: 'يرجى اختيار ماركة لكل منتج للمتابعة.',
      fixErrors: 'يرجى إصلاح الأخطاء في الملف وإعادة الرفع.',
      loadFailed: 'تعذر تحميل المنتجات. حاول مرة أخرى.',
      saveFailed: 'فشل حفظ المنتجات',
      rateLimited: 'تم تجاوز حد الطلبات. حاول مرة أخرى بعد {seconds} ثانية.',
      categoryNotFound: 'التصنيف غير موجود في الصف {row}.',
      brandNotFound: 'الماركة غير موجودة في الصف {row}.',
      capReached: 'وصلت للحد الأقصى من الإعلانات. اشترِ مساحات إضافية للمتابعة.',
      capReachedError: 'عدد المنتجات أكبر من رصيدك المتبقي (الحد {cap} إعلان). اشترِ إعلانات إضافية أو حوّل حسابك لمتجر.',
      capReachedErrorApplicant: 'عدد المنتجات أكبر من رصيدك المتبقي (الحد {cap} إعلان). اشترِ إعلانات إضافية أو استنى مراجعة طلب متجرك — الحد بيتشال بعد الموافقة.',
      capTitle: 'رصيد إعلاناتك',
      capUsed: '{count} من {cap} إعلان',
      capRemaining: 'متبقي {remaining}',
      capFull: 'وصلت للحد الأقصى',
      capHint: 'الحساب العادي له حد {cap} إعلانات مدى الحياة. اشترِ إعلانات إضافية أو حوّل حسابك لمتجر بدون حد.',
      capBuySlots: 'شراء إعلانات إضافية',
      capConvertStore: 'تحويل الحساب لمتجر',
      capStoreTrialHint: 'المتجر بدون حد للإعلانات — تجربة مجانية {days} يوم لأول مرة.',
      ok: 'حسناً',
      shopLabel: 'نطاق متجر Shopify',
      shopPlaceholder: 'my-store',
      shopHint: 'اكتب اسم متجرك كما يظهر في رابط myshopify.com.',
      shopInvalid: 'اسم المتجر غير صالح.',
      shopConnectBtn: 'ربط Shopify',
      shopConnectedTo: 'متصل بـ {shop}',
      shopLoadBtn: 'تحميل المنتجات من Shopify',
      shopReconnectNeeded: 'انتهت صلاحية الاتصال بـ Shopify. أعد الاتصال للمتابعة.',
      shopFirstBatchHint: 'يتم عرض أول 50 منتج. استورد ثم حمّل مرة أخرى لاستيراد الباقي.',
      eoConnectLabel: 'ربط حساب Easy Orders',
      eoApiKeyLabel: 'مفتاح واجهة البرمجة (Api-Key)',
      eoApiKeyPlaceholder: 'ألصق مفتاح Api-Key الخاص بك',
      eoApiKeyRequired: 'يرجى إدخال مفتاح Api-Key صحيح.',
      eoConnectBtn: 'ربط Easy Orders',
      eoConnected: 'متصل بـ Easy Orders',
      eoLoadBtn: 'تحميل المنتجات من Easy Orders',
      eoReconnectNeeded: 'انتهت صلاحية الاتصال بـ Easy Orders. أعد الاتصال للمتابعة.',
      eoInvalidKey: 'مفتاح Easy Orders غير صالح. راجع لوحة التحكم ثم حاول مرة أخرى.',
      eoMissingPermission: 'المفتاح لا يملك صلاحية قراءة المنتجات. فعّل صلاحية المنتجات للمفتاح في Easy Orders ثم حاول مرة أخرى.',
      eoUpstreamError: 'تعذّر الاتصال بـ Easy Orders حالياً. حاول مرة أخرى لاحقاً.',
      eoStepsTitle: 'كيفية الحصول على مفتاح Api-Key',
      eoStep1: 'من لوحة تحكم Easy Orders افتح "الإعدادات".',
      eoStep2: 'اختر "Public API" من القائمة.',
      eoStep3: 'اضغط "إنشاء" لإنشاء مفتاح API جديد.',
      eoStep4: 'فعّل صلاحية "عرض جميع المنتجات" (list all products) واحفظ.',
      eoStep5: 'انسخ المفتاح وألصقه هنا، ثم اضغط ربط Easy Orders.',
      eoOpenDashboard: 'فتح لوحة تحكم Easy Orders',
      excelSubtitle: 'ارفع ملف Excel (.xlsx) أو CSV يحتوي على المنتجات لمعاينة البيانات قبل الحفظ.',
      excelPickBtn: 'اختر ملف Excel أو CSV',
      excelChangeFile: 'تغيير الملف',
      excelTemplate: 'تحميل قالب CSV',
      excelTemplateHint: 'عمود الصور يحتوي روابط مفصولة بـ |، أما التصنيف والماركة فيتم اختيارهما بعد الرفع.',
      excelXlsUnsupported: 'صيغة .xls القديمة غير مدعومة. احفظ الملف بصيغة .xlsx أو CSV.',
      excelUnsupported: 'يرجى اختيار ملف .xlsx أو .csv.',
      excelReadFailed: 'تعذّرت قراءة الملف.',
      excelEmpty: 'الملف فارغ.',
      mapHeading: 'ربط الأعمدة',
      mapTitle: 'العنوان',
      mapDescription: 'الوصف',
      mapPrice: 'السعر',
      mapImages: 'الصور',
      mapNone: '— بدون —',
      mapPlaceholder: '— اختر العمود —',
      mapRequiredHint: 'اربط الأعمدة المطلوبة (العنوان، السعر) للمتابعة.',
      previewBtn: 'معاينة',
      uploadFailed: 'فشل رفع الملف',
    },
    subscriptionExpiring: {
      title: 'اشتراكك على وشك الانتهاء',
      body: 'ينتهي اشتراك متجرك في {date}. للتجديد التلقائي، تأكد من وجود رصيد كافٍ في محفظتك قبل هذا التاريخ.',
      walletBalance: 'رصيد المحفظة الحالي',
      topUpCta: 'شحن المحفظة الآن',
      laterCta: 'لاحقاً',
    },
    usePromoCreditsDialog: {
      title: 'عندك أرصدة إعلانات لم تُستخدم',
      body: 'استخدم أرصدة الترويج لرفع منتجاتك إلى أعلى نتائج البحث لمدة {days} أيام.',
      creditsLabel: 'أرصدتك المتاحة',
      cta: 'رَوِّج إعلاناً الآن',
      dismiss: 'لاحقاً',
    },
    storeVerifyDialog: {
      title: 'وثّق متجرك',
      badge: 'موثّق',
      body: 'التوثيق مجاني ويستغرق دقائق قليلة، ويضيف شارة "موثّق" لمتجرك ليثق بك المشترون أكثر.',
      cta: 'وثّق الآن',
      dismiss: 'لاحقاً',
    },
    storeCategoriesBrandsDialog: {
      title: '🏷️ حسّن ظهور متجرك',
      hookLine: 'متجرك لم يُصنَّف بعد بأي فئات أو ماركات',
      body: 'اختر الفئات والماركات التي يعمل بها متجرك لنساعدك على الظهور للعملاء المهتمين وزيادة فرص التواصل معك.',
      cta: '✨ اختر الفئات والماركات',
      dismiss: 'لاحقاً',
    },
    categoriesBrandsPage: {
      headline: 'الفئات والماركات',
      description: 'اختر الفئات والماركات التي يعمل بها متجرك حتى نساعد العملاء المهتمين في الوصول إليك بسهولة.',
      loading: 'جاري التحميل...',
      categoriesLabel: 'الفئات',
      brandsLabel: 'الماركات',
      selectedLabel: 'مختارة',
      noCategories: 'لا توجد فئات متاحة حالياً',
      noBrands: 'لا توجد ماركات متاحة حالياً',
      saveButton: 'حفظ التغييرات',
      saving: '⏳ جاري الحفظ...',
      savedSuccess: 'تم حفظ التفضيلات بنجاح ✓',
      saveError: 'حدث خطأ أثناء الحفظ',
    },
    rateApp: {
      title: 'تستمتع بفاتيكس؟',
      body: 'رأيك يهمنا. لو التجربة عجبتك، قيّمنا في المتجر — لو عندك ملاحظة، احكيلنا مباشرة.',
      positiveCta: 'نعم، أُقيّم',
      negativeCta: 'أرسل ملاحظة',
    },
    chat: {
      quickReplies: 'ردود سريعة',
      photosSelected: '{n} صور مختارة · الحد الأقصى 10',
      photo: 'صورة',
      photos: 'صور',
      voiceMessage: 'رسالة صوتية',
      recording: 'جاري التسجيل…',
      micDenied: 'اسمح للتطبيق باستخدام الميكروفون',
      notSent: 'لم تُرسل — اضغط لإعادة المحاولة',
      urgentButton: '⚡ خلي جيكو يكلّم البياع، أنا مستعجل',
      urgentSending: 'بنبعت…',
      urgentSent: 'جيكو بعت للبياع إنك مستعجل ✓',
      urgentFailed: 'مقدرناش نبعت دلوقتي، جرّب تاني',
      typing: 'يكتب…',
      recordingVoice: 'بيسجل رسالة صوتية…',
      online: 'متصل الآن',
      loadOlder: 'تحميل رسائل أقدم',
      uploadFailed: 'فشل رفع الملف، حاول مرة أخرى',
      tooManyImages: 'الحد الأقصى 10 صور في الرسالة الواحدة',
      updateToListen: 'حدّث التطبيق لسماع الرسائل الصوتية',
      attach: 'إرفاق صور',
      camera: 'الكاميرا',
      gallery: 'معرض الصور',
      addCaption: 'أضف تعليقًا…',
      cameraDenied: 'اسمح للتطبيق باستخدام الكاميرا من الإعدادات',
      tooLarge: 'الصورة أكبر من 15 ميجا',
      removePhoto: 'إزالة الصورة',
      slideToCancel: 'اسحب للإلغاء',
      holdToRecord: 'اضغط مطولاً عشان تسجل',
      recordVoice: 'سجّل رسالة صوتية',
      discardVoice: 'امسح التسجيل',
      sendVoice: 'ابعت الرسالة الصوتية',
      playVoice: 'شغّل',
      pauseVoice: 'وقّف مؤقتًا',
      playbackSpeed: 'سرعة التشغيل',
    },
    offer: {
      button: 'اعرض سعرك',
      offered: 'عرضت {amount} ج ✓',
      title: 'اعرض سعرك',
      listPrice: 'السعر المطلوب',
      yourPrice: 'سعرك',
      minLine: 'أقل عرض مسموح {min} ج',
      send: 'ابعت العرض',
      hint: 'العرض بيوصل للبياع في المحادثة، وتقدروا تتفقوا بعدها.',
      tooLow: 'أقل عرض مسموح {min} ج',
      tooHigh: 'العرض ميزيدش عن السعر المطلوب',
      askingChip: 'بالسعر',
      exists: 'إنت عرضت {amount} ج على الإعلان ده قبل كده',
      bubbleTitle: 'عرض سعر',
      locked: '💰 زبون جاهز يشتري وبعتلك عرض سعر — افتح المحادثة وشوف المبلغ 🔒',
    },
    leads: {
      lockedMessage: 'زبون جديد مهتم بإعلانك',
      lockedHint: 'افتح المحادثة وكلّمه براحتك، من غير حد رسايل',
      newBuyer: 'زبون جديد',
      bannerTitle: 'زبون مهتم مستني ردّك — افتح المحادثة وكلّمه براحتك',
      bannerFree: 'عندك {n} زباين مجانًا الشهر ده',
      bannerCredits: 'رصيدك: {n} زباين',
      unlock: 'كلّم الزبون',
      unlocking: 'جاري الفتح...',
      buyPack: 'اشتري باقة زباين',
      orPro: 'أو اشترك في برو',
      openedFree: 'اتفتحت مجانًا — فاضلك {left} من {total} الشهر ده',
      openedCredit: 'اتفتحت — فاضل في رصيدك {n} زباين',
      unlockFailed: 'تعذر فتح المحادثة، حاول تاني',
      filterLocked: 'مقفولة',
      filterAll: 'الكل',
      counter: 'عندك {free} من {total} زباين مجانًا الشهر ده + {credits} في رصيدك',
      resetsOn: 'الزباين المجانية بتتجدد {date}',
      pageTitle: 'باقات الزباين',
      pageIntro: 'كل زبون = محادثة كاملة معاه، تكلّمه فيها براحتك من غير حد رسايل. الرصيد مبيخلصش.',
      owned: 'رصيد الزباين',
      freeLeft: 'مجاني الشهر ده',
      never: 'مبيخلصش',
      none: 'مفيش باقات متاحة دلوقتي.',
      loadFailed: 'تعذر تحميل الباقات.',
      leadsWord: 'زباين',
      packSub: 'كل زبون محادثة كاملة من غير حد رسايل',
      pendingBody: 'هنراجع التحويل ونضيف الرصيد لحسابك خلال 24 ساعة.',
      walletBody: 'الرصيد اتضاف لحسابك.',
      unlockedAfterBuy: 'والمحادثة اتفتحت.',
      backToChat: 'ارجع للمحادثة',
      backToInbox: 'ارجع للرسايل',
      storeUpgradeTitle: 'عندك محل؟',
      storeUpgradeBody: 'المحلات بتكلّم كل الزباين من غير رصيد. حوّل حسابك لمحل.',
      storeUpgradeCta: 'حوّل لمحل',
      menu: 'باقات الزباين',
      introTitle: 'زباين جداد مهتمين بإعلاناتك',
      introBody: 'كل شهر عندك {total} زباين جداد مجانًا. بعدها تقدر تكلّم أي زبون جديد بزبون واحد من رصيدك — والمحادثة بتفضل مفتوحة على طول من غير حد رسايل. المحادثات القديمة مفتوحة زي ما هي.',
      introOk: 'تمام',
      dailyCap: 'وصلت للحد اليومي لمحادثات جديدة، جرّب بكرة',
    },
    invites: {
      menu: 'ادعي صحابك واكسب',
      cardTitle: 'ادعي صاحبك وخُد زباين ببلاش 🎁',
      cardBody: 'كل صاحب ينزّل فاتكس ويسجّل برقمه = {leads} زباين هدية ليك.',
      title: 'ادعي صحابك',
      subtitle: 'ابعت فاتكس لصحابك على واتساب، وكل واحد يسجّل تاخد زباين ببلاش، وهو كمان ياخد هدية.',
      unavailable: 'الدعوات مش متاحة دلوقتي، جرّب بعدين.',
      howTitle: 'بتشتغل إزاي؟',
      step1: 'اكتب رقم صاحبك واضغط ابعت — هيفتحلك واتساب برسالة جاهزة.',
      step2: 'أول ما صاحبك ينزّل التطبيق ويسجّل بنفس الرقم، تاخد {leads} زباين هدية.',
      step3: 'وصاحبك أول إعلان ينزّله يتميّز ببلاش لمدة {days} يوم.',
      capNote: 'استخدمت {used} من {cap} دعوات الشهر ده',
      noCap: 'مفيش حد أقصى للدعوات',
      capHint: 'تقدر تدعي لحد {cap} أصحاب في الشهر — فاضلك {left}',
      capReached: 'وصلت للحد بتاع الشهر ده ({cap} أصحاب). تقدر تدعي تاني أول الشهر الجاي.',
      phoneLabel: 'رقم صاحبك',
      phonePlaceholder: '01xxxxxxxxx',
      send: 'ابعت على واتساب',
      sending: 'جاري التجهيز…',
      yourCode: 'كود الدعوة بتاعك',
      codeHint: 'لو صاحبك سجّل برقم تاني، يكتب الكود ده وهو بيسجّل.',
      copy: 'نسخ',
      copied: 'اتنسخ ✓',
      statsSent: 'دعوات',
      statsJoined: 'سجّلوا',
      statsCredits: 'زباين كسبتهم',
      recentTitle: 'دعواتك',
      empty: 'لسه مدعيتش حد. ابدأ دلوقتي!',
      statusPending: 'مستني يسجّل',
      statusRegistered: 'سجّل ✓',
      statusRejected: 'مش محسوبة',
      reasonPhoneUsed: 'الرقم ده كان مسجّل قبل كده',
      reasonNotVerified: 'الرقم متأكدش بكود',
      reasonMonthlyCap: 'سجّل بعد ما وصلت للحد الشهري',
      reasonOtherInviter: 'حد تاني دعاه قبلك',
      errAlreadyUser: 'الرقم ده عنده حساب على فاتكس بالفعل',
      errSelf: 'مينفعش تدعي نفسك 😄',
      errPhone: 'اكتب رقم موبايل صحيح',
      giftTitle: '🎁 هدية الدعوة: تمييز مجاني {days} يوم',
      giftApplied: 'إعلانك اتميّز ببلاش وهيظهر في الأول.',
      giftPending: 'إعلانك لسه بيتراجع — اختار إعلان يتميّز بيه ببلاش.',
      codeLabel: 'كود الدعوة (اختياري)',
      haveCode: 'معاك كود دعوة؟',
      creditsEarned: '+{n} زباين',
    },
    buySlots: {
      navLabel: 'إعلانات إضافية',
      heading: 'اشتري إعلانات إضافية 🎟',
      description: 'كل إعلان إضافي يرفع الحد الأقصى لإعلاناتك بشكل دائم ولا ينتهي.',
      extraSlotsOwned: 'إعلانات إضافية مُلكك',
      permanentSlot: 'إعلان دائم',
      walletBalance: 'رصيد المحفظة',
      loading: 'جاري التحميل...',
      noBundles: 'لا توجد باقات متاحة حالياً.',
      perSlotPermanent: 'ج.م / إعلان · دائم',
      buyArrow: 'اشترِ ←',
      extraSlotsPermanentSuffix: ' إعلان إضافي · دائم',
      capReachedTitle: 'وصلت للحد الأقصى من الإعلانات',
      capReachedBody: 'استخدمت كل الإعلانات المتاحة. اشترِ إعلانات إضافية لإكمال نشر إعلانك.',
      capReachedCta: 'اشترِ إعلانات إضافية',
      choosePaymentMethod: 'اختر طريقة الدفع:',
      payWithWallet: 'الدفع من المحفظة',
      payWithWalletNote: 'سيتم خصم المبلغ من رصيد محفظتك فوراً.',
      insufficientWallet: 'رصيد المحفظة غير كافٍ',
      instantTransfer: 'تحويل فوري',
      mobileWallet: 'محفظة موبايل',
      walletsListed: 'فودافون · اتصالات · وي',
      applePayCta: 'ادفع عبر Apple',
      applePayProcessing: 'جاري إتمام الدفع...',
      cancelPayment: 'إلغاء',
      yourPhone: 'رقمك *',
      phonePlaceholder: '01xxxxxxxxx',
      transferReceiptPhoto: 'صورة إيصال التحويل *',
      imageHint: 'JPG · PNG · صورة واضحة',
      sendReceipt: 'إرسال الإيصال',
      submitting: 'جاري الإرسال...',
      missingScreenshot: 'يرجى رفع صورة الإيصال',
      missingPhone: 'يرجى إدخال رقم الهاتف',
      requestReceivedTitle: 'تم استلام طلبك!',
      withinHours: 'سيقوم فريق Vatix بمراجعة التحويل وإضافة الإعلانات الإضافية خلال 24 ساعة.',
      finishAfterApproval: 'يمكنك إكمال نشر إعلانك بعد الموافقة.',
      addListing: 'أضف إعلان',
      buyAnotherPack: 'اشترِ باقة أخرى ←',
      paymentSuccessTitle: 'تم الدفع بنجاح!',
      walletDeductedBody: 'تم خصم المبلغ من محفظتك وإضافة الإعلانات الإضافية فوراً.',
      appleSuccessBody: 'تم تأكيد الدفع عبر App Store وإضافة الإعلانات الإضافية فوراً.',
      extraSlotsOwnedLabel: 'الإعلانات الإضافية المُلكك:',
      remainingWalletBalance: 'رصيد المحفظة المتبقي:',
      redirectingToListing: 'جاري توجيهك لإكمال الإعلان...',
      continueImporting: 'أكمل الاستيراد',
      redirectingToImport: 'جاري توجيهك لإكمال الاستيراد...',
      finishImportAfterApproval: 'يمكنك إكمال الاستيراد بعد الموافقة.',
      paymentFailed: 'فشل الدفع، حاول مرة أخرى',
    },
    promoteStore: {
      heading: 'ترويج المتجر ⭐',
      description: 'يظهر متجرك المميز في أول قائمة المتاجر مع شارة «مميز» طوال مدة الترويج، ويظهر متجرك أولاً في شريط المتاجر المميزة بصفحات المنتجات. الشراء مرة أخرى يمدّد المدة.',
      offerSummary: '{price} لمدة {days} أيام',
      activeUntil: 'متجرك مميز حتى {date}',
      notPromoted: 'متجرك غير مميز حالياً',
      loadError: 'تعذّر تحميل عرض الترويج. حاول مرة أخرى.',
      retry: 'إعادة المحاولة',
      storesOnly: 'ترويج المتجر متاح للمتاجر فقط.',
      renewFirst: 'جدّد اشتراكك أولاً قبل ترويج متجرك.',
      unavailable: 'الشراء غير متاح حالياً، حاول مرة أخرى لاحقاً.',
      promoteAgain: 'مدّد الترويج ←',
      promotedUntilLabel: 'مميز حتى:',
      withinHours: 'سيقوم فريق Vatix بمراجعة التحويل وتفعيل ترويج متجرك خلال 24 ساعة.',
      walletDeductedBody: 'تم خصم المبلغ من محفظتك وتفعيل ترويج متجرك فوراً.',
      appleSuccessBody: 'تم تأكيد الدفع عبر App Store وتفعيل ترويج متجرك فوراً.',
      backToDashboard: 'العودة للوحة التحكم',
      productsCount: '{n} منتج',
      firstBadge: 'في الأول',
      featuredBadge: 'مميز ⭐',
      stageTitle: 'حط متجرك',
      stageTitleEm: 'تحت الأضواء',
      stageSub: 'أول متجر يشوفه كل عميل بيدوّر على إلكترونيات',
      equationTitle: 'معادلة الربح بتاعتك',
      last30: 'آخر 30 يوم',
      eqViews: 'مشاهدة',
      eqContact: 'عميل كلّمك',
      eqSales: 'مبيعات',
      eqProfit: 'وأرباح',
      eqBoost: 'كل **{n} مشاهدة** بتجيبلك عميل. الترويج بيكبّر أول خطوة في المعادلة — والباقي بييجي وراها.',
      eqBoostGeneric: 'مشاهدات أكتر يعني عملاء أكتر. الترويج بيكبّر أول خطوة في المعادلة — والباقي بييجي وراها.',
      viewsTitle: 'مشاهدات متجرك',
      axisFrom: 'من 30 يوم',
      axisToday: 'النهارده',
      viewsToday: '{n} مشاهدة النهارده',
      whereTitle: 'هتظهر فين؟',
      swipeHint: 'اسحب ←',
      place1Title: 'أول متجر في القائمة',
      place1Sub: 'بشارة «مميز» ⭐',
      place2Title: 'في كل صفحة منتج',
      place2Sub: 'شريط المتاجر المميزة',
      place3Title: 'الصفحة الرئيسية',
      place3Sub: 'أول المتاجر المميزة',
      ticketTitle: 'تذكرة الترويج',
      perDayUnit: 'ج.م / يوم',
      dayUnit: 'يوم',
      ticketHint: '💡 بيعة واحدة زيادة ممكن تغطي التكلفة كلها',
      ctaPromote: 'روّج متجري الآن ←',
      trustLine: '🔒 دفع آمن · مرة واحدة · بدون اشتراك',
      liveNow: 'تحت الأضواء الآن',
      daysLeft: 'أيام باقية',
      promotedTitle: 'متجرك',
      promotedTitleEm: 'في المقدمة',
      runningUntil: 'الترويج شغّال لحد {date}',
      extendTitle: 'مدّد قبل ما ينتهي',
      extendPlus: '+{days} أيام',
      legendElapsed: 'اللي فات',
      legendLeft: 'باقي {n} أيام',
      legendAdded: '+{days} أيام جديدة',
      extendNote: 'الأيام الجديدة بتتضاف **بعد {end}** — مش هتخسر ولا يوم، ومتجرك يفضل في المقدمة لحد **{newEnd}**.',
      ctaExtend: 'مدّد {days} أيام ←',
      newEndLine: 'ينتهي الترويج الجديد {date}',
      reviewNote: 'تحويل + صورة الإيصال · التفعيل بعد المراجعة خلال 24 ساعة',
    },
    expiredRecovery: {
      title: 'انتهى اشتراكك',
      subtitle: 'اختر كيف تريد المتابعة',
      optionInstapayTitle: 'تجديد الاشتراك عبر إنستاباي',
      optionInstapayDesc: 'حوّل من تطبيق البنك وارفع لقطة الشاشة للمراجعة',
      optionConvertTitle: 'التحويل إلى حساب عميل',
      optionConvertDesc: 'أوقف الاشتراك واستخدم حسابك كعميل عادي',
      convertConfirmTitle: 'تأكيد التحويل',
      convertConfirmBody: 'سيتم إخفاء منتجاتك وتحويل حسابك إلى عميل. يمكنك الترقية لاحقاً في أي وقت.',
      convertBtn: 'تأكيد التحويل',
      converting: 'جاري التحويل...',
      back: 'رجوع',
      close: 'إغلاق',
      instapayTitle: 'الدفع عبر إنستاباي',
      instapayAccount: 'حساب المستلم',
      instapayAmount: 'المبلغ',
      instapayInstructions: 'حوّل المبلغ من تطبيق البنك، ثم ارفع لقطة شاشة للتحويل ورقم الهاتف المُرسِل.',
      buyerPhone: 'رقم الهاتف المُرسِل',
      buyerPhonePlaceholder: '01xxxxxxxxx',
      screenshot: 'لقطة شاشة التحويل',
      submitInstapay: 'إرسال للمراجعة',
      submitting: 'جاري الإرسال...',
      missingScreenshot: 'يرجى رفع لقطة الشاشة',
      missingBuyerPhone: 'يرجى إدخال رقم الهاتف',
      instapayDoneTitle: 'تم الاستلام',
      instapayDoneBody: 'سنراجع تحويلك ونفعّل اشتراكك قريباً. يمكنك تسجيل الدخول بعد التأكيد.',
      optionMobileWalletTitle: 'جدّد الاشتراك عبر محفظة موبايل',
      optionMobileWalletDesc: 'حوّل من تطبيق محفظتك وارفع لقطة الشاشة للمراجعة',
      mobileWalletTitle: 'الدفع عبر محفظة موبايل',
      mobileWalletAccount: 'رقم محفظة الموبايل',
      mobileWalletAmount: 'المبلغ',
      mobileWalletInstructions: 'حوّل المبلغ إلى رقم المحفظة أعلاه من تطبيق محفظتك، ثم ارفع صورة إيصال التحويل ورقم الهاتف الذي حوّلت منه.',
      submitMobileWallet: 'إرسال للمراجعة',
      mobileWalletDoneTitle: 'تم الاستلام',
      mobileWalletDoneBody: 'سنراجع تحويلك ونفعّل اشتراكك قريباً. يمكنك تسجيل الدخول بعد التأكيد.',
      optionAppleTitle: 'الدفع عبر Apple',
      optionAppleDesc: 'ادفع من خلال App Store وسيتم تفعيل اشتراكك فوراً',
      appleProcessing: 'جاري إتمام الدفع...',
      appleDoneTitle: 'تم تفعيل اشتراكك',
      appleDoneBody: 'تم تجديد اشتراكك بنجاح. يتم تسجيل دخولك الآن.',
      planStore: 'تجديد المتجر',
      planPro: 'فاتكس برو',
      proWarning: 'مع فاتكس برو صفحة المتجر هتتقفل والحساب هيتحول لعميل برو. إعلاناتك هتفضل موجودة.',
      autoConvertNotice: 'لو مدفعتش، الحساب هيتحول لعميل عادي يوم {date}.',
      proDoneBody: 'استلمنا طلبك. فاتكس برو هيتفعل بعد المراجعة، وبعدها سجّل دخولك عادي.',
      proAppleDoneBody: 'تم تفعيل فاتكس برو بنجاح. يتم تسجيل دخولك الآن.',
    },
    assistant: {
      navLabel: 'جيكو', menuSub: 'مساعدة، شكوى، اقتراح، أو دوّر على جهاز', fabLabel: 'اسأل جيكو', pageTitle: 'مساعد جيكو',
      hello: 'أهلاً! أنا جيكو 👋 أقدر أساعدك في إيه؟',
      off: 'المساعد مش متاح دلوقتي. جرّب تاني بعدين.',
      soon: 'قريبًا',
      searchTitle: '🔍 بدوّر على جهاز', searchBody: 'قولّي على الجهاز وأنا أبعت طلبك للبياعين',
      supportTitle: '🛟 محتاج مساعدة', supportBody: 'سؤال عن حسابك أو إعلاناتك أو خدمات Vatix المدفوعة.',
      complaintTitle: '⚠️ عندي شكوى', complaintBody: 'نصب، إعلان مزيّف، بيّاع اتعامل وحش، أو مشكلة في الأبلكيشن.',
      suggestionTitle: '💡 عندي اقتراح', suggestionBody: 'قولّنا إيه ناقص في Vatix وإيه نعمله أحسن.',
      requestsLink: 'إنت بيّاع؟ شوف طلبات الشراء ←',
      supportHours: 'فريق الدعم بيرد من {from} لـ {to} بتوقيت القاهرة',
      supportClosed: 'إحنا قافلين دلوقتي، ابعت وهنرد عليك أول ما نفتح.',
      loginNeeded: 'سجّل دخول الأول عشان نقدر نرد عليك', loginBtn: 'تسجيل الدخول',
      pickCategory: 'الموضوع عن إيه؟', writeText: 'احكيلنا بالتفصيل', textPh: 'اكتب هنا...',
      textMin: 'اكتب 5 حروف على الأقل', next: 'التالي', back: 'رجوع', skip: 'تخطّي',
      thinking: 'جيكو بيفكّر...', answerPh: 'اكتب إجابتك...',
      confirmTitle: 'هبعت ده لفريق Vatix، تمام؟', send: 'ابعت ✓', sending: 'بيتبعت...', edit: 'عدّل',
      doneTitle: 'وصلنا، شكرًا! 🙏', doneSuggestion: 'هنقرا اقتراحك، ولو نفّذناه هنبلغك.',
      doneTicket: 'رقم طلبك #{id}. هنرد عليك هنا وفي الإشعارات.', doneAgain: 'عندي حاجة تانية',
      errorGeneric: 'حصلت مشكلة، جرّب تاني.',
      searchPh: 'مثلاً: آيفون 13 برو أقل من 25 ألف',
      priceTitle: '🏷️ اسأل عن سعر',
      priceBody: 'قولي الجهاز وأنا أقولك سعره الاسترشادي.',
      pricePh: 'مثلاً: آيفون 13 برو 256',
      priceAsk: 'اعرف السعر',
      priceAgain: 'اسأل عن جهاز تاني',
      priceCandidates: 'تقصد أنهي واحد؟',
      priceGuideLink: 'شوف دليل الأسعار',
      priceLabel: 'سعر استرشادي',
      priceAvg: 'المتوسط',
      priceUsed: 'مستعمل',
      priceNew: 'جديد',
      searchBtn: 'دوّر',
      searching: 'بدوّر…',
      seeAll: 'شوف كل النتايج',
      askSellers: 'مش لاقي؟ اطلب من البياعين',
      noResults: 'ملقتش حاجة مطابقة، جرّب كلام تاني',
      reqTitle: 'هبعت طلبك للبياعين', reqAnswerPh: 'اكتب ردك…', reqConfirmTitle: 'ده طلبك، أبعته للبياعين؟',
      reqDevice: 'الجهاز', reqCategory: 'القسم', reqArea: 'المنطقة', reqBudget: 'الميزانية', reqStorage: 'المساحة', reqAny: 'مش محدد',
      reqSend: 'ابعت للبياعين', reqDoneTitle: 'طلبك اتبعت ✅', reqDone: 'بعتنا طلبك لـ {n} بياع. هتلاقي الردود في صفحة طلباتك وفي الإشعارات.',
      reqView: 'شوف الطلب', reqLogin: 'سجّل دخول الأول عشان أبعت طلبك للبياعين.', reqStart: 'لسه بفكّر…',
      sellerAsk: 'ابعتلي لينك الإعلان أو صفحة المتجر عشان نعرف مين البيّاع.',
      sellerLinkPh: 'https://vatix.store/products/…',
      sellerHint: 'افتح الإعلان أو المتجر واعمل نسخ للينك من زرار المشاركة.',
      sellerLinkMin: 'حط لينك الإعلان أو المتجر',
      sellerConfirm: 'ده البيّاع اللي تقصده؟',
      sellerName: 'البيّاع',
      sellerProduct: 'الإعلان',
      sellerYes: 'أيوه، كمّل',
      sellerChange: 'غيّر اللينك',
      aiResolved: 'اتحلّت 👍',
      aiEscalate: 'لأ، ابعت للفريق',
      aiNote: 'الرد ده من جيكو حسب بيانات حسابك.',
      aiReplyPh: 'اكتب ردك أو اسأل سؤال تاني…',
      aiReply: 'ابعت',
      aiFail: 'جيكو مش قادر يرد دلوقتي — جرّب تاني أو ابعت للفريق.',
      aiYou: 'إنت',
      aiBot: 'جيكو',
      escalateTitle: 'هنبعت سؤالك لفريق الدعم:',
      mineTitle: 'طلباتي السابقة', mineEmpty: 'مافيش طلبات لسه.',
      msgLink: 'رسايلي مع الدعم', msgTitle: 'رسايلي مع الدعم', msgCount: '{n} رسايل', msgNewCount: '{n} فيها رد جديد',
      msgEmpty: 'مفيش رسايل لسه', msgEmptyBody: 'أي سؤال أو شكوى أو اقتراح تبعته لجيكو هيظهر هنا مع رد الفريق.', msgAsk: 'اسأل جيكو',
      msgLoadFailed: 'مقدرناش نحمّل رسايلك، جرّب تاني', msgRetry: 'جرّب تاني', msgNewReply: 'رد جديد', msgNotFound: 'الرسالة دي مش موجودة',
      msgAll: 'كل رسايلي', stepSent: 'اتبعت', stepReplied: 'اترد عليك', stepClosed: 'اتقفل',
      msgTeam: 'فريق Vatix', msgYou: 'إنت', msgClose: 'تمام، اقفل الطلب', msgNeedMore: 'لسه محتاج حاجة',
      msgReplyPh: 'ردّ على الفريق…', msgSend: 'ابعت', msgWaiting: 'لسه مستني رد الفريق. هنبعتلك إشعار أول ما يردوا.',
      msgInChat: 'الفريق ردّ عليك في شات جيكو قبل كده.', msgClosed: 'الطلب اتقفل. لو لسه محتاج حاجة اكتبلنا وهنفتحه تاني.',
      msgSuggestion: 'شكرًا على اقتراحك! هنبلغك لو اتغيرت حالته.', helpRow: 'المساعدة والدعم', helpRowSub: 'رسايلك وردود الفريق',
      kind: { complaint: 'شكوى', suggestion: 'اقتراح', support: 'مساعدة' },
      status: {
        open: 'مفتوح', answered: 'اتردّ عليه', closed: 'مقفول',
        new: 'جديد', reviewing: 'بنراجعه', shipped: 'اتنفّذ 🎉', wont_do: 'مش هيتنفّذ دلوقتي',
      },
      cat: {
        missing_device: 'جهاز مش لاقيه', search_listings: 'البحث والإعلانات', trust_safety: 'الأمان والثقة',
        seller_contact: 'التواصل مع البيّاع', seller_tools: 'أدوات البيّاعين', vatix_paid_services: 'خدمات Vatix المدفوعة',
        app_feature: 'ميزة في الأبلكيشن', scam_or_fraud: 'نصب أو احتيال', fake_listing: 'إعلان مزيّف',
        seller_behavior: 'تعامل البيّاع', account_problem: 'مشكلة في حسابي', vatix_payment: 'دفعت لـ Vatix',
        app_bug: 'مشكلة في الأبلكيشن', account: 'حسابي', listings: 'إعلاناتي', store: 'متجري', other: 'حاجة تانية',
      },
    },
    bro: {
      // Identity
      name: 'جيكو', badge: 'مساعد فاتكس الرسمي', navLink: 'جيكو', pillLabel: 'خلي جيكو يدورلي عليه',
      // Product page card (B) + sticky bar
      chipCheaper: '💸 أرخص من {price}', chipBetter: '✨ حالة أحسن', chipBox: '📦 بالعلبة',
      ctaFind: '🔍 دوّرلي على زيه', stickyCta: 'VB · دوّرلي على زيه ←',
      // Sold-listing takeover (C)
      soldTitle: 'الإعلان ده اتباع 😕 بس جيكو يلاقيلك زيه', ctaFindAvailable: '🔍 دوّرلي على واحد متاح',
      // Entry points
      heroStrip: 'مش لاقي اللي عايزه؟ خلّي جيكو يدوّرلك', searchEmptyTitle: 'ملقيتش اللي بتدوّر عليه؟',
      searchEmptyBody: 'جيكو يسأل البيّاعين بدالك ويرجعلك بالمتاح بس.', searchEmptyCta: '🔍 دوّرلي على {model}',
      // Intake form
      intakeTitle: 'قول لجيكو عايز إيه', stepCategory: 'القسم', stepBrand: 'الماركة', stepModel: 'الموديل',
      stepStorage: 'السعة', stepArea: 'المنطقة', stepBudget: 'الميزانية',
      optional: 'اختياري', required: 'مطلوب', modelPlaceholder: 'مثلاً: آيفون 15 برو', storagePlaceholder: 'مثلاً: 256',
      budgetMin: 'من', budgetMax: 'لحد', wantsLabel: 'عايزه إزاي؟',
      wantCheaper: '💸 أرخص', wantBetterCondition: '✨ حالة أحسن', wantWithBox: '📦 بالعلبة',
      knownFromSearch: '✓ عرفت من بحثك', edit: 'تعديل',
      submit: '🚀 يلا يا جيكو دوّر', submitting: 'بدوّر…',
      intakeFooter: '🔒 جيكو بيعرّف نفسه للبيّاعين إنه مساعد فاتكس بيسأل لمشتري حقيقي، ومبيشاركش رقمك ولا اسمك غير لما تكلّم البيّاع بنفسك.',
      errModelRequired: 'اكتب اسم الموديل', errAreaRequired: 'اختار المنطقة', errBudgetRange: 'أقل ميزانية لازم تكون أقل من أعلى ميزانية',
      intakeLoadFailed: 'مقدرناش نحمّل الأقسام والمناطق، جرّب تاني', errCategoryRequired: 'اختار القسم', areaPlaceholder: 'اختار المنطقة',
      intakeHeroTitle: 'أنا جيكو، هدوّرلك أنا 👋', intakeHint: 'قولّي على الجهاز اللي عايزه، وأنا أسأل كل البيّاعين وأرجعلك بالمتاح بس.',
      sectionDevice: 'الجهاز', sectionWhere: 'المنطقة والميزانية', categoryPlaceholder: 'اختار القسم', brandPlaceholder: 'أي ماركة',
      // Request page
      askingProgress: 'بسأل {asked} بيّاعين… {available} أكّدوا',
      pillAvailable: '✓ متاح', pillSold: '✕ اتباع', pillPending: '⏳ لسه بيردّوا',
      sectionAvailable: 'متاحين دلوقتي', sectionSold: 'اتباع · مخفي',
      cheapestRibbon: '⭐ أرخص سعر', priceDrop: 'نزل {amount}', priceEgp: '{price} ج',
      chatSeller: '💬 كلّم البيّاع', viewAd: 'الإعلان', connecting: 'بفتحلك المحادثة…',
      stopSearch: 'وقّف البحث', rerun: 'دوّر تاني',
      foundButton: 'لقيت جهاز خلاص', searchingUntil: 'هفضل أدوّر لحد {date}',
      noCandidatesYet: 'لسه مفيش حد عنده الجهاز ده — هدوّر تاني كل يوم.',
      emptyTitle: 'ملقيتش حاجة دلوقتي', widenArea: 'وسّع المنطقة', dropBudget: 'شيل الميزانية',
      // Requests list
      listTitle: 'طلباتي مع جيكو', listEmpty: 'لسه مفيش طلبات. قول لجيكو عايز إيه وهو يدوّرلك.', newRequest: 'طلب جديد',
      listSubtitle: 'جيكو بيدوّرلك عند المحلات والبائعين', kpiSearching: 'بيدوّر دلوقتي', kpiOffers: 'عرض وصلك', kpiFound: 'لقيته ✓',
      foundBanner: 'جيكو لقى {n} جهاز متاح لطلباتك', foundBannerCta: 'شوفهم',
      filterAll: 'الكل', filterSearching: 'بيدوّر', filterFound: 'لقيته', filterEnded: 'منتهي',
      countAsked: 'اتسأل', countAvailable: 'متاح', countPending: 'مستني', leftDays: 'باقي {n} يوم', leftHours: 'باقي {n} ساعة',
      bestOffersTitle: 'أحسن العروض اللي وصلتك', fitInBudget: 'في ميزانيتك', fitUnder: 'أقل من ميزانيتك بـ {amount}', fitNearBudget: 'قريب من ميزانيتك',
      allOffers: 'كل العروض ({n})', foundShort: 'لقيته ✓', foundConfirm: 'تأكد إنك لقيت الجهاز؟ جيكو هيوقف البحث.',
      expiredTip: '💡 جرّب توسّع المنطقة أو تشيل الميزانية', searchAgainBtn: '🔁 دوّر تاني',
      listEmptyTitle: 'قولّي عايز إيه، وأنا أدوّرلك', emptyStep1: 'اكتب طلبك', emptyStep2: 'المحلات ترد', emptyStep3: 'اختار الأحسن',
      emptyCta: 'ابدأ أول طلب', noneInFilter: 'مفيش حاجة هنا',
      offersSubtitle: 'العروض اللي بعتها على طلبات الناس', newRequestsBtn: '🔎 طلبات جديدة', sentTab: 'المرسلة',
      chipActive: 'نشط', chipConnected: 'المشتري كلّمك', chipClosed: 'مقفول', onRequest: 'على طلب: {request}',
      buyerConnected: '🎉 المشتري تواصل معاك {ago}', replyToBuyer: 'رد عليه', offerElsewhere: 'اعرضه على طلب تاني',
      browseCtaTitle: 'فيه ناس بتدوّر على أجهزة دلوقتي', browseCtaBody: 'قدّم عرضك قبل غيرك وبيع أسرع', newOffersBadge: '{n} جديد', browseCtaNearby: '{n} طلب مفتوح قريب منك',
      listSub: 'الأجهزة اللي بدوّر عليها', myOffersSub: 'العروض اللي بعتها للمشترين', connectedBadge: '{n} كلّمك',
      offersStripActive: '{n} نشطة', offersStripConnected: '{n} مشتري كلّمك', offersStripClosed: '{n} مقفول',
      seeMyOffers: 'شوف عروضي', statSent: 'مرسلة', statActive: 'نشطة', statConnected: 'كلّموك',
      statCheapest: 'أرخص عرض', statAverage: 'المتوسط', statBudget: 'ميزانيتك', budgetNone: 'مفتوحة',
      sortCheapestOpt: 'الأرخص', sortNewestOpt: 'الأحدث', filterVerified: '✔ موثّق بس', filterStores: 'متاجر بس',
      offersAvailableN: '{n} عروض متاحة', unavailableSection: 'عروض مش متاحة ({n})',
      foundBarTitle: 'لقيت اللي بتدوّر عليه؟', foundBarBtn: '✓ لقيته',
      waitingTitle: 'جيكو لسه بيسأل المحلات', waitingBody: 'اتبعت لـ {n} بائع قريب منك. هنبعتلك إشعار أول ما حد يرد.',
      tabLabel: 'Bro', foundTitle: 'اللي لقاه جيكو', foundSubtitle: 'أجهزة البيّاعين أكدوا إنها متاحة', foundEmpty: 'لسه جيكو ملقاش أجهزة. أول ما بيّاع يأكد إن جهازه متاح هيظهر هنا.', foundForRequest: 'لطلب: {model}', allRequests: 'كل طلباتي',
      statusSearching: 'بيدوّر', statusDone: 'خلص', statusExpired: 'انتهى', statusCancelled: 'اتلغى', statusFound: 'لقيت جهاز',
      // Match facts grid
      factAvailable: 'متاح · اتأكد {ago}', factArea: 'المعاينة في {area}', factWarranty: 'الضمان: {note}',
      scratchesNone: 'سليم', scratchesMinor: 'خدش بسيط', scratchesRepaired: 'اتصلّح',
      extraBox: 'علبة', extraInvoice: 'فاتورة', extraWarranty: 'ضمان',
      sellerQuote: 'البيّاع بيقول: «{note}»',
      agoNow: 'دلوقتي', agoMinutes: 'من {n} دقيقة', agoHours: 'من {n} ساعة', agoDays: 'من {n} يوم',
      // Seller side (chat + /bro/i/[id])
      sellerDisclosure: '🤖 ده مساعد فاتكس الآلي. فيه مشتري حقيقي في {area} مهتم بإعلانك. رقمك مش بيتشارك غير لو المشتري كلّمك بنفسه.',
      sellerAsk: 'أهلاً 👋 فيه مشتري بيدوّر على الجهاز ده بالظبط. هو لسه متاح؟',
      qrAvailable: '✅ متاح', qrSold: '❌ اتباع', qrWrongModel: '🔄 مش نفس الموديل', qrOwnReply: '💬 رد بنفسي',
      formIntro: 'تمام 🙏 سؤالين سريعين عشان المشتري يقرر:',
      fieldLatestPrice: 'آخر سعر (ج)', fieldCheckArea: 'مكان المعاينة', fieldScratches: 'حالة الجهاز', fieldExtras: 'معاه إيه؟',
      fieldWarrantyNote: 'تفاصيل الضمان (اختياري)', fieldNote: 'ملاحظة للمشتري (اختياري)',
      freeTextPlaceholder: 'اكتب ردّك هنا', sellerSend: 'ابعت', formComposerHint: 'املأ البيانات في الفورم اللي فوق 👆',
      sellerThanks: 'شكراً! بعتّ ردّك للمشتري ✨ لو عايز يكلّمك هيظهرلك هنا.',
      priceUpdatePrompt: '💡 حدّث سعر إعلانك لـ {price} ج؟', soldConfirmPrompt: 'تعلّم عليه إنه اتباع؟',
      yes: 'أيوه', no: 'لأ',
      optOutPrompt: 'مش عايز رسايل من جيكو؟', optOutAction: 'إيقاف', optOutDone: 'تمام، مش هيوصلك رسايل من جيكو تاني.',
      optInAction: 'رجّع الرسايل', sellerLoginRequired: 'سجّل دخولك الأول عشان تردّ على المشتري.',
      sellerNotFound: 'الطلب ده مش موجود أو مش بتاعك.',
      sellerLinkNotYours: 'الرابط ده مش ليك', sellerLoadFailed: 'مقدرناش نحمّل الطلب، جرّب تاني', retry: 'جرّب تاني', loading: 'بحمّل…',
      sellerPageTitle: 'فيه مشتري مهتم بإعلانك', sellerBuyerArea: 'المشتري في {area}',
      sellerStatusAvailable: '✅ ردّيت إنه متاح', sellerStatusSold: '❌ ردّيت إنه اتباع',
      sellerStatusClosed: 'الطلب ده اتقفل ومبقاش محتاج ردّ', sellerYourReply: 'ردّك: «{text}»',
      sellerOpenChat: '💬 افتح المحادثة',
      // Notifications
      notifStarted: 'بدأت أدوّر ✅ هبعتلك أول ما حد يأكّد.',
      notifFound: 'لقيتلك {n} {model} متاحين في {area} 🎉 أرخص واحد {price} ج…',
      notifNone: 'ملقيتش حاجة متاحة المرة دي 😕 تحب أدوّر تاني أو أوسّع المنطقة؟',
      // Backend error messages (shown verbatim when the API returns them)
      errRateLimit: 'وصلت للحد الأقصى من طلبات Bro دلوقتي، جرّب تاني بعد شوية',
      errSearchDown: 'البحث مش متاح دلوقتي، جرّب تاني كمان شوية', errDisabled: 'جيكو مش متاح دلوقتي',
      errNotFound: 'الطلب مش موجود', errFinished: 'الطلب ده خلص خلاص', errStillRunning: 'مينفعش تعيد الطلب وهو لسه شغال',
      errNotConfirmed: 'البائع لسه ما أكّدش إن الإعلان متاح', errNoLongerAvailable: 'الإعلان ده مبقاش متاح',
      errGeneric: 'حصلت مشكلة، جرّب تاني',
      errPrice: 'اكتب سعر صحيح (لحد رقمين بعد العلامة العشرية)',
      // Feature-off page (/bro/new when Bro is disabled)
      unavailableTitle: 'جيكو مش متاح دلوقتي', unavailableBody: 'الخدمة موقوفة مؤقتاً، جرّب تاني بعد شوية.', unavailableHome: 'ارجع للرئيسية',
      // Requests board + seller offers
      browseProducts: 'تصفّح المنتجات',
      foundNavLink: 'اللي لقاه جيكو',
      requestsNav: 'طلبات الشراء',
      fabChooserTitle: 'عايز تعمل إيه؟',
      fabPostProduct: 'اعرض منتج',
      fabPostProductSub: 'انشر إعلان لجهاز عايز تبيعه',
      fabPostRequest: 'اطلب جهاز',
      fabPostRequestSub: 'قول لجيكو انت عايز إيه والبياعين يبعتولك عروض',
      makeOffer: 'قدّم عرض',
      makeOfferAgain: 'قدّم عرض تاني',
      offerSent: 'عرضك اتبعت ✓',
      badgeSearching: 'جيكو بيدور',
      badgeOpen: 'مفتوح',
      badgeNew: 'جديد',
      tabFromProducts: 'من منتجاتي',
      tabScratch: 'عرض جديد',
      tabSaved: 'عروضي المحفوظة',
      saveOffer: 'احفظ العرض ده',
      offersSection: '🙋 عروض من البائعين ({n})',
      tagOffer: 'عرض',
      tagBro: 'جيكو',
      tagOfferBro: 'عرض · جيكو',
      cheapest: 'الأرخص',
      unavailable: 'مش متاح',
      broFoundSection: '🔎 لقاها جيكو',
      stripDone: 'جيكو خلّص التدوير · طلبك لسه ظاهر في صفحة الطلبات لحد {date}',
      markFound: 'علّم إنه اتلقى',
      searchAgain: 'دوّر تاني',
      stateActive: 'نشط',
      stateClosed: 'مقفول',
      stateUnavailable: 'مش متاح',
      stateWithdrawn: 'اتسحب',
      myOffersTitle: 'عروضي',
      withdraw: 'اسحب العرض',
      boardTitle: 'طلبات الشراء',
      boardAskGeeko: 'اطلب جهاز من جيكو',
      boardSubtitle: 'مشترين بيدوّروا على أجهزة دلوقتي. قدّم عرضك وكلّمهم.',
      boardAllCategories: 'كل الأقسام',
      boardAllAreas: 'كل المناطق',
      boardFilterAreaPlaceholder: 'المنطقة',
      boardFilterCategoryPlaceholder: 'القسم',
      boardAllBrands: 'كل الماركات',
      boardFilterBrandPlaceholder: 'الماركة',
      boardCountOne: 'طلب واحد',
      boardCountTwo: 'طلبين',
      boardCountFew: '{n} طلبات',
      boardCountMany: '{n} طلب',
      boardClearFilters: 'مسح الفلاتر',
      boardEmpty: 'مفيش طلبات مفتوحة دلوقتي. ارجع تشوف بعد شوية.',
      boardLoadFailed: 'مقدرناش نحمّل الطلبات، جرّب تاني',
      boardLoadMore: 'حمّل المزيد',
      boardLoadingMore: 'بحمّل…',
      budgetRange: 'الميزانية: {min} – {max} ج.م',
      budgetUpTo: 'الميزانية: لحد {max} ج.م',
      budgetFrom: 'الميزانية: من {min} ج.م',
      offersCount: '{n} عروض',
      offersCountOne: 'عرض واحد',
      offersCountNone: 'لسه مفيش عروض',
      cardInArea: 'في {area}',
      budgetLabel: 'الميزانية',
      budgetAmtRange: '{min} – {max}',
      budgetAmtUpTo: 'لحد {max}',
      budgetAmtFrom: 'من {min}',
      budgetCurrency: 'ج.م',
      budgetOpen: 'مفتوحة — قدّم سعرك',
      anyCondition: 'أي حالة مناسبة',
      firstOfferHint: '🔥 كن أول واحد يقدّم عرض',
      storageUnit: 'جيجا',
      sortNewest: 'الأحدث',
      sortBudget: 'أعلى ميزانية',
      allCategories: 'الكل',
      sheetTitle: 'قدّم عرضك',
      sheetFor: 'على طلب: {model}',
      sheetClose: 'إغلاق',
      tabNoOffers: '⚡ كن الأول',
      tabMatch: '🎯 ليك',
      tabAll: 'كل الطلبات',
      tabAllShort: 'الكل',
      interestsLabel: 'اهتماماتك:',
      interestsEdit: '⚙️ عدّل اهتماماتك',
      interestsInferred: 'اخترناها من نشاطك. تمام؟',
      interestsFromActivity: 'من نشاطك',
      interestsAllBrands: 'كل الماركات',
      interestsSetupTitle: 'قولّنا بتبيع إيه',
      interestsSetupBody: 'اختار الأقسام والماركات اللي بتبيعها، ونجمعلك هنا الطلبات اللي تناسبك.',
      interestsSetupCta: 'اختار اهتماماتك',
      prefsTitle: 'اهتماماتك',
      prefsCategories: 'الأقسام',
      prefsBrands: 'الماركات',
      prefsBrandsHint: 'سيب الماركات فاضية لو بتبيع كل الماركات في الأقسام دي.',
      prefsMax: 'لحد {n}',
      prefsSave: 'احفظ',
      prefsSaving: 'بحفظ…',
      prefsReset: 'رجّعها من نشاطي',
      prefsSaveFailed: 'مقدرناش نحفظ اهتماماتك، جرّب تاني',
      prefsNeedCategory: 'اختار قسم واحد على الأقل أو ماركة.',
      prefsCancel: 'إلغاء',
      matchEmpty: 'مفيش طلبات تناسب اهتماماتك دلوقتي. وسّع اهتماماتك أو شوف كل الطلبات.',
      noOffersEmpty: 'كل الطلبات المفتوحة عليها عروض دلوقتي.',
      chipHaveProduct: 'عندك المنتج ده',
      chipHaveSaved: 'عندك عرض جاهز',
      chipCategory: 'من فئتك',
      chipBrand: 'من ماركاتك',
      deskTitleA: 'ناس عايزة تشتري ',
      deskTitleHi: 'دلوقتي',
      deskTitleB: '. قدّم عرضك وبيع.',
      deskSub: 'طلبات حقيقية من مشترين بميزانية محددة. اختار الطلب وابعت عرضك في أقل من دقيقة.',
      mbarLabel: '🎯 بنجيبلك طلبات:',
      interestsHintBold: 'اخترناها من نشاطك.',
      interestsHintAsk: 'تمام؟',
      interestsConfirmYes: 'أيوه، احفظها',
      interestsConfirmEdit: 'عدّل',
      setupTitle: 'بتبيع إيه؟ وإحنا نجيبلك المشترين اللي عايزينه',
      setupBody: 'اختار فئة واحدة على الأقل. الماركات اختياري، ولو سبتها هنجيبلك كل الماركات.',
      setupOpenCount: 'طلب مفتوح دلوقتي',
      setupSkip: 'مش دلوقتي، وريني الكل',
      ribbonFirst: 'كن أول عرض',
      customOffer: 'عرض مخصص',
      noMatchProduct: 'معندكش منتج مطابق',
      matchFromProducts: 'من إعلاناتك · هيتحدد لوحده في العرض',
      matchFromSaved: 'عرضك الجاهز · هيتحدد لوحده في العرض',
      emptyMatchTitle: 'مفيش طلبات في اهتماماتك دلوقتي',
      emptyMatchBody: 'اختيارك ضيّق شوية. وسّعه بفئات أو ماركات تانية، أو شوف كل الطلبات.',
      emptyNoOffersTitle: 'كل الطلبات عليها عروض',
      emptyNoOffersBody: 'كل الطلبات المفتوحة عليها عروض دلوقتي. لسه تقدر تنافس عليها.',
      emptyAllTitle: 'مفيش طلبات مفتوحة دلوقتي',
      emptyWiden: 'وسّع اهتماماتك',
      sheetSmall: 'عرضك على طلب',
      srcProducts: '📦 منتجاتي',
      srcSaved: '📄 محفوظة',
      srcScratch: '✍️ جديد',
      srcMatched: '{n} مطابق',
      bestForThis: 'الأنسب للطلب ده',
      bestTag: 'الأنسب',
      otherOptions: 'اختيارات تانية',
      priceYourOffer: 'سعر عرضك',
      inBudgetTag: '✓ جوه ميزانيته',
      overBudgetTag: 'أعلى من ميزانيته',
      afterSend: 'بعد ما تبعت',
      saveAsProductTitle: 'اعرضه كإعلان في Vatix',
      saveAsProductSub: 'باقي المشترين هيشوفوه كمان.',
      saveOfferTitle: 'احفظه كعرض جاهز',
      saveOfferSub: 'هنقترحه عليك لوحده في الطلبات المشابهة.',
      scratchPrefillNote: '✨ ملّينا الموديل من الطلب. راجعه وضيف السعر والصور.',
      linkedPriceNote: 'ℹ️ تغيير السعر هنا بيغيّر العرض بس، إعلانك بيفضل بسعره.',
      sendIt: 'ابعته',
      bestPick: '⭐ الأنسب',
      reasonModel: 'نفس الموديل',
      reasonBrand: 'نفس الماركة',
      reasonCategory: 'نفس القسم',
      fitIn: 'جوه ميزانية المشتري',
      fitNear: 'قريب من الميزانية',
      fitOver: 'أعلى من الميزانية',
      budgetBarBuyer: 'ميزانية المشتري',
      budgetBarYou: 'سعرك',
      overBudgetWarn: 'سعرك أعلى من ميزانية المشتري ({max} ج.م). ده بيقلل فرصتك.',
      sheetLoadFailed: 'مقدرناش نحمّل البيانات، جرّب تاني',
      sheetNotFound: 'الطلب ده مش متاح للعروض دلوقتي',
      offerOpenFailed: 'معرفناش نفتح الطلب ده. جرّب تاني',
      pickProduct: 'اختار واحد من إعلاناتك',
      noProducts: 'مفيش عندك إعلانات متاحة. اعمل عرض جديد من التبويب التاني.',
      noSavedOffers: 'مفيش عروض محفوظة لسه. احفظ عرض من تبويب «عرض جديد».',
      useThis: 'استخدم ده',
      savedUnavailableHint: 'الإعلان المرتبط بالعرض ده مبقاش متاح',
      linkedSold: 'الإعلان المرتبط اتباع',
      backToList: 'رجوع للقائمة',
      viewOffers: 'العروض ({n})',
      seeAll: 'عرض الكل',
      noOffersYet: 'لسه مفيش عروض على الطلب ده',
      backToRequest: 'رجوع للطلب',
      offersPageTitle: 'عروض الطلب',
      offerTitleLabel: 'عنوان العرض',
      offerTitlePlaceholder: 'مثلاً: آيفون 15 برو 256 زي الجديد',
      offerPriceLabel: 'السعر (ج)',
      offerAreaLabel: 'مكان المعاينة',
      offerAreaPlaceholder: 'اختار المنطقة (اختياري)',
      areasLoadFailed: 'مقدرناش نحمّل المناطق',
      offerPhotosLabel: 'صور الجهاز',
      offerPhotosHint: 'لحد {max} صور',
      addPhotos: 'ضيف صور',
      uploadingPhotos: 'برفع الصور…',
      removePhoto: 'شيل الصورة',
      photosUploadFailed: 'مقدرناش نرفع الصور، جرّب تاني',
      offerSubmit: 'ابعت العرض',
      offerSubmitting: 'ببعت…',
      errOfferTitle: 'اكتب عنوان للعرض',
      errOfferPrice: 'اكتب سعر أكبر من صفر (لحد رقمين بعد العلامة العشرية)',
      meterLabel: 'عروضك المجانية الشهر ده',
      capBlockTitle: 'وصلت للحد الأقصى',
      capUpgradeCta: 'حوّل لحساب متجر',
      meterLeftRest: 'من {cap} فاضلين · مشترى: {purchased}',
      capBannerTitle: 'خلصت عروضك المجانية ({used}/{cap})',
      capBannerResets: 'بترجع {date}',
      capBannerStore: 'حوّل لمتجر — بلا حدود',
      capFreeGoneTitle: 'خلصت عروضك المجانية لهذا الشهر',
      capFreeGoneBody: 'اشترِ عروض إضافية لا تنتهي، أو حوّل لمتجر للعروض غير المحدودة',
      packCardLabel: '{n} عرض — {price} ج.م',
      buyOffersCta: 'اشترِ عروض إضافية',
      buyOffersTitle: 'شراء عروض',
      buyOffersIntro: 'العروض المشتراة لا تنتهي، وتُستخدم بعد انتهاء عروضك المجانية الشهرية.',
      buyOffersOwned: 'عروض مشتراة',
      buyOffersFreeLeft: 'مجاني متبقٍ هذا الشهر',
      buyOffersPerOffer: '{n} ج.م / عرض',
      buyOffersNever: 'لا تنتهي أبداً',
      buyOffersClientsOnly: 'باقات العروض متاحة للعملاء العاديين فقط',
      buyOffersNone: 'لا توجد باقات متاحة حالياً.',
      buyOffersLoadFailed: 'مقدرناش نحمّل الباقات، جرّب تاني',
      buyOffersPendingBody: 'سيقوم فريق Vatix بمراجعة التحويل وإضافة العروض إلى رصيدك خلال 24 ساعة.',
      buyOffersWalletBody: 'تم خصم المبلغ من محفظتك وإضافة العروض إلى رصيدك فوراً.',
      buyOffersAppleBody: 'تم تأكيد الدفع عبر App Store وإضافة العروض لرصيدك فوراً',
      buyOffersBackToBro: 'العودة إلى Bro ←',
      offerSentToast: 'عرضك اتبعت للمشتري ✓',
      saveAsProduct: 'احفظه كمنتج',
      offerSentProductCreated: 'عرضك اتبعت للمشتري ✓ واتحفظ كمنتج في إعلاناتك',
      offerSentProductFailed: 'عرضك اتبعت للمشتري ✓ بس معرفناش نحفظه كمنتج، جرّب تضيفه من «إضافة إعلان»',
      productCapSkipped: 'بس المنتج متحفظش لأنك وصلت للحد الأقصى ({cap} منتجات).',
      productCapSkippedUpgrade: 'بس المنتج متحفظش لأنك وصلت للحد الأقصى ({cap} منتجات). حوّل حسابك لمتجر عشان تضيف منتجات بلا حد.',
      upgradeToStore: 'حوّل لمتجر',
      done: 'تمام',
      loginToOffer: 'سجّل دخولك الأول عشان تقدّم عرض.',
      savedTab: 'المحفوظة',
      myOffersEmpty: 'لسه ما قدّمتش أي عروض. شوف طلبات الشراء وقدّم أول عرض.',
      myOffersLoadFailed: 'مقدرناش نحمّل عروضك، جرّب تاني',
      savedLoadFailed: 'مقدرناش نحمّل العروض المحفوظة، جرّب تاني',
      offerNoArea: 'من غير منطقة',
      withdrawConfirm: 'هتسحب العرض ده؟ المشتري مش هيشوفه تاني.',
      withdrawing: 'بسحب…',
      withdrawFailed: 'معرفناش نسحب العرض، جرّب تاني',
      editSaved: 'تعديل',
      editSavedTitle: 'تعديل العرض المحفوظ',
      saveEditBtn: 'احفظ التعديل',
      savingEdit: 'بحفظ…',
      savedEditNote: 'التعديل هنا ما بيغيّرش العروض اللي اتبعتت قبل كده.',
      saveEditFailed: 'معرفناش نحفظ التعديل، جرّب تاني',
      deleteSaved: 'احذف',
      deleteSavedConfirm: 'تحذف العرض المحفوظ ده؟',
      deleteSavedFailed: 'معرفناش نحذف العرض، جرّب تاني',
      browseRequests: 'شوف طلبات الشراء',
    },
    urgent: {
      pill: 'مستعجل ⚡',
      filterChip: '⚡ مستعجل',
      hasMyModel: '📦 عندك إعلان بالموديل ده',
      ribbon: 'طلب مستعجل',
      ribbonSub: 'المشتري مستني',
      footer: 'ردّ بسرعة — المشتري جاهز يشتري',
      upsellTitle: 'خلّي طلبك مستعجل ⚡',
      upsellSub: 'طلبك اتنشر. عايزه يوصل أسرع؟',
      upsellB1: 'طلبك يتثبّت أول القائمة عند البيّاعين',
      upsellB2: 'نبعت تنبيه للبيّاعين المهتمين بالموديل ده',
      upsellB3: 'شارة "مستعجل ⚡" تميّز طلبك لمدة {days} أيام',
      price: '{price} جنيه',
      perDays: 'لمدة {days} أيام',
      upsellCta: 'خلّيه مستعجل',
      upsellSkip: 'لا شكراً، كمّل عادي',
      previewLabel: 'كده هيظهر طلبك',
      stripTitle: 'طلبك مستعجل ⚡',
      stripLeft: 'فاضل {time}',
      stripOffers: '{n} عرض لحد دلوقتي',
      ctaSmall: '⚡ خلّي طلبك مستعجل · {price} ج',
      extend: 'زوّد المدة',
      nudgeTitle: 'عايز عروض أكتر؟',
      nudgeBody: 'خلّي طلبك مستعجل عشان يظهر أول القائمة عند البيّاعين.',
      nudgeCta: 'خلّيه مستعجل ⚡',
      dismiss: 'إخفاء',
      checkoutTitle: 'طلب مستعجل ⚡',
      checkoutFor: 'طلبك: {model}',
      stackNote: 'الدفع دلوقتي بيزوّد المدة على الوقت الفاضل.',
      chooseMethod: 'اختار طريقة الدفع:',
      walletTab: 'المحفظة',
      mobileWalletTab: 'محفظة موبايل',
      walletBalance: 'رصيد المحفظة',
      walletDeduct: 'هيتخصم {price} ج من محفظتك.',
      insufficient: 'رصيد المحفظة مش كفاية. اشحن محفظتك أو اختار طريقة دفع تانية.',
      topUp: 'شحن المحفظة',
      payWallet: '⚡ ادفع {price} ج من المحفظة',
      phoneLabel: 'رقم موبايلك *',
      receiptLabel: 'صورة إيصال التحويل *',
      receiptHint: 'JPG · PNG · صورة واضحة',
      sendReceipt: '📤 ابعت الإيصال',
      errReceipt: 'ارفع صورة التحويل',
      errPhone: 'اكتب رقم موبايلك',
      errGeneric: 'حصل خطأ، جرّب تاني',
      successTitle: 'طلبك بقى مستعجل ⚡',
      successBody: 'فاضل {time}',
      pendingTitle: 'استلمنا التحويل',
      pendingBody: 'هنراجع التحويل ونفعّله خلال ٢٤ ساعة.',
      backToRequest: 'ارجع لطلبك ←',
      notEligible: 'الطلب ده مينفعش يبقى مستعجل دلوقتي.',
      emptyTitle: 'مفيش طلبات مستعجلة دلوقتي',
      emptyBody: 'أول ما مشتري يخلّي طلبه مستعجل هيظهر هنا فوق.',
      days: '{n} يوم',
      hours: '{n} ساعة',
      minutes: '{n} دقيقة',
      iapTab: 'Apple Pay',
      payIap: '⚡ ادفع {price} ج',
    },
    verified: {
      badge: 'موثّق',
      badgeFull: 'متجر موثّق',
      labels: {
        phone: 'الهاتف',
        storefront: 'المحل',
        commercial_register: 'السجل التجاري',
        facebook: 'فيسبوك',
      },
      tooltipTitle: 'متجر موثّق من فاتكس',
      tips: {
        phone: 'الهاتف: تم التأكد من رقم هاتف المتجر',
        storefront: 'المحل: تم التأكد من وجود المحل (صورة اللافتة)',
        commercial_register: 'السجل التجاري: تم التأكد من السجل التجاري',
        facebook: 'فيسبوك: تم التأكد من صفحة المتجر على فيسبوك',
      },
      renameWarning: 'تغيير الاسم سيزيل شارة التوثيق',
      renameWarningOpenRequest: 'تغيير اسم المتجر سيلغي مستندات طلب التوثيق الحالي (السجل التجاري واللافتة وفيسبوك).',
      page: {
        title: 'وثّق متجرك',
        rule: 'الهاتف + أي اثنين من الثلاثة',
        intro: 'المتاجر الموثّقة تظهر بشارة بجانب اسمها. أكمل الهاتف وأي فحصين من الثلاثة التالية.',
        loadError: 'تعذّر تحميل حالة التوثيق. حاول مرة أخرى.',
        retry: 'إعادة المحاولة',
        loading: 'جاري التحميل...',
        accepted: 'تم قبوله',
        reasonLabel: 'السبب',
        pendingTitle: 'قيد المراجعة',
        pendingBody: 'استلمنا طلبك وسنراجعه قريباً. لا يمكن التعديل أثناء المراجعة.',
        rejectedTitle: 'لم يكتمل التوثيق',
        rejectedBody: 'صحّح الفحوصات المرفوضة ثم أعد الإرسال. الفحوصات المقبولة محفوظة.',
        verifiedTitle: 'متجرك موثّق',
        addCheck: 'إضافة فحص',
        notSubmittedYet: 'لم يتم الإرسال بعد',
        phoneDone: 'تم التحقق من الهاتف',
        phoneNeeded: 'تحقق من رقم هاتف المتجر',
        sendCode: 'إرسال الرمز',
        resendCode: 'إعادة إرسال الرمز',
        codePlaceholder: 'أدخل الرمز المكوّن من ٦ أرقام',
        smsHint: 'سيصلك رمز التحقق في رسالة نصية',
        whatsappHint: 'سيصلك رمز التحقق في رسالة على واتساب',
        crNumberChanged: 'غيّرت الرقم. أعد رفع الصورة لحفظه.',
        confirmCode: 'تأكيد',
        crNumber: 'رقم السجل التجاري',
        crNumberHint: 'أرقام فقط، حتى 20 رقماً',
        crPhoto: 'صورة السجل التجاري',
        crNeedNumber: 'أدخل رقم السجل التجاري (أرقام فقط) قبل رفع الصورة',
        signLine: 'التقط صورة ليافطة محلك الآن',
        signPhoto: 'صورة اليافطة',
        photoHint: 'JPG · PNG · WebP · حجم أقصى 15 MB',
        fbPageUrl: 'رابط صفحة المتجر على فيسبوك',
        fbFallback:
          'بعد إرسال الطلب سنرسل كوداً إلى رسائل ماسنجر الخاصة بصفحتك خلال 24 ساعة، أدخله هنا عند وصوله. وسيقارن فريقنا الرقمين أيضاً.',
        saveLink: 'حفظ الرابط',
        linkSaved: 'تم حفظ الرابط',
        fbCodeSent: 'سنرسل كوداً إلى رسائل ماسنجر الخاصة بصفحتك خلال 24 ساعة. أدخله هنا عند وصوله.',
        fbCodeConfirmed: 'تم تأكيد الكود',
        fbCodeExpired: 'انتهت صلاحية الكود. سيرسل لك فريقنا كوداً جديداً.',
        expiresOn: 'ينتهي في',
        submit: 'إرسال للمراجعة',
        submitting: 'جاري الإرسال...',
        submitted: 'تم إرسال الطلب',
        needPhone: 'تحقق من الهاتف أولاً',
        needTwo: 'أضف فحصين على الأقل بجانب الهاتف',
        needNew: 'أضف فحصاً جديداً واحداً على الأقل',
        error: 'حدث خطأ، حاول مرة أخرى',
        errWrongFbCode: 'الكود غير صحيح',
        errNoFbCode: 'لم يتم إرسال كود فيسبوك بعد',
        errFbUrl: 'رابط صفحة فيسبوك غير صحيح، تأكد منه وحاول مرة أخرى',
        choosePhoto: 'اختر صورة',
        replacePhoto: 'استبدال الصورة',
        photoUploaded: 'تم رفع الصورة',
      },
    },
    salesRecord: {
      pill: '🛒 باع {n} {products} عبر فاتكس',
      cardSold: '🛒 باع {n} {products} عبر فاتكس',
      sellerCard: 'باع {n} {products} عبر فاتكس',
      productOne: 'منتج',
      productFew: 'منتجات',
      productMany: 'منتج',
      sheetTitle: 'مبيعات المتجر على فاتكس',
      soldLabel: 'بيعة عبر فاتكس',
      verifiedLabel: 'مؤكدة من المشتري',
      howTitle: 'إيه معنى الأرقام دي؟',
      howRegistered: 'مسجّلة: المتجر سجّل إن المنتج اتباع عن طريق فاتكس.',
      howConfirmed: 'مؤكدة: المشتري نفسه أكّد الشراء برسالة واتساب.',
      recentTitle: 'آخر المبيعات',
      tagConfirmed: 'مؤكدة',
      tagRegistered: 'مسجّلة',
      noCommission: 'فاتكس مش بتاخد أي عمولة — الأرقام دي لثقة المشترين بس.',
      dashNoCommission: 'فاتكس مش بتاخد أي عمولة — الأرقام دي لثقة المشترين فيك بس.',
      empty: 'مفيش مبيعات للعرض دلوقتي.',
      loadFailed: 'مقدرناش نحمّل المبيعات، جرّب تاني.',
      close: 'إغلاق',
      tierActive: 'بائع نشط',
      tierTrusted: 'بائع موثوق',
      tierTop: 'بائع مميز',
      dashTitle: 'مبيعاتك على فاتكس',
      dashSold: 'بيعة',
      dashVerified: 'مؤكدة',
      dashNextTier: 'باقي {remaining} بيعة لتبقى {tier}',
      dashPending: 'عندك {count} بيعات مستنية تأكيد — أكّدها',
      dashCta: 'اعرض منتج جديد',
      soldRecorded: 'اتسجّلت بيعة عبر فاتكس — رصيدك: {n} بيعة',
      step2Title: 'أكّد البيعة مع المشتري',
      step2Phone: 'رقم المشتري',
      step2PhoneHint: '01xxxxxxxxx',
      step2PhoneInvalid: 'اكتب رقم موبايل مصري صحيح (01xxxxxxxxx)',
      step2Explainer: 'هنبعت للمشتري رسالة واتساب يأكد الشراء — من غير أي عمولة. البيعات المؤكدة بتزوّد ثقة المشترين في متجرك.',
      step2Preview: 'معاينة الرسالة',
      step2Send: 'ابعت للمشتري',
      step2Later: 'بعدين',
      step2OwnNumber: 'ده رقم متجرك — اكتب رقم المشتري',
      toastSent: 'بعتنا للمشتري ✅ هتوصلك إشعار لما يأكد',
      toastNudge: 'اعرض منتج جديد',
      stateConfirmed: 'مؤكدة ✅',
      statePending: 'مستني رد المشتري',
      stateDenied: 'المشتري رفض',
      stateConfirmAction: 'أكّد البيعة',
      downgradeLine: 'سجل مبيعاتك ({n} بيعة) هيختفي لو حوّلت لحساب عميل',
      downgradeCta: 'جدّد واحتفظ بسجلك',
      tabActive: 'الإعلانات النشطة',
      tabSold: 'المباعة',
      soldTabEmpty: 'مفيش منتجات مباعة لسه.',
      stateConfirmWithBuyer: 'أكّد البيعة مع المشتري',
      step2Failed: 'ماقدرناش نبعت الرسالة. جرّب تاني.',
      step2Sending: 'جاري الإرسال...',
      previewIntro: 'أهلاً بيك 👋',
      previewBody: 'متجر *{store}* سجّل إنك اشتريت منه:',
      previewProduct: '📱 *{title}*',
      previewAsk: 'تأكدلنا بضغطة واحدة؟ ردّك بيساعد آلاف المشترين يلاقوا متاجر يثقوا فيها على فاتكس 💛',
      previewFooter: 'فاتكس · سوق الإلكترونيات في مصر',
      previewYes: 'أيوه، اشتريته',
      previewNo: 'لا، مش أنا',
    },
    promotedAnalytics: {
      title: "إحصائيات إعلاناتك المميزة فقط",
      body: "ميّز أي إعلان لتتابع وصوله وتفاعله وتواصل المشترين معاه.",
      cta: "ميّز إعلان ←",
      empty: "لا توجد إعلانات مميزة بعد. ميّز إعلانك لتشوف إحصائياته.",
      tileLabel: "إعلانات مميزة",
      pill: "مميز",
    },
    storeValue: {
      ribbon: "باقة المتجر",
      fullTitle: "كل ده في اشتراك واحد",
      perMonth: "ج.م / شهر",
      perMonthShort: "ج.م/شهر",
      currency: "ج.م",
      savePct: "وفّر {pct}٪",
      iosOneSub: "اشتراك متجر واحد",
      iosStoreSub: "اشتراك المتجر",
      trialFirst: "أول {trialDays} يوم مجاناً",
      trialNoPay: "من غير ما تدفع حاجة دلوقتي",
      trialPill: "{trialDays} يوم مجاناً",
      productsTitle: "منتجات بلا حدود",
      productsSub: "بدل {cap} إعلانات بس",
      offersTitle: "عروض بلا حدود",
      offersSub: "رد على كل طلبات المشترين",
      offersSubShort: "بدل {offers} في الشهر",
      messagesTitle: "رسائل بلا حدود",
      messagesSub: "اقرا ورد على كل رسائل المشترين",
      messagesSubShort: "بدل {leads} في الشهر",
      giftTitle: "ترويج منتج هدية",
      giftSub: "{giftDays} مع كل دفعة · قيمته {giftValue} ج.م",
      giftSubShort: "{giftDays} مع كل دفعة · {giftValue} ج.م",
      pageTitle: "صفحة متجرك",
      verifiedTitle: "شارة موثّق",
      verifiedSub: "مجاناً — ثقة أكتر من المشتري",
      verifiedSubShort: "مجاناً",
      analyticsTitle: "إحصائيات متجرك",
      analyticsSub: "مين كلّمك من صفحة متجرك + أداء كل منتج",
      analyticsSubShort: "اتصالات صفحة متجرك + أداء كل منتج",
      chipProducts: "منتجات ∞",
      chipOffers: "عروض ∞",
      chipMessages: "رسائل ∞",
      chipGift: "ترويج منتج هدية",
      chipGiftShort: "ترويج هدية",
      chipPage: "صفحة متجرك",
      chipVerified: "شارة موثّق",
      chipVerifiedShort: "موثّق",
      chipAnalytics: "إحصائيات متجرك",
      chipAnalyticsShort: "إحصائيات",
      receiptTitle: "اشتراكك يشمل",
      rcProductsVal: "بدل {cap}",
      rcOffersVal: "بدل {offers} / شهر",
      rcMessagesVal: "بدل {leads} / شهر",
      rcGift: "ترويج منتج {giftDays}",
      rcGiftVal: "هدية · {giftValue} ج.م",
      rcPage: "صفحة {url}",
      rcIncluded: "مشمولة",
      rcFree: "مجاناً",
      total: "الإجمالي",
      totalNoteMonth: "شهر واحد · من غير خصم تلقائي",
      totalNoteDays: "{days} يوم · من غير خصم تلقائي",
      receiptNow: "🎁 بعد الدفع هتختار المنتج اللي هيتروّج {giftDays}",
      lossTitle: "لو اشتراكك وقف، هتخسر:",
      lossProducts: "إعلاناتك فوق الـ{cap} هتتقفل",
      lossOffers: "العروض ترجع {offers} بس في الشهر",
      lossMessages: "رسائل المشترين الجديدة ترجع {leads} بس في الشهر",
      lossPage: "صفحة {url} هتختفي",
      lossVerified: "شارة موثّق هتتشال",
      lossAnalytics: "إحصائيات صفحة متجرك هتختفي",
      lossGift: "ومش هتاخد ترويج المنتج الهدية",
      signupTrial: "🎉 أول {trialDays} يوم مجاناً",
      signupThen: " — بعدها {price} ج.م/شهر",
      modalTitle: "حوّل حسابك لمتجر",
      modalUsed: "استخدمت {used} من {cap} إعلانات",
      modalCta: "ابدأ {trialDays} يوم مجاناً ←",
      modalMicro: "إعلاناتك الحالية بتنتقل معاك",
      capTitle: "وصلت للحد — {used} من {cap}",
      capSaved: "إعلانك محفوظ. اختار تكمّل إزاي:",
      capRibbon: "الأوفر لو بتبيع كتير",
      capConvertTitle: "حوّل لمتجر",
      capConvertCta: "حوّل لمتجر وانشر ←",
      capConvertCtaPlain: "حوّل لمتجر ←",
      capSlotsTitle: "إعلانات إضافية",
      capSlotsMeta: "{count} بـ {price} ج.م · مرة واحدة",
      capSlotsBuy: "اشتري",
      capCompare: "💡 {count} إعلانات زيادة = {total} ج.م. المتجر بلا حدود بـ {price}.",
      offerCapTitle: "خلصت عروضك المجانية — {cap} من {cap} الشهر ده",
      offerCapSub: "عروضك المجانية بترجع {date}. عايز تبعت دلوقتي؟ اختار:",
      offerCapSubNoDate: "عايز تبعت عروض دلوقتي؟ اختار:",
      offerCapPacksTitle: "عروض إضافية",
      offerCapPackLine: "{count} عرض بـ {packPrice} ج.م",
      offerCapPackLineIos: "{count} عرض",
      offerCapPacksNote: "مش بتنتهي — بتفضل معاك لحد ما تستخدمها.",
      offerCapPacksBuy: "اشتري عروض",
      offerCapConvertCta: "حوّل لمتجر — عروض بلا حدود ←",
      offerCapCompare: "💡 بتبعت أكتر من {offers} عرض في الشهر؟ المتجر = عروض ومنتجات بلا حدود بـ {price} ج.م.",
      offerCapCompareTrial: "💡 بتبعت أكتر من {offers} عرض في الشهر؟ المتجر = عروض ومنتجات بلا حدود بـ {price} ج.م، وأول {trialDays} يوم مجاناً.",
      bannerTitle: "بقيت بتبيع كتير 💪",
      bannerBody: "حوّل لمتجر وكمّل من غير حد.",
      bannerOpenTitle: "افتح متجرك",
      bannerOpenBody: "صفحة باسمك، منتجات بلا حدود، وشارة موثّق مجاناً.",
      bannerCapTitle: "وصلت للحد — {used} من {cap}",
      bannerCapBody: "حوّل لمتجر وانشر من غير حد.",
      bannerMeter: "إعلاناتك",
      usedOf: "{used} من {cap}",
      bannerCta: "حوّل لمتجر — {trialDays} يوم مجاناً",
      bannerThen: "بعدها",
      dismiss: "إخفاء",
      expTitle: "متجرك متوقف مؤقتاً",
      expSub: "جدّد ورجّع كل حاجة زي ما كانت:",
      expListings: "{count} إعلان يرجعوا يظهروا",
      expGift: "+ ترويج منتج {giftDays} هدية",
      expRenew: "جدّد بـ {price} ج.م ←",
      expRenewIos: "جدّد الاشتراك ←",
      expToClient: "التحويل لحساب عادي",
      convTitle: "متأكد إنك عايز تحوّل لحساب عادي؟",
      convLose: "هتخسر:",
      convListings: "{count} من إعلاناتك هيتقفلوا (الحد {cap})",
      convOffers: "العروض ترجع {offers} في الشهر",
      convMessages: "رسائل المشترين الجديدة ترجع {leads} في الشهر",
      convPage: "صفحة {url}",
      convVerified: "شارة موثّق — وهتحتاج توثّق من الأول",
      convAnalytics: "إحصائيات صفحة متجرك",
      convKeep: "لا، خلّيني متجر ←",
      convConfirm: "أيوه، حوّلني لحساب عادي",
      analyticsLockTitle: "إحصائيات صفحة متجرك",
      analyticsLockBody: "مين كلّمك وبعتلك رسايل من صفحة متجرك — متاحة للمتاجر بس.",
      analyticsLockCta: "حوّل لمتجر ←",
      buySlotsStoreHint: "أو حوّل لمتجر: منتجات بلا حدود بـ {price} ج.م/شهر.",
      buySlotsStoreHintIos: "أو حوّل لمتجر: منتجات بلا حدود.",
    },
  },
  en: {
    appName: 'Vatix',
    loading: 'Loading...',
    error: 'An error occurred',
    retry: 'Retry',
    // en never interpolates the (Arabic) category name; both keys use the generic copy.
    guestNudgeTitleCategory: "Looking for something? Sign up and we'll tell you when it drops to a better price",
    guestNudgeTitle: "Looking for something? Sign up and we'll tell you when it drops to a better price",
    guestNudgeCta: 'Sign up',
    guestNudgeClose: 'Close',
    cancel: 'Cancel',
    save: 'Save',
    delete: 'Delete',
    edit: 'Edit',
    done: 'Done',
    back: 'Back',
    next: 'Next',
    search: 'Search...',
    filter: 'Filter',
    all: 'All',
    seeAll: 'See all',
    noResults: 'No results found',
    expiredListing: 'Listing expired',
    expiredListingHint: "This seller's subscription has expired — the listing is no longer available.",
    expiredStore: 'Store unavailable',
    expiredStoreHint: "This store's subscription has expired — it is no longer available.",
    backToListings: 'Back to listings',
    confirm: 'Confirm',
    yes: 'Yes',
    no: 'No',
    // Auth
    login: 'Login',
    logout: 'Logout',
    register: 'Create Account',
    phone: 'Phone Number',
    password: 'Password',
    or: 'or',
    confirmPassword: 'Confirm Password',
    forgotPassword: 'Forgot password?',
    dontHaveAccount: "Don't have an account?",
    alreadyHaveAccount: 'Already have an account?',
    loginTitle: 'Welcome Back',
    loginSubtitle: 'Sign in to continue',
    registerTitle: 'Create New Account',
    registerSubtitle: 'Sign up free — buy and sell on Vatix',
    registerShopHint: '🏪 Own a shop? Sign up here, then tap “Convert to store” in your account.',
    iAmClient: "I'm a client",
    iAmStore: "I'm a store",
    firstName: 'First Name',
    lastName: 'Last Name',
    contactPhone: 'Contact Number',
    createClientAccount: 'Create Client Account',
    storeName: 'Store Name',
    otpTitle: 'Phone Verification',
    otpSubtitle: 'Enter the code we sent on WhatsApp to',
    otpCode: 'Verification Code',
    resendCode: 'Resend',
    otpViaWhatsapp: 'The code will arrive as a WhatsApp message',
    verify: 'Verify',
    // Tabs
    home: 'Home',
    products: 'Products',
    stores: 'Stores',
    dashboard: 'My Account',
    moreTab: 'More',
    // Home
    featured: 'Featured',
    featuredStores: 'Featured Stores',
    clientRequests: 'Client Requests 🔎',
    latestProducts: 'Latest Products',
    welcomeBack: 'Welcome',
    categories: 'Categories',
    // Products
    addProduct: 'Add Product',
    productTitle: 'Product Name',
    addPhotos: 'Add Photos',
    publish: 'Publish Product',
    selectCategory: 'Select Category',
    selectBrand: 'Select Brand',
    selectLocation: 'Select Location',
    price: 'Price',
    condition: 'Condition',
    conditionNew: 'New',
    conditionUsed: 'Used',
    conditionUsedExcellent: 'Used — Excellent',
    conditionUsedGood: 'Used — Good',
    conditionUsedAcceptable: 'Used — Acceptable',
    category: 'Category',
    brand: 'Brand',
    location: 'Location',
    description: 'Description',
    productDetails: 'Product Details',
    callSeller: 'Call',
    whatsappSeller: 'WhatsApp',
    startChat: 'Chat',
    chatSubtitle: 'Fast reply in minutes',
    shareProduct: 'Share',
    similarProducts: 'Similar Products',
    // Safety tips
    safetyTipsTitle: 'Safety Tips',
    safetyTipsIntro: 'Before any payment, inspect the device carefully. Your safety matters more than any deal.',
    safetyInspectDevice: 'Inspect and fully test the device before handing any money to the seller.',
    safetyMeetPublic: 'Meet the seller in a safe public place, ideally during daylight hours.',
    safetyVerifyBeforePay: 'Make sure the device works and matches the listing before completing payment.',
    safetyNeverShareOtp: 'Never share your OTP verification code, password, or card details with any seller.',
    safetyReportSuspicious: 'If anything feels suspicious, stop the deal immediately and report it to Vatix support.',
    // Store
    followStore: 'Follow',
    unfollowStore: 'Unfollow',
    storeProducts: 'Store Products',
    contactStore: 'Contact Store',
    storeWebsite: 'Visit Website',
    websiteSubtitle: 'Shop the official site',
    // Dashboard
    myAds: 'My Ads',
    favorites: 'Favorites',
    following: 'Following',
    messages: 'Messages',
    profile: 'Profile',
    settings: 'Settings',
    subscription: 'Subscription',
    plansPricing: 'Plans & pricing',
    wallet: 'Wallet',
    analytics: 'Analytics',
    branches: 'Branches',
    promotions: 'Promotions',
    invoices: 'Invoices',
    buySlotsNav: 'Buy Slots',
    buyOffersNav: 'Buy Offers',
    promoteStoreNav: 'Crown my store',
    sectionActivity: 'My Activity',
    sectionAccount: 'My Account',
    sectionGeneral: 'General',
    // Misc
    currency: 'EGP',
    egp: 'EGP',
    from: 'From',
    to: 'To',
    sortBy: 'Sort by',
    sortNewest: 'Newest',
    sortOldest: 'Oldest',
    sortPriceAsc: 'Price: Low to High',
    sortPriceDesc: 'Price: High to Low',
    clearFilters: 'Clear All',
    // Forgot password
    forgotPasswordTitle: 'Reset Password',
    forgotPasswordSubtitle: 'Enter your phone number to recover your account',
    newPassword: 'New Password',
    resetPassword: 'Reset Password',
    passwordResetSuccess: 'Password reset successfully',
    // Guest
    continueAsGuest: 'Browse as Guest',
    loginRequired: 'Login Required',
    loginToAccess: 'Please log in to access this feature',
    // Favorites
    addToFavorites: 'Add to favorites',
    removeFromFavorites: 'Remove from favorites',
    favoritesHeroTitle: 'Your saved listings',
    favoritesHeroSubtitle: 'Everything you liked, in one place',
    favoritesEmptyTitle: 'No saved listings yet',
    favoritesEmptySubtitle: 'Tap ♡ on any listing to save it here for later.',
    browseProducts: 'Browse listings',
    view: 'View',
    // showPhone
    showPhone: 'Show phone number to buyers',
    // Notifications
    notifications: 'Notifications',
    noNotifications: 'No notifications yet',
    markAllRead: 'Mark all as read',
    // Following
    noFollowing: 'You are not following any stores yet',
    followingHeroTitle: 'Stores you follow',
    followingHeroSubtitle: 'See new drops from your favorite stores first',
    followingEmptyTitle: 'Not following any stores yet',
    followingEmptySubtitle: 'Follow stores to see their latest products and offers here.',
    browseStores: 'Browse stores',
    visitStore: 'Visit store',
    individualSeller: 'Individual seller',
    // Promo banners
    promoGeekoTitle: 'Let Geeko find it',
    promoGeekoSubtitle: 'Tell him what you want, he asks sellers',
    promoGeekoCta: 'Ask Geeko',
    promoAskTitle: 'Request any device',
    promoAskSubtitle: 'Sellers send you their offers',
    promoAskCta: 'Request now',
    promoOpenTitle: 'Open your store',
    promoOpenSubtitle: 'Unlimited products and your own store page',
    promoOpenCta: 'Open store',
    promoAddTitle: 'List Your Product!',
    promoAddSubtitle: 'Sell to thousands of buyers across Egypt',
    promoAddCta: 'Add Now',
    // Upgrade banner
    upgradeBannerTitle: 'Open Your Store!',
    upgradeBannerSubtitle: 'List products and reach thousands',
    // Home sections
    featuredProducts: 'Featured Products',
    brands: 'Brands',
    allStores: 'All Stores',
    // Settings
    language: 'Language',
    darkMode: 'Dark mode',
    // Messages
    typeMessage: 'Type a message...',
    send: 'Send',
    noConversations: 'No conversations yet',
    noConversationMessages: 'No messages yet',
    startConversation: 'Start the conversation by sending a message',
    aboutProduct: 'About product',
    store: 'Store',
    user: 'User',
    you: 'You',
    generalChat: 'General',
    // Errors
    requiredField: 'This field is required',
    invalidPhone: 'Invalid phone number',
    phoneTaken: 'Phone already registered, please sign in',
    otpCodeInvalid: 'Invalid verification code',
    otpCodeExpired: 'The verification code has expired, please request a new one',
    otpTooManyAttempts: 'Too many attempts, please request a new code',
    passwordTooShort: 'Password too short (min 8 characters)',
    passwordMismatch: 'Passwords do not match',
    serverError: 'Server error, please try again',
    networkError: 'Network connection failed',
    errorRetryHint: 'Please try again in a moment.',
    forbiddenTitle: 'Access denied',
    forbiddenSubtitle: "You don't have permission to view this.",
    notFoundHint: 'Try adjusting your filters.',
    unauthorizedError: 'Unauthorized',
    sessionExpiredError: 'Session expired',
    accountDeletionError: 'Could not delete account',
    walletNotAvailable: 'Wallet not available for this operation',
    iapProductUnavailable: 'This product is currently unavailable in the App Store, please try again later',
    phoneRequired: 'Please enter your phone number',
    unsupportedOperation: 'Unsupported operation',
    submissionFailed: 'Submission failed',
    fillRequiredFields: 'Please fill required fields',
    messageTooShort: 'Message is too short',
    somethingWentWrong: 'Something went wrong',
    subscriptionExpiredCannotEdit: 'Subscription expired — product cannot be edited',
    failedToLoadProduct: 'Failed to load product',
    waitForUploadsToFinish: 'Please wait for uploads to finish',
    maxAdsReached: (n: number) => `You've reached the max ads (${n})`,
    uploadFailed: 'Upload failed',
    someImagesFailedUpload: "Some images didn't upload — check size (< 5 MB) and format (JPG/PNG/WebP)",
    sessionExpiredLogIn: 'Session expired, please log in',
    permissionRequired: 'Permission required',
    allowPhotoAccess: 'Please allow access to your photo library',
    passwordUpdated: 'Password updated.',
    settingsSaved: 'Settings saved.',
    enterPasswordToConfirm: 'Please enter your password to confirm.',
    // Success
    registrationSuccess: 'Account created successfully',
    productAdded: 'Product added successfully',
    profileUpdated: 'Profile updated successfully',
    // Home hero
    heroBadge: "⚡ Egypt's #1 Electronics Marketplace",
    heroTitle: "Egypt's #1 Electronics Marketplace",
    heroSub: 'Thousands of listings from trusted stores and sellers. Search, compare, and buy safely.',
    heroSearchPlaceholder: 'Search for phones, laptops, screens...',
    heroSearchBtn: '🔍 Search',
    postFreeAd: 'Post Free Ad',
    browseAll: 'Browse all listings →',
    noAds: 'No listings yet',
    // Hero stats
    activeAds: 'Active Ads',
    verifiedStoresLabel: 'Active Stores',
    usersLabel: 'Users',
    // Upgrade banner extended
    upgFeat1: 'Professional Store Page',
    upgFeat2: 'Your store page',
    upgFeat3: 'Analytics',
    upgFeat4: 'Unlimited Listings',
    viewPlans: 'View Plans',
    // Store card
    visit: 'Visit Store',
    // Coming soon banner
    appComingSoonBadge: 'Coming Soon',
    appComingSoonTitle: '📱 VATIX App',
    appComingSoonSub: 'Mobile app coming soon on iOS and Android',
    // Dashboard shell
    dashboardHome: 'Dashboard',
    welcomeName: 'Welcome, {name} 👋',
    newProductCta: 'New Product',
    quickStats: 'Quick Stats',
    instapayPendingTitle: 'Payment Under Review',
    instapayPendingSubtitle: 'Your InstaPay payment is awaiting confirmation. Your service will activate once verified.',
    pendingUpgradeTitle: 'Upgrade request under review',
    pendingUpgradeSubtitle: 'Your upgrade will activate as soon as an admin approves the payment.',
    upgClientToStoreTitle: 'Open Your Store on Vatix',
    upgClientToStoreSubtitle: 'List unlimited products and reach thousands of daily buyers.',
    manageSubscription: 'Manage Subscription',
    storeInfo: 'Store Info',
    about: 'About',
    viewMore: 'More',
    viewLess: 'Less',
    chooseNumber: 'Choose a number to call',
    mainPhone: 'Main line',
    share: 'Share',
    socialMedia: 'Social Media',
    categoriesBrands: 'Categories & Brands',
    promote: 'Promoted Ads',
    menu: 'Menu',
    close: 'Close',
    // Store share dialog
    storeShareTitle: 'Share your store with customers',
    storeShareDescription: 'All you need to share is a single link. Your customers will see all your products in one place.',
    storeShareUrlLabel: 'Your store link',
    storeShareCopy: 'Copy link',
    storeShareCopied: 'Copied',
    storeShareShare: 'Share',
    storeShareGotIt: 'Got it, thanks',
    storeShareText: (name: string) => `Check out ${name} on Vatix`,
    // Profile screen
    personalInfo: 'Personal Info',
    changePhoto: 'Change Photo',
    uploading: 'Uploading...',
    photoUpdated: 'Photo updated',
    photoUpdateFailed: 'Failed to update photo',
    // Phase 4 — Subscription
    currentPlan: 'Current Plan',
    trialActive: 'Free Trial',
    activePlan: 'Active Subscription',
    expiredPlan: 'Subscription Expired',
    freeClientPlan: 'Free Client Account',
    standardStorePlan: 'Store',
    trialEndsIn: 'Trial ends in',
    daysRemaining: 'days remaining',
    daysLeftLabel: 'days',
    upgradeToStore: 'Upgrade to Store',
    upgradeNow: 'Upgrade Now',
    cancelSubscription: 'Cancel Subscription',
    cancelStore: 'Cancel Store',
    cancelStoreConfirm: 'Are you sure you want to cancel your store? Your account will revert to a client account.',
    cancelReasonPrompt: 'Before you cancel, help us understand why',
    cancelReasonRequired: 'Please choose a reason for cancelling',
    cancelReasonDetailRequired: 'Please add a short explanation (at least 2 characters)',
    cancelReasonNext: 'Next',
    cancelReasonSummaryLabel: 'Cancellation reason',
    cancelReasonExpensive: 'Too expensive',
    cancelReasonNoLead: 'No leads / customers',
    cancelReasonWrongAccount: 'Wrong account',
    cancelReasonNoNeed: "Don't need it now",
    cancelReasonNeedFeature: 'Need a missing feature',
    cancelReasonOther: 'Other reason',
    cancelReasonNeedFeatureDetail: 'Which feature do you need?',
    cancelReasonOtherDetail: 'Please specify the reason',
    renewNow: 'Renew Now',
    freeTrialBadge: 'Free Trial',
    freeMonthFirst: 'First month free 🎁',
    expiresOn: 'Expires on',
    paymentMethod: 'Payment Method',
    choosePaymentMethod: 'Choose Payment Method',
    payWithCard: 'Pay with Card',
    payWithInstapay: 'InstaPay',
    payWithWallet: 'Wallet',
    walletBalance: 'Wallet Balance',
    insufficientBalance: 'Insufficient balance',
    paymentSuccess: 'Payment successful',
    paymentFailed: 'Payment failed',
    paymentPending: 'Payment under review',
    subscriptionHistory: 'Subscription History',
    paymentHistory: 'Payment History',
    noHistory: 'No history yet',
    subUpgradeKicker: '🏪 Turn your account into a store',
    subUpgradeTitle: 'Sell more with a store account',
    subCurrentClient: 'Your account: regular — up to {cap} ads',
    subBenefitUnlimitedAds: 'Unlimited ads',
    subBenefitUnlimitedOffers: 'Unlimited offers on buyer requests (instead of {n} a month)',
    subBenefitStorePage: 'A professional store page with its own link',
    subBenefitStats: 'Store-page contacts and per-product performance',
    subUpgradeCta: 'Upgrade to store →',
    subTrialNote: '{days}-day free trial the first time — nothing to pay now',
    subStatusActive: 'Active',
    subStatusTrial: 'Trial',
    subStatusExpiring: 'Ending soon',
    subDaysLeft: '{days} days left',
    subEndsOn: 'Ends {date}',
    subRenewNow: 'Renew now',
    subRenewKeepsDays: 'The new period starts after {date} — you won\'t lose any days',
    subAutoRenewTitle: 'Auto-renewal',
    subAutoRenewWallet: 'Your subscription renews automatically from your wallet one day before it ends, if the balance covers it.',
    subAutoRenewIos: 'Your subscription renews automatically through the App Store. Manage it from your Apple settings.',
    subWalletYourBalance: 'Your balance:',
    subWalletEnough: 'Enough ✓',
    subWalletShort: 'Not enough',
    subExpiringTitle: '⏰ Your subscription ends in {days} days',
    subExpiringWalletShort: 'Your wallet balance ({balance}) isn\'t enough for auto-renewal. Renew now to keep your store visible.',
    subExpiringBody: 'Renew now to keep your store visible.',
    subTopupTip: 'Skip paying every month: top up your wallet with {amount} and it renews automatically.',
    subCancelLink: 'Cancel store and go back to a regular account',
    // Phase 4 — Wallet
    topUp: 'Top up',
    topUpWallet: 'Top up wallet',
    topUpAmount: 'Top-up amount',
    amountLabel: 'Amount',
    totalToppedUp: 'Total Topped Up',
    totalSpent: 'Total Spent',
    transactionHistory: 'Transaction History',
    noTransactions: 'No transactions yet',
    minTopupAmount: 'Minimum 10 EGP',
    presetAmount: 'Quick amount',
    // Phase 4 — Promotions
    promotionBundles: 'Promotion Bundles',
    activePromotions: 'Active Promotions',
    purchasedBundles: 'Purchased Bundles',
    selectBundle: 'Select bundle',
    selectProduct: 'Select product',
    promoteNow: 'Promote Now',
    promotedUntil: 'Promoted until',
    bundleAds: 'ads',
    bundleDuration: 'days',
    bundleUsed: 'used',
    bundleRemaining: 'remaining',
    noBundles: 'No bundles available',
    noPromotedProducts: 'No promoted products',
    chooseProductToPromote: 'Choose a product to promote',
    promoteStep1: 'Select bundle',
    promoteStep2: 'Select product',
    promoteStep3: 'Payment',
    promoteStep4: 'Confirm',
    promoteStep5: 'Done',
    // Phase 4 — Analytics
    totalProducts: 'Total Products',
    activeProducts: 'Active Products',
    totalViews: 'Total Interact',
    totalReach: 'Total Reach',
    totalPhoneClicks: 'Phone Clicks',
    totalWhatsappClicks: 'WhatsApp',
    totalChatContacts: 'Chats',
    totalContact: 'Total Contact',
    storeContacts: 'Store-page Contacts',
    storeContactsHint: 'Contacts made directly on your store page',
    totalFavorites: 'Favorites',
    viewsRange: 'Views range',
    last7Days: 'Last 7 days',
    last14Days: 'Last 14 days',
    last30Days: 'Last 30 days',
    viewsByDay: 'Interact by Day',
    reachByDay: 'Reach by Day',
    productsPerformance: 'Products Performance',
    noAnalyticsData: 'Not enough data yet',
    // Phase 4 — Invoices
    invoiceType: 'Type',
    invoiceAmount: 'Amount',
    invoiceStatus: 'Status',
    invoiceMethod: 'Method',
    invoiceDate: 'Date',
    invoiceId: 'Invoice ID',
    filterAll: 'All',
    filterSubscriptions: 'Subscriptions',
    filterPromotions: 'Promotions',
    // Phase 4 — InstaPay
    uploadScreenshot: 'Upload transfer screenshot',
    buyerPhone: 'Sender phone',
    buyerPhoneHint: 'The phone number used to send the transfer',
    submitPayment: 'Submit Payment',
    instapayAccountLabel: 'Account',
    instapayNameLabel: 'Name',
    instapayInstructions: 'Transfer the amount via InstaPay, then upload a screenshot to confirm.',
    instapaySubmitted: 'Your request has been received. We will verify and activate the service shortly.',
    screenshotRequired: 'Transfer screenshot is required',
    // Phase 4 — Mobile Wallet
    payWithMobileWallet: 'Pay via Mobile Wallet',
    mobileWalletAccountLabel: 'Wallet number',
    mobileWalletNameLabel: 'Receiver name',
    mobileWalletInstructions: 'Transfer the amount to the mobile wallet number, then upload a screenshot to confirm.',
    mobileWalletSubmitted: 'Your request has been received. We will verify and activate the service shortly.',
    mobileWalletPendingTitle: 'Mobile wallet payment under review',
    mobileWalletPendingSubtitle: 'Your service will activate as soon as the transfer is verified.',
    // Phase 4 — Upgrade modal
    newStoreInfo: 'New Store Info',
    storeType: 'Store Type',
    storeTypeStore: 'Store',
    clientDescription: 'Buy and sell electronics as an individual.',
    storeDescription: 'Store description (optional)',
    storeLogo: 'Store logo',
    storeCover: 'Cover image (optional)',
    planCost: 'Plan cost',
    monthlyBilling: 'monthly',
    monthly: 'Monthly',
    yearly: 'Yearly',
    perMonthSuffix: '/mo',
    perYearSuffix: '/yr',
    fromPricePrefix: 'From',
    paymentSuccessBody: 'Your subscription has been activated.',
    paymentPendingBody: 'Your payment is under review. The service will be activated once verified.',
    continueToStore: 'Continue to store',
    // Update prompt
    updateRequiredTitle: 'Update Vatix to continue',
    updateRequiredBody: 'A new version of Vatix is available with important improvements. Your account and data stay safe.',
    updateAvailableTitle: 'Update Available',
    updateAvailableBody: 'A newer version of Vatix is available. Update now for the best experience.',
    updateNow: 'Update Now',
    updateLater: 'Later',
    // Reviews
    reviews: 'Reviews',
    noReviewsYet: 'No reviews yet',
    addReview: 'Add Your Review',
    editReview: 'Edit Your Review',
    saveReview: '✓ Save Review',
    savingReview: 'Saving...',
    deleteReview: 'Delete',
    reviewCommentPlaceholder: 'Share your experience with this listing (optional)...',
    selectStars: 'Please select a star rating',
    reviewSaved: 'Your review has been saved ✓',
    reviewDeleted: 'Your review has been deleted',
    reviewSaveError: 'Could not save your review',
    signInToReview: 'to add a review',
    signIn: 'Sign in',
    starPoor: 'Poor',
    starFair: 'Fair',
    starGood: 'Good',
    starVeryGood: 'Very Good',
    starExcellent: 'Excellent',
    minutesAgo: (n) => `${n || 1}m ago`,
    hoursAgo: (n) => `${n}h ago`,
    daysAgo: (n) => `${n}d ago`,
    reviewsCount: (n) => `${n} review${n === 1 ? '' : 's'}`,
    onboarding: {
      skip: 'Skip',
      next: 'Next',
      back: 'Back',
      getStarted: 'Get Started',
      slide1: {
        title: 'Welcome to Vatix',
        desc: "Egypt's leading electronics marketplace — browse the latest products from trusted stores across the country.",
      },
      slide2: {
        title: 'Post your ad in minutes',
        desc: 'Snap your product, add details, and start getting buyer messages directly in chat.',
      },
      slide3: {
        title: 'Connect with confidence',
        desc: 'Real reviews, direct connections, and in-app chat that keeps every conversation in one place.',
      },
    },
    storeLogoDialog: {
      title: '🎨 Make your store look complete',
      body: 'Stores with a logo earn more customer trust and look more professional everywhere they appear. Add your store logo in under a minute.',
      dismiss: 'Later',
      cta: 'Upload logo',
    },
    addProductDialog: {
      title: '✨ Start selling today',
      body: 'Every new listing opens the door to a new customer. Add your product now — it only takes a few minutes and goes live on Vatix instantly.',
      dismiss: 'Later',
      cta: 'Add product',
    },
    importProducts: {
      chooserTitle: 'Where are your products right now?',
      chooserSubtitle: 'Pick the easiest way to add your products.',
      optManual: 'They\'re not anywhere yet, I\'ll add them myself',
      optShopify: 'I have a Shopify store',
      optEasyOrders: 'I have an EasyOrders store',
      optExcel: 'I have an Excel sheet with my products',
      backToOptions: 'Back to add options',
      bulkImportCta: 'Bulk import',
      bulkImportTitle: 'Bulk import products',
      backToMyAds: 'Back to My Ads',
      shopifyTitle: 'Import from Shopify',
      easyOrdersTitle: 'Import from Easy Orders',
      excelTitle: 'Import from Excel / CSV',
      loading: 'Loading…',
      connectedSince: 'Connected since {date}',
      disconnect: 'Disconnect',
      disconnectConfirmTitle: 'Disconnect account?',
      disconnectConfirmBody: 'Products you already imported won\'t be deleted. You can reconnect any time.',
      cancel: 'Cancel',
      defaultCategory: 'Default category',
      defaultBrand: 'Default brand',
      defaultsHint: 'Applied to every product — you can change it per product.',
      category: 'Category',
      brand: 'Brand',
      selectCategory: 'Select category',
      selectBrand: 'Select brand',
      removeRow: 'Remove from import',
      rowLabel: 'Row {row}',
      noTitle: '(untitled)',
      currency: 'EGP',
      rowsCount: '{count} products ready to import',
      noRows: 'No products to import.',
      skippedExisting: '{n} products skipped — already imported',
      errorsHeading: 'Errors',
      loadMore: 'Load more',
      confirmBtn: 'Confirm & import {count} products',
      saving: 'Saving…',
      importedTitle: 'Imported',
      importedBody: 'Imported {count} products successfully.',
      pickCategoryForEachRow: 'Pick a category for every product to continue.',
      pickBrandForEachRow: 'Pick a brand for every product to continue.',
      fixErrors: 'Please fix the errors in your file and re-upload.',
      loadFailed: 'Could not load products. Please try again.',
      saveFailed: 'Save failed',
      rateLimited: 'Rate limit exceeded. Try again in {seconds} seconds.',
      categoryNotFound: 'Category not found on row {row}.',
      brandNotFound: 'Brand not found on row {row}.',
      capReached: 'You\'ve reached your listing limit. Buy extra slots to continue.',
      capReachedError: 'This import is bigger than your remaining allowance (limit {cap} listings). Buy extra slots or convert to a store.',
      capReachedErrorApplicant: 'This import is bigger than your remaining allowance (limit {cap} listings). Buy extra slots or wait for your store application review — the limit is lifted once approved.',
      capTitle: 'Your listing allowance',
      capUsed: '{count} of {cap} listings',
      capRemaining: '{remaining} left',
      capFull: 'Limit reached',
      capHint: 'Personal accounts have a lifetime limit of {cap} listings. Buy extra slots or convert to a store with no limit.',
      capBuySlots: 'Buy extra slots',
      capConvertStore: 'Convert to a store',
      capStoreTrialHint: 'Stores have unlimited listings — {days}-day free trial the first time.',
      ok: 'OK',
      shopLabel: 'Shopify store domain',
      shopPlaceholder: 'my-store',
      shopHint: 'Type your store name as it appears in your myshopify.com link.',
      shopInvalid: 'Invalid store name.',
      shopConnectBtn: 'Connect Shopify',
      shopConnectedTo: 'Connected to {shop}',
      shopLoadBtn: 'Load products from Shopify',
      shopReconnectNeeded: 'Your Shopify connection has expired. Please reconnect to continue.',
      shopFirstBatchHint: 'Showing the first 50 products. Import, then load again to import the rest.',
      eoConnectLabel: 'Connect your Easy Orders account',
      eoApiKeyLabel: 'Api-Key',
      eoApiKeyPlaceholder: 'Paste your Easy Orders Api-Key',
      eoApiKeyRequired: 'Please enter a valid Api-Key.',
      eoConnectBtn: 'Connect Easy Orders',
      eoConnected: 'Connected to Easy Orders',
      eoLoadBtn: 'Load products from Easy Orders',
      eoReconnectNeeded: 'Your Easy Orders connection has expired. Please reconnect to continue.',
      eoInvalidKey: 'Invalid Easy Orders Api-Key. Check your dashboard and try again.',
      eoMissingPermission: 'This Api-Key lacks permission to read products. Enable the products permission for the key in Easy Orders and try again.',
      eoUpstreamError: 'Can\'t reach Easy Orders right now. Please try again later.',
      eoStepsTitle: 'How to get your Api-Key',
      eoStep1: 'In your Easy Orders dashboard, open Settings.',
      eoStep2: 'Choose Public API from the menu.',
      eoStep3: 'Tap Create (إنشاء) to create a new API key.',
      eoStep4: 'Check the "list all products" permission, then save.',
      eoStep5: 'Copy the key, paste it here, and press Connect Easy Orders.',
      eoOpenDashboard: 'Open Easy Orders dashboard',
      excelSubtitle: 'Upload an Excel (.xlsx) or CSV file with your products to preview before saving.',
      excelPickBtn: 'Choose an Excel or CSV file',
      excelChangeFile: 'Change file',
      excelTemplate: 'Download CSV template',
      excelTemplateHint: 'The images column holds pipe-separated (|) URLs; category and brand are picked after upload.',
      excelXlsUnsupported: 'Legacy .xls files are not supported. Save the file as .xlsx or CSV.',
      excelUnsupported: 'Please choose a .xlsx or .csv file.',
      excelReadFailed: 'Could not read the file.',
      excelEmpty: 'The file is empty.',
      mapHeading: 'Map your columns',
      mapTitle: 'Title',
      mapDescription: 'Description',
      mapPrice: 'Price',
      mapImages: 'Images',
      mapNone: '— None —',
      mapPlaceholder: '— Select column —',
      mapRequiredHint: 'Map the required columns (title, price) to continue.',
      previewBtn: 'Preview',
      uploadFailed: 'Upload failed',
    },
    subscriptionExpiring: {
      title: 'Your subscription is expiring soon',
      body: 'Your store subscription expires on {date}. For automatic renewal, make sure your wallet has enough balance before then.',
      walletBalance: 'Current wallet balance',
      topUpCta: 'Top up wallet now',
      laterCta: 'Later',
    },
    usePromoCreditsDialog: {
      title: 'You have unused promotion credits',
      body: 'Use your promotion credits to push a listing to the top of search results for {days} days.',
      creditsLabel: 'Credits available',
      cta: 'Promote a listing now',
      dismiss: 'Later',
    },
    storeVerifyDialog: {
      title: 'Verify your store',
      badge: 'Verified',
      body: 'Verification is free and takes a few minutes. Your store gets the "Verified" badge so buyers trust you more.',
      cta: 'Verify now',
      dismiss: 'Later',
    },
    storeCategoriesBrandsDialog: {
      title: "🏷️ Enhance your store's visibility",
      hookLine: "Your store isn't tagged with any categories or brands yet",
      body: 'Pick the categories and brands your store deals with so we can surface it to interested customers and boost your visibility.',
      cta: '✨ Select categories & brands',
      dismiss: 'Later',
    },
    categoriesBrandsPage: {
      headline: 'Categories & Brands',
      description: 'Choose the categories and brands your store carries so we can help interested customers discover you.',
      loading: 'Loading...',
      categoriesLabel: 'Categories',
      brandsLabel: 'Brands',
      selectedLabel: 'selected',
      noCategories: 'No categories available right now',
      noBrands: 'No brands available right now',
      saveButton: 'Save Changes',
      saving: '⏳ Saving...',
      savedSuccess: 'Preferences saved successfully ✓',
      saveError: 'Save failed',
    },
    rateApp: {
      title: 'Enjoying Vatix?',
      body: 'Your feedback matters. If you love the experience, rate us on the store — if not, tell us what could be better.',
      positiveCta: 'Yes, rate it',
      negativeCta: 'Send feedback',
    },
    chat: {
      quickReplies: 'Quick replies',
      photosSelected: '{n} photos selected · max 10',
      photo: 'Photo',
      photos: 'Photos',
      voiceMessage: 'Voice message',
      recording: 'Recording…',
      micDenied: 'Allow the app to use the microphone',
      notSent: 'Not sent — tap to retry',
      urgentButton: "⚡ Have Geeko nudge the seller, I'm in a hurry",
      urgentSending: 'Sending…',
      urgentSent: 'Geeko told the seller you’re in a hurry ✓',
      urgentFailed: "Couldn't send right now, try again",
      typing: 'typing…',
      recordingVoice: 'recording a voice message…',
      online: 'Online now',
      loadOlder: 'Load older messages',
      uploadFailed: 'Upload failed, please try again',
      tooManyImages: 'You can send up to 10 photos per message',
      updateToListen: 'Update the app to hear voice messages',
      attach: 'Attach photos',
      camera: 'Camera',
      gallery: 'Photo library',
      addCaption: 'Add a caption…',
      cameraDenied: 'Allow the app to use the camera in Settings',
      tooLarge: 'Photo is larger than 15 MB',
      removePhoto: 'Remove photo',
      slideToCancel: 'Slide to cancel',
      holdToRecord: 'Hold to record',
      recordVoice: 'Record a voice message',
      discardVoice: 'Discard recording',
      sendVoice: 'Send voice message',
      playVoice: 'Play',
      pauseVoice: 'Pause',
      playbackSpeed: 'Playback speed',
    },
    offer: {
      button: 'Make an offer',
      offered: 'Offered {amount} EGP ✓',
      title: 'Make an offer',
      listPrice: 'Asking price',
      yourPrice: 'Your price',
      minLine: 'Lowest allowed offer: {min} EGP',
      send: 'Send offer',
      hint: 'Your offer goes to the seller in chat — you can agree on the rest there.',
      tooLow: 'Lowest allowed offer: {min} EGP',
      tooHigh: 'Your offer can’t be above the asking price',
      askingChip: 'Full price',
      exists: 'You already offered {amount} EGP on this listing',
      bubbleTitle: 'Price offer',
      locked: '💰 A ready buyer sent you a price offer — open the chat to see the amount 🔒',
    },
    leads: {
      lockedMessage: 'A new buyer is interested in your ad',
      lockedHint: 'Open the chat and talk freely — no message limit',
      newBuyer: 'New buyer',
      bannerTitle: 'An interested buyer is waiting — open the chat and talk freely',
      bannerFree: 'You have {n} free buyers this month',
      bannerCredits: 'Balance: {n} buyers',
      unlock: 'Talk to the buyer',
      unlocking: 'Unlocking...',
      buyPack: 'Buy a buyers pack',
      orPro: 'or get Pro',
      openedFree: 'Unlocked for free — {left} of {total} left this month',
      openedCredit: 'Opened — {n} buyers left in your balance',
      unlockFailed: "Couldn't unlock the chat, try again",
      filterLocked: 'Locked',
      filterAll: 'All',
      counter: 'You have {free} of {total} free buyers this month + {credits} in your balance',
      resetsOn: 'Free buyers renew on {date}',
      pageTitle: 'Buyer packs',
      pageIntro: 'Each buyer = one full chat, talk as much as you want with no message limit. Credits never expire.',
      owned: 'Buyer balance',
      freeLeft: 'Free this month',
      never: 'Never expire',
      none: 'No packs available right now.',
      loadFailed: "Couldn't load packs.",
      leadsWord: 'buyers',
      packSub: 'Each buyer is a full chat, no message limit',
      pendingBody: "We'll review the transfer and add the credits to your account within 24 hours.",
      walletBody: 'Credits were added to your account.',
      unlockedAfterBuy: 'The chat is unlocked.',
      backToChat: 'Back to the chat',
      backToInbox: 'Back to messages',
      storeUpgradeTitle: 'Own a shop?',
      storeUpgradeBody: 'Stores talk to every buyer without credits. Convert your account to a store.',
      storeUpgradeCta: 'Convert to store',
      menu: 'Buyer packs',
      introTitle: 'New buyers interested in your ads',
      introBody: 'Every month you get {total} new buyers free. After that, talk to any new buyer for 1 credit from your balance — the chat stays open with no message limit. Existing chats stay open.',
      introOk: 'Got it',
      dailyCap: "You've hit today's limit for new chats, try tomorrow",
    },
    invites: {
      menu: 'Invite friends & earn',
      cardTitle: 'Invite a friend, get free leads 🎁',
      cardBody: 'Every friend who installs Vatix and signs up = {leads} free leads for you.',
      title: 'Invite friends',
      subtitle: 'Send Vatix to your friends on WhatsApp. Each one who signs up earns you free leads, and they get a gift too.',
      unavailable: 'Invites are not available right now. Try again later.',
      howTitle: 'How it works',
      step1: 'Enter your friend\'s number and tap send — WhatsApp opens with a ready message.',
      step2: 'When your friend installs the app and signs up with that number, you get {leads} free leads.',
      step3: 'Your friend\'s first listing gets {days} day(s) of free promotion.',
      capNote: '{used} of {cap} rewarded invites used this month',
      noCap: 'No monthly limit',
      capHint: 'You can invite up to {cap} friends a month — {left} left',
      capReached: 'You\'ve reached this month\'s limit ({cap} friends). You can invite again next month.',
      phoneLabel: 'Friend\'s phone',
      phonePlaceholder: '01xxxxxxxxx',
      send: 'Send on WhatsApp',
      sending: 'Preparing…',
      yourCode: 'Your invite code',
      codeHint: 'If your friend signs up with a different number, they can enter this code.',
      copy: 'Copy',
      copied: 'Copied ✓',
      statsSent: 'Invites',
      statsJoined: 'Joined',
      statsCredits: 'Leads earned',
      recentTitle: 'Your invites',
      empty: 'You haven\'t invited anyone yet. Start now!',
      statusPending: 'Waiting to sign up',
      statusRegistered: 'Joined ✓',
      statusRejected: 'Not counted',
      reasonPhoneUsed: 'This number had an account before',
      reasonNotVerified: 'Number was not verified',
      reasonMonthlyCap: 'Joined after your monthly limit',
      reasonOtherInviter: 'Someone else invited them first',
      errAlreadyUser: 'This number already has a Vatix account',
      errSelf: 'You can\'t invite yourself 😄',
      errPhone: 'Enter a valid mobile number',
      giftTitle: '🎁 Invite gift: {days}-day free promotion',
      giftApplied: 'Your listing is promoted for free and shows first.',
      giftPending: 'Your listing is still under review — pick a listing to promote for free.',
      codeLabel: 'Invite code (optional)',
      haveCode: 'Have an invite code?',
      creditsEarned: '+{n} leads',
    },
    buySlots: {
      navLabel: 'Extra Ad Slots',
      heading: 'Buy Extra Ad Slots 🎟',
      description: 'Each extra slot permanently raises your listing cap — it never expires.',
      extraSlotsOwned: 'Extra Ad Slots Owned',
      permanentSlot: 'permanent slot',
      walletBalance: 'Wallet Balance',
      loading: 'Loading...',
      noBundles: 'No bundles available right now.',
      perSlotPermanent: 'EGP / slot · permanent',
      buyArrow: 'Buy →',
      extraSlotsPermanentSuffix: ' extra slots · permanent',
      capReachedTitle: 'Listing cap reached',
      capReachedBody: "You've used all your available ad slots. Buy extra slots to finish posting your listing.",
      capReachedCta: 'Buy extra slots',
      choosePaymentMethod: 'Choose payment method:',
      payWithWallet: 'Pay from Wallet',
      payWithWalletNote: 'Amount is deducted from your wallet balance instantly.',
      insufficientWallet: 'Insufficient wallet balance',
      instantTransfer: 'Instant Transfer',
      mobileWallet: 'Mobile Wallet',
      walletsListed: 'Vodafone · Etisalat · WE',
      applePayCta: 'Pay with Apple',
      applePayProcessing: 'Processing payment…',
      cancelPayment: 'Cancel',
      yourPhone: 'Your Phone *',
      phonePlaceholder: '01xxxxxxxxx',
      transferReceiptPhoto: 'Transfer Receipt Photo *',
      imageHint: 'JPG · PNG · clear image',
      sendReceipt: 'Send Receipt',
      submitting: 'Submitting…',
      missingScreenshot: 'Please upload the receipt photo',
      missingPhone: 'Please enter your phone number',
      requestReceivedTitle: 'Request Received!',
      withinHours: 'Vatix team will review the transfer and add your extra slots within 24 hours.',
      finishAfterApproval: 'You can finish posting your ad after approval.',
      addListing: 'Add Listing',
      buyAnotherPack: 'Buy Another Pack →',
      paymentSuccessTitle: 'Payment Successful!',
      walletDeductedBody: 'Amount deducted from your wallet and extra slots added instantly.',
      appleSuccessBody: 'Apple Pay confirmed and extra slots added instantly.',
      extraSlotsOwnedLabel: 'Extra slots owned:',
      remainingWalletBalance: 'Remaining wallet balance:',
      redirectingToListing: 'Redirecting to continue your listing…',
      continueImporting: 'Continue importing',
      redirectingToImport: 'Redirecting to continue your import…',
      finishImportAfterApproval: 'You can finish importing after approval.',
      paymentFailed: 'Payment failed, please try again',
    },
    promoteStore: {
      heading: 'Promote my store ⭐',
      description: 'Your store is listed first in the stores list with a "Featured" badge for the whole promotion period. Your store appears first in the featured stores strip on product pages. Buying again extends it.',
      offerSummary: '{price} for {days} days',
      activeUntil: 'Your store is featured until {date}',
      notPromoted: 'Your store is not featured right now',
      loadError: "Couldn't load the promotion offer. Please try again.",
      retry: 'Retry',
      storesOnly: 'Store promotion is available to stores only.',
      renewFirst: 'Renew your subscription before promoting your store.',
      unavailable: "Purchase isn't available right now. Please try again later.",
      promoteAgain: 'Extend promotion →',
      promotedUntilLabel: 'Featured until:',
      withinHours: 'Vatix team will review the transfer and activate your store promotion within 24 hours.',
      walletDeductedBody: 'Amount deducted from your wallet and your store promotion is active.',
      appleSuccessBody: 'App Store payment confirmed and your store promotion is active.',
      backToDashboard: 'Back to dashboard',
      productsCount: '{n} products',
      firstBadge: 'First',
      featuredBadge: 'Featured ⭐',
      stageTitle: 'Put your store',
      stageTitleEm: 'in the spotlight',
      stageSub: 'The first store shoppers see when browsing electronics',
      equationTitle: 'Your profit equation',
      last30: 'Last 30 days',
      eqViews: 'views',
      eqContact: 'contacts',
      eqSales: 'Sales',
      eqProfit: '& profit',
      eqBoost: 'Every **{n} views** bring you a customer. Promotion grows the first step of the equation — the rest follows.',
      eqBoostGeneric: 'More views means more customers. Promotion grows the first step of the equation — the rest follows.',
      viewsTitle: 'Your store views',
      axisFrom: '30 days ago',
      axisToday: 'Today',
      viewsToday: '{n} views today',
      whereTitle: 'Where will you appear?',
      swipeHint: 'Swipe →',
      place1Title: 'Top of the stores list',
      place1Sub: 'With the «Featured» ⭐ badge',
      place2Title: 'On every product page',
      place2Sub: 'Featured stores strip',
      place3Title: 'Home page',
      place3Sub: 'First among featured stores',
      ticketTitle: 'Promotion ticket',
      perDayUnit: 'EGP / day',
      dayUnit: 'Day',
      ticketHint: '💡 One extra sale can cover the whole cost',
      ctaPromote: 'Promote my store now →',
      trustLine: '🔒 Secure payment · One-time · No subscription',
      liveNow: 'In the spotlight now',
      daysLeft: 'days left',
      promotedTitle: 'Your store is',
      promotedTitleEm: 'up front',
      runningUntil: 'Promotion runs until {date}',
      extendTitle: 'Extend before it ends',
      extendPlus: '+{days} days',
      legendElapsed: 'Elapsed',
      legendLeft: '{n} days left',
      legendAdded: '+{days} new days',
      extendNote: 'New days are added **after {end}** — you lose nothing, and your store stays up front until **{newEnd}**.',
      ctaExtend: 'Extend {days} days →',
      newEndLine: 'New promotion ends {date}',
      reviewNote: 'Transfer + receipt photo · Activated after review within 24 hours',
    },
    expiredRecovery: {
      title: 'Your subscription has expired',
      subtitle: 'Choose how you want to continue',
      optionInstapayTitle: 'Renew via InstaPay',
      optionInstapayDesc: 'Transfer from your bank app and upload the screenshot for review',
      optionConvertTitle: 'Convert to a client account',
      optionConvertDesc: 'Cancel the subscription and use your account as a regular client',
      convertConfirmTitle: 'Confirm conversion',
      convertConfirmBody: 'Your products will be hidden and your account will become a client account. You can upgrade again anytime.',
      convertBtn: 'Confirm conversion',
      converting: 'Converting…',
      back: 'Back',
      close: 'Close',
      instapayTitle: 'Pay via InstaPay',
      instapayAccount: 'Receiver account',
      instapayAmount: 'Amount',
      instapayInstructions: 'Transfer the amount from your bank app, then upload a screenshot of the transfer and your sending phone number.',
      buyerPhone: 'Sending phone number',
      buyerPhonePlaceholder: '01xxxxxxxxx',
      screenshot: 'Transfer screenshot',
      submitInstapay: 'Submit for review',
      submitting: 'Submitting…',
      missingScreenshot: 'Please upload the screenshot',
      missingBuyerPhone: 'Please enter the phone number',
      instapayDoneTitle: 'Received',
      instapayDoneBody: 'We will review your transfer and activate your subscription soon. You can log in once it is confirmed.',
      optionMobileWalletTitle: 'Renew via Mobile Wallet',
      optionMobileWalletDesc: 'Transfer from your wallet app and upload the screenshot for review',
      mobileWalletTitle: 'Pay via Mobile Wallet',
      mobileWalletAccount: 'Mobile wallet number',
      mobileWalletAmount: 'Amount',
      mobileWalletInstructions: 'Transfer the amount to the wallet number above from your wallet app, then upload the transfer receipt and the phone number you sent from.',
      submitMobileWallet: 'Submit for review',
      mobileWalletDoneTitle: 'Received',
      mobileWalletDoneBody: 'We will review your transfer and activate your subscription soon. You can log in once it is confirmed.',
      optionAppleTitle: 'Pay with Apple',
      appleProcessing: 'Processing payment…',
      optionAppleDesc: 'Renew instantly through the App Store',
      appleDoneTitle: 'Subscription activated',
      appleDoneBody: 'Your subscription has been renewed. Signing you in now.',
      planStore: 'Renew store',
      planPro: 'Vatix Pro',
      proWarning: 'With Vatix Pro your store page closes and the account becomes a Pro client. Your listings stay.',
      autoConvertNotice: "If you don't pay, the account becomes a regular client on {date}.",
      proDoneBody: "We received your request. Vatix Pro activates after review — then sign in as usual.",
      proAppleDoneBody: 'Vatix Pro is active. Signing you in now.',
    },
    assistant: {
      navLabel: 'Geeko', menuSub: 'Help, complaints, ideas, or find a device', fabLabel: 'Ask Geeko', pageTitle: 'Geeko assistant',
      hello: 'Hi! I am Geeko 👋 How can I help?',
      off: 'The assistant is not available right now. Try again later.',
      soon: 'Soon',
      searchTitle: '🔍 Find a device', searchBody: "Tell me the device and I'll send your request to sellers.",
      supportTitle: '🛟 I need help', supportBody: 'Questions about your account, listings or Vatix paid services.',
      complaintTitle: '⚠️ I have a complaint', complaintBody: 'Scam, fake listing, a bad seller, or an app problem.',
      suggestionTitle: '💡 I have a suggestion', suggestionBody: 'Tell us what Vatix is missing and what we can do better.',
      requestsLink: 'Are you a seller? See buy requests →',
      supportHours: 'Support replies {from}–{to} Cairo time',
      supportClosed: 'We are closed now. Send it and we will reply when we open.',
      loginNeeded: 'Log in first so we can reply to you', loginBtn: 'Log in',
      pickCategory: 'What is it about?', writeText: 'Tell us the details', textPh: 'Write here...',
      textMin: 'Write at least 5 characters', next: 'Next', back: 'Back', skip: 'Skip',
      thinking: 'Geeko is thinking...', answerPh: 'Type your answer...',
      confirmTitle: 'I will send this to the Vatix team. OK?', send: 'Send ✓', sending: 'Sending...', edit: 'Edit',
      doneTitle: 'Got it, thanks! 🙏', doneSuggestion: 'We will read your suggestion and tell you if we build it.',
      doneTicket: 'Your ticket is #{id}. We will reply here and in your notifications.', doneAgain: 'Something else',
      errorGeneric: 'Something went wrong, try again.',
      searchPh: 'e.g. iPhone 13 Pro under 25k',
      priceTitle: '🏷️ Ask for a price',
      priceBody: "Tell me the device and I'll tell you its guide price.",
      pricePh: 'e.g. iPhone 13 Pro 256',
      priceAsk: 'Get the price',
      priceAgain: 'Ask about another device',
      priceCandidates: 'Which one do you mean?',
      priceGuideLink: 'See the price guide',
      priceLabel: 'Guide price',
      priceAvg: 'Avg',
      priceUsed: 'Used',
      priceNew: 'New',
      searchBtn: 'Search',
      searching: 'Searching…',
      seeAll: 'See all results',
      askSellers: "Can't find it? Ask sellers",
      noResults: 'Nothing matched, try other words',
      reqTitle: "I'll send your request to sellers", reqAnswerPh: 'Type your answer…', reqConfirmTitle: 'Here is your request. Send it to sellers?',
      reqDevice: 'Device', reqCategory: 'Category', reqArea: 'Area', reqBudget: 'Budget', reqStorage: 'Storage', reqAny: 'Not set',
      reqSend: 'Send to sellers', reqDoneTitle: 'Request sent ✅', reqDone: 'We sent your request to {n} sellers. Replies will show on your requests page and in notifications.',
      reqView: 'View request', reqLogin: 'Log in first so I can send your request to sellers.', reqStart: 'Thinking…',
      sellerAsk: 'Send me the listing or store link so we know who the seller is.',
      sellerLinkPh: 'https://vatix.store/products/…',
      sellerHint: 'Open the listing or store and copy its link from the share button.',
      sellerLinkMin: 'Paste the listing or store link',
      sellerConfirm: 'Is this the seller you mean?',
      sellerName: 'Seller',
      sellerProduct: 'Listing',
      sellerYes: 'Yes, continue',
      sellerChange: 'Change link',
      aiResolved: 'Solved 👍',
      aiEscalate: 'No, send to the team',
      aiNote: 'This answer is from Geeko based on your account.',
      aiReplyPh: 'Reply or ask something else…',
      aiReply: 'Send',
      aiFail: 'Geeko can’t reply right now — try again or send it to the team.',
      aiYou: 'You',
      aiBot: 'Geeko',
      escalateTitle: "We'll send your question to the support team:",
      mineTitle: 'My previous tickets', mineEmpty: 'No tickets yet.',
      msgLink: 'My support messages', msgTitle: 'My support messages', msgCount: '{n} messages', msgNewCount: '{n} with a new reply',
      msgEmpty: 'No messages yet', msgEmptyBody: 'Any question, complaint or suggestion you send to Geeko shows up here with the team reply.', msgAsk: 'Ask Geeko',
      msgLoadFailed: "We couldn't load your messages, try again", msgRetry: 'Try again', msgNewReply: 'New reply', msgNotFound: 'This message was not found',
      msgAll: 'All my messages', stepSent: 'Sent', stepReplied: 'Replied', stepClosed: 'Closed',
      msgTeam: 'Vatix team', msgYou: 'You', msgClose: 'All good, close it', msgNeedMore: 'I still need help',
      msgReplyPh: 'Reply to the team…', msgSend: 'Send', msgWaiting: "Waiting for the team's reply. We'll notify you as soon as they answer.",
      msgInChat: 'The team replied to you earlier in the Geeko chat.', msgClosed: "This ticket is closed. If you still need help, write to us and we'll reopen it.",
      msgSuggestion: "Thanks for your suggestion! We'll tell you if its status changes.", helpRow: 'Help & support', helpRowSub: 'Your messages and team replies',
      kind: { complaint: 'Complaint', suggestion: 'Suggestion', support: 'Help' },
      status: {
        open: 'Open', answered: 'Answered', closed: 'Closed',
        new: 'New', reviewing: 'Reviewing', shipped: 'Shipped 🎉', wont_do: 'Not planned',
      },
      cat: {
        missing_device: 'A device I cannot find', search_listings: 'Search & listings', trust_safety: 'Trust & safety',
        seller_contact: 'Contacting sellers', seller_tools: 'Seller tools', vatix_paid_services: 'Vatix paid services',
        app_feature: 'App feature', scam_or_fraud: 'Scam or fraud', fake_listing: 'Fake listing',
        seller_behavior: 'Seller behavior', account_problem: 'Account problem', vatix_payment: 'A payment to Vatix',
        app_bug: 'App bug', account: 'My account', listings: 'My listings', store: 'My store', other: 'Something else',
      },
    },
    bro: {
      // Identity
      name: 'Geeko', badge: 'Official Vatix assistant', navLink: 'Geeko', pillLabel: 'Let Geeko find it for me',
      // Product page card (B) + sticky bar
      chipCheaper: '💸 Cheaper than {price}', chipBetter: '✨ Better condition', chipBox: '📦 With box',
      ctaFind: '🔍 Find me the same one', stickyCta: 'VB · Find me the same one →',
      // Sold-listing takeover (C)
      soldTitle: 'This ad is sold 😕 but Geeko can find you the same one', ctaFindAvailable: '🔍 Find me an available one',
      // Entry points
      heroStrip: 'Cannot find what you want? Let Geeko search for you', searchEmptyTitle: 'Did not find what you are looking for?',
      searchEmptyBody: 'Geeko asks sellers for you and comes back with what is actually available.', searchEmptyCta: '🔍 Find me {model}',
      // Intake form
      intakeTitle: 'Tell Geeko what you want', stepCategory: 'Category', stepBrand: 'Brand', stepModel: 'Model',
      stepStorage: 'Storage', stepArea: 'Area', stepBudget: 'Budget',
      optional: 'Optional', required: 'Required', modelPlaceholder: 'e.g. iPhone 15 Pro', storagePlaceholder: 'e.g. 256',
      budgetMin: 'From', budgetMax: 'Up to', wantsLabel: 'How would you like it?',
      wantCheaper: '💸 Cheaper', wantBetterCondition: '✨ Better condition', wantWithBox: '📦 With box',
      knownFromSearch: '✓ Picked up from your search', edit: 'Edit',
      submit: '🚀 Go Geeko, search', submitting: 'Searching…',
      intakeFooter: '🔒 Geeko tells sellers he is a Vatix assistant asking for a real buyer, and never shares your number or name until you contact the seller yourself.',
      errModelRequired: 'Enter the model name', errAreaRequired: 'Choose an area', errBudgetRange: 'Minimum budget must be lower than maximum budget',
      intakeLoadFailed: 'We could not load the categories and areas, try again', errCategoryRequired: 'Choose a category', areaPlaceholder: 'Choose an area',
      intakeHeroTitle: "I'm Geeko, I'll do the hunting 👋", intakeHint: "Tell me the device you want. I'll ask all sellers and come back with only what's available.",
      sectionDevice: 'The device', sectionWhere: 'Area & budget', categoryPlaceholder: 'Choose a category', brandPlaceholder: 'Any brand',
      // Request page
      askingProgress: 'Asking {asked} sellers… {available} confirmed',
      pillAvailable: '✓ Available', pillSold: '✕ Sold', pillPending: '⏳ Still replying',
      sectionAvailable: 'Available now', sectionSold: 'Sold · hidden',
      cheapestRibbon: '⭐ Cheapest', priceDrop: 'Down {amount}', priceEgp: 'EGP {price}',
      chatSeller: '💬 Chat with seller', viewAd: 'View ad', connecting: 'Opening the chat…',
      stopSearch: 'Stop searching', rerun: 'Search again',
      foundButton: 'I already found a device', searchingUntil: 'Searching until {date}',
      noCandidatesYet: 'No sellers have it yet — I’ll look again every day.',
      emptyTitle: 'Nothing found right now', widenArea: 'Widen the area', dropBudget: 'Remove the budget',
      // Requests list
      listTitle: 'My Geeko requests', listEmpty: 'No requests yet. Tell Geeko what you want and he will search for you.', newRequest: 'New request',
      listSubtitle: 'Geeko searches stores and sellers for you', kpiSearching: 'Searching now', kpiOffers: 'Offers received', kpiFound: 'Found ✓',
      foundBanner: 'Geeko found {n} available devices for your requests', foundBannerCta: 'View',
      filterAll: 'All', filterSearching: 'Searching', filterFound: 'Found', filterEnded: 'Ended',
      countAsked: 'Asked', countAvailable: 'Available', countPending: 'Waiting', leftDays: '{n} d left', leftHours: '{n} h left',
      bestOffersTitle: 'Best offers you got', fitInBudget: 'In your budget', fitUnder: '{amount} under your budget', fitNearBudget: 'Close to your budget',
      allOffers: 'All offers ({n})', foundShort: 'Found it ✓', foundConfirm: 'Did you find the device? Geeko will stop searching.',
      expiredTip: '💡 Try a wider area or remove the budget', searchAgainBtn: '🔁 Search again',
      listEmptyTitle: 'Tell me what you want, and I will find it', emptyStep1: 'Write your request', emptyStep2: 'Stores reply', emptyStep3: 'Pick the best',
      emptyCta: 'Start your first request', noneInFilter: 'Nothing here',
      offersSubtitle: "Offers you sent on people's requests", newRequestsBtn: '🔎 New requests', sentTab: 'Sent',
      chipActive: 'Active', chipConnected: 'Buyer contacted you', chipClosed: 'Closed', onRequest: 'On request: {request}',
      buyerConnected: '🎉 The buyer contacted you {ago}', replyToBuyer: 'Reply', offerElsewhere: 'Offer it on another request',
      browseCtaTitle: 'People are looking for devices right now', browseCtaBody: 'Send your offer first and sell faster', newOffersBadge: '{n} new', browseCtaNearby: '{n} open requests near you',
      listSub: "Devices I'm looking for", myOffersSub: 'Offers I sent to buyers', connectedBadge: '{n} contacted',
      offersStripActive: '{n} active', offersStripConnected: '{n} buyer contacted you', offersStripClosed: '{n} closed',
      seeMyOffers: 'See my offers', statSent: 'Sent', statActive: 'Active', statConnected: 'Contacted',
      statCheapest: 'Cheapest', statAverage: 'Average', statBudget: 'Your budget', budgetNone: 'Open',
      sortCheapestOpt: 'Cheapest', sortNewestOpt: 'Newest', filterVerified: '✔ Verified only', filterStores: 'Stores only',
      offersAvailableN: '{n} offers available', unavailableSection: 'Unavailable offers ({n})',
      foundBarTitle: 'Found what you were looking for?', foundBarBtn: '✓ Found it',
      waitingTitle: 'Geeko is still asking stores', waitingBody: 'Sent to {n} sellers near you. We will notify you as soon as someone replies.',
      tabLabel: 'Bro', foundTitle: 'Geeko finds', foundSubtitle: 'Devices sellers confirmed are available', foundEmpty: 'Geeko has not found any devices yet. Once a seller confirms a device is available it shows up here.', foundForRequest: 'For: {model}', allRequests: 'All my requests',
      statusSearching: 'Searching', statusDone: 'Done', statusExpired: 'Expired', statusCancelled: 'Cancelled', statusFound: 'Found one',
      // Match facts grid
      factAvailable: 'Available · confirmed {ago}', factArea: 'Check-up in {area}', factWarranty: 'Warranty: {note}',
      scratchesNone: 'Flawless', scratchesMinor: 'Minor scratch', scratchesRepaired: 'Repaired',
      extraBox: 'Box', extraInvoice: 'Invoice', extraWarranty: 'Warranty',
      sellerQuote: 'Seller says: “{note}”',
      agoNow: 'just now', agoMinutes: '{n} min ago', agoHours: '{n} h ago', agoDays: '{n} d ago',
      // Seller side (chat + /bro/i/[id])
      sellerDisclosure: '🤖 This is the automated Vatix assistant. A real buyer in {area} is interested in your ad. Your number is only shared if the buyer contacts you themselves.',
      sellerAsk: 'Hi 👋 a buyer is looking for exactly this device. Is it still available?',
      qrAvailable: '✅ Available', qrSold: '❌ Sold', qrWrongModel: '🔄 Wrong model', qrOwnReply: '💬 I will reply myself',
      formIntro: 'Great 🙏 two quick questions so the buyer can decide:',
      fieldLatestPrice: 'Latest price (EGP)', fieldCheckArea: 'Check-up area', fieldScratches: 'Device condition', fieldExtras: 'Comes with',
      fieldWarrantyNote: 'Warranty details (optional)', fieldNote: 'Note to the buyer (optional)',
      freeTextPlaceholder: 'Type your reply here', sellerSend: 'Send', formComposerHint: 'Fill in the form above to reply 👆',
      sellerThanks: 'Thanks! Your reply was sent to the buyer ✨ If they want to talk to you it will show up here.',
      priceUpdatePrompt: '💡 Update your ad price to {price} EGP?', soldConfirmPrompt: 'Mark it as sold?',
      yes: 'Yes', no: 'No',
      optOutPrompt: 'Do not want messages from Geeko?', optOutAction: 'Stop', optOutDone: 'Done, you will not get Geeko messages anymore.',
      optInAction: 'Turn messages back on', sellerLoginRequired: 'Log in first to reply to the buyer.',
      sellerNotFound: 'This request does not exist or is not yours.',
      sellerLinkNotYours: 'This link is not yours', sellerLoadFailed: 'We could not load the request, try again', retry: 'Try again', loading: 'Loading…',
      sellerPageTitle: 'A buyer is interested in your ad', sellerBuyerArea: 'The buyer is in {area}',
      sellerStatusAvailable: '✅ You replied it is available', sellerStatusSold: '❌ You replied it is sold',
      sellerStatusClosed: 'This request is closed and needs no reply', sellerYourReply: 'Your reply: “{text}”',
      sellerOpenChat: '💬 Open the chat',
      // Notifications
      notifStarted: 'I started searching ✅ I will message you as soon as someone confirms.',
      notifFound: 'I found {n} {model} available in {area} 🎉 The cheapest is EGP {price}…',
      notifNone: 'Nothing available this time 😕 Want me to search again or widen the area?',
      // Backend error messages (shown verbatim when the API returns them)
      errRateLimit: 'You have reached the Bro request limit for now, try again in a bit',
      errSearchDown: 'Search is unavailable right now, try again shortly', errDisabled: 'Geeko is not available right now',
      errNotFound: 'Request not found', errFinished: 'This request is already finished', errStillRunning: 'You cannot re-run a request that is still running',
      errNotConfirmed: 'The seller has not confirmed the ad is available yet', errNoLongerAvailable: 'This ad is no longer available',
      errGeneric: 'Something went wrong, try again',
      errPrice: 'Enter a valid price (up to 2 decimals)',
      // Feature-off page (/bro/new when Bro is disabled)
      unavailableTitle: 'Geeko is not available right now', unavailableBody: 'The service is temporarily off, please try again in a bit.', unavailableHome: 'Back to home',
      // Requests board + seller offers
      browseProducts: 'Browse products',
      foundNavLink: 'Geeko finds',
      requestsNav: 'Buy requests',
      fabChooserTitle: 'What would you like to do?',
      fabPostProduct: 'Post a product',
      fabPostProductSub: 'List a device you want to sell',
      fabPostRequest: 'Request a device',
      fabPostRequestSub: 'Tell Geeko what you need and sellers send you offers',
      makeOffer: 'Make an offer',
      makeOfferAgain: 'Send a new offer',
      offerSent: 'Your offer was sent ✓',
      badgeSearching: 'Geeko is searching',
      badgeOpen: 'Open',
      badgeNew: 'New',
      tabFromProducts: 'From my products',
      tabScratch: 'New offer',
      tabSaved: 'My saved offers',
      saveOffer: 'Save this offer',
      offersSection: '🙋 Offers from sellers ({n})',
      tagOffer: 'Offer',
      tagBro: 'Geeko',
      tagOfferBro: 'Offer · Geeko',
      cheapest: 'Cheapest',
      unavailable: 'Unavailable',
      broFoundSection: '🔎 Found by Geeko',
      stripDone: 'Geeko finished searching · your request stays on the requests page until {date}',
      markFound: 'Mark as found',
      searchAgain: 'Search again',
      stateActive: 'Active',
      stateClosed: 'Closed',
      stateUnavailable: 'Unavailable',
      stateWithdrawn: 'Withdrawn',
      myOffersTitle: 'My offers',
      withdraw: 'Withdraw offer',
      boardTitle: 'Buy requests',
      boardAskGeeko: 'Request a device by Geeko',
      boardSubtitle: 'Buyers are looking for devices right now. Make your offer and chat with them.',
      boardAllCategories: 'All categories',
      boardAllAreas: 'All areas',
      boardFilterAreaPlaceholder: 'Area',
      boardFilterCategoryPlaceholder: 'Category',
      boardAllBrands: 'All brands',
      boardFilterBrandPlaceholder: 'Brand',
      boardCountOne: '1 request',
      boardCountTwo: '2 requests',
      boardCountFew: '{n} requests',
      boardCountMany: '{n} requests',
      boardClearFilters: 'Clear filters',
      boardEmpty: 'There are no open requests right now. Check back soon.',
      boardLoadFailed: 'We couldn\'t load the requests, please try again',
      boardLoadMore: 'Load more',
      boardLoadingMore: 'Loading…',
      budgetRange: 'Budget: {min} – {max} EGP',
      budgetUpTo: 'Budget: up to {max} EGP',
      budgetFrom: 'Budget: from {min} EGP',
      offersCount: '{n} offers',
      offersCountOne: '1 offer',
      offersCountNone: 'No offers yet',
      cardInArea: 'in {area}',
      budgetLabel: 'Budget',
      budgetAmtRange: '{min} – {max}',
      budgetAmtUpTo: 'up to {max}',
      budgetAmtFrom: 'from {min}',
      budgetCurrency: 'EGP',
      budgetOpen: 'Open — name your price',
      anyCondition: 'Any condition works',
      firstOfferHint: '🔥 Be the first to make an offer',
      storageUnit: 'GB',
      sortNewest: 'Newest',
      sortBudget: 'Highest budget',
      allCategories: 'All',
      sheetTitle: 'Make your offer',
      sheetFor: 'For request: {model}',
      sheetClose: 'Close',
      tabNoOffers: '⚡ Be first',
      tabMatch: '🎯 For you',
      tabAll: 'All requests',
      tabAllShort: 'All',
      interestsLabel: 'Your interests:',
      interestsEdit: '⚙️ Edit interests',
      interestsInferred: 'We picked these from your activity. Look right?',
      interestsFromActivity: 'from your activity',
      interestsAllBrands: 'All brands',
      interestsSetupTitle: 'Tell us what you sell',
      interestsSetupBody: 'Pick the categories and brands you sell, and we will gather the requests that fit you here.',
      interestsSetupCta: 'Pick your interests',
      prefsTitle: 'Your interests',
      prefsCategories: 'Categories',
      prefsBrands: 'Brands',
      prefsBrandsHint: 'Leave brands empty if you sell every brand in these categories.',
      prefsMax: 'up to {n}',
      prefsSave: 'Save',
      prefsSaving: 'Saving…',
      prefsReset: 'Reset from my activity',
      prefsSaveFailed: "We couldn't save your interests, please try again",
      prefsNeedCategory: 'Pick at least one category or brand.',
      prefsCancel: 'Cancel',
      matchEmpty: 'No requests match your interests right now. Widen your interests or browse all requests.',
      noOffersEmpty: 'Every open request already has offers.',
      chipHaveProduct: 'You have this product',
      chipHaveSaved: 'You have a ready offer',
      chipCategory: 'In your category',
      chipBrand: 'Your brand',
      deskTitleA: 'People want to buy ',
      deskTitleHi: 'right now',
      deskTitleB: '. Make your offer and sell.',
      deskSub: 'Real requests from buyers with a set budget. Pick one and send your offer in under a minute.',
      mbarLabel: '🎯 Showing requests for:',
      interestsHintBold: 'We picked these from your activity.',
      interestsHintAsk: 'Look right?',
      interestsConfirmYes: 'Yes, save them',
      interestsConfirmEdit: 'Edit',
      setupTitle: 'What do you sell? We will bring you the buyers who want it',
      setupBody: 'Pick at least one category. Brands are optional; leave them empty and we will show every brand.',
      setupOpenCount: 'open requests right now',
      setupSkip: 'Not now, show me all',
      ribbonFirst: 'Be the first offer',
      customOffer: 'Custom offer',
      noMatchProduct: 'No matching product',
      matchFromProducts: 'From your listings · picked for you in the offer',
      matchFromSaved: 'Your ready offer · picked for you in the offer',
      emptyMatchTitle: 'No requests in your interests right now',
      emptyMatchBody: 'Your picks are a bit narrow. Add more categories or brands, or browse all requests.',
      emptyNoOffersTitle: 'Every request has offers',
      emptyNoOffersBody: 'All open requests already have offers. You can still compete on them.',
      emptyAllTitle: 'No open requests right now',
      emptyWiden: 'Widen your interests',
      sheetSmall: 'Your offer on',
      srcProducts: '📦 Products',
      srcSaved: '📄 Saved',
      srcScratch: '✍️ New',
      srcMatched: '{n} match',
      bestForThis: 'Best fit for this request',
      bestTag: 'Best',
      otherOptions: 'Other options',
      priceYourOffer: 'Your offer price',
      inBudgetTag: '✓ Within budget',
      overBudgetTag: 'Over budget',
      afterSend: 'After you send',
      saveAsProductTitle: 'List it on Vatix',
      saveAsProductSub: 'Other buyers will see it too.',
      saveOfferTitle: 'Save as a ready offer',
      saveOfferSub: 'We will suggest it for similar requests.',
      scratchPrefillNote: '✨ We filled in the model from the request. Check it and add the price and photos.',
      linkedPriceNote: 'ℹ️ Changing the price here only changes the offer; your listing keeps its price.',
      sendIt: 'Send it',
      bestPick: '⭐ Best match',
      reasonModel: 'Same model',
      reasonBrand: 'Same brand',
      reasonCategory: 'Same category',
      fitIn: "Within the buyer's budget",
      fitNear: 'Close to the budget',
      fitOver: 'Above the budget',
      budgetBarBuyer: "Buyer's budget",
      budgetBarYou: 'Your price',
      overBudgetWarn: "Your price is above the buyer's budget ({max} EGP). That lowers your chances.",
      sheetLoadFailed: 'We couldn\'t load the data, please try again',
      sheetNotFound: 'This request is no longer open for offers',
      offerOpenFailed: 'We couldn\'t open this request. Please try again',
      pickProduct: 'Pick one of your listings',
      noProducts: 'You have no available listings. Create a new offer from the other tab.',
      noSavedOffers: 'No saved offers yet. Save one from the "New offer" tab.',
      useThis: 'Use this',
      savedUnavailableHint: 'The listing linked to this offer is no longer available',
      linkedSold: 'The linked listing was sold',
      backToList: 'Back to list',
      viewOffers: 'Offers ({n})',
      seeAll: 'See all',
      noOffersYet: 'No offers on this request yet',
      backToRequest: 'Back to request',
      offersPageTitle: 'Request offers',
      offerTitleLabel: 'Offer title',
      offerTitlePlaceholder: 'e.g. iPhone 15 Pro 256 like new',
      offerPriceLabel: 'Price (EGP)',
      offerAreaLabel: 'Meeting area',
      offerAreaPlaceholder: 'Choose an area (optional)',
      areasLoadFailed: 'We couldn\'t load the areas',
      offerPhotosLabel: 'Device photos',
      offerPhotosHint: 'Up to {max} photos',
      addPhotos: 'Add photos',
      uploadingPhotos: 'Uploading photos…',
      removePhoto: 'Remove photo',
      photosUploadFailed: 'We couldn\'t upload the photos, please try again',
      offerSubmit: 'Send offer',
      offerSubmitting: 'Sending…',
      errOfferTitle: 'Enter a title for the offer',
      errOfferPrice: 'Enter a price above zero (up to two decimals)',
      meterLabel: 'Your free offers this month',
      capBlockTitle: 'You\'ve reached the limit',
      capUpgradeCta: 'Upgrade to a store account',
      meterLeftRest: 'of {cap} left · Bought: {purchased}',
      capBannerTitle: 'Free offers used up ({used}/{cap})',
      capBannerResets: 'Back on {date}',
      capBannerStore: 'Switch to a store — unlimited',
      capFreeGoneTitle: 'You\'ve used your free offers for this month',
      capFreeGoneBody: 'Buy extra offers that never expire, or upgrade to a store for unlimited offers',
      packCardLabel: '{n} offers — {price} EGP',
      buyOffersCta: 'Buy extra offers',
      buyOffersTitle: 'Buy Offers',
      buyOffersIntro: 'Bought offers never expire and are used after your monthly free offers.',
      buyOffersOwned: 'Offers bought',
      buyOffersFreeLeft: 'Free left this month',
      buyOffersPerOffer: '{n} EGP / offer',
      buyOffersNever: 'Never expire',
      buyOffersClientsOnly: 'Offer packs are for regular client accounts only',
      buyOffersNone: 'No packs available right now.',
      buyOffersLoadFailed: 'We couldn\'t load the packs, please try again',
      buyOffersPendingBody: 'The Vatix team will review the transfer and add the offers to your balance within 24 hours.',
      buyOffersWalletBody: 'The amount was deducted from your wallet and the offers were added to your balance instantly.',
      buyOffersAppleBody: 'Payment confirmed via App Store and the offers were added to your balance.',
      buyOffersBackToBro: 'Back to Bro →',
      offerSentToast: 'Your offer was sent to the buyer ✓',
      saveAsProduct: 'Save as a product',
      offerSentProductCreated: 'Your offer was sent ✓ and saved as a product in your ads',
      offerSentProductFailed: 'Your offer was sent ✓ but we couldn\'t save it as a product. Try adding it from “Post ad”',
      productCapSkipped: 'The product wasn\'t saved because you reached the limit ({cap} products).',
      productCapSkippedUpgrade: 'The product wasn\'t saved because you reached the limit ({cap} products). Convert to a store to add unlimited products.',
      upgradeToStore: 'Convert to store',
      done: 'OK',
      loginToOffer: 'Log in first to make an offer.',
      savedTab: 'Saved',
      myOffersEmpty: 'You have not made any offers yet. Browse buy requests and make your first one.',
      myOffersLoadFailed: 'We could not load your offers, try again',
      savedLoadFailed: 'We could not load your saved offers, try again',
      offerNoArea: 'No area',
      withdrawConfirm: 'Withdraw this offer? The buyer will no longer see it.',
      withdrawing: 'Withdrawing…',
      withdrawFailed: 'We could not withdraw the offer, try again',
      editSaved: 'Edit',
      editSavedTitle: 'Edit saved offer',
      saveEditBtn: 'Save changes',
      savingEdit: 'Saving…',
      savedEditNote: 'Editing here does not change offers you already sent.',
      saveEditFailed: 'We could not save your changes, try again',
      deleteSaved: 'Delete',
      deleteSavedConfirm: 'Delete this saved offer?',
      deleteSavedFailed: 'We could not delete the offer, try again',
      browseRequests: 'Browse buy requests',
    },
    urgent: {
      pill: 'Urgent ⚡',
      filterChip: '⚡ Urgent',
      hasMyModel: '📦 You have a listing for this model',
      ribbon: 'Urgent request',
      ribbonSub: 'Buyer is waiting',
      footer: 'Reply fast — buyer is ready to buy',
      upsellTitle: 'Make your request urgent ⚡',
      upsellSub: 'Your request is live. Want it to reach sellers faster?',
      upsellB1: 'Pinned at the top of the sellers board',
      upsellB2: 'We alert sellers interested in this model',
      upsellB3: 'An "Urgent ⚡" badge for {days} days',
      price: '{price} EGP',
      perDays: 'for {days} days',
      upsellCta: 'Make it urgent',
      upsellSkip: 'No thanks, continue',
      previewLabel: 'How your request will look',
      stripTitle: 'Your request is urgent ⚡',
      stripLeft: '{time} left',
      stripOffers: '{n} offers so far',
      ctaSmall: '⚡ Make it urgent · {price} EGP',
      extend: 'Extend',
      nudgeTitle: 'Want more offers?',
      nudgeBody: 'Make your request urgent to pin it at the top of the sellers board.',
      nudgeCta: 'Make it urgent ⚡',
      dismiss: 'Dismiss',
      checkoutTitle: 'Urgent request ⚡',
      checkoutFor: 'Your request: {model}',
      stackNote: 'Paying now adds the days on top of the time left.',
      chooseMethod: 'Choose payment method:',
      walletTab: 'Wallet',
      mobileWalletTab: 'Mobile wallet',
      walletBalance: 'Wallet balance',
      walletDeduct: '{price} EGP will be deducted from your wallet.',
      insufficient: 'Insufficient wallet balance. Top up or choose another method.',
      topUp: 'Top up',
      payWallet: '⚡ Pay {price} EGP from wallet',
      phoneLabel: 'Your phone *',
      receiptLabel: 'Transfer receipt photo *',
      receiptHint: 'JPG · PNG · clear image',
      sendReceipt: '📤 Send receipt',
      errReceipt: 'Upload the transfer screenshot',
      errPhone: 'Enter your phone number',
      errGeneric: 'Something went wrong, try again',
      successTitle: 'Your request is urgent ⚡',
      successBody: '{time} left',
      pendingTitle: 'Transfer received',
      pendingBody: "We'll review the transfer and activate it within 24 hours.",
      backToRequest: 'Back to your request →',
      notEligible: "This request can't be made urgent right now.",
      emptyTitle: 'No urgent requests right now',
      emptyBody: 'When a buyer makes their request urgent it shows up here first.',
      days: '{n}d',
      hours: '{n}h',
      minutes: '{n}m',
      iapTab: 'Apple Pay',
      payIap: '⚡ Pay {price} EGP',
    },
    verified: {
      badge: 'Verified',
      badgeFull: 'Verified store',
      labels: {
        phone: 'Phone',
        storefront: 'Shop',
        commercial_register: 'Commercial register',
        facebook: 'Facebook',
      },
      tooltipTitle: 'Store verified by Vatix',
      tips: {
        phone: 'Phone: the store phone number was confirmed',
        storefront: 'Shop: the physical shop was confirmed (sign photo)',
        commercial_register: 'Commercial register: the commercial register was confirmed',
        facebook: 'Facebook: the store Facebook page was confirmed',
      },
      renameWarning: 'Changing your name removes your verified badge',
      renameWarningOpenRequest: 'Renaming the store will drop the documents in your current verification request (CR, sign and Facebook).',
      page: {
        title: 'Verify my store',
        rule: 'Phone + any two of the three',
        intro: 'Verified stores show a badge next to their name. Complete the phone check and any two of the three below.',
        loadError: 'Could not load your verification status. Please try again.',
        retry: 'Retry',
        loading: 'Loading...',
        accepted: 'Accepted',
        reasonLabel: 'Reason',
        pendingTitle: 'Under review',
        pendingBody: 'We received your request and will review it soon. You cannot edit it while it is under review.',
        rejectedTitle: 'Verification not completed',
        rejectedBody: 'Fix the rejected checks and submit again. Accepted checks are kept.',
        verifiedTitle: 'Your store is verified',
        addCheck: 'Add a check',
        notSubmittedYet: 'Not submitted yet',
        phoneDone: 'Phone verified',
        phoneNeeded: 'Verify your store phone number',
        sendCode: 'Send code',
        resendCode: 'Resend code',
        codePlaceholder: 'Enter 6-digit code',
        smsHint: 'The code will arrive as a text message',
        whatsappHint: 'The code will arrive as a WhatsApp message',
        crNumberChanged: 'You changed the number. Re-upload the photo to save it.',
        confirmCode: 'Confirm',
        crNumber: 'Commercial register number',
        crNumberHint: 'Digits only, up to 20',
        crPhoto: 'Commercial register photo',
        crNeedNumber: 'Enter the commercial register number (digits only) before uploading the photo',
        signLine: 'Take a photo of your shop sign now',
        signPhoto: 'Shop sign photo',
        photoHint: 'JPG · PNG · WebP · Max 15 MB',
        fbPageUrl: 'Your store Facebook page link',
        fbFallback:
          "After you submit, we'll send a code to your page's Messenger inbox within 24 hours. Enter it here when it arrives. Our team also compares the two numbers.",
        saveLink: 'Save link',
        linkSaved: 'Link saved',
        fbCodeSent: "We'll send a code to your page's Messenger inbox within 24 hours. Enter it here when it arrives.",
        fbCodeConfirmed: 'Code confirmed',
        fbCodeExpired: 'The code expired. Our team will send you a new one.',
        expiresOn: 'Expires',
        submit: 'Submit for review',
        submitting: 'Submitting...',
        submitted: 'Request submitted',
        needPhone: 'Verify your phone first',
        needTwo: 'Add at least two checks besides the phone',
        needNew: 'Add at least one new check',
        error: 'Something went wrong, please try again',
        errWrongFbCode: 'Wrong code',
        errNoFbCode: 'No Facebook code has been sent yet',
        errFbUrl: 'The Facebook page link is not valid. Check it and try again',
        choosePhoto: 'Choose a photo',
        replacePhoto: 'Replace photo',
        photoUploaded: 'Photo uploaded',
      },
    },
    salesRecord: {
      pill: '🛒 Sold {n} {products} on Vatix',
      cardSold: '🛒 Sold {n} {products} on Vatix',
      sellerCard: 'Sold {n} {products} on Vatix',
      productOne: 'product',
      productFew: 'products',
      productMany: 'products',
      sheetTitle: 'Store sales on Vatix',
      soldLabel: 'sales on Vatix',
      verifiedLabel: 'confirmed by buyer',
      howTitle: 'What do these numbers mean?',
      howRegistered: 'Registered: the store marked the item as sold through Vatix.',
      howConfirmed: 'Confirmed: the buyer confirmed the purchase themselves on WhatsApp.',
      recentTitle: 'Recent sales',
      tagConfirmed: 'Confirmed',
      tagRegistered: 'Registered',
      noCommission: 'Vatix takes no commission — these numbers only exist to build buyer trust.',
      dashNoCommission: "Vatix takes no commission — these numbers are only there to build buyers' trust in you.",
      empty: 'No sales to show right now.',
      loadFailed: 'We could not load the sales, try again.',
      close: 'Close',
      tierActive: 'Active seller',
      tierTrusted: 'Trusted seller',
      tierTop: 'Top seller',
      dashTitle: 'Your sales on Vatix',
      dashSold: 'sold',
      dashVerified: 'confirmed',
      dashNextTier: '{remaining} more sales to become {tier}',
      dashPending: 'You have {count} sales waiting for confirmation — confirm them',
      dashCta: 'List a new product',
      soldRecorded: 'A Vatix sale was recorded — your total: {n} sales',
      step2Title: 'Confirm the sale with the buyer',
      step2Phone: 'Buyer phone',
      step2PhoneHint: '01xxxxxxxxx',
      step2PhoneInvalid: 'Enter a valid Egyptian mobile number (01xxxxxxxxx)',
      step2Explainer: 'We will send the buyer a WhatsApp message to confirm the purchase — no commission at all. Confirmed sales build buyer trust in your store.',
      step2Preview: 'Message preview',
      step2Send: 'Send to buyer',
      step2Later: 'Later',
      step2OwnNumber: "That's your store's number — enter the buyer's number",
      toastSent: "Sent to the buyer ✅ You'll be notified when they confirm",
      toastNudge: 'List a new product',
      stateConfirmed: 'Confirmed ✅',
      statePending: 'Waiting for buyer',
      stateDenied: 'Buyer declined',
      stateConfirmAction: 'Confirm sale',
      downgradeLine: 'Your sales record ({n} sales) will disappear if you switch to a client account',
      downgradeCta: 'Renew and keep your record',
      tabActive: 'Active listings',
      tabSold: 'Sold',
      soldTabEmpty: 'No sold items yet.',
      stateConfirmWithBuyer: 'Confirm the sale with the buyer',
      step2Failed: "We couldn't send the message. Try again.",
      step2Sending: 'Sending...',
      previewIntro: 'Hi there 👋',
      previewBody: 'The store *{store}* recorded that you bought from them:',
      previewProduct: '📱 *{title}*',
      previewAsk: 'Can you confirm with one tap? Your reply helps thousands of buyers find stores they can trust on Vatix 💛',
      previewFooter: 'Vatix · Egypt’s electronics marketplace',
      previewYes: 'Yes, I bought it',
      previewNo: "No, that's not me",
    },
    promotedAnalytics: {
      title: "Showing your promoted ads only",
      body: "Promote any ad to track its reach, interactions and buyer contacts.",
      cta: "Promote an ad →",
      empty: "No promoted ads yet. Promote an ad to see its stats.",
      tileLabel: "Promoted ads",
      pill: "Promoted",
    },
    storeValue: {
      ribbon: "Store plan",
      fullTitle: "All of this in one subscription",
      perMonth: "EGP / month",
      perMonthShort: "EGP/mo",
      currency: "EGP",
      savePct: "Save {pct}%",
      iosOneSub: "One store subscription",
      iosStoreSub: "Store subscription",
      trialFirst: "First {trialDays} days free",
      trialNoPay: "Nothing to pay right now",
      trialPill: "{trialDays} days free",
      productsTitle: "Unlimited products",
      productsSub: "Instead of just {cap} listings",
      offersTitle: "Unlimited offers",
      offersSub: "Reply to every buyer request",
      offersSubShort: "Instead of {offers} a month",
      messagesTitle: "Unlimited messages",
      messagesSub: "Read and answer every buyer message",
      messagesSubShort: "Instead of {leads} a month",
      giftTitle: "Free product promotion",
      giftSub: "{giftDays} with every payment · worth {giftValue} EGP",
      giftSubShort: "{giftDays} with every payment · {giftValue} EGP",
      pageTitle: "Your store page",
      verifiedTitle: "Verified badge",
      verifiedSub: "Free — more trust from buyers",
      verifiedSubShort: "Free",
      analyticsTitle: "Store analytics",
      analyticsSub: "Who reached you from your store page + every product's performance",
      analyticsSubShort: "Store-page contacts + every product's performance",
      chipProducts: "Products ∞",
      chipOffers: "Offers ∞",
      chipMessages: "Messages ∞",
      chipGift: "Free promotion",
      chipGiftShort: "Free promo",
      chipPage: "Store page",
      chipVerified: "Verified badge",
      chipVerifiedShort: "Verified",
      chipAnalytics: "Store analytics",
      chipAnalyticsShort: "Analytics",
      receiptTitle: "Your subscription includes",
      rcProductsVal: "Instead of {cap}",
      rcOffersVal: "Instead of {offers} / month",
      rcMessagesVal: "Instead of {leads} / month",
      rcGift: "{giftDays} product promotion",
      rcGiftVal: "Gift · {giftValue} EGP",
      rcPage: "Page {url}",
      rcIncluded: "Included",
      rcFree: "Free",
      total: "Total",
      totalNoteMonth: "One month · no auto-charge",
      totalNoteDays: "{days} days · no auto-charge",
      receiptNow: "🎁 After paying, you pick the product to promote for {giftDays}",
      lossTitle: "If your subscription stops, you lose:",
      lossProducts: "Your listings above {cap} get deactivated",
      lossOffers: "Offers drop back to {offers} a month",
      lossMessages: "New buyer messages drop back to {leads} a month",
      lossPage: "The {url} page disappears",
      lossVerified: "The verified badge is removed",
      lossAnalytics: "Your store-page analytics disappear",
      lossGift: "And you won't get the free product promotion",
      signupTrial: "🎉 First {trialDays} days free",
      signupThen: " — then {price} EGP/mo",
      modalTitle: "Turn your account into a store",
      modalUsed: "You've used {used} of {cap} listings",
      modalCta: "Start {trialDays} days free →",
      modalMicro: "Your current listings move with you",
      capTitle: "You hit the limit — {used} of {cap}",
      capSaved: "Your listing is saved. Choose how to continue:",
      capRibbon: "Best value if you sell a lot",
      capConvertTitle: "Switch to a store",
      capConvertCta: "Switch to a store and publish →",
      capConvertCtaPlain: "Switch to a store →",
      capSlotsTitle: "Extra listings",
      capSlotsMeta: "{count} for {price} EGP · one time",
      capSlotsBuy: "Buy",
      capCompare: "💡 {count} more listings = {total} EGP. A store is unlimited for {price}.",
      offerCapTitle: "Free offers used up — {cap} of {cap} this month",
      offerCapSub: "Your free offers come back on {date}. Want to send now? Pick one:",
      offerCapSubNoDate: "Want to send offers now? Pick one:",
      offerCapPacksTitle: "Extra offers",
      offerCapPackLine: "{count} offers for {packPrice} EGP",
      offerCapPackLineIos: "{count} offers",
      offerCapPacksNote: "They never expire — they're yours until you use them.",
      offerCapPacksBuy: "Buy offers",
      offerCapConvertCta: "Switch to a store — unlimited offers →",
      offerCapCompare: "💡 Sending more than {offers} offers a month? A store = unlimited offers and products for {price} EGP.",
      offerCapCompareTrial: "💡 Sending more than {offers} offers a month? A store = unlimited offers and products for {price} EGP, first {trialDays} days free.",
      bannerTitle: "You're selling a lot now 💪",
      bannerBody: "Switch to a store and keep going with no limit.",
      bannerOpenTitle: "Open your store",
      bannerOpenBody: "A page with your name, unlimited products and a free verified badge.",
      bannerCapTitle: "You hit the limit — {used} of {cap}",
      bannerCapBody: "Switch to a store and publish with no limit.",
      bannerMeter: "Your listings",
      usedOf: "{used} of {cap}",
      bannerCta: "Switch to a store — {trialDays} days free",
      bannerThen: "then",
      dismiss: "Dismiss",
      expTitle: "Your store is paused",
      expSub: "Renew and get everything back:",
      expListings: "{count} listings show again",
      expGift: "+ {giftDays} product promotion, free",
      expRenew: "Renew for {price} EGP →",
      expRenewIos: "Renew subscription →",
      expToClient: "Switch to a regular account",
      convTitle: "Sure you want to switch to a regular account?",
      convLose: "You'll lose:",
      convListings: "{count} of your listings get deactivated (limit {cap})",
      convOffers: "Offers drop to {offers} a month",
      convMessages: "New buyer messages drop to {leads} a month",
      convPage: "The {url} page",
      convVerified: "Verified badge — you'll need to verify again",
      convAnalytics: "Your store-page analytics",
      convKeep: "No, keep me a store →",
      convConfirm: "Yes, switch me to a regular account",
      analyticsLockTitle: "Your store-page analytics",
      analyticsLockBody: "Who reached out and messaged you from your store page — stores only.",
      analyticsLockCta: "Switch to a store →",
      buySlotsStoreHint: "Or switch to a store: unlimited products for {price} EGP/mo.",
      buySlotsStoreHintIos: "Or switch to a store: unlimited products.",
    },
  },
}
