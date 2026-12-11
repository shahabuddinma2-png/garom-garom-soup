import React, { useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  Banknote,
  Bell,
  CheckCircle2,
  Clock,
  Crosshair,
  Download,
  Eye,
  EyeOff,
  History,
  ImagePlus,
  LogOut,
  MapPin,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Save,
  ShoppingBag,
  Trash2,
  Upload,
  Users,
  Utensils,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_MENU_ITEMS,
  HERO_IMAGE,
  PK_STREET_PRESETS,
  SOUP_IMAGES,
} from '../data/defaults';
import {
  db,
  handleFirestoreError,
  isFirestoreUnavailableError,
  OperationType,
} from '../firebase';
import { TranslationSet } from '../i18n/translations';
import {
  CustomerReceipt,
  Lang,
  MenuItem,
  OrderRecord,
  OrderStatusValue,
  ShopConfig,
} from '../types';
import { isValidImageInput, sanitizeImageRef, uploadAdminPhoto } from '../utils/media';
import {
  downloadReceiptPng,
  GeneratedReceiptImage,
  ReceiptSaveStatus,
} from '../utils/receipt';
import { LiveVendorMap } from './LiveVendorMap';
import { PrintableReceiptSheet } from './PrintableReceiptSheet';
import { ResolvedImage } from './ResolvedImage';

interface AdminConsoleProps {
  shop: ShopConfig;
  menuItems: MenuItem[];
  hasFirestoreMenu: boolean;
  lang: Lang;
  t: TranslationSet;
  onExit: () => void;
  onSignOut: () => void;
}

function playNewOrderChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes = [880, 1174.66];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.2, now + idx * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.36);
    });
  } catch {
    // Ignore autoplay restriction errors
  }
}

export const AdminConsole: React.FC<AdminConsoleProps> = ({
  shop,
  menuItems,
  hasFirestoreMenu,
  lang,
  t,
  onExit,
  onSignOut,
}) => {
  const [historyFilter, setHistoryFilter] = useState<'all' | 'ready' | 'cancelled'>('all');
  const [draftShop, setDraftShop] = useState<ShopConfig>(shop);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [latestOrderBanner, setLatestOrderBanner] = useState<string | null>(null);
  const soundEnabledRef = useRef(true);
  const initializedOrdersRef = useRef(false);
  const knownOrderIdsRef = useRef<Record<string, boolean>>({});
  const [savingShop, setSavingShop] = useState(false);
  const [togglingLiveScreen, setTogglingLiveScreen] = useState(false);
  const [shopFeedback, setShopFeedback] = useState<string | null>(null);
  const [seedingMenu, setSeedingMenu] = useState(false);

  const [newNameEn, setNewNameEn] = useState('');
  const [newNameBn, setNewNameBn] = useState('');
  const [newNameUr, setNewNameUr] = useState('');
  const [newDescEn, setNewDescEn] = useState('');
  const [newPrice, setNewPrice] = useState('140');
  const [newServing, setNewServing] = useState('');
  const [newImageKey, setNewImageKey] = useState('classic_yakhni');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [uploadingShopPhoto, setUploadingShopPhoto] = useState(false);
  const [uploadingNewMenuPhoto, setUploadingNewMenuPhoto] = useState(false);
  const [editingImageItemId, setEditingImageItemId] = useState<string | null>(null);
  const [editingImageUrlDraft, setEditingImageUrlDraft] = useState('');
  const [editingServingItemId, setEditingServingItemId] = useState<string | null>(null);
  const [editingServingDraft, setEditingServingDraft] = useState('');
  const [savingServingItemId, setSavingServingItemId] = useState<string | null>(null);
  const [clearingDefaultMl, setClearingDefaultMl] = useState(false);
  const [uploadingItemPhotoId, setUploadingItemPhotoId] = useState<string | null>(null);
  const [menuFeedback, setMenuFeedback] = useState<string | null>(null);
  const [deletingOrderId, setDeletingOrderId] = useState<string | null>(null);
  const [clearingHistory, setClearingHistory] = useState(false);
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);
  const [printingReceipt, setPrintingReceipt] = useState<{
    receipt: CustomerReceipt;
    statusLabel: string;
    initialPngAsset?: GeneratedReceiptImage | null;
    initialSaveStatus?: ReceiptSaveStatus | null;
  } | null>(null);

  useEffect(() => {
    setDraftShop(shop);
  }, [shop]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(50));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list: OrderRecord[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            orderCode: data.orderCode,
            receiptPin: typeof data.receiptPin === 'string' ? data.receiptPin : undefined,
            customerName: data.customerName,
            customerPhone: data.customerPhone,
            deliveryNote: data.deliveryNote,
            items: Array.isArray(data.items) ? data.items : [],
            paymentMethod: data.paymentMethod,
            paymentReference: data.paymentReference,
            totalPkr: data.totalPkr,
            status: data.status,
            createdAtMs: data.createdAt?.toMillis ? data.createdAt.toMillis() : undefined,
          };
        });

        if (!initializedOrdersRef.current) {
          for (const ord of list) {
            knownOrderIdsRef.current[ord.id] = true;
          }
          initializedOrdersRef.current = true;
        } else {
          const incomingNew = list.filter((ord) => !knownOrderIdsRef.current[ord.id]);
          for (const ord of incomingNew) {
            knownOrderIdsRef.current[ord.id] = true;
          }
          if (incomingNew.length > 0) {
            const newest = incomingNew[0];
            setLatestOrderBanner(
              `${newest.orderCode} · ${newest.customerName} (${newest.customerPhone}) — PKR ${newest.totalPkr}`
            );
            if (soundEnabledRef.current) {
              playNewOrderChime();
            }
          }
        }

        setOrders(list);
      },
      (err) => {
        if (!isFirestoreUnavailableError(err)) {
          handleFirestoreError(err, OperationType.LIST, 'orders');
        }
      }
    );
    return unsubscribe;
  }, []);

  const handleUseMyGPS = () => {
    if (!navigator.geolocation) {
      setShopFeedback('Geolocation unavailable in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setDraftShop((prev) => ({
          ...prev,
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        }));
        setShopFeedback('GPS coordinates captured. Click Save Live Stall to publish.');
      },
      () => {
        setShopFeedback('Could not access GPS. You can click anywhere on the map instead.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const buildShopPayload = (source: ShopConfig) => ({
    isOpen: source.isOpen,
    showLiveOrderBoard: source.showLiveOrderBoard,
    heroImageUrl: sanitizeImageRef(source.heroImageUrl),
    stallName: source.stallName.trim().slice(0, 80),
    city: source.city.trim().slice(0, 60),
    landmark: source.landmark.trim().slice(0, 160),
    landmarkBn: source.landmarkBn.trim().slice(0, 160),
    landmarkUr: source.landmarkUr.trim().slice(0, 160),
    lat: Number(source.lat),
    lng: Number(source.lng),
    easypaisaNumber: source.easypaisaNumber.trim().slice(0, 24),
    easypaisaTitle: source.easypaisaTitle.trim().slice(0, 60),
    jazzcashNumber: source.jazzcashNumber.trim().slice(0, 24),
    jazzcashTitle: source.jazzcashTitle.trim().slice(0, 60),
    updatedAt: serverTimestamp(),
  });

  const handleUploadShopPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingShopPhoto(true);
    setShopFeedback(null);
    try {
      const mediaRef = await uploadAdminPhoto('shop_hero', file);
      const nextShop: ShopConfig = { ...draftShop, heroImageUrl: mediaRef };
      setDraftShop(nextShop);
      await setDoc(doc(db, 'shop', 'live'), buildShopPayload(nextShop));
      setShopFeedback('Shop banner photo uploaded & published live!');
    } catch (err) {
      setShopFeedback(err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setUploadingShopPhoto(false);
    }
  };

  const handleResetShopPhoto = async () => {
    setUploadingShopPhoto(true);
    setShopFeedback(null);
    try {
      const nextShop: ShopConfig = { ...draftShop, heroImageUrl: '' };
      setDraftShop(nextShop);
      await setDoc(doc(db, 'shop', 'live'), buildShopPayload(nextShop));
      setShopFeedback('Shop banner photo reset to default.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'shop/live');
    } finally {
      setUploadingShopPhoto(false);
    }
  };

  const handleToggleLiveOrderBoard = async () => {
    if (togglingLiveScreen) return;
    const nextVal = !draftShop.showLiveOrderBoard;
    setTogglingLiveScreen(true);
    setDraftShop((prev) => ({ ...prev, showLiveOrderBoard: nextVal }));
    try {
      await setDoc(
        doc(db, 'shop', 'live'),
        buildShopPayload({ ...shop, showLiveOrderBoard: nextVal })
      );
    } catch (err) {
      setDraftShop((prev) => ({ ...prev, showLiveOrderBoard: !nextVal }));
      handleFirestoreError(err, OperationType.WRITE, 'shop/live');
    } finally {
      setTogglingLiveScreen(false);
    }
  };

  const handleSaveShop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidImageInput(draftShop.heroImageUrl || '')) {
      setShopFeedback('Please enter a valid https:// image link or upload a photo.');
      return;
    }
    setSavingShop(true);
    setShopFeedback(null);
    try {
      await setDoc(doc(db, 'shop', 'live'), buildShopPayload(draftShop));
      setShopFeedback('Live stall location, photo, open state, and payment numbers updated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'shop/live');
    } finally {
      setSavingShop(false);
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, nextStatus: OrderStatusValue) => {
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'orders', orderId), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'order_status', orderId), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
    }
  };

  const handleDeleteHistoryOrder = async (orderId: string) => {
    if (deletingOrderId) return;
    setDeletingOrderId(orderId);
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'orders', orderId));
      batch.delete(doc(db, 'order_status', orderId));
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `orders/${orderId}`);
    } finally {
      setDeletingOrderId(null);
    }
  };

  const handleClearFilteredHistory = async () => {
    if (clearingHistory || filteredHistoryOrders.length === 0) return;
    if (!confirmClearHistory) {
      setConfirmClearHistory(true);
      setTimeout(() => setConfirmClearHistory(false), 4000);
      return;
    }
    setClearingHistory(true);
    setConfirmClearHistory(false);
    try {
      for (let i = 0; i < filteredHistoryOrders.length; i += 200) {
        const chunk = filteredHistoryOrders.slice(i, i + 200);
        const batch = writeBatch(db);
        for (const ord of chunk) {
          batch.delete(doc(db, 'orders', ord.id));
          batch.delete(doc(db, 'order_status', ord.id));
        }
        await batch.commit();
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'orders');
    } finally {
      setClearingHistory(false);
    }
  };

  const buildReceiptFromOrder = (order: OrderRecord): CustomerReceipt => {
    const shopLandmark =
      lang === 'bn'
        ? draftShop.landmarkBn
        : lang === 'ur'
        ? draftShop.landmarkUr
        : draftShop.landmark;
    return {
      orderId: order.id,
      orderCode: order.orderCode,
      receiptPin: order.receiptPin || '----',
      shopName: t.brandName,
      shopLandmark,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      deliveryNote: order.deliveryNote || '',
      items: order.items,
      paymentMethod: order.paymentMethod,
      paymentReference: order.paymentReference,
      totalPkr: order.totalPkr,
      createdAtIso: order.createdAtMs
        ? new Date(order.createdAtMs).toISOString()
        : new Date().toISOString(),
    };
  };

  const handlePrintOrderReceipt = (order: OrderRecord) => {
    const receipt = buildReceiptFromOrder(order);
    const statusLabel = t.orderStatuses[order.status];
    flushSync(() => {
      setPrintingReceipt({
        receipt,
        statusLabel,
        initialPngAsset: null,
        initialSaveStatus: null,
      });
    });
    try {
      window.print();
    } catch {
      // PrintableReceiptSheet modal remains open with PNG / Share options
    }
  };

  const handleDownloadOrderPng = (order: OrderRecord) => {
    const receipt = buildReceiptFromOrder(order);
    const statusLabel = t.orderStatuses[order.status];
    let syncStatus: ReceiptSaveStatus | null = null;
    const pngAsset = downloadReceiptPng(receipt, statusLabel, t.currency, {
      onStatus: (status) => {
        syncStatus = status;
        setPrintingReceipt((prev) =>
          prev && prev.receipt.orderId === receipt.orderId
            ? { ...prev, initialSaveStatus: status }
            : prev
        );
      },
    });
    setPrintingReceipt({
      receipt,
      statusLabel,
      initialPngAsset: pngAsset,
      initialSaveStatus: syncStatus,
    });
  };

  const buildMenuPayload = (item: MenuItem) => ({
    nameBn: item.nameBn,
    nameEn: item.nameEn,
    nameUr: item.nameUr,
    descriptionBn: item.descriptionBn,
    descriptionEn: item.descriptionEn,
    descriptionUr: item.descriptionUr,
    pricePkr: item.pricePkr,
    imageKey: item.imageKey,
    imageUrl: sanitizeImageRef(item.imageUrl),
    servingSize: item.servingSize,
    available: item.available,
    updatedAt: serverTimestamp(),
  });

  const handlePublishStarterMenu = async () => {
    setSeedingMenu(true);
    try {
      const batch = writeBatch(db);
      for (const item of DEFAULT_MENU_ITEMS) {
        batch.set(doc(db, 'menu', item.id), buildMenuPayload(item));
      }
      batch.set(doc(db, 'shop', 'live'), buildShopPayload(draftShop));
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'menu');
    } finally {
      setSeedingMenu(false);
    }
  };

  const handleUploadNewMenuPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingNewMenuPhoto(true);
    setMenuFeedback(null);
    try {
      const mediaRef = await uploadAdminPhoto('soup_item', file);
      setNewImageUrl(mediaRef);
    } catch (err) {
      setMenuFeedback(err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setUploadingNewMenuPhoto(false);
    }
  };

  const handleAddMenuItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const price = Number(newPrice);
    if (!newNameEn.trim() || !Number.isFinite(price) || price <= 0) return;
    if (!isValidImageInput(newImageUrl)) {
      setMenuFeedback('Please enter a valid https:// photo link or upload a photo.');
      return;
    }

    const itemId = `soup_${Date.now()}`;
    setMenuFeedback(null);
    try {
      if (!hasFirestoreMenu) {
        const batch = writeBatch(db);
        for (const starter of DEFAULT_MENU_ITEMS) {
          batch.set(doc(db, 'menu', starter.id), buildMenuPayload(starter));
        }
        batch.set(doc(db, 'menu', itemId), {
          nameEn: newNameEn.trim().slice(0, 100),
          nameBn: (newNameBn.trim() || newNameEn.trim()).slice(0, 100),
          nameUr: (newNameUr.trim() || newNameEn.trim()).slice(0, 100),
          descriptionEn: (newDescEn.trim() || 'Freshly prepared Pakistani street chicken soup.').slice(0, 240),
          descriptionBn: (newDescEn.trim() || 'তাজা তৈরি পাকিস্তানি স্ট্রিট চিকেন সুপ।').slice(0, 240),
          descriptionUr: (newDescEn.trim() || 'تازہ تیار پاکستانی اسٹریٹ چکن سوپ۔').slice(0, 240),
          pricePkr: price,
          imageKey: newImageKey,
          imageUrl: sanitizeImageRef(newImageUrl),
          servingSize: newServing.trim().slice(0, 40),
          available: true,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
      } else {
        await setDoc(doc(db, 'menu', itemId), {
          nameEn: newNameEn.trim().slice(0, 100),
          nameBn: (newNameBn.trim() || newNameEn.trim()).slice(0, 100),
          nameUr: (newNameUr.trim() || newNameEn.trim()).slice(0, 100),
          descriptionEn: (newDescEn.trim() || 'Freshly prepared Pakistani street chicken soup.').slice(0, 240),
          descriptionBn: (newDescEn.trim() || 'তাজা তৈরি পাকিস্তানি স্ট্রিট চিকেন সুপ।').slice(0, 240),
          descriptionUr: (newDescEn.trim() || 'تازہ تیار پاکستانی اسٹریٹ چکن سوپ۔').slice(0, 240),
          pricePkr: price,
          imageKey: newImageKey,
          imageUrl: sanitizeImageRef(newImageUrl),
          servingSize: newServing.trim().slice(0, 40),
          available: true,
          updatedAt: serverTimestamp(),
        });
      }
      setNewNameEn('');
      setNewNameBn('');
      setNewNameUr('');
      setNewDescEn('');
      setNewServing('');
      setNewImageUrl('');
      setMenuFeedback('New soup item published to live menu!');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `menu/${itemId}`);
    }
  };

  const persistMenuItemChange = async (updatedItem: MenuItem) => {
    if (!hasFirestoreMenu) {
      const batch = writeBatch(db);
      for (const starter of DEFAULT_MENU_ITEMS) {
        const target = starter.id === updatedItem.id ? updatedItem : starter;
        batch.set(doc(db, 'menu', target.id), buildMenuPayload(target));
      }
      await batch.commit();
    } else {
      await setDoc(doc(db, 'menu', updatedItem.id), buildMenuPayload(updatedItem));
    }
  };

  const handleToggleItemAvailability = async (item: MenuItem) => {
    try {
      await persistMenuItemChange({ ...item, available: !item.available });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `menu/${item.id}`);
    }
  };

  const handleSaveItemImageUrl = async (item: MenuItem, rawUrl: string) => {
    if (!isValidImageInput(rawUrl)) {
      setMenuFeedback('Please enter a valid https:// photo link.');
      return;
    }
    setMenuFeedback(null);
    try {
      await persistMenuItemChange({ ...item, imageUrl: sanitizeImageRef(rawUrl) });
      setEditingImageItemId(null);
      setEditingImageUrlDraft('');
      setMenuFeedback('Soup photo updated!');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `menu/${item.id}`);
    }
  };

  const handleUploadItemPhoto = async (
    item: MenuItem,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingItemPhotoId(item.id);
    setMenuFeedback(null);
    try {
      const mediaRef = await uploadAdminPhoto(`soup_${item.id}`, file);
      await persistMenuItemChange({ ...item, imageUrl: mediaRef });
      setEditingImageItemId(null);
      setEditingImageUrlDraft('');
      setMenuFeedback('Soup photo uploaded & saved!');
    } catch (err) {
      setMenuFeedback(err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setUploadingItemPhotoId(null);
    }
  };

  const handleDeleteMenuItem = async (itemId: string) => {
    try {
      await deleteDoc(doc(db, 'menu', itemId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `menu/${itemId}`);
    }
  };

  const handleSaveItemServingSize = async (item: MenuItem, rawServing: string) => {
    setSavingServingItemId(item.id);
    setMenuFeedback(null);
    try {
      const cleaned = rawServing.trim().slice(0, 40);
      await persistMenuItemChange({ ...item, servingSize: cleaned });
      setEditingServingItemId(null);
      setEditingServingDraft('');
      setMenuFeedback(labels.sizeUpdatedMsg);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `menu/${item.id}`);
    } finally {
      setSavingServingItemId(null);
    }
  };

  const handleClearDefaultMlLabels = async () => {
    const itemsWithMl = menuItems.filter((item) => /^\d+\s*ml$/i.test(item.servingSize.trim()));
    if (itemsWithMl.length === 0) return;
    setClearingDefaultMl(true);
    setMenuFeedback(null);
    try {
      const batch = writeBatch(db);
      for (const item of itemsWithMl) {
        batch.set(doc(db, 'menu', item.id), buildMenuPayload({ ...item, servingSize: '' }));
      }
      await batch.commit();
      setEditingServingItemId(null);
      setEditingServingDraft('');
      setMenuFeedback(labels.mlClearedMsg);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'menu');
    } finally {
      setClearingDefaultMl(false);
    }
  };

  const { adminSummary, separateCustomerOrders } = useMemo(() => {
    const uniquePhones = new Set<string>();

    for (const order of orders) {
      const normalizedPhone = order.customerPhone.replace(/\D/g, '');
      const key = normalizedPhone || order.customerName.trim().toLowerCase() || order.id;
      uniquePhones.add(key);
    }

    const pendingCount = orders.filter(
      (o) => o.status === 'pending' || o.status === 'preparing'
    ).length;
    const readyCount = orders.filter(
      (o) => o.status === 'ready' || o.status === 'completed'
    ).length;
    const cancelledCount = orders.filter((o) => o.status === 'cancelled').length;
    const totalRevenuePkr = orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + (Number(o.totalPkr) || 0), 0);
    const inStockMenuCount = menuItems.filter((item) => item.available).length;

    return {
      separateCustomerOrders: orders.map((order) => ({
        id: order.id,
        name: order.customerName,
        phone: order.customerPhone,
        orderCode: order.orderCode,
        totalPkr: Number(order.totalPkr) || 0,
        status: order.status,
      })),
      adminSummary: {
        uniqueCustomers: uniquePhones.size,
        totalOrders: orders.length,
        pendingCount,
        readyCount,
        cancelledCount,
        historyCount: readyCount + cancelledCount,
        totalRevenuePkr,
        inStockMenuCount,
      },
    };
  }, [orders, menuItems]);

  const activeLiveOrders = useMemo(
    () => orders.filter((o) => o.status === 'pending' || o.status === 'preparing'),
    [orders]
  );

  const historyOrders = useMemo(
    () =>
      orders.filter(
        (o) => o.status === 'ready' || o.status === 'completed' || o.status === 'cancelled'
      ),
    [orders]
  );

  const filteredHistoryOrders = useMemo(() => {
    if (historyFilter === 'all') return historyOrders;
    if (historyFilter === 'ready') {
      return historyOrders.filter((o) => o.status === 'ready' || o.status === 'completed');
    }
    return historyOrders.filter((o) => o.status === 'cancelled');
  }, [historyOrders, historyFilter]);

  const labels =
    lang === 'bn'
      ? {
          usersSectionTitle: '১. ইউজার ও কাস্টমার তালিকা',
          usersSectionSub: 'অর্ডার করা ইউনিক কাস্টমার ও মোট হিসাব',
          noCustomers: 'এখনো কোনো কাস্টমার অর্ডার করেননি।',
          ordersCountUnit: 'টি অর্ডার',
          ordersSectionTitle: '২. লাইভ অর্ডার প্যানেল',
          ordersSectionSub: 'শুধুমাত্র বাকি থাকা অর্ডার — Ready বা Cancel করলে সরাসরি হিস্টোরিতে চলে যাবে',
          noActiveOrders: 'কোনো বাকি অর্ডার নেই। নতুন অর্ডার এলে এখানে দেখা যাবে।',
          historySectionTitle: '৩. অর্ডার হিস্টোরি',
          historySectionSub: 'Ready ও Cancel করা সব অর্ডার এখানে সংরক্ষিত থাকে',
          noHistoryOrders: 'হিস্টোরিতে এখনো কোনো অর্ডার নেই।',
          menuSectionTitle: '৪. মেনু, দাম ও ছবি পেজ',
          menuSectionSub: 'নতুন সুপ যোগ করুন, ছবি বদলান বা স্টক নিয়ন্ত্রণ করুন',
          locationSectionTitle: '৫. লাইভ লোকেশন, দোকানের ছবি ও পেমেন্ট',
          locationSectionSub: 'কার্টের ম্যাপ অবস্থান, ব্যানার ছবি এবং ইজিপ্যাসা/জ্যাজক্যাশ নম্বর',
          navUsers: '১. ইউজার',
          navOrders: '২. লাইভ অর্ডার',
          navHistory: '৩. হিস্টোরি',
          navMenu: '৪. মেনু',
          navLocation: '৫. লোকেশন',
          customers: 'মোট ইউজার / কাস্টমার',
          customersSub: 'ইউনিক মোবাইল নম্বর',
          totalOrders: 'মোট অর্ডার',
          buyersViewText: 'জন অর্ডার দিয়েছেন · দেখুন',
          activeQueue: 'বাকি অর্ডার (প্যানেল)',
          revenue: 'মোট বিক্রয়',
          menuStock: 'মেনু আইটেম',
          all: 'সব',
          readyBtn: 'Ready',
          cancelBtn: 'Cancel',
          restoreBtn: 'পেন্ডিং-এ ফেরত',
          deleteOrderBtn: 'ডিলিট',
          deletingBtn: 'মুছছে...',
          clearHistoryBtn: 'সব ডিলিট করুন',
          confirmClearHistoryBtn: 'নিশ্চিত সব ডিলিট?',
          servingLabel: 'পরিমাণ / সাইজ (ঐচ্ছিক)',
          servingPlaceholder: 'যেমন: ১ বাটি / ফুল / হাফ (ফাঁকা রাখা যাবে)',
          editSizeBtn: 'সাইজ',
          clearMlBtn: 'সব ডিফল্ট ml মুছুন',
          clearingMlBtn: 'মুছছে...',
          saveBtn: 'সেভ',
          clearBtn: 'মুছুন',
          sizeUpdatedMsg: 'পরিমাণ / সাইজ আপডেট হয়েছে!',
          mlClearedMsg: 'সব ডিফল্ট ml লেখা মুছে ফেলা হয়েছে!',
        }
      : lang === 'ur'
      ? {
          usersSectionTitle: '۱. صارفین اور کسٹمرز',
          usersSectionSub: 'آرڈر کرنے والے منفرد صارفین کی تفصیلات',
          noCustomers: 'ابھی تک کوئی کسٹمر آرڈر نہیں آیا۔',
          ordersCountUnit: 'آرڈرز',
          ordersSectionTitle: '۲. لائیو آرڈر پینل',
          ordersSectionSub: 'صرف باقی آرڈرز — Ready یا Cancel کرنے پر خود بخود ہسٹری میں چلے جائیں گے',
          noActiveOrders: 'اس وقت کوئی باقی آرڈر نہیں ہے۔',
          historySectionTitle: '۳. آرڈر ہسٹری',
          historySectionSub: 'Ready اور Cancel کیے گئے تمام آرڈرز یہاں محفوظ ہیں',
          noHistoryOrders: 'ہسٹری میں ابھی کوئی آرڈر نہیں ہے۔',
          menuSectionTitle: '۴. مینو، قیمتیں اور تصاویر',
          menuSectionSub: 'نیا سوپ شامل کریں، تصویر بدلیں یا اسٹاک اپ ڈیٹ کریں',
          locationSectionTitle: '۵. لائیو لوکیشن، دکان کی تصویر اور ادائیگی',
          locationSectionSub: 'اسٹال کی جگہ، بینر تصویر اور ایزی پیسہ/جیز کیش نمبر',
          navUsers: '۱. صارفین',
          navOrders: '۲. آرڈرز',
          navHistory: '۳. ہسٹری',
          navMenu: '۴. مینو',
          navLocation: '۵. لوکیشن',
          customers: 'کل صارفین / کسٹمرز',
          customersSub: 'منفرد فون نمبرز',
          totalOrders: 'کل آرڈرز',
          buyersViewText: 'صارفین کے آرڈرز دیکھیں',
          activeQueue: 'باقی آرڈرز',
          revenue: 'کل فروخت',
          menuStock: 'مینو آئٹمز',
          all: 'سب',
          readyBtn: 'Ready',
          cancelBtn: 'Cancel',
          restoreBtn: 'واپس پینڈنگ',
          deleteOrderBtn: 'ڈیلٹ کریں',
          deletingBtn: 'حذف ہو رہا ہے...',
          clearHistoryBtn: 'سب ڈیلٹ کریں',
          confirmClearHistoryBtn: 'تصدیق: سب حذف کریں؟',
          servingLabel: 'سائز / مقدار (اختیاری)',
          servingPlaceholder: 'مثلاً: ۱ پیالہ / فل / ہاف (خالی چھوڑ سکتے ہیں)',
          editSizeBtn: 'سائز',
          clearMlBtn: 'تمام ڈیفالٹ ml ہٹائیں',
          clearingMlBtn: 'ہٹایا جا رہا ہے...',
          saveBtn: 'محفوظ',
          clearBtn: 'ہٹائیں',
          sizeUpdatedMsg: 'سائز / مقدار اپ ڈیٹ ہو گئی!',
          mlClearedMsg: 'تمام ڈیفالٹ ml ہٹا دیے گئے!',
        }
      : {
          usersSectionTitle: '1. Users & Customers',
          usersSectionSub: 'Unique buyers and summary metrics from live orders',
          noCustomers: 'No customers have placed an order yet.',
          ordersCountUnit: 'orders',
          ordersSectionTitle: '2. Live Orders Panel',
          ordersSectionSub: 'Remaining active orders — marking Ready or Cancel moves them to Order History',
          noActiveOrders: 'No pending orders remaining right now.',
          historySectionTitle: '3. Order History',
          historySectionSub: 'All Ready and Cancelled orders are moved here automatically',
          noHistoryOrders: 'No orders in history yet.',
          menuSectionTitle: '4. Menu & Pricing',
          menuSectionSub: 'Update soup photos, stock status, or publish new bowls',
          locationSectionTitle: '5. Live Location, Shop Photo & Payment',
          locationSectionSub: 'Update stall map pin, shop banner, and Easypaisa/JazzCash numbers',
          navUsers: '1. Users',
          navOrders: '2. Live Orders',
          navHistory: '3. History',
          navMenu: '4. Menu',
          navLocation: '5. Location',
          customers: 'Total Customers',
          customersSub: 'Unique buyers',
          totalOrders: 'Total Orders',
          buyersViewText: 'buyers · View all',
          activeQueue: 'Remaining Orders',
          revenue: 'Total Sales',
          menuStock: 'Menu Items',
          all: 'All',
          readyBtn: 'Ready',
          cancelBtn: 'Cancel',
          restoreBtn: 'Move Back',
          deleteOrderBtn: 'Delete',
          deletingBtn: 'Deleting...',
          clearHistoryBtn: 'Clear History',
          confirmClearHistoryBtn: 'Confirm Delete All?',
          servingLabel: 'Serving / Size (Optional)',
          servingPlaceholder: 'e.g. 1 Bowl / Full / Half (leave blank if none)',
          editSizeBtn: 'Size',
          clearMlBtn: 'Clear default "ml"',
          clearingMlBtn: 'Clearing...',
          saveBtn: 'Save',
          clearBtn: 'Clear',
          sizeUpdatedMsg: 'Serving size updated!',
          mlClearedMsg: 'Default "ml" labels cleared!',
        };

  return (
    <>
      <div
        className="min-h-screen bg-[#FAF9F6] text-zinc-900 print:hidden"
        dir={lang === 'ur' ? 'rtl' : 'ltr'}
      >
      <header className="bg-white border-b border-stone-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h1 className="text-base sm:text-lg font-bold whitespace-nowrap">
              {t.adminConsoleTitle}
            </h1>
            <span className="text-xs text-zinc-500 hidden sm:inline">
              · {draftShop.isOpen ? t.stallOpen : t.stallClosed}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSoundEnabled((prev) => !prev)}
              className="px-3 py-2 text-xs font-medium bg-[#F3F1EC] text-zinc-900 rounded-lg hover:bg-stone-200/70 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-amber-700" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-zinc-500" />
              )}
              <span className="hidden sm:inline">{soundEnabled ? 'Sound On' : 'Muted'}</span>
            </button>
            <button
              type="button"
              onClick={onExit}
              className="px-3.5 py-2 text-xs font-medium bg-[#F3F1EC] text-zinc-900 rounded-lg hover:bg-stone-200/70 transition-colors cursor-pointer whitespace-nowrap"
            >
              {t.backToStorefront}
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="px-3.5 py-2 text-xs font-medium bg-zinc-900 text-white rounded-lg hover:bg-zinc-800 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t.signOut}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-10">
        {latestOrderBanner && (
          <div className="bg-amber-50 border border-amber-300 text-amber-950 rounded-xl px-4 py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium">
              <Bell className="w-4 h-4 text-amber-700 shrink-0" />
              <span>New Order Received: {latestOrderBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setLatestOrderBanner(null)}
              className="text-xs font-semibold text-amber-900 hover:underline cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Quick Serial Section Jump Bar & Live Screen ON/OFF Control */}
        <div className="bg-white border border-stone-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
          <nav
            aria-label="Admin sections"
            className="flex flex-wrap items-center gap-1.5"
          >
            <a
              href="#admin-users"
              className="px-3 py-1.5 text-xs font-semibold bg-[#F3F1EC] hover:bg-stone-200 text-zinc-900 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {labels.navUsers} ({adminSummary.uniqueCustomers})
            </a>
            <a
              href="#admin-orders"
              className="px-3 py-1.5 text-xs font-semibold bg-[#F3F1EC] hover:bg-stone-200 text-zinc-900 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {labels.navOrders} ({activeLiveOrders.length})
            </a>
            <a
              href="#admin-history"
              className="px-3 py-1.5 text-xs font-semibold bg-[#F3F1EC] hover:bg-stone-200 text-zinc-900 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {labels.navHistory} ({historyOrders.length})
            </a>
            <a
              href="#admin-menu"
              className="px-3 py-1.5 text-xs font-semibold bg-[#F3F1EC] hover:bg-stone-200 text-zinc-900 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {labels.navMenu} ({menuItems.length})
            </a>
            <a
              href="#admin-location"
              className="px-3 py-1.5 text-xs font-semibold bg-[#F3F1EC] hover:bg-stone-200 text-zinc-900 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {labels.navLocation}
            </a>
          </nav>

          <div className="flex flex-wrap items-center gap-2">
            {!hasFirestoreMenu && (
              <button
                type="button"
                onClick={handlePublishStarterMenu}
                disabled={seedingMenu}
                className="px-3.5 py-2 text-xs font-semibold bg-amber-700 text-white rounded-lg hover:bg-amber-800 transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${seedingMenu ? 'animate-spin' : ''}`} />
                <span>Publish Starter Menu</span>
              </button>
            )}

            <button
              type="button"
              disabled={togglingLiveScreen}
              onClick={handleToggleLiveOrderBoard}
              title={t.adminLiveScreenDesc}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
                draftShop.showLiveOrderBoard
                  ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                  : 'bg-zinc-900 hover:bg-zinc-800 text-white'
              }`}
            >
              {draftShop.showLiveOrderBoard ? (
                <Eye className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <EyeOff className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>
                {t.adminLiveScreenLabel}:{' '}
                {draftShop.showLiveOrderBoard ? t.adminLiveScreenOn : t.adminLiveScreenOff}
              </span>
            </button>
          </div>
        </div>

        {/* SECTION 1 (TOP): Users, Customers & Overview Summary */}
        <section id="admin-users" className="space-y-4">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-zinc-900">{labels.usersSectionTitle}</h2>
            <p className="text-xs text-zinc-500">{labels.usersSectionSub}</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <div className="bg-white border border-stone-200 rounded-xl p-4 flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2 text-xs font-medium text-zinc-500">
                <span>{labels.customers}</span>
                <Users className="w-4 h-4 text-amber-700 shrink-0" />
              </div>
              <div>
                <p className="text-2xl font-mono-nums font-bold text-zinc-900" dir="ltr">
                  {adminSummary.uniqueCustomers}
                </p>
                <p className="text-[11px] text-zinc-500 mt-0.5">{labels.customersSub}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                document.getElementById('admin-orders')?.scrollIntoView({
                  behavior: 'smooth',
                  block: 'start',
                });
              }}
              className="text-start bg-white border border-stone-200 hover:border-amber-700/70 rounded-xl p-4 flex flex-col justify-between gap-2 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2 text-xs font-medium text-zinc-500 w-full">
                <span>{labels.totalOrders}</span>
                <ShoppingBag className="w-4 h-4 text-amber-700 shrink-0" />
              </div>
              <div>
                <p className="text-2xl font-mono-nums font-bold text-zinc-900" dir="ltr">
                  {adminSummary.totalOrders}
                </p>
                <p className="text-[11px] font-medium text-amber-800 mt-0.5">
                  {adminSummary.uniqueCustomers} {labels.buyersViewText}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                document.getElementById('admin-orders')?.scrollIntoView({
                  behavior: 'smooth',
                  block: 'start',
                });
              }}
              className="text-start bg-white border border-stone-200 hover:border-amber-700/70 rounded-xl p-4 flex flex-col justify-between gap-2 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2 text-xs font-medium text-zinc-500 w-full">
                <span>{labels.activeQueue}</span>
                <Clock className="w-4 h-4 text-amber-700 shrink-0" />
              </div>
              <div>
                <p className="text-2xl font-mono-nums font-bold text-amber-800" dir="ltr">
                  {activeLiveOrders.length}
                </p>
                <p className="text-[11px] text-zinc-500 mt-0.5 font-mono-nums" dir="ltr">
                  {adminSummary.readyCount} ready · {adminSummary.cancelledCount} cancel
                </p>
              </div>
            </button>

            <div className="bg-white border border-stone-200 rounded-xl p-4 flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2 text-xs font-medium text-zinc-500">
                <span>{labels.revenue}</span>
                <Banknote className="w-4 h-4 text-emerald-700 shrink-0" />
              </div>
              <div>
                <p className="text-2xl font-mono-nums font-bold text-emerald-800" dir="ltr">
                  {t.currency} {adminSummary.totalRevenuePkr}
                </p>
                <p className="text-[11px] text-zinc-500 mt-0.5">
                  {draftShop.isOpen ? t.stallOpen : t.stallClosed}
                </p>
              </div>
            </div>

            <div className="col-span-2 sm:col-span-1 bg-white border border-stone-200 rounded-xl p-4 flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2 text-xs font-medium text-zinc-500">
                <span>{labels.menuStock}</span>
                <Utensils className="w-4 h-4 text-zinc-700 shrink-0" />
              </div>
              <div>
                <p className="text-2xl font-mono-nums font-bold text-zinc-900" dir="ltr">
                  {adminSummary.inStockMenuCount}/{menuItems.length}
                </p>
                <p className="text-[11px] text-zinc-500 mt-0.5">In stock</p>
              </div>
            </div>
          </div>

          {separateCustomerOrders.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-xl px-5 py-6 text-xs text-zinc-500">
              {labels.noCustomers}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {separateCustomerOrders.slice(0, 18).map((entry) => (
                <div
                  key={entry.id}
                  className="bg-white border border-stone-200 rounded-xl px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-zinc-900 truncate">{entry.name}</p>
                    <p className="text-xs font-mono-nums text-zinc-500 truncate" dir="ltr">
                      {entry.phone}
                    </p>
                  </div>
                  <div className="text-end shrink-0">
                    <p className="text-xs font-mono-nums font-bold text-amber-800" dir="ltr">
                      {t.currency} {entry.totalPkr}
                    </p>
                    <p className="text-[11px] font-mono-nums text-zinc-500" dir="ltr">
                      {entry.orderCode} · {entry.status}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* SECTION 2 (BELOW USERS): Active Live Orders Only (Ready/Cancel move to History) */}
        <section id="admin-orders" className="pt-8 border-t border-stone-200 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-zinc-900">
                {labels.ordersSectionTitle}{' '}
                <span className="font-mono-nums text-amber-800" dir="ltr">
                  ({activeLiveOrders.length})
                </span>
              </h2>
              <p className="text-xs text-zinc-500">{labels.ordersSectionSub}</p>
            </div>

            <a
              href="#admin-history"
              className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-white border border-stone-200 hover:bg-stone-50 text-zinc-900 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <History className="w-3.5 h-3.5 text-amber-700 shrink-0" />
              <span>
                {labels.navHistory} ({historyOrders.length})
              </span>
            </a>
          </div>

          {activeLiveOrders.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-xl p-10 text-center text-sm text-zinc-500">
              {labels.noActiveOrders}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {activeLiveOrders.map((order) => (
                <div
                  key={order.id}
                  className="bg-white border border-stone-200 rounded-xl p-4 flex flex-col justify-between gap-3.5"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="text-sm font-mono-nums font-bold text-zinc-900">
                            {order.orderCode}
                          </p>
                          {order.receiptPin && (
                            <span
                              className="px-1.5 py-0.5 text-[11px] font-mono-nums font-bold bg-amber-50 text-amber-900 border border-amber-300 rounded"
                              dir="ltr"
                            >
                              PIN #{order.receiptPin}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-zinc-600 mt-0.5 truncate">
                          {order.customerName} · {order.customerPhone}
                        </p>
                      </div>
                      <span className="text-xs font-mono-nums font-bold text-amber-800 whitespace-nowrap shrink-0">
                        PKR {order.totalPkr}
                      </span>
                    </div>

                    {order.deliveryNote && (
                      <p className="text-[11px] text-zinc-600 bg-[#FAF9F6] border border-stone-100 rounded-lg px-2.5 py-1.5 line-clamp-2">
                        {order.deliveryNote}
                      </p>
                    )}

                    <div className="space-y-1 pt-0.5">
                      {order.items.map((item, idx) => (
                        <div key={`${order.id}_${idx}`} className="text-xs text-zinc-800">
                          <span className="font-semibold">
                            {item.qty}x {item.name}
                          </span>{' '}
                          <span className="text-[11px] text-zinc-500">
                            ({item.spiceLevel}
                            {item.toppings.length ? ` · ${item.toppings.join(', ')}` : ''})
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="pt-2 border-t border-stone-100 flex items-center justify-between gap-2 text-[11px] text-zinc-600">
                      <span className="truncate">
                        <strong className="text-zinc-900">{order.paymentMethod}</strong>
                      </span>
                      <span className="font-mono-nums truncate" dir="ltr">
                        {order.paymentReference}
                      </span>
                    </div>
                  </div>

                  {/* Print & Download PNG Row (Copy removed per request) */}
                  <div className="pt-2.5 border-t border-stone-100 grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => handlePrintOrderReceipt(order)}
                      className="px-2.5 py-1.5 rounded-md text-[11px] font-semibold bg-zinc-900 hover:bg-zinc-800 text-white inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Printer className="w-3 h-3 shrink-0" />
                      <span className="truncate">{t.printReceiptBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadOrderPng(order)}
                      className="px-2.5 py-1.5 rounded-md text-[11px] font-semibold bg-amber-700 hover:bg-amber-800 text-white inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Download className="w-3 h-3 shrink-0" />
                      <span className="truncate">PNG</span>
                    </button>
                  </div>

                  {/* Ready / Cancel -> Immediately moves order out of Live Orders into History */}
                  <div className="pt-2.5 border-t border-stone-100 grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleUpdateOrderStatus(order.id, 'ready')}
                      className="px-2.5 py-2 rounded-md text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{labels.readyBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdateOrderStatus(order.id, 'cancelled')}
                      className="px-2.5 py-2 rounded-md text-xs font-semibold bg-[#F3F1EC] hover:bg-red-50 hover:text-red-800 text-zinc-700 transition-colors cursor-pointer"
                    >
                      {labels.cancelBtn}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* SECTION 3 (BELOW LIVE ORDERS): Order History (Ready & Cancelled Orders) */}
        <section id="admin-history" className="pt-8 border-t border-stone-200 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-zinc-900">
                {labels.historySectionTitle}{' '}
                <span className="font-mono-nums text-zinc-600" dir="ltr">
                  ({historyOrders.length})
                </span>
              </h2>
              <p className="text-xs text-zinc-500">{labels.historySectionSub}</p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: `${labels.all} (${historyOrders.length})` },
                  { id: 'ready', label: `Ready (${adminSummary.readyCount})` },
                  { id: 'cancelled', label: `Cancelled (${adminSummary.cancelledCount})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setHistoryFilter(tab.id);
                    setConfirmClearHistory(false);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    historyFilter === tab.id
                      ? 'bg-zinc-900 text-white border-zinc-900'
                      : 'bg-white text-zinc-700 border-stone-200 hover:bg-stone-50'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
              {filteredHistoryOrders.length > 0 && (
                <button
                  type="button"
                  disabled={clearingHistory}
                  onClick={handleClearFilteredHistory}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                    confirmClearHistory
                      ? 'bg-red-700 text-white border-red-700 hover:bg-red-800'
                      : 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                  }`}
                >
                  <Trash2 className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {clearingHistory
                      ? labels.deletingBtn
                      : confirmClearHistory
                      ? labels.confirmClearHistoryBtn
                      : labels.clearHistoryBtn}
                  </span>
                </button>
              )}
            </div>
          </div>

          {filteredHistoryOrders.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-xl p-8 text-center text-sm text-zinc-500">
              {labels.noHistoryOrders}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredHistoryOrders.map((order) => {
                const isCancelled = order.status === 'cancelled';
                return (
                  <div
                    key={order.id}
                    className="bg-white border border-stone-200 rounded-xl p-4 flex flex-col justify-between gap-3.5"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-sm font-mono-nums font-bold text-zinc-900">
                              {order.orderCode}
                            </p>
                            <span
                              className={`px-1.5 py-0.5 text-[11px] font-semibold rounded border ${
                                isCancelled
                                  ? 'bg-red-50 text-red-800 border-red-200'
                                  : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              }`}
                            >
                              {isCancelled ? 'Cancelled' : 'Ready'}
                            </span>
                            {order.receiptPin && (
                              <span
                                className="px-1.5 py-0.5 text-[11px] font-mono-nums font-bold bg-amber-50 text-amber-900 border border-amber-300 rounded"
                                dir="ltr"
                              >
                                PIN #{order.receiptPin}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-zinc-600 mt-0.5 truncate">
                            {order.customerName} · {order.customerPhone}
                          </p>
                        </div>
                        <span className="text-xs font-mono-nums font-bold text-amber-800 whitespace-nowrap shrink-0">
                          PKR {order.totalPkr}
                        </span>
                      </div>

                      <div className="space-y-1 pt-0.5">
                        {order.items.map((item, idx) => (
                          <div key={`${order.id}_${idx}`} className="text-xs text-zinc-800">
                            <span className="font-semibold">
                              {item.qty}x {item.name}
                            </span>{' '}
                            <span className="text-[11px] text-zinc-500">
                              ({item.spiceLevel}
                              {item.toppings.length ? ` · ${item.toppings.join(', ')}` : ''})
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="pt-2 border-t border-stone-100 flex items-center justify-between gap-2 text-[11px] text-zinc-600">
                        <span className="truncate">
                          <strong className="text-zinc-900">{order.paymentMethod}</strong>
                        </span>
                        <span className="font-mono-nums truncate" dir="ltr">
                          {order.paymentReference}
                        </span>
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-stone-100 grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => handlePrintOrderReceipt(order)}
                        className="px-2.5 py-1.5 rounded-md text-[11px] font-semibold bg-zinc-900 hover:bg-zinc-800 text-white inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Printer className="w-3 h-3 shrink-0" />
                        <span className="truncate">{t.printReceiptBtn}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadOrderPng(order)}
                        className="px-2.5 py-1.5 rounded-md text-[11px] font-semibold bg-amber-700 hover:bg-amber-800 text-white inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Download className="w-3 h-3 shrink-0" />
                        <span className="truncate">PNG</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleUpdateOrderStatus(order.id, 'pending')}
                        className="py-1.5 px-2.5 rounded-md text-[11px] font-medium bg-[#F3F1EC] hover:bg-stone-200 text-zinc-700 inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3 shrink-0" />
                        <span className="truncate">{labels.restoreBtn}</span>
                      </button>
                      <button
                        type="button"
                        disabled={deletingOrderId === order.id}
                        onClick={() => handleDeleteHistoryOrder(order.id)}
                        className="py-1.5 px-2.5 rounded-md text-[11px] font-semibold bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 inline-flex items-center justify-center gap-1 transition-colors cursor-pointer disabled:opacity-60"
                      >
                        <Trash2 className="w-3 h-3 shrink-0" />
                        <span className="truncate">
                          {deletingOrderId === order.id
                            ? labels.deletingBtn
                            : labels.deleteOrderBtn}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* SECTION 3 (BELOW ORDERS): Menu & Pricing */}
        <section id="admin-menu" className="pt-8 border-t border-stone-200 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-zinc-900">{labels.menuSectionTitle}</h2>
              <p className="text-xs text-zinc-500">{labels.menuSectionSub}</p>
            </div>
            {menuItems.some((item) => /^\d+\s*ml$/i.test(item.servingSize.trim())) && (
              <button
                type="button"
                disabled={clearingDefaultMl}
                onClick={handleClearDefaultMlLabels}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto shrink-0 disabled:opacity-60"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{clearingDefaultMl ? labels.clearingMlBtn : labels.clearMlBtn}</span>
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 space-y-4">
              {menuFeedback && (
                <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                  {menuFeedback}
                </p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {[...menuItems]
                  .sort((a, b) => a.pricePkr - b.pricePkr)
                  .map((item) => {
                    const isEditingPhoto = editingImageItemId === item.id;
                    const isEditingServing = editingServingItemId === item.id;
                    return (
                      <div
                        key={item.id}
                        className="bg-white border border-stone-200 rounded-xl overflow-hidden flex flex-col justify-between"
                      >
                        <div>
                          <div className="aspect-[16/10] bg-stone-100 overflow-hidden relative">
                            <ResolvedImage
                              srcRef={item.imageUrl}
                              fallback={SOUP_IMAGES[item.imageKey] || SOUP_IMAGES.classic_yakhni}
                              alt={item.nameEn}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="p-3.5 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              {item.servingSize.trim() ? (
                                <span className="text-[11px] font-medium text-zinc-600">
                                  {item.servingSize}
                                </span>
                              ) : (
                                <span className="text-[11px] text-zinc-400">—</span>
                              )}
                              <span
                                className="text-xs font-mono-nums font-bold text-amber-800"
                                dir="ltr"
                              >
                                PKR {item.pricePkr}
                              </span>
                            </div>
                            <p className="text-sm font-semibold text-zinc-900 truncate">
                              {item.nameEn}
                            </p>
                            <p className="text-xs text-zinc-500 truncate">{item.nameBn}</p>
                          </div>
                        </div>

                        <div className="px-3.5 pb-3.5 space-y-2.5">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                if (isEditingPhoto) {
                                  setEditingImageItemId(null);
                                  setEditingImageUrlDraft('');
                                } else {
                                  setEditingImageItemId(item.id);
                                  setEditingImageUrlDraft(
                                    item.imageUrl?.startsWith('media:') ? '' : item.imageUrl || ''
                                  );
                                  setEditingServingItemId(null);
                                }
                              }}
                              className="px-2 py-1.5 rounded-lg text-xs font-medium bg-[#F3F1EC] hover:bg-stone-200 text-zinc-800 inline-flex items-center gap-1 cursor-pointer shrink-0"
                            >
                              <ImagePlus className="w-3.5 h-3.5 text-amber-800" />
                              <span>Photo</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (isEditingServing) {
                                  setEditingServingItemId(null);
                                  setEditingServingDraft('');
                                } else {
                                  setEditingServingItemId(item.id);
                                  setEditingServingDraft(item.servingSize || '');
                                  setEditingImageItemId(null);
                                }
                              }}
                              className={`px-2 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 cursor-pointer shrink-0 ${
                                isEditingServing
                                  ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                  : 'bg-[#F3F1EC] hover:bg-stone-200 text-zinc-800'
                              }`}
                            >
                              <Pencil className="w-3 h-3 text-amber-800" />
                              <span>{labels.editSizeBtn}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleItemAvailability(item)}
                              className={`flex-1 px-2 py-1.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap ${
                                item.available
                                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                  : 'bg-stone-100 text-zinc-600 border border-stone-200'
                              }`}
                            >
                              {item.available ? 'In Stock' : 'Sold Out'}
                            </button>
                            {hasFirestoreMenu && (
                              <button
                                type="button"
                                onClick={() => handleDeleteMenuItem(item.id)}
                                aria-label="Delete item"
                                className="p-1.5 text-zinc-400 hover:text-red-700 cursor-pointer shrink-0"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>

                          {isEditingServing && (
                            <div className="pt-2.5 border-t border-stone-100 space-y-2">
                              <input
                                type="text"
                                maxLength={40}
                                value={editingServingDraft}
                                onChange={(e) => setEditingServingDraft(e.target.value)}
                                placeholder={labels.servingPlaceholder}
                                className="w-full px-2.5 py-1.5 text-xs border border-stone-200 rounded-lg"
                              />
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={savingServingItemId === item.id}
                                  onClick={() =>
                                    handleSaveItemServingSize(item, editingServingDraft)
                                  }
                                  className="flex-1 px-2.5 py-1.5 text-xs font-semibold bg-zinc-900 text-white rounded-lg hover:bg-zinc-800 cursor-pointer disabled:opacity-60"
                                >
                                  {labels.saveBtn}
                                </button>
                                {(item.servingSize.trim() || editingServingDraft.trim()) && (
                                  <button
                                    type="button"
                                    disabled={savingServingItemId === item.id}
                                    onClick={() => handleSaveItemServingSize(item, '')}
                                    className="px-2.5 py-1.5 text-xs font-medium bg-red-50 text-red-700 border border-red-200 rounded-lg hover:bg-red-100 cursor-pointer shrink-0 disabled:opacity-60"
                                  >
                                    {labels.clearBtn}
                                  </button>
                                )}
                              </div>
                            </div>
                          )}

                          {isEditingPhoto && (
                            <div className="pt-2.5 border-t border-stone-100 space-y-2">
                              <div className="flex items-center gap-1.5">
                                <label className="px-2.5 py-1.5 text-xs font-semibold bg-[#F3F1EC] hover:bg-stone-200 text-zinc-900 rounded-lg inline-flex items-center gap-1 cursor-pointer shrink-0">
                                  <Upload className="w-3 h-3 text-amber-800" />
                                  <span>
                                    {uploadingItemPhotoId === item.id ? 'Uploading...' : 'Upload'}
                                  </span>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    disabled={uploadingItemPhotoId === item.id}
                                    onChange={(e) => handleUploadItemPhoto(item, e)}
                                    className="hidden"
                                  />
                                </label>
                                <input
                                  type="url"
                                  dir="ltr"
                                  value={editingImageUrlDraft}
                                  onChange={(e) => setEditingImageUrlDraft(e.target.value)}
                                  placeholder="https://..."
                                  className="w-full min-w-0 px-2.5 py-1.5 text-xs border border-stone-200 rounded-lg"
                                />
                              </div>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleSaveItemImageUrl(item, editingImageUrlDraft)}
                                  className="flex-1 px-2.5 py-1.5 text-xs font-semibold bg-zinc-900 text-white rounded-lg hover:bg-zinc-800 cursor-pointer"
                                >
                                  Save Link
                                </button>
                                {item.imageUrl && (
                                  <button
                                    type="button"
                                    onClick={() => handleSaveItemImageUrl(item, '')}
                                    className="px-2.5 py-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-900 cursor-pointer shrink-0"
                                  >
                                    Default
                                  </button>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

            <form
              onSubmit={handleAddMenuItem}
              className="lg:col-span-4 bg-white border border-stone-200 rounded-xl p-5 space-y-3.5 h-fit"
            >
              <div className="flex items-center gap-2 pb-2 border-b border-stone-100">
                <Utensils className="w-4 h-4 text-amber-700" />
                <h3 className="text-sm font-bold text-zinc-900">Add Soup to Menu</h3>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Title (English)
                </label>
                <input
                  type="text"
                  required
                  value={newNameEn}
                  onChange={(e) => setNewNameEn(e.target.value)}
                  placeholder="e.g. Garlic Pepper Bone Broth"
                  className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Title (Bengali)
                </label>
                <input
                  type="text"
                  value={newNameBn}
                  onChange={(e) => setNewNameBn(e.target.value)}
                  placeholder="যেমন: রসুনের গোলমরিচ চিকেন সুপ"
                  className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Title (Urdu)
                </label>
                <input
                  type="text"
                  dir="rtl"
                  value={newNameUr}
                  onChange={(e) => setNewNameUr(e.target.value)}
                  placeholder="لہسن کالی مرچ چکن سوپ"
                  className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Price (PKR)
                  </label>
                  <input
                    type="number"
                    min="20"
                    max="50000"
                    required
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono-nums border border-stone-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    {labels.servingLabel}
                  </label>
                  <input
                    type="text"
                    maxLength={40}
                    value={newServing}
                    onChange={(e) => setNewServing(e.target.value)}
                    placeholder={labels.servingPlaceholder}
                    className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Description
                </label>
                <input
                  type="text"
                  value={newDescEn}
                  onChange={(e) => setNewDescEn(e.target.value)}
                  placeholder="Short description..."
                  className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Fallback Photo Style
                </label>
                <select
                  value={newImageKey}
                  onChange={(e) => setNewImageKey(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg bg-white"
                >
                  <option value="classic_yakhni">Classic Golden Yakhni</option>
                  <option value="hot_sour">Hot & Sour Chili</option>
                  <option value="chicken_corn">Velvet Chicken Corn</option>
                  <option value="shahi_special">Shahi Egg & Papri</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-zinc-700">
                  Upload Photo or Paste Link (Optional)
                </label>
                <div className="flex items-center gap-2">
                  <label className="px-3 py-2 text-xs font-semibold bg-[#F3F1EC] hover:bg-stone-200 text-zinc-900 rounded-lg inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5 text-amber-800" />
                    <span>{uploadingNewMenuPhoto ? 'Uploading...' : 'Upload Photo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingNewMenuPhoto}
                      onChange={handleUploadNewMenuPhoto}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="url"
                    dir="ltr"
                    value={newImageUrl.startsWith('media:') ? '' : newImageUrl}
                    onChange={(e) => setNewImageUrl(e.target.value)}
                    placeholder={
                      newImageUrl.startsWith('media:')
                        ? 'Uploaded photo attached'
                        : 'https://... image link'
                    }
                    className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg"
                  />
                </div>
                {newImageUrl && (
                  <div className="w-24 h-16 rounded-lg overflow-hidden border border-stone-200 bg-stone-100">
                    <ResolvedImage
                      srcRef={newImageUrl}
                      fallback={SOUP_IMAGES[newImageKey] || SOUP_IMAGES.classic_yakhni}
                      alt="Preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 text-sm font-semibold bg-amber-700 text-white rounded-lg hover:bg-amber-800 inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Soup Item</span>
              </button>
            </form>
          </div>
        </section>

        {/* SECTION 4 (BOTTOM): Live Location, Shop Photo & Payment */}
        <section id="admin-location" className="pt-8 border-t border-stone-200 space-y-4">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-zinc-900">{labels.locationSectionTitle}</h2>
            <p className="text-xs text-zinc-500">{labels.locationSectionSub}</p>
          </div>
          <form onSubmit={handleSaveShop} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-4">
              <div className="bg-white border border-stone-200 rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-zinc-900 flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-amber-700" />
                      <span>Click Map or Use GPS to Move Cart</span>
                    </h3>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      Customers see this pin live on their storefront map.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleUseMyGPS}
                    className="px-3.5 py-2 text-xs font-semibold bg-amber-700 text-white rounded-lg hover:bg-amber-800 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Crosshair className="w-3.5 h-3.5" />
                    <span>Use My GPS</span>
                  </button>
                </div>

                <LiveVendorMap
                  shop={draftShop}
                  lang="en"
                  t={t}
                  interactiveAdmin
                  onPickLocation={(lat, lng) =>
                    setDraftShop((prev) => ({
                      ...prev,
                      lat: Number(lat.toFixed(6)),
                      lng: Number(lng.toFixed(6)),
                    }))
                  }
                />

                <div className="flex flex-wrap gap-2">
                  {PK_STREET_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        setDraftShop((prev) => ({
                          ...prev,
                          city: preset.city,
                          landmark: preset.landmark,
                          landmarkBn: preset.landmarkBn,
                          landmarkUr: preset.landmarkUr,
                          lat: preset.lat,
                          lng: preset.lng,
                        }))
                      }
                      className="px-3 py-1.5 text-xs font-medium bg-[#F3F1EC] hover:bg-stone-200 text-zinc-800 rounded-lg cursor-pointer"
                    >
                      {preset.city}: {preset.landmark.split(',')[0]}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-stone-200 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-stone-100">
                <span className="text-sm font-semibold text-zinc-900">Cart Open for Orders</span>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftShop.isOpen}
                    onChange={(e) =>
                      setDraftShop((prev) => ({ ...prev, isOpen: e.target.checked }))
                    }
                    className="w-4 h-4 accent-amber-700"
                  />
                  <span className="text-xs font-medium text-zinc-700">
                    {draftShop.isOpen ? 'Open' : 'Closed'}
                  </span>
                </label>
              </div>

              <div className="flex items-center justify-between pb-3 border-b border-stone-100">
                <span className="text-sm font-semibold text-zinc-900">{t.adminLiveScreenLabel}</span>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftShop.showLiveOrderBoard}
                    onChange={(e) =>
                      setDraftShop((prev) => ({
                        ...prev,
                        showLiveOrderBoard: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 accent-emerald-700"
                  />
                  <span className="text-xs font-medium text-zinc-700">
                    {draftShop.showLiveOrderBoard ? t.adminLiveScreenOn : t.adminLiveScreenOff}
                  </span>
                </label>
              </div>

              {/* Shop Banner Photo Upload or Image Link */}
              <div className="pb-3 border-b border-stone-100 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-zinc-900">
                    Shop Banner Photo / Link (দোকানের ছবি বা লিংক)
                  </span>
                  {draftShop.heroImageUrl && (
                    <button
                      type="button"
                      disabled={uploadingShopPhoto}
                      onClick={handleResetShopPhoto}
                      className="text-[11px] font-medium text-zinc-600 hover:text-zinc-900 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Default</span>
                    </button>
                  )}
                </div>

                <div className="aspect-[16/7] rounded-lg overflow-hidden border border-stone-200 bg-zinc-900">
                  <ResolvedImage
                    srcRef={draftShop.heroImageUrl}
                    fallback={HERO_IMAGE}
                    alt={draftShop.stallName}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="px-3 py-2 text-xs font-semibold bg-[#F3F1EC] hover:bg-stone-200 text-zinc-900 rounded-lg inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5 text-amber-800" />
                    <span>{uploadingShopPhoto ? 'Uploading...' : 'Upload Photo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingShopPhoto}
                      onChange={handleUploadShopPhoto}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="url"
                    dir="ltr"
                    value={
                      draftShop.heroImageUrl?.startsWith('media:')
                        ? ''
                        : draftShop.heroImageUrl || ''
                    }
                    onChange={(e) =>
                      setDraftShop((prev) => ({ ...prev, heroImageUrl: e.target.value }))
                    }
                    placeholder={
                      draftShop.heroImageUrl?.startsWith('media:')
                        ? 'Uploaded photo active (or paste https:// link)'
                        : 'Paste photo link (https://...)'
                    }
                    className="flex-1 min-w-[160px] px-3 py-2 text-xs border border-stone-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Latitude</label>
                  <input
                    type="number"
                    step="0.000001"
                    value={draftShop.lat}
                    onChange={(e) =>
                      setDraftShop((prev) => ({ ...prev, lat: Number(e.target.value) }))
                    }
                    className="w-full px-3 py-2 text-xs font-mono-nums border border-stone-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Longitude</label>
                  <input
                    type="number"
                    step="0.000001"
                    value={draftShop.lng}
                    onChange={(e) =>
                      setDraftShop((prev) => ({ ...prev, lng: Number(e.target.value) }))
                    }
                    className="w-full px-3 py-2 text-xs font-mono-nums border border-stone-200 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">City</label>
                <input
                  type="text"
                  value={draftShop.city}
                  onChange={(e) => setDraftShop((prev) => ({ ...prev, city: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Landmark (English)
                </label>
                <input
                  type="text"
                  value={draftShop.landmark}
                  onChange={(e) => setDraftShop((prev) => ({ ...prev, landmark: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Landmark (Bengali)
                </label>
                <input
                  type="text"
                  value={draftShop.landmarkBn}
                  onChange={(e) =>
                    setDraftShop((prev) => ({ ...prev, landmarkBn: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Landmark (Urdu)
                </label>
                <input
                  type="text"
                  dir="rtl"
                  value={draftShop.landmarkUr}
                  onChange={(e) =>
                    setDraftShop((prev) => ({ ...prev, landmarkUr: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg"
                />
              </div>

              <div className="pt-2 border-t border-stone-100 grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Easypaisa Number
                  </label>
                  <input
                    type="text"
                    value={draftShop.easypaisaNumber}
                    onChange={(e) =>
                      setDraftShop((prev) => ({ ...prev, easypaisaNumber: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-xs font-mono-nums border border-stone-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Easypaisa Title
                  </label>
                  <input
                    type="text"
                    value={draftShop.easypaisaTitle}
                    onChange={(e) =>
                      setDraftShop((prev) => ({ ...prev, easypaisaTitle: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    JazzCash Number
                  </label>
                  <input
                    type="text"
                    value={draftShop.jazzcashNumber}
                    onChange={(e) =>
                      setDraftShop((prev) => ({ ...prev, jazzcashNumber: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-xs font-mono-nums border border-stone-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    JazzCash Title
                  </label>
                  <input
                    type="text"
                    value={draftShop.jazzcashTitle}
                    onChange={(e) =>
                      setDraftShop((prev) => ({ ...prev, jazzcashTitle: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg"
                  />
                </div>
              </div>

              {shopFeedback && (
                <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                  {shopFeedback}
                </p>
              )}

              <button
                type="submit"
                disabled={savingShop}
                className="w-full py-2.5 px-4 text-sm font-semibold bg-zinc-900 text-white rounded-lg hover:bg-zinc-800 inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{savingShop ? 'Saving...' : 'Save Live Stall & Payment Info'}</span>
              </button>
            </div>
          </form>
        </section>
      </main>
      </div>

      <PrintableReceiptSheet
        receipt={printingReceipt?.receipt ?? null}
        statusLabel={printingReceipt?.statusLabel ?? ''}
        initialPngAsset={printingReceipt?.initialPngAsset ?? null}
        initialSaveStatus={printingReceipt?.initialSaveStatus ?? null}
        lang={lang}
        t={t}
        onClose={() => setPrintingReceipt(null)}
      />
    </>
  );
};
