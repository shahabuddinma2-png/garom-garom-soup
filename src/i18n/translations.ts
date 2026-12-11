import { Lang, OrderStatusValue, SpiceLevel } from '../types';

export interface TranslationSet {
  brandName: string;
  navMenu: string;
  navLiveBoard: string;
  navMap: string;
  navPayment: string;
  navTrack: string;
  bagButton: string;
  heroTitle: string;
  heroSubtitle: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  heroLiveReadyCta: string;
  downloadAppBtn: string;
  downloadAppSub: string;
  liveBoardTitle: string;
  liveBoardSubtitle: string;
  pendingCountLabel: string;
  preparingCountLabel: string;
  readyCountLabel: string;
  totalActiveOrdersLabel: string;
  readyOrdersTitle: string;
  inQueueOrdersTitle: string;
  noReadyOrders: string;
  noQueueOrders: string;
  yourOrderTag: string;
  pickUpReadyNote: string;
  stallOpen: string;
  stallClosed: string;
  noLoginNote: string;
  cheapestFirstNote: string;
  menuTitle: string;
  menuSubtitle: string;
  startingAt: string;
  customizeAdd: string;
  soldOut: string;
  spiceTitle: string;
  toppingsTitle: string;
  quantityLabel: string;
  addToBag: string;
  mapSectionTitle: string;
  mapSectionSubtitle: string;
  currentSpotLabel: string;
  coordinatesLabel: string;
  openInGoogleMaps: string;
  checkMyDistance: string;
  checkingLocation: string;
  awayFromYou: string;
  walkEstimate: string;
  locationDenied: string;
  paymentSectionTitle: string;
  paymentSectionSubtitle: string;
  manualPaymentNotice: string;
  copyNumber: string;
  copied: string;
  accountTitleLabel: string;
  easypaisaLabel: string;
  jazzcashLabel: string;
  cashAtCartLabel: string;
  bagTitle: string;
  bagEmpty: string;
  browseSoups: string;
  customerNameLabel: string;
  customerNamePlaceholder: string;
  customerPhoneLabel: string;
  customerPhonePlaceholder: string;
  deliveryNoteLabel: string;
  deliveryNotePlaceholder: string;
  paymentMethodLabel: string;
  trxIdLabel: string;
  trxIdPlaceholder: string;
  totalLabel: string;
  placeOrder: string;
  placingOrder: string;
  orderSuccessTitle: string;
  orderCodeLabel: string;
  trackStatusTitle: string;
  clearActiveOrder: string;
  receiptHeader: string;
  receiptPinLabel: string;
  receiptPinNote: string;
  receiptTimeLabel: string;
  receiptItemsLabel: string;
  downloadReceiptBtn: string;
  printReceiptBtn: string;
  shareReceiptBtn: string;
  printPreviewTitle: string;
  printIframeHint: string;
  closeModalBtn: string;
  copyReceiptBtn: string;
  receiptCopied: string;
  viewReceiptBtn: string;
  footerRights: string;
  adminLoginTitle: string;
  adminLoginSubtitle: string;
  adminEmailLabel: string;
  adminPasswordLabel: string;
  adminSignInBtn: string;
  adminGoogleBtn: string;
  adminNoRegistrationNote: string;
  adminConsoleTitle: string;
  adminLiveScreenLabel: string;
  adminLiveScreenOn: string;
  adminLiveScreenOff: string;
  adminLiveScreenDesc: string;
  backToStorefront: string;
  signOut: string;
  freeLabel: string;
  currency: string;
  spiceLevels: Record<SpiceLevel, string>;
  orderStatuses: Record<OrderStatusValue, string>;
}

export const TRANSLATIONS: Record<Lang, TranslationSet> = {
  bn: {
    brandName: 'গরম গরম চিকেন সুপ',
    navMenu: 'মেনু',
    navLiveBoard: 'লাইভ অর্ডার',
    navMap: 'লাইভ ম্যাপ',
    navPayment: 'পেমেন্ট',
    navTrack: 'অর্ডার ট্র্যাক',
    bagButton: 'অর্ডার ব্যাগ',
    heroTitle: 'গরম গরম চিকেন সুপ',
    heroSubtitle:
      'কোনো লগইন বা রেজিস্ট্রেশন ছাড়াই পছন্দের ঝাল ও টপিং বেছে নিন, ম্যাপে আমাদের কার্টের লাইভ অবস্থান দেখুন এবং ইজিপ্যাসা বা জ্যাজক্যাশে সরাসরি পেমেন্ট করুন।',
    heroPrimaryCta: 'সুপের মেনু দেখুন',
    heroSecondaryCta: 'লাইভ লোকেশন দেখুন',
    heroLiveReadyCta: 'লাইভ অর্ডার ও রেডি বোর্ড',
    downloadAppBtn: 'অ্যান্ড্রয়েড অ্যাপ (APK) ডাউনলোড',
    downloadAppSub: 'ফোনে অ্যাপ ইনস্টল করুন অথবা সরাসরি ওয়েবসাইট থেকেই অর্ডার দিন',
    liveBoardTitle: 'লাইভ অর্ডার রেডি ও কিউ বোর্ড',
    liveBoardSubtitle:
      'এখান থেকেই সরাসরি দেখুন এখন কয়টি অর্ডার পেন্ডিং, তৈরি হচ্ছে এবং কোন অর্ডারগুলো নেওয়ার জন্য প্রস্তুত। গ্রাহকের কোনো ব্যক্তিগত তথ্য প্রকাশ করা হয় না।',
    pendingCountLabel: 'পেন্ডিং অর্ডার',
    preparingCountLabel: 'তৈরি হচ্ছে',
    readyCountLabel: 'অর্ডার রেডি',
    totalActiveOrdersLabel: 'মোট চলমান অর্ডার',
    readyOrdersTitle: 'নেওয়ার জন্য প্রস্তুত অর্ডার',
    inQueueOrdersTitle: 'লাইভ অর্ডার কিউ (পেন্ডিং ও তৈরি হচ্ছে)',
    noReadyOrders: 'এই মুহূর্তে কোনো অর্ডার রেডি নেই',
    noQueueOrders: 'এই মুহূর্তে কিউতে কোনো অর্ডার নেই',
    yourOrderTag: 'আপনার অর্ডার',
    pickUpReadyNote: 'আপনার অর্ডার কোড প্রস্তুত তালিকায় এলে কার্ট থেকে গরম সুপ বুঝে নিন।',
    stallOpen: 'কার্ট এখন খোলা',
    stallClosed: 'কার্ট এখন বন্ধ',
    noLoginNote: 'কোনো অ্যাকাউন্ট লাগবে না · সরাসরি অর্ডার',
    cheapestFirstNote: 'সবচেয়ে কম দামের সুপ সবার উপরে',
    menuTitle: 'গরম সুপের মেনু',
    menuSubtitle: 'দাম অনুযায়ী সাজানো — সবচেয়ে সস্তা থেকে স্পেশাল বাটি পর্যন্ত',
    startingAt: 'শুরু',
    customizeAdd: 'ঝাল ও টপিং বাছুন',
    soldOut: 'স্টক শেষ',
    spiceTitle: 'ঝালের পরিমাণ',
    toppingsTitle: 'অতিরিক্ত টপিং',
    quantityLabel: 'পরিমাণ',
    addToBag: 'ব্যাগে যোগ করুন',
    mapSectionTitle: 'বিক্রেতার লাইভ অবস্থান',
    mapSectionSubtitle: 'আমাদের সুপ কার্টটি এখন কোথায় আছে রিয়েল-টাইমে দেখুন',
    currentSpotLabel: 'বর্তমান স্পট',
    coordinatesLabel: 'জিপিএস স্থানাঙ্ক',
    openInGoogleMaps: 'গুগল ম্যাপে খুলুন',
    checkMyDistance: 'আমার দূরত্ব মাপুন',
    checkingLocation: 'অবস্থান যাচাই হচ্ছে...',
    awayFromYou: 'আপনার অবস্থান থেকে দূরে',
    walkEstimate: 'পায়ে হেঁটে প্রায়',
    locationDenied: 'লোকেশন অ্যাক্সেস অনুমতি দেওয়া হয়নি',
    paymentSectionTitle: 'ম্যানুয়াল মোবাইল পেমেন্ট',
    paymentSectionSubtitle:
      'কোনো অনলাইন পেমেন্ট গেটওয়ে নেই — নিচের নম্বরে ম্যানুয়ালি টাকা পাঠিয়ে অর্ডার ফর্মে ট্রানজ্যাকশন আইডি লিখুন।',
    manualPaymentNotice: 'টাকা পাঠানোর আগে অ্যাকাউন্টের নাম ও নম্বর মিলিয়ে নিন',
    copyNumber: 'নম্বর কপি করুন',
    copied: 'কপি হয়েছে',
    accountTitleLabel: 'অ্যাকাউন্টের নাম',
    easypaisaLabel: 'ইজিপ্যাসা (Easypaisa)',
    jazzcashLabel: 'জ্যাজক্যাশ (JazzCash)',
    cashAtCartLabel: 'কার্টে এসে নগদ টাকা (Cash)',
    bagTitle: 'আপনার অর্ডার',
    bagEmpty: 'আপনার ব্যাগে এখনো কোনো সুপ নেই। মেনু থেকে গরম সুপ বেছে নিন।',
    browseSoups: 'মেনুতে ফিরে যান',
    customerNameLabel: 'আপনার নাম',
    customerNamePlaceholder: 'যেমন: আরিফ মাহমুদ',
    customerPhoneLabel: 'মোবাইল নম্বর',
    customerPhonePlaceholder: '03XX-XXXXXXX',
    deliveryNoteLabel: 'ল্যান্ডমার্ক বা পিকআপ নোট',
    deliveryNotePlaceholder: 'কার্টের সামনে পিকআপ নাকি পাশের রাস্তায় পৌঁছে দেব?',
    paymentMethodLabel: 'পেমেন্ট মাধ্যম',
    trxIdLabel: 'ট্রানজ্যাকশন আইডি (TID) / প্রেরক নম্বর',
    trxIdPlaceholder: 'যেমন: TID 849201 বা শেষ ৪ সংখ্যা',
    totalLabel: 'সর্বমোট',
    placeOrder: 'অর্ডার কনফার্ম করুন',
    placingOrder: 'অর্ডার পাঠানো হচ্ছে...',
    orderSuccessTitle: 'আপনার অর্ডারটি গৃহীত হয়েছে!',
    orderCodeLabel: 'অর্ডার কোড',
    trackStatusTitle: 'লাইভ অর্ডার স্ট্যাটাস',
    clearActiveOrder: 'নতুন অর্ডার করুন',
    receiptHeader: 'অফিশিয়াল অর্ডার রিসিট',
    receiptPinLabel: 'গোপন পিকআপ পিন',
    receiptPinNote: 'কার্টে সুপ নেওয়ার সময় এই রিসিট ও গোপন পিন দেখান — অন্য কেউ আপনার অর্ডার দাবি করতে পারবে না।',
    receiptTimeLabel: 'অর্ডারের সময়',
    receiptItemsLabel: 'অর্ডারকৃত আইটেম',
    downloadReceiptBtn: 'ডাউনলোড (PNG)',
    printReceiptBtn: 'রিসিট প্রিন্ট করুন',
    shareReceiptBtn: 'শেয়ার করুন',
    printPreviewTitle: 'প্রিন্ট প্রিভিউ ও রিসিট',
    printIframeHint:
      'মোবাইল বা প্রিভিউ ফ্রেম থেকে সরাসরি প্রিন্ট না খুললে উপরের "ডাউনলোড (PNG)" বা "শেয়ার করুন" ব্যবহার করে সহজেই প্রিন্ট দিতে পারবেন।',
    closeModalBtn: 'বন্ধ করুন',
    copyReceiptBtn: 'কপি করুন',
    receiptCopied: 'রিসিট কপি হয়েছে',
    viewReceiptBtn: 'রিসিট দেখুন / ডাউনলোড',
    footerRights: 'গরম গরম চিকেন সুপ · পাকিস্তান স্ট্রিট কার্ট',
    adminLoginTitle: 'অ্যাডমিন প্যানেল লগইন',
    adminLoginSubtitle: 'শুধুমাত্র অনুমোদিত মালিক ও পরিচালকের জন্য। সাধারণ গ্রাহক রেজিস্ট্রেশন বন্ধ।',
    adminEmailLabel: 'প্রি-সেট ইমেইল',
    adminPasswordLabel: 'পাসওয়ার্ড',
    adminSignInBtn: 'প্রবেশ করুন',
    adminGoogleBtn: 'অ্যাডমিন গুগল অ্যাকাউন্ট দিয়ে প্রবেশ',
    adminNoRegistrationNote: 'গ্রাহক রেজিস্ট্রেশন বন্ধ রয়েছে',
    adminConsoleTitle: 'ভেন্ডর অ্যাডমিন কনসোল',
    adminLiveScreenLabel: 'গ্রাহক লাইভ অর্ডার স্ক্রিন',
    adminLiveScreenOn: 'চালু (ON)',
    adminLiveScreenOff: 'বন্ধ (OFF)',
    adminLiveScreenDesc: 'বন্ধ করলে গ্রাহকরা হোম স্ক্রিনে অন্য কোনো অর্ডার বা লাইভ কিউ দেখতে পাবে না।',
    backToStorefront: 'দোকানে ফিরুন',
    signOut: 'লগআউট',
    freeLabel: 'ফ্রি',
    currency: 'PKR',
    spiceLevels: {
      mild: 'হালকা গোলমরিচ',
      medium: 'মাঝারি স্ট্রিট ঝাল',
      hot: 'বেশি ঝাল ও কাঁচামরিচ',
      extra_hot: 'ফায়ারি লাহোরি তড়কা',
    },
    orderStatuses: {
      pending: 'অপেক্ষমাণ (Pending)',
      preparing: 'সুপ তৈরি হচ্ছে',
      ready: 'নেওয়ার জন্য প্রস্তুত',
      completed: 'সম্পন্ন হয়েছে',
      cancelled: 'বাতিল হয়েছে',
    },
  },
  en: {
    brandName: 'Garom Garom Chicken Soup',
    navMenu: 'Menu',
    navLiveBoard: 'Live Orders',
    navMap: 'Live Map',
    navPayment: 'Payment',
    navTrack: 'Track Order',
    bagButton: 'Order Bag',
    heroTitle: 'Garom Garom Chicken Soup',
    heroSubtitle:
      'Order immediately with zero sign-up. Customize your spice and toppings, track our soup cart live on the map, and pay manually via Easypaisa or JazzCash.',
    heroPrimaryCta: 'Explore Menu',
    heroSecondaryCta: 'View Live Map',
    heroLiveReadyCta: 'Live Order & Ready Board',
    downloadAppBtn: 'Download Android App (APK)',
    downloadAppSub: 'Install our Android app or order directly from this website',
    liveBoardTitle: 'Live Order Ready & Queue Board',
    liveBoardSubtitle:
      'See live counts of pending, preparing, and ready-for-pickup soup orders right on the home screen. Customer personal details are kept private.',
    pendingCountLabel: 'Pending Orders',
    preparingCountLabel: 'Preparing Now',
    readyCountLabel: 'Order Ready',
    totalActiveOrdersLabel: 'Total Active Queue',
    readyOrdersTitle: 'Ready for Pickup',
    inQueueOrdersTitle: 'Live Queue (Pending & Preparing)',
    noReadyOrders: 'No orders ready for pickup right now',
    noQueueOrders: 'No active orders in queue right now',
    yourOrderTag: 'Your Order',
    pickUpReadyNote: 'Collect your hot soup from the cart once your order code moves to Ready.',
    stallOpen: 'Cart Open Now',
    stallClosed: 'Cart Closed',
    noLoginNote: 'No account needed · Direct street ordering',
    cheapestFirstNote: 'Sorted lowest price first',
    menuTitle: 'Hot Soup Menu',
    menuSubtitle: 'Ordered from the lowest bowl price up to loaded street specials',
    startingAt: 'From',
    customizeAdd: 'Customize & Add',
    soldOut: 'Sold Out',
    spiceTitle: 'Spice Level',
    toppingsTitle: 'Street Toppings',
    quantityLabel: 'Quantity',
    addToBag: 'Add to Order Bag',
    mapSectionTitle: 'Live Vendor Location',
    mapSectionSubtitle: 'Follow our street cart position updated directly by the vendor',
    currentSpotLabel: 'Current Landmark',
    coordinatesLabel: 'GPS Coordinates',
    openInGoogleMaps: 'Open in Google Maps',
    checkMyDistance: 'Check Distance to Me',
    checkingLocation: 'Checking location...',
    awayFromYou: 'away from your location',
    walkEstimate: 'Approx. walk',
    locationDenied: 'Location permission denied',
    paymentSectionTitle: 'Manual Mobile Payment',
    paymentSectionSubtitle:
      'No automated payment gateway — send your total manually to either number below and enter your Transaction ID at checkout.',
    manualPaymentNotice: 'Verify the account title before sending funds',
    copyNumber: 'Copy Number',
    copied: 'Copied',
    accountTitleLabel: 'Account Title',
    easypaisaLabel: 'Easypaisa',
    jazzcashLabel: 'JazzCash',
    cashAtCartLabel: 'Cash at the Cart',
    bagTitle: 'Your Order Bag',
    bagEmpty: 'Your order bag is empty. Choose a soup from the menu to customize.',
    browseSoups: 'Browse Menu',
    customerNameLabel: 'Your Name',
    customerNamePlaceholder: 'e.g. Bilal Ahmed',
    customerPhoneLabel: 'Mobile Number',
    customerPhonePlaceholder: '03XX-XXXXXXX',
    deliveryNoteLabel: 'Pickup or Nearby Street Note',
    deliveryNotePlaceholder: 'Waiting at the cart or nearby shop?',
    paymentMethodLabel: 'Payment Method',
    trxIdLabel: 'Transaction ID (TID) / Sender Last 4 Digits',
    trxIdPlaceholder: 'e.g. TID 849201 or 9104',
    totalLabel: 'Total',
    placeOrder: 'Place Order',
    placingOrder: 'Submitting order...',
    orderSuccessTitle: 'Order Received by Cart!',
    orderCodeLabel: 'Order Code',
    trackStatusTitle: 'Live Order Status',
    clearActiveOrder: 'Start Another Order',
    receiptHeader: 'Official Order Receipt',
    receiptPinLabel: 'Secret Pickup PIN',
    receiptPinNote: 'Show this receipt and secret PIN at the cart when collecting your soup to prevent false claims.',
    receiptTimeLabel: 'Order Time',
    receiptItemsLabel: 'Ordered Items',
    downloadReceiptBtn: 'Download (PNG)',
    printReceiptBtn: 'Print Receipt',
    shareReceiptBtn: 'Share',
    printPreviewTitle: 'Receipt Print Preview',
    printIframeHint:
      'If your device or preview frame blocks the system print popup, tap "Download (PNG)" or "Share" to print right away.',
    closeModalBtn: 'Close',
    copyReceiptBtn: 'Copy Receipt',
    receiptCopied: 'Receipt Copied',
    viewReceiptBtn: 'View / Download Receipt',
    footerRights: 'Garom Garom Chicken Soup · Pakistani Street Cart',
    adminLoginTitle: 'Vendor Console Sign In',
    adminLoginSubtitle: 'Restricted to authorized owners only. Public registration is disabled.',
    adminEmailLabel: 'Pre-set Email',
    adminPasswordLabel: 'Password',
    adminSignInBtn: 'Sign In',
    adminGoogleBtn: 'Sign in with Owner Google Account',
    adminNoRegistrationNote: 'Customer registration is disabled',
    adminConsoleTitle: 'Vendor Admin Console',
    adminLiveScreenLabel: 'Customer Live Order Screen',
    adminLiveScreenOn: 'ON',
    adminLiveScreenOff: 'OFF',
    adminLiveScreenDesc: 'When OFF, customers cannot see live queue counts or order codes on the home screen.',
    backToStorefront: 'Back to Storefront',
    signOut: 'Sign Out',
    freeLabel: 'Free',
    currency: 'PKR',
    spiceLevels: {
      mild: 'Mild Black Pepper',
      medium: 'Classic Street Spice',
      hot: 'Extra Green Chili',
      extra_hot: 'Fiery Lahori Tadka',
    },
    orderStatuses: {
      pending: 'Pending Confirmation',
      preparing: 'Simmering & Preparing',
      ready: 'Ready for Pickup',
      completed: 'Completed',
      cancelled: 'Cancelled',
    },
  },
  ur: {
    brandName: 'گرم گرم چکن سوپ',
    navMenu: 'مینو',
    navLiveBoard: 'لائیو آرڈرز',
    navMap: 'لائیو نقشہ',
    navPayment: 'ادائیگی',
    navTrack: 'آرڈر ٹریک',
    bagButton: 'آرڈر بیگ',
    heroTitle: 'گرم گرم چکن سوپ',
    heroSubtitle:
      'بغیر کسی لاگ ان یا رجسٹریشن کے اپنی پسند کی مرچ اور ٹاپنگز منتخب کریں، نقشے پر ہماری ریڑھی کی لائیو لوکیشن دیکھیں، اور ایزی پیسہ یا جیز کیش سے دستی ادائیگی کریں۔',
    heroPrimaryCta: 'مینو دیکھیں',
    heroSecondaryCta: 'لائیو لوکیشن دیکھیں',
    heroLiveReadyCta: 'لائیو آرڈر اور ریڈی بورڈ',
    downloadAppBtn: 'اینڈرائیڈ ایپ (APK) ڈاؤن لوڈ کریں',
    downloadAppSub: 'فون میں ایپ انسٹال کریں یا براہِ راست ویب سائٹ سے آرڈر کریں',
    liveBoardTitle: 'لائیو آرڈر ریڈی اور قطار بورڈ',
    liveBoardSubtitle:
      'یہاں سے براہِ راست دیکھیں کہ کتنے آرڈرز زیرِ التواء ہیں، بن رہے ہیں، اور کون سے آرڈرز لینے کے لیے تیار ہیں۔ صارفین کی ذاتی معلومات مخفی رہتی ہیں۔',
    pendingCountLabel: 'زیرِ التواء آرڈرز',
    preparingCountLabel: 'تیاری جاری ہے',
    readyCountLabel: 'آرڈر تیار ہے',
    totalActiveOrdersLabel: 'کل فعال قطار',
    readyOrdersTitle: 'لینے کے لیے تیار آرڈرز',
    inQueueOrdersTitle: 'لائیو قطار (زیرِ التواء اور تیاری)',
    noReadyOrders: 'اس وقت کوئی آرڈر تیار نہیں ہے',
    noQueueOrders: 'اس وقت قطار میں کوئی آرڈر نہیں ہے',
    yourOrderTag: 'آپ کا آرڈر',
    pickUpReadyNote: 'جب آپ کا آرڈر کوڈ تیار فہرست میں آ جائے تو اسٹال سے گرما گرم سوپ حاصل کریں۔',
    stallOpen: 'اسٹال کھلا ہے',
    stallClosed: 'اسٹال بند ہے',
    noLoginNote: 'لاگ ان کی ضرورت نہیں · فوری آرڈر',
    cheapestFirstNote: 'کم قیمت والا سوپ سب سے اوپر',
    menuTitle: 'گرما گرم سوپ مینو',
    menuSubtitle: 'قیمت کے لحاظ سے ترتیب — سب سے کم قیمت سے اسپیشل پیالے تک',
    startingAt: 'شروع',
    customizeAdd: 'مرچ اور ٹاپنگ چنیں',
    soldOut: 'ختم ہو گیا',
    spiceTitle: 'مرچ مصالحہ',
    toppingsTitle: 'اضافی ٹاپنگز',
    quantityLabel: 'تعداد',
    addToBag: 'آرڈر بیگ میں شامل کریں',
    mapSectionTitle: 'ریڑھی کی لائیو لوکیشن',
    mapSectionSubtitle: 'نقشے پر ہمارے سوپ اسٹال کی موجودہ جگہ براہِ راست دیکھیں',
    currentSpotLabel: 'موجودہ مقام',
    coordinatesLabel: 'جی پی ایس کوآرڈینیٹس',
    openInGoogleMaps: 'گوگل میپس میں کھولیں',
    checkMyDistance: 'مجھ سے فاصلہ دیکھیں',
    checkingLocation: 'لوکیشن دیکھی جا رہی ہے...',
    awayFromYou: 'آپ سے دور',
    walkEstimate: 'پیدل تقریباً',
    locationDenied: 'لوکیشن کی اجازت نہیں دی گئی',
    paymentSectionTitle: 'دستی موبائل ادائیگی',
    paymentSectionSubtitle:
      'کوئی آن لائن پیمنٹ گیٹ وے نہیں ہے — نیچے دیے گئے نمبر پر خود رقم بھیجیں اور آرڈر فارم میں ٹرانزیکشن آئی ڈی درج کریں۔',
    manualPaymentNotice: 'رقم بھیجنے سے پہلے اکاؤنٹ کا نام اور نمبر چیک کر لیں',
    copyNumber: 'نمبر کاپی کریں',
    copied: 'کاپی ہو گیا',
    accountTitleLabel: 'اکاؤنٹ ٹائٹل',
    easypaisaLabel: 'ایزی پیسہ (Easypaisa)',
    jazzcashLabel: 'جیز کیش (JazzCash)',
    cashAtCartLabel: 'اسٹال پر نقد رقم',
    bagTitle: 'آپ کا آرڈر',
    bagEmpty: 'آپ کا بیگ خالی ہے۔ آرڈر کرنے کے لیے مینو سے سوپ منتخب کریں۔',
    browseSoups: 'مینو دیکھیں',
    customerNameLabel: 'آپ کا نام',
    customerNamePlaceholder: 'مثلاً: بلال احمد',
    customerPhoneLabel: 'موبائل نمبر',
    customerPhonePlaceholder: '03XX-XXXXXXX',
    deliveryNoteLabel: 'پک اپ یا قریبی پتہ',
    deliveryNotePlaceholder: 'اسٹال پر لیں گے یا قریبی دکان پر؟',
    paymentMethodLabel: 'ادائیگی کا طریقہ',
    trxIdLabel: 'ٹرانزیکشن آئی ڈی (TID) / آخری ۴ ہندسے',
    trxIdPlaceholder: 'مثلاً: TID 849201 یا 9104',
    totalLabel: 'کل رقم',
    placeOrder: 'آرڈر کنفرم کریں',
    placingOrder: 'آرڈر بھیجا جا رہا ہے...',
    orderSuccessTitle: 'آپ کا آرڈر موصول ہو گیا ہے!',
    orderCodeLabel: 'آرڈر کوڈ',
    trackStatusTitle: 'لائیو آرڈر اسٹیٹس',
    clearActiveOrder: 'نیا آرڈر کریں',
    receiptHeader: 'سرکاری آرڈر رسید',
    receiptPinLabel: 'خفیہ پک اپ پن',
    receiptPinNote: 'اسٹال سے سوپ لیتے وقت یہ رسید اور خفیہ پن دکھائیں تاکہ کوئی اور غلط دعویٰ نہ کر سکے۔',
    receiptTimeLabel: 'آرڈر کا وقت',
    receiptItemsLabel: 'آرڈر کردہ اشیاء',
    downloadReceiptBtn: 'ڈاؤن لوڈ (PNG)',
    printReceiptBtn: 'رسید پرنٹ کریں',
    shareReceiptBtn: 'شیئر کریں',
    printPreviewTitle: 'رسید پرنٹ پری ویو',
    printIframeHint:
      'اگر آپ کا براؤزر یا پری ویو فریم پرنٹ ڈائیلاگ نہ کھولے تو اوپر موجود "ڈاؤن لوڈ (PNG)" یا "شیئر کریں" بٹن سے فوراً پرنٹ کریں۔',
    closeModalBtn: 'بند کریں',
    copyReceiptBtn: 'رسید کاپی کریں',
    receiptCopied: 'رسید کاپی ہو گئی',
    viewReceiptBtn: 'رسید دیکھیں / ڈاؤن لوڈ',
    footerRights: 'گرم گرم چکن سوپ · پاکستانی اسٹریٹ کارٹ',
    adminLoginTitle: 'ایڈمن پینل لاگ ان',
    adminLoginSubtitle: 'صرف مجاز مالکان کے لیے۔ عام صارفین کی رجسٹریشن بند ہے۔',
    adminEmailLabel: 'پری سیٹ ای میل',
    adminPasswordLabel: 'پاس ورڈ',
    adminSignInBtn: 'لاگ ان کریں',
    adminGoogleBtn: 'مالک کے گوگل اکاؤنٹ سے لاگ ان',
    adminNoRegistrationNote: 'صارف کی رجسٹریشن بند ہے',
    adminConsoleTitle: 'وینڈر ایڈمن کنسول',
    adminLiveScreenLabel: 'کسٹمر لائیو آرڈر اسکرین',
    adminLiveScreenOn: 'آن (ON)',
    adminLiveScreenOff: 'بند (OFF)',
    adminLiveScreenDesc: 'بند ہونے پر صارفین ہوم اسکرین پر لائیو آرڈر قطار یا تیار آرڈرز نہیں دیکھ سکیں گے۔',
    backToStorefront: 'اسٹور پر واپس جائیں',
    signOut: 'لاگ آؤٹ',
    freeLabel: 'مفت',
    currency: 'PKR',
    spiceLevels: {
      mild: 'ہلکی کالی مرچ',
      medium: 'درمیانہ اسٹریٹ مصالحہ',
      hot: 'تیز ہری مرچ',
      extra_hot: 'فائری لاہوری تڑکا',
    },
    orderStatuses: {
      pending: 'تصدیق کا منتظر',
      preparing: 'تیاری جاری ہے',
      ready: 'پک اپ کے لیے تیار',
      completed: 'مکمل ہو گیا',
      cancelled: 'منسوخ کر دیا گیا',
    },
  },
};
