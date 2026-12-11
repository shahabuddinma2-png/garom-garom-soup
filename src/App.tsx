import React, { useEffect, useMemo, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Flame,
  KeyRound,
  MapPin,
  ShoppingBag,
  Smartphone,
} from 'lucide-react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { collection, doc, getDoc, limit, onSnapshot, query, where } from 'firebase/firestore';
import { AdminConsole } from './components/AdminConsole';
import { AdminLoginModal } from './components/AdminLoginModal';
import { CartDrawer } from './components/CartDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LiveVendorMap } from './components/LiveVendorMap';
import { PrintableReceiptSheet } from './components/PrintableReceiptSheet';
import { ResolvedImage } from './components/ResolvedImage';
import { SoupCustomizerModal } from './components/SoupCustomizerModal';
import {
  DEFAULT_MENU_ITEMS,
  DEFAULT_SHOP_CONFIG,
  HERO_IMAGE,
  SOUP_IMAGES,
  TOPPING_OPTIONS,
} from './data/defaults';
import {
  auth,
  db,
  handleFirestoreError,
  isAuthorizedAdminAccount,
  isFirestoreUnavailableError,
  OperationType,
} from './firebase';
import { TRANSLATIONS } from './i18n/translations';
import {
  CartItem,
  CustomerReceipt,
  Lang,
  MenuItem,
  OrderStatusDoc,
  ShopConfig,
  SpiceLevel,
} from './types';

const ACTIVE_ORDER_STORAGE_KEY = 'gg_active_order_id';
const ACTIVE_RECEIPT_STORAGE_KEY = 'gg_active_receipt';
const RECENT_RECEIPTS_STORAGE_KEY = 'gg_recent_receipts';

function StorefrontApp() {
  const [lang, setLang] = useState<Lang>('bn');
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  const isNativeApp = useMemo(
    () =>
      Boolean(
        (
          window as unknown as {
            Capacitor?: { isNativePlatform?: () => boolean };
          }
        ).Capacitor?.isNativePlatform?.()
      ),
    []
  );

  const showApkDownload =
    !isNativeApp &&
    (import.meta.env.VITE_APK_DOWNLOAD === 'true' ||
      (typeof window !== 'undefined' && window.location.hostname.endsWith('github.io')));

  const [shop, setShop] = useState<ShopConfig>(DEFAULT_SHOP_CONFIG);
  const [firestoreMenu, setFirestoreMenu] = useState<MenuItem[]>([]);
  const [hasFirestoreMenu, setHasFirestoreMenu] = useState(false);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);
  const [cartOpen, setCartOpen] = useState(false);

  const [activeOrderId, setActiveOrderId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(ACTIVE_ORDER_STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const [activeReceipt, setActiveReceipt] = useState<CustomerReceipt | null>(() => {
    try {
      const raw = localStorage.getItem(ACTIVE_RECEIPT_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as CustomerReceipt;
      return parsed && typeof parsed.orderId === 'string' && typeof parsed.orderCode === 'string'
        ? parsed
        : null;
    } catch {
      return null;
    }
  });
  const [recentReceipts, setRecentReceipts] = useState<CustomerReceipt[]>(() => {
    try {
      const rawList = localStorage.getItem(RECENT_RECEIPTS_STORAGE_KEY);
      if (rawList) {
        const parsed = JSON.parse(rawList);
        if (Array.isArray(parsed)) {
          return parsed.filter(
            (r): r is CustomerReceipt =>
              Boolean(r && typeof r.orderId === 'string' && typeof r.orderCode === 'string')
          );
        }
      }
      const fallbackRaw = localStorage.getItem(ACTIVE_RECEIPT_STORAGE_KEY);
      if (fallbackRaw) {
        const single = JSON.parse(fallbackRaw) as CustomerReceipt;
        if (single && typeof single.orderId === 'string' && typeof single.orderCode === 'string') {
          return [single];
        }
      }
      return [];
    } catch {
      return [];
    }
  });
  const [activeOrderStatus, setActiveOrderStatus] = useState<OrderStatusDoc | null>(null);
  const [liveQueueOrders, setLiveQueueOrders] = useState<OrderStatusDoc[]>([]);

  const [copiedPayment, setCopiedPayment] = useState<'easypaisa' | 'jazzcash' | null>(null);

  // Hidden Admin Auth State
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminLoginOpen, setAdminLoginOpen] = useState(false);
  const [showAdminView, setShowAdminView] = useState(false);
  const [printPayload, setPrintPayload] = useState<{
    receipt: CustomerReceipt;
    statusLabel: string;
  } | null>(null);

  const t = TRANSLATIONS[lang];

  // Google Maps Platform Case A Quota Listener
  useEffect(() => {
    const onQuota = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  // Auth listener for Admin Console
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (!user) {
        setIsAdmin(false);
        setShowAdminView(false);
        setAuthReady(true);
        return;
      }
      if (isAuthorizedAdminAccount(user.uid, user.email, user.emailVerified)) {
        setIsAdmin(true);
        setAuthReady(true);
        return;
      }
      try {
        const snap = await getDoc(doc(db, 'admins', user.uid));
        setIsAdmin(snap.exists());
      } catch {
        setIsAdmin(false);
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  // Live Vendor Location & Payment Config listener (public get, no login needed)
  useEffect(() => {
    const shopRef = doc(db, 'shop', 'live');
    const unsub = onSnapshot(
      shopRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setShop({
            isOpen: Boolean(data.isOpen),
            showLiveOrderBoard:
              typeof data.showLiveOrderBoard === 'boolean' ? data.showLiveOrderBoard : true,
            heroImageUrl: typeof data.heroImageUrl === 'string' ? data.heroImageUrl : '',
            stallName: data.stallName || DEFAULT_SHOP_CONFIG.stallName,
            city: data.city || DEFAULT_SHOP_CONFIG.city,
            landmark: data.landmark || DEFAULT_SHOP_CONFIG.landmark,
            landmarkBn: data.landmarkBn || DEFAULT_SHOP_CONFIG.landmarkBn,
            landmarkUr: data.landmarkUr || DEFAULT_SHOP_CONFIG.landmarkUr,
            lat: typeof data.lat === 'number' ? data.lat : DEFAULT_SHOP_CONFIG.lat,
            lng: typeof data.lng === 'number' ? data.lng : DEFAULT_SHOP_CONFIG.lng,
            easypaisaNumber: data.easypaisaNumber || DEFAULT_SHOP_CONFIG.easypaisaNumber,
            easypaisaTitle: data.easypaisaTitle || DEFAULT_SHOP_CONFIG.easypaisaTitle,
            jazzcashNumber: data.jazzcashNumber || DEFAULT_SHOP_CONFIG.jazzcashNumber,
            jazzcashTitle: data.jazzcashTitle || DEFAULT_SHOP_CONFIG.jazzcashTitle,
          });
        }
      },
      (err) => {
        if (!isFirestoreUnavailableError(err)) {
          handleFirestoreError(err, OperationType.GET, 'shop/live');
        }
      }
    );
    return unsub;
  }, []);

  // Live Menu listener (public list, no login needed)
  useEffect(() => {
    const menuQuery = query(collection(db, 'menu'), limit(50));
    const unsub = onSnapshot(
      menuQuery,
      (snapshot) => {
        if (snapshot.empty) {
          setHasFirestoreMenu(false);
          setFirestoreMenu([]);
          return;
        }
        setHasFirestoreMenu(true);
        const items: MenuItem[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            nameBn: data.nameBn,
            nameEn: data.nameEn,
            nameUr: data.nameUr,
            descriptionBn: data.descriptionBn,
            descriptionEn: data.descriptionEn,
            descriptionUr: data.descriptionUr,
            pricePkr: Number(data.pricePkr),
            imageKey: data.imageKey || 'classic_yakhni',
            imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : '',
            servingSize: typeof data.servingSize === 'string' ? data.servingSize : '',
            available: Boolean(data.available),
          };
        });
        setFirestoreMenu(items);
      },
      (err) => {
        if (!isFirestoreUnavailableError(err)) {
          handleFirestoreError(err, OperationType.LIST, 'menu');
        }
      }
    );
    return unsub;
  }, []);

  // Live Order Status listener (Zero-PII order_status/{orderId})
  useEffect(() => {
    if (!activeOrderId) {
      setActiveOrderStatus(null);
      return;
    }
    const statusRef = doc(db, 'order_status', activeOrderId);
    const unsub = onSnapshot(
      statusRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setActiveOrderStatus({
            orderCode: data.orderCode,
            status: data.status,
            totalPkr: data.totalPkr,
          });
        } else {
          setActiveOrderStatus(null);
        }
      },
      (err) => {
        if (!isFirestoreUnavailableError(err)) {
          handleFirestoreError(err, OperationType.GET, `order_status/${activeOrderId}`);
        }
      }
    );
    return unsub;
  }, [activeOrderId]);

  // Public Live Order Ready & Queue Board listener (Zero-PII: only pending, preparing, ready)
  useEffect(() => {
    if (!shop.showLiveOrderBoard) {
      setLiveQueueOrders([]);
      return;
    }
    const queueQuery = query(
      collection(db, 'order_status'),
      where('status', 'in', ['pending', 'preparing', 'ready']),
      limit(30)
    );
    const unsub = onSnapshot(
      queueQuery,
      (snapshot) => {
        const list: OrderStatusDoc[] = snapshot.docs.map((d) => {
          const data = d.data();
          let createdAtMs = 0;
          if (data.createdAt && typeof data.createdAt.toMillis === 'function') {
            createdAtMs = data.createdAt.toMillis();
          } else {
            const match = /^ord_(\d+)_/.exec(d.id);
            if (match) createdAtMs = Number(match[1]) || 0;
          }
          return {
            id: d.id,
            orderCode: data.orderCode,
            status: data.status,
            totalPkr: Number(data.totalPkr) || 0,
            createdAtMs,
          };
        });
        list.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        setLiveQueueOrders(list);
      },
      (err) => {
        if (!isFirestoreUnavailableError(err)) {
          handleFirestoreError(err, OperationType.LIST, 'order_status');
        }
      }
    );
    return unsub;
  }, [shop.showLiveOrderBoard]);

  const { pendingOrders, preparingOrders, readyOrders, inQueueOrders } = useMemo(() => {
    const pending = liveQueueOrders.filter((o) => o.status === 'pending');
    const preparing = liveQueueOrders.filter((o) => o.status === 'preparing');
    const ready = liveQueueOrders.filter((o) => o.status === 'ready');
    const inQueue = liveQueueOrders.filter(
      (o) => o.status === 'pending' || o.status === 'preparing'
    );
    return {
      pendingOrders: pending,
      preparingOrders: preparing,
      readyOrders: ready,
      inQueueOrders: inQueue,
    };
  }, [liveQueueOrders]);

  // Menu strictly sorted cheapest soup at the top!
  const sortedMenu = useMemo(() => {
    const source = hasFirestoreMenu ? firestoreMenu : DEFAULT_MENU_ITEMS;
    return [...source].sort((a, b) => a.pricePkr - b.pricePkr);
  }, [hasFirestoreMenu, firestoreMenu]);

  const totalBagCount = cart.reduce((sum, item) => sum + item.qty, 0);

  const handleAddToBag = (
    menuItem: MenuItem,
    qty: number,
    spiceLevel: SpiceLevel,
    toppingIds: string[]
  ) => {
    const toppingsCost = toppingIds.reduce((sum, id) => {
      const found = TOPPING_OPTIONS.find((opt) => opt.id === id);
      return sum + (found ? found.pricePkr : 0);
    }, 0);
    const unitTotalPkr = menuItem.pricePkr + toppingsCost;
    const sortedToppingsKey = [...toppingIds].sort().join(',');
    const signature = `${menuItem.id}__${spiceLevel}__${sortedToppingsKey}`;

    setCart((prev) => {
      const existing = prev.find((item) => item.cartId === signature);
      if (existing) {
        return prev.map((item) =>
          item.cartId === signature ? { ...item, qty: item.qty + qty } : item
        );
      }
      return [
        ...prev,
        {
          cartId: signature,
          menuItem,
          qty,
          spiceLevel,
          toppingIds,
          unitTotalPkr,
        },
      ];
    });
    setCartOpen(true);
  };

  const handleUpdateCartQty = (cartId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => (item.cartId === cartId ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0)
    );
  };

  const handleRemoveCartItem = (cartId: string) => {
    setCart((prev) => prev.filter((item) => item.cartId !== cartId));
  };

  const handleOrderCreated = (receipt: CustomerReceipt) => {
    setCart([]);
    setActiveOrderId(receipt.orderId);
    setActiveReceipt(receipt);
    setRecentReceipts((prev) => {
      const next = [receipt, ...prev.filter((r) => r.orderId !== receipt.orderId)].slice(0, 10);
      try {
        localStorage.setItem(RECENT_RECEIPTS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage failures
      }
      return next;
    });
    try {
      localStorage.setItem(ACTIVE_ORDER_STORAGE_KEY, receipt.orderId);
      localStorage.setItem(ACTIVE_RECEIPT_STORAGE_KEY, JSON.stringify(receipt));
    } catch {
      // Ignore storage failures
    }
  };

  const handleSelectReceipt = (receipt: CustomerReceipt) => {
    setActiveOrderId(receipt.orderId);
    setActiveReceipt(receipt);
    try {
      localStorage.setItem(ACTIVE_ORDER_STORAGE_KEY, receipt.orderId);
      localStorage.setItem(ACTIVE_RECEIPT_STORAGE_KEY, JSON.stringify(receipt));
    } catch {
      // Ignore storage failures
    }
  };

  const handleStartNewOrder = () => {
    setCartOpen(false);
    document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleClearActiveOrder = () => {
    setActiveOrderId(null);
    setActiveOrderStatus(null);
    setActiveReceipt(null);
    setRecentReceipts([]);
    try {
      localStorage.removeItem(ACTIVE_ORDER_STORAGE_KEY);
      localStorage.removeItem(ACTIVE_RECEIPT_STORAGE_KEY);
      localStorage.removeItem(RECENT_RECEIPTS_STORAGE_KEY);
    } catch {
      // Ignore storage failures
    }
  };

  const handleCopyPayment = async (type: 'easypaisa' | 'jazzcash', number: string) => {
    try {
      await navigator.clipboard.writeText(number);
      setCopiedPayment(type);
      setTimeout(() => setCopiedPayment(null), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleHiddenAdminTrigger = () => {
    if (authReady && currentUser && isAdmin) {
      setShowAdminView(true);
    } else {
      setAdminLoginOpen(true);
    }
  };

  const handleAdminSignOut = async () => {
    await signOut(auth);
    setShowAdminView(false);
  };

  const handlePrintReceipt = (receipt: CustomerReceipt, statusLabel: string) => {
    flushSync(() => {
      setPrintPayload({ receipt, statusLabel });
    });
    try {
      window.print();
    } catch {
      // PrintableReceiptSheet modal remains open with PDF / PNG / Share options
    }
  };

  const localizedLandmark =
    lang === 'bn' ? shop.landmarkBn : lang === 'ur' ? shop.landmarkUr : shop.landmark;

  if (showAdminView && isAdmin) {
    return (
      <AdminConsole
        shop={shop}
        menuItems={sortedMenu}
        hasFirestoreMenu={hasFirestoreMenu}
        lang={lang}
        t={t}
        onExit={() => setShowAdminView(false)}
        onSignOut={handleAdminSignOut}
      />
    );
  }

  return (
    <>
      <div
        className="min-h-screen flex flex-col bg-[#FAF9F6] text-zinc-900 print:hidden"
        dir={lang === 'ur' ? 'rtl' : 'ltr'}
      >
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Strict 3-Zone Top Bar */}
      <header className="bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-stone-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-lg sm:text-xl font-bold tracking-tight text-zinc-900 whitespace-nowrap shrink-0"
          >
            {t.brandName}
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-600">
            {shop.showLiveOrderBoard && (
              <a
                href="#live-orders"
                className="hover:text-zinc-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                {t.navLiveBoard}
              </a>
            )}
            <a
              href="#menu"
              className="hover:text-zinc-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navMenu}
            </a>
            <a
              href="#live-map"
              className="hover:text-zinc-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navMap}
            </a>
            <a
              href="#payment"
              className="hover:text-zinc-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navPayment}
            </a>
            {activeOrderId && (
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="hover:text-zinc-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.navTrack}
              </button>
            )}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-zinc-900 hover:bg-zinc-800 rounded-lg transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{t.bagButton}</span>
              <span className="font-mono-nums" dir="ltr">
                ({totalBagCount})
              </span>
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Split Section with Multilingual Switcher */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-16">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-8 border-b border-stone-200/80">
            <div className="flex items-center gap-2 text-xs text-zinc-600">
              <span className="font-medium text-zinc-900">
                {shop.isOpen ? t.stallOpen : t.stallClosed}
              </span>
              <span aria-hidden="true">·</span>
              <span>{localizedLandmark}</span>
            </div>

            {/* 3-Language Segmented Switch Button + Unmarked Corner Admin Trigger */}
            <div className="flex items-center gap-2">
              <div
                className="inline-flex items-center gap-1 p-1 bg-[#F3F1EC] border border-stone-200 rounded-lg"
                role="group"
                aria-label="Language switcher"
              >
                {(
                  [
                    { code: 'bn', label: 'বাংলা' },
                    { code: 'en', label: 'English' },
                    { code: 'ur', label: 'اردو' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => setLang(item.code)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      lang === item.code
                        ? 'bg-white text-zinc-900 shadow-sm'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleHiddenAdminTrigger}
                aria-label="Vendor Console"
                className="w-8 h-8 rounded-lg bg-white border border-stone-200 flex items-center justify-center text-zinc-500 hover:text-zinc-900 hover:bg-stone-100 transition-colors cursor-pointer shrink-0"
              >
                <KeyRound className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between gap-8 py-2">
              <div className="space-y-6">
                <p className="text-xs font-medium text-amber-800 tracking-wide">
                  {t.noLoginNote}
                </p>

                <div className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 space-y-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-[#F3F1EC] border border-stone-200 flex items-center justify-center text-amber-800 shrink-0">
                      <svg
                        viewBox="0 0 32 32"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="w-6 h-6"
                        aria-hidden="true"
                      >
                        <path d="M11 8c0-1.5 1.2-2.2 1.2-3.5" />
                        <path d="M16 7c0-1.5 1.2-2.2 1.2-3.5" />
                        <path d="M21 8c0-1.5 1.2-2.2 1.2-3.5" />
                        <path d="M5 14h22a11 11 0 0 1-22 0Z" />
                        <path d="M10 25h12" />
                      </svg>
                    </div>
                    <div className="h-px flex-1 bg-stone-200" />
                  </div>

                  <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-zinc-900 leading-[1.2] [text-wrap:balance]">
                    {t.heroTitle}
                  </h1>

                  <div className="h-0.5 w-16 bg-amber-700 rounded-full" />
                </div>

                <p className="text-base sm:text-lg text-zinc-600 leading-relaxed max-w-xl">
                  {t.heroSubtitle}
                </p>
              </div>

              <div className="space-y-6">
                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href="#menu"
                    className="px-6 py-3 text-sm font-semibold bg-amber-700 hover:bg-amber-800 text-white rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    {t.heroPrimaryCta}
                  </a>
                  {shop.showLiveOrderBoard && (
                    <a
                      href="#live-orders"
                      className="px-5 py-3 text-sm font-semibold bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>{t.heroLiveReadyCta}</span>
                      <span className="font-mono-nums text-xs text-amber-300" dir="ltr">
                        ({readyOrders.length}/{liveQueueOrders.length})
                      </span>
                    </a>
                  )}
                  <a
                    href="#live-map"
                    className="px-5 py-3 text-sm font-semibold bg-white border border-stone-200 hover:bg-stone-50 text-zinc-900 rounded-lg transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    <MapPin className="w-4 h-4 text-amber-700 shrink-0" />
                    <span>{t.heroSecondaryCta}</span>
                  </a>
                </div>

                {showApkDownload && (
                  <div className="bg-white border border-stone-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <p className="text-xs font-semibold text-zinc-900 flex items-center gap-1.5">
                        <Smartphone className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                        <span>{t.downloadAppBtn}</span>
                      </p>
                      <p className="text-[11px] text-zinc-500">{t.downloadAppSub}</p>
                    </div>
                    <a
                      href={`${import.meta.env.BASE_URL}garom-garom-chicken-soup.apk`}
                      download="garom-garom-chicken-soup.apk"
                      className="px-4 py-2 text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <Download className="w-3.5 h-3.5 shrink-0" />
                      <span>{t.downloadAppBtn}</span>
                    </a>
                  </div>
                )}

                {(activeOrderId && (activeOrderStatus || activeReceipt)) && (
                  <button
                    type="button"
                    onClick={() => setCartOpen(true)}
                    className="w-full sm:w-auto text-start px-4 py-3 rounded-xl bg-white border border-stone-200 hover:border-amber-700/60 transition-colors flex items-center justify-between gap-6 cursor-pointer"
                  >
                    <div className="space-y-0.5">
                      <p className="text-xs text-zinc-500">
                        {t.trackStatusTitle} ·{' '}
                        <span className="font-semibold text-amber-800">{t.viewReceiptBtn}</span>
                        {recentReceipts.length > 1 ? ` (${recentReceipts.length})` : ''}
                      </p>
                      <p className="text-sm font-semibold text-zinc-900">
                        <span className="font-mono-nums">
                          {activeOrderStatus?.orderCode || activeReceipt?.orderCode}
                        </span>
                        {activeReceipt?.receiptPin ? (
                          <span className="font-mono-nums text-amber-800">
                            {' '}
                            · PIN #{activeReceipt.receiptPin}
                          </span>
                        ) : null}{' '}
                        ·{' '}
                        {activeOrderStatus
                          ? t.orderStatuses[activeOrderStatus.status]
                          : t.orderStatuses.ready}
                      </p>
                    </div>
                    <span className="text-xs font-mono-nums font-semibold text-amber-800" dir="ltr">
                      {t.currency} {activeOrderStatus?.totalPkr ?? activeReceipt?.totalPkr}
                    </span>
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-stone-200 bg-zinc-900 min-h-[280px] lg:min-h-[420px]">
              <ResolvedImage
                srcRef={shop.heroImageUrl}
                fallback={HERO_IMAGE}
                alt={t.brandName}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 text-white flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs text-amber-300">{shop.city}</p>
                  <p className="text-base sm:text-lg font-semibold leading-snug">
                    {localizedLandmark}
                  </p>
                </div>
                <p className="text-xs font-mono-nums text-stone-200" dir="ltr">
                  {t.startingAt} {t.currency} {sortedMenu[0]?.pricePkr ?? 120}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Live Order Ready & Queue Board (Home Screen Public View, Zero PII, Admin-controlled) */}
        {shop.showLiveOrderBoard && (
          <section id="live-orders" className="py-12 border-t border-stone-200/80 bg-[#F3F1EC]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900">
                  {t.liveBoardTitle}
                </h2>
                <p className="text-sm text-zinc-600 leading-relaxed">{t.liveBoardSubtitle}</p>
              </div>
              <p className="text-xs font-medium text-emerald-800">{t.pickUpReadyNote}</p>
            </div>

            {/* 4-Column Live Counters */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-stone-200 border border-stone-200 rounded-xl overflow-hidden">
              <div className="bg-white p-4 sm:p-5 space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs font-medium text-emerald-800">
                  <span>{t.readyCountLabel}</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                </div>
                <p className="text-2xl sm:text-3xl font-mono-nums font-bold text-emerald-800" dir="ltr">
                  {readyOrders.length}
                </p>
              </div>

              <div className="bg-white p-4 sm:p-5 space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs font-medium text-amber-800">
                  <span>{t.preparingCountLabel}</span>
                  <Flame className="w-4 h-4 text-amber-700 shrink-0" />
                </div>
                <p className="text-2xl sm:text-3xl font-mono-nums font-bold text-amber-800" dir="ltr">
                  {preparingOrders.length}
                </p>
              </div>

              <div className="bg-white p-4 sm:p-5 space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs font-medium text-zinc-600">
                  <span>{t.pendingCountLabel}</span>
                  <Clock className="w-4 h-4 text-zinc-500 shrink-0" />
                </div>
                <p className="text-2xl sm:text-3xl font-mono-nums font-bold text-zinc-900" dir="ltr">
                  {pendingOrders.length}
                </p>
              </div>

              <div className="bg-white p-4 sm:p-5 space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs font-medium text-zinc-600">
                  <span>{t.totalActiveOrdersLabel}</span>
                  <ShoppingBag className="w-4 h-4 text-zinc-500 shrink-0" />
                </div>
                <p className="text-2xl sm:text-3xl font-mono-nums font-bold text-zinc-900" dir="ltr">
                  {liveQueueOrders.length}
                </p>
              </div>
            </div>

            {/* Ready Orders & Active Queue Lists */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 bg-white border border-stone-200 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-stone-200/80">
                  <h3 className="text-sm font-semibold text-emerald-900 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span>{t.readyOrdersTitle}</span>
                  </h3>
                  <span className="text-xs font-mono-nums font-semibold text-emerald-800" dir="ltr">
                    {readyOrders.length}
                  </span>
                </div>

                {readyOrders.length === 0 ? (
                  <p className="text-xs text-zinc-500 py-4">{t.noReadyOrders}</p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2.5">
                    {readyOrders.map((order) => {
                      const isMine = activeOrderId !== null && order.id === activeOrderId;
                      return (
                        <div
                          key={order.id || order.orderCode}
                          className={`p-3 rounded-lg border ${
                            isMine
                              ? 'bg-emerald-50 border-emerald-500'
                              : 'bg-emerald-50/50 border-emerald-200'
                          }`}
                        >
                          <p className="text-base font-mono-nums font-bold text-emerald-950" dir="ltr">
                            {order.orderCode}
                          </p>
                          <p className="text-[11px] font-medium text-emerald-800 mt-0.5">
                            {isMine ? t.yourOrderTag : t.orderStatuses.ready}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="lg:col-span-7 bg-white border border-stone-200 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-stone-200/80">
                  <h3 className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-700 shrink-0" />
                    <span>{t.inQueueOrdersTitle}</span>
                  </h3>
                  <span className="text-xs font-mono-nums font-semibold text-zinc-600" dir="ltr">
                    {inQueueOrders.length}
                  </span>
                </div>

                {inQueueOrders.length === 0 ? (
                  <p className="text-xs text-zinc-500 py-4">{t.noQueueOrders}</p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {inQueueOrders.map((order) => {
                      const isMine = activeOrderId !== null && order.id === activeOrderId;
                      const isPreparing = order.status === 'preparing';
                      return (
                        <div
                          key={order.id || order.orderCode}
                          className={`p-3 rounded-lg border ${
                            isMine
                              ? 'bg-amber-50 border-amber-500'
                              : isPreparing
                              ? 'bg-amber-50/40 border-amber-200'
                              : 'bg-[#FAF9F6] border-stone-200'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-mono-nums font-bold text-zinc-900" dir="ltr">
                              {order.orderCode}
                            </p>
                            {isMine && (
                              <span className="text-[10px] font-semibold text-amber-800">
                                {t.yourOrderTag}
                              </span>
                            )}
                          </div>
                          <p
                            className={`text-[11px] mt-1 font-medium ${
                              isPreparing ? 'text-amber-800' : 'text-zinc-600'
                            }`}
                          >
                            {t.orderStatuses[order.status]}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
        )}

        {/* Section 1: Menu Grid (Sorted Cheapest-First!) */}
        <section id="menu" className="py-16 border-t border-stone-200/80 bg-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div className="space-y-1.5">
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900">
                  {t.menuTitle}
                </h2>
                <p className="text-sm sm:text-base text-zinc-600">{t.menuSubtitle}</p>
              </div>
              <p className="text-xs font-medium text-amber-800">{t.cheapestFirstNote}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {sortedMenu.map((item) => {
                const name =
                  lang === 'bn' ? item.nameBn : lang === 'ur' ? item.nameUr : item.nameEn;
                const desc =
                  lang === 'bn'
                    ? item.descriptionBn
                    : lang === 'ur'
                    ? item.descriptionUr
                    : item.descriptionEn;
                const imgSrc = SOUP_IMAGES[item.imageKey];

                return (
                  <article
                    key={item.id}
                    className="group bg-[#FAF9F6] border border-stone-200 rounded-xl overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5"
                  >
                    <div>
                      <div className="aspect-[4/3] bg-zinc-900 overflow-hidden">
                        <ResolvedImage
                          srcRef={item.imageUrl}
                          fallback={imgSrc}
                          alt={name}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      </div>

                      <div className="p-4 space-y-2">
                        <div className="flex items-center justify-between gap-2 text-xs text-zinc-500">
                          {item.servingSize.trim() ? (
                            <span className="tabular-nums">{item.servingSize}</span>
                          ) : (
                            <span />
                          )}
                          <span className="font-mono-nums font-bold text-base text-zinc-900" dir="ltr">
                            {t.currency} {item.pricePkr}
                          </span>
                        </div>
                        <h3 className="text-base font-semibold text-zinc-900 leading-snug">
                          {name}
                        </h3>
                        <p className="text-xs text-zinc-600 leading-relaxed line-clamp-3">{desc}</p>
                      </div>
                    </div>

                    <div className="p-4 pt-0">
                      <button
                        type="button"
                        disabled={!item.available || !shop.isOpen}
                        onClick={() => setCustomizingItem(item)}
                        className="w-full py-2.5 px-4 text-xs sm:text-sm font-semibold rounded-lg bg-zinc-900 hover:bg-amber-700 disabled:bg-stone-200 disabled:text-zinc-500 text-white transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {!item.available ? t.soldOut : t.customizeAdd}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Section 2: Live Vendor Map */}
        <LiveVendorMap shop={shop} lang={lang} t={t} />

        {/* Section 3: Manual Easypaisa & JazzCash Payment Numbers */}
        <section id="payment" className="py-16 border-t border-stone-200/80 bg-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="max-w-2xl space-y-2 mb-10">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900">
                {t.paymentSectionTitle}
              </h2>
              <p className="text-sm sm:text-base text-zinc-600 leading-relaxed">
                {t.paymentSectionSubtitle}
              </p>
              <p className="text-xs font-medium text-amber-800">{t.manualPaymentNotice}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-[#FAF9F6] border border-stone-200 rounded-xl p-6 flex flex-col justify-between gap-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-emerald-800">{t.easypaisaLabel}</p>
                    <p className="text-2xl sm:text-3xl font-mono-nums font-bold text-zinc-900 tracking-tight" dir="ltr">
                      {shop.easypaisaNumber}
                    </p>
                    <p className="text-xs text-zinc-600">
                      {t.accountTitleLabel}: <span className="font-medium text-zinc-900">{shop.easypaisaTitle}</span>
                    </p>
                  </div>
                  <Smartphone className="w-5 h-5 text-emerald-700 shrink-0" />
                </div>

                <button
                  type="button"
                  onClick={() => handleCopyPayment('easypaisa', shop.easypaisaNumber)}
                  className="self-start px-4 py-2 text-xs font-semibold bg-white border border-stone-200 rounded-lg hover:bg-stone-50 inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  {copiedPayment === 'easypaisa' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-700" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-zinc-700" />
                  )}
                  <span>{copiedPayment === 'easypaisa' ? t.copied : t.copyNumber}</span>
                </button>
              </div>

              <div className="bg-[#FAF9F6] border border-stone-200 rounded-xl p-6 flex flex-col justify-between gap-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-red-800">{t.jazzcashLabel}</p>
                    <p className="text-2xl sm:text-3xl font-mono-nums font-bold text-zinc-900 tracking-tight" dir="ltr">
                      {shop.jazzcashNumber}
                    </p>
                    <p className="text-xs text-zinc-600">
                      {t.accountTitleLabel}: <span className="font-medium text-zinc-900">{shop.jazzcashTitle}</span>
                    </p>
                  </div>
                  <Smartphone className="w-5 h-5 text-red-700 shrink-0" />
                </div>

                <button
                  type="button"
                  onClick={() => handleCopyPayment('jazzcash', shop.jazzcashNumber)}
                  className="self-start px-4 py-2 text-xs font-semibold bg-white border border-stone-200 rounded-lg hover:bg-stone-50 inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  {copiedPayment === 'jazzcash' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-700" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-zinc-700" />
                  )}
                  <span>{copiedPayment === 'jazzcash' ? t.copied : t.copyNumber}</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer with Unmarked Hidden Corner Admin Login Button */}
      <footer className="border-t border-stone-200 bg-[#FAF9F6]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex items-center justify-between gap-4">
          <p className="text-xs text-zinc-500">{t.footerRights}</p>
          <button
            type="button"
            onClick={handleHiddenAdminTrigger}
            aria-label="Vendor Console"
            className="w-8 h-8 rounded-lg bg-white border border-stone-200 flex items-center justify-center text-zinc-600 hover:bg-stone-100 hover:text-zinc-900 transition-colors cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5" />
          </button>
        </div>
      </footer>

      <SoupCustomizerModal
        item={customizingItem}
        lang={lang}
        t={t}
        onClose={() => setCustomizingItem(null)}
        onAdd={handleAddToBag}
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onOrderCreated={handleOrderCreated}
        activeOrderId={activeOrderId}
        activeOrderStatus={activeOrderStatus}
        activeReceipt={activeReceipt}
        recentReceipts={recentReceipts}
        onSelectReceipt={handleSelectReceipt}
        onStartNewOrder={handleStartNewOrder}
        onClearActiveOrder={handleClearActiveOrder}
        onPrintReceipt={handlePrintReceipt}
        shop={shop}
        lang={lang}
        t={t}
      />

      <AdminLoginModal
        open={adminLoginOpen}
        onClose={() => setAdminLoginOpen(false)}
        onAuthenticated={() => {
          setAdminLoginOpen(false);
          setIsAdmin(true);
          setShowAdminView(true);
        }}
        lang={lang}
        t={t}
      />
      </div>

      <PrintableReceiptSheet
        receipt={printPayload?.receipt ?? null}
        statusLabel={printPayload?.statusLabel ?? ''}
        lang={lang}
        t={t}
        onClose={() => setPrintPayload(null)}
      />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StorefrontApp />
    </ErrorBoundary>
  );
}
