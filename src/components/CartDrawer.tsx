import React, { useEffect, useState } from 'react';
import { Check, Copy, Download, ExternalLink, Minus, Plus, Printer, Receipt, Share2, ShieldCheck, Trash2, X } from 'lucide-react';
import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { TOPPING_OPTIONS } from '../data/defaults';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { TranslationSet } from '../i18n/translations';
import {
  CartItem,
  CustomerReceipt,
  Lang,
  OrderItemPayload,
  OrderStatusDoc,
  PaymentMethod,
  ShopConfig,
  SpiceLevel,
} from '../types';
import {
  canShareReceipt,
  downloadReceiptPng,
  formatReceiptText,
  GeneratedReceiptImage,
  generateReceiptPin,
  ReceiptSaveStatus,
  shareReceiptFileOrText,
} from '../utils/receipt';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  onUpdateQty: (cartId: string, delta: number) => void;
  onRemoveItem: (cartId: string) => void;
  onOrderCreated: (receipt: CustomerReceipt) => void;
  activeOrderId: string | null;
  activeOrderStatus: OrderStatusDoc | null;
  activeReceipt: CustomerReceipt | null;
  recentReceipts: CustomerReceipt[];
  onSelectReceipt: (receipt: CustomerReceipt) => void;
  onStartNewOrder: () => void;
  onClearActiveOrder: () => void;
  onPrintReceipt: (receipt: CustomerReceipt, statusLabel: string) => void;
  shop: ShopConfig;
  lang: Lang;
  t: TranslationSet;
}

function generateOrderCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 5; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `GG-${suffix}`;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  onClose,
  cart,
  onUpdateQty,
  onRemoveItem,
  onOrderCreated,
  activeOrderId,
  activeOrderStatus,
  activeReceipt,
  recentReceipts,
  onSelectReceipt,
  onStartNewOrder,
  onClearActiveOrder,
  onPrintReceipt,
  shop,
  lang,
  t,
}) => {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryNote, setDeliveryNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('easypaisa');
  const [paymentReference, setPaymentReference] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [pngAsset, setPngAsset] = useState<GeneratedReceiptImage | null>(null);
  const [pngSaveMode, setPngSaveMode] = useState<ReceiptSaveStatus | null>(null);
  const [copiedReceiptText, setCopiedReceiptText] = useState(false);

  useEffect(() => {
    setPngAsset(null);
    setPngSaveMode(null);
    setCopiedReceiptText(false);
  }, [open, activeOrderId]);

  useEffect(() => {
    const currentBlob = pngAsset?.blobUrl;
    return () => {
      if (currentBlob) {
        URL.revokeObjectURL(currentBlob);
      }
    };
  }, [pngAsset?.blobUrl]);

  if (!open) return null;

  const grandTotal = cart.reduce((sum, item) => sum + item.unitTotalPkr * item.qty, 0);

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard fallback silent
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedName = customerName.trim();
    const trimmedPhone = customerPhone.trim();
    const trimmedRef = paymentReference.trim();

    if (trimmedName.length < 2) {
      setErrorMsg(lang === 'bn' ? 'অনুগ্রহ করে আপনার নাম লিখুন।' : lang === 'ur' ? 'براہ کرم اپنا نام درج کریں۔' : 'Please enter your name.');
      return;
    }
    if (trimmedPhone.length < 7) {
      setErrorMsg(lang === 'bn' ? 'সঠিক মোবাইল নম্বর লিখুন।' : lang === 'ur' ? 'درست موبائل نمبر درج کریں۔' : 'Please enter a valid mobile number.');
      return;
    }

    setSubmitting(true);
    const orderId = `ord_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const orderCode = generateOrderCode();
    const receiptPin = generateReceiptPin();
    const resolvedPaymentRef = (
      paymentMethod === 'cash_at_cart' ? 'CASH' : trimmedRef || trimmedPhone
    ).slice(0, 60);
    const cleanedNote = deliveryNote.trim().slice(0, 240);

    const itemsPayload: OrderItemPayload[] = cart.slice(0, 15).map((entry) => {
      const name =
        lang === 'bn'
          ? entry.menuItem.nameBn
          : lang === 'ur'
          ? entry.menuItem.nameUr
          : entry.menuItem.nameEn;
      const toppingNames = entry.toppingIds
        .slice(0, 10)
        .map((id) => {
          const found = TOPPING_OPTIONS.find((opt) => opt.id === id);
          if (!found) return id;
          return lang === 'bn' ? found.labelBn : lang === 'ur' ? found.labelUr : found.labelEn;
        });

      return {
        menuId: entry.menuItem.id.slice(0, 64),
        name: name.slice(0, 120),
        qty: Math.min(50, Math.max(1, entry.qty)),
        unitPricePkr: entry.unitTotalPkr,
        spiceLevel: entry.spiceLevel,
        toppings: toppingNames,
        lineTotalPkr: entry.unitTotalPkr * entry.qty,
      };
    });

    const shopLandmark =
      lang === 'bn' ? shop.landmarkBn : lang === 'ur' ? shop.landmarkUr : shop.landmark;

    const receipt: CustomerReceipt = {
      orderId,
      orderCode,
      receiptPin,
      shopName: t.brandName,
      shopLandmark,
      customerName: trimmedName.slice(0, 80),
      customerPhone: trimmedPhone.slice(0, 20),
      deliveryNote: cleanedNote,
      items: itemsPayload,
      paymentMethod,
      paymentReference: resolvedPaymentRef,
      totalPkr: grandTotal,
      createdAtIso: new Date().toISOString(),
    };

    try {
      const batch = writeBatch(db);
      const orderRef = doc(db, 'orders', orderId);
      const statusRef = doc(db, 'order_status', orderId);

      batch.set(orderRef, {
        orderCode,
        receiptPin,
        customerName: trimmedName.slice(0, 80),
        customerPhone: trimmedPhone.slice(0, 20),
        deliveryNote: cleanedNote,
        items: itemsPayload,
        paymentMethod,
        paymentReference: resolvedPaymentRef,
        totalPkr: grandTotal,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // Zero-PII & anti-fraud public status document (never contains receiptPin or phone)
      batch.set(statusRef, {
        orderCode,
        status: 'pending',
        totalPkr: grandTotal,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
      setSubmitting(false);
      setDeliveryNote('');
      setPaymentReference('');
      onOrderCreated(receipt);
    } catch (err) {
      setSubmitting(false);
      try {
        handleFirestoreError(err, OperationType.WRITE, `orders/${orderId}`);
      } catch (wrapped) {
        setErrorMsg(wrapped instanceof Error ? wrapped.message : 'Failed to place order');
      }
    }
  };

  const effectiveOrderStatus: OrderStatusDoc | null =
    activeOrderStatus ||
    (activeReceipt && activeOrderId === activeReceipt.orderId
      ? {
          id: activeReceipt.orderId,
          orderCode: activeReceipt.orderCode,
          status: 'pending',
          totalPkr: activeReceipt.totalPkr,
        }
      : null);

  const localizedLandmark =
    lang === 'bn' ? shop.landmarkBn : lang === 'ur' ? shop.landmarkUr : shop.landmark;

  const receiptForActions: CustomerReceipt | null =
    activeReceipt && activeOrderId === activeReceipt.orderId
      ? activeReceipt
      : activeOrderId && effectiveOrderStatus
      ? {
          orderId: activeOrderId,
          orderCode: effectiveOrderStatus.orderCode,
          receiptPin: '----',
          shopName: t.brandName,
          shopLandmark: localizedLandmark,
          customerName: '-',
          customerPhone: '-',
          deliveryNote: '',
          items: [],
          paymentMethod: 'cash_at_cart',
          paymentReference: '-',
          totalPkr: effectiveOrderStatus.totalPkr,
          createdAtIso: new Date().toISOString(),
        }
      : null;

  const isShowingCheckout = cart.length > 0;
  const isShowingReceipt = !isShowingCheckout && Boolean(activeOrderId && effectiveOrderStatus);

  return (
    <div
      className="fixed inset-0 z-50 bg-zinc-950/50 backdrop-blur-[2px] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={t.bagTitle}
    >
      <div
        className="w-full max-w-md bg-white h-full flex flex-col border-s border-stone-200"
        dir={lang === 'ur' ? 'rtl' : 'ltr'}
      >
        <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between gap-4 shrink-0">
          <h2 className="text-lg font-bold text-zinc-900">
            {isShowingReceipt ? t.receiptHeader : t.bagTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-lg hover:bg-stone-100 flex items-center justify-center text-zinc-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {isShowingReceipt && activeOrderId && effectiveOrderStatus ? (
            <div className="space-y-4">
              {recentReceipts.length > 1 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wide">
                    {lang === 'bn'
                      ? `আলাদা অর্ডার রিসিটসমূহ (${recentReceipts.length})`
                      : lang === 'ur'
                      ? `الگ الگ آرڈر رسیدیں (${recentReceipts.length})`
                      : `Separate Order Receipts (${recentReceipts.length})`}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {recentReceipts.map((item) => {
                      const selected = item.orderId === activeOrderId;
                      return (
                        <button
                          key={item.orderId}
                          type="button"
                          onClick={() => onSelectReceipt(item)}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-mono-nums font-semibold border transition-colors cursor-pointer ${
                            selected
                              ? 'bg-zinc-900 text-white border-zinc-900'
                              : 'bg-[#FAF9F6] text-zinc-800 border-stone-200 hover:bg-stone-100'
                          }`}
                          dir="ltr"
                        >
                          {item.orderCode} · {t.currency} {item.totalPkr}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Official Anti-Fraud Customer Receipt Card */}
              <div className="rounded-xl border border-stone-200 bg-white overflow-hidden">
                <div className="bg-zinc-900 text-white p-4 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-400 inline-flex items-center gap-1.5">
                      <Receipt className="w-3.5 h-3.5 shrink-0" />
                      <span>{t.receiptHeader}</span>
                    </span>
                    <span className="text-[11px] font-medium text-emerald-300">
                      {t.orderSuccessTitle}
                    </span>
                  </div>
                  <p className="text-base font-bold text-white">
                    {activeReceipt?.shopName || t.brandName}
                  </p>
                  <p className="text-xs text-stone-300">
                    {activeReceipt?.shopLandmark ||
                      (lang === 'bn'
                        ? shop.landmarkBn
                        : lang === 'ur'
                        ? shop.landmarkUr
                        : shop.landmark)}
                  </p>
                </div>

                {/* Unique Order Code + Secret Pickup PIN */}
                <div className="p-4 bg-[#F3F1EC] border-b border-stone-200 grid grid-cols-2 gap-3">
                  <div className="bg-white border border-stone-200 rounded-lg p-3 space-y-0.5">
                    <p className="text-[11px] text-zinc-500">{t.orderCodeLabel}</p>
                    <p className="text-lg font-mono-nums font-bold text-zinc-900" dir="ltr">
                      {effectiveOrderStatus.orderCode}
                    </p>
                  </div>

                  {activeReceipt?.receiptPin ? (
                    <div className="bg-amber-50 border border-amber-300 rounded-lg p-3 space-y-0.5">
                      <p className="text-[11px] font-medium text-amber-900 inline-flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3 text-amber-800 shrink-0" />
                        <span>{t.receiptPinLabel}</span>
                      </p>
                      <p className="text-lg font-mono-nums font-bold text-amber-900" dir="ltr">
                        #{activeReceipt.receiptPin}
                      </p>
                    </div>
                  ) : (
                    <div className="bg-white border border-stone-200 rounded-lg p-3 space-y-0.5">
                      <p className="text-[11px] text-zinc-500">{t.totalLabel}</p>
                      <p className="text-lg font-mono-nums font-bold text-zinc-900" dir="ltr">
                        {t.currency} {effectiveOrderStatus.totalPkr}
                      </p>
                    </div>
                  )}
                </div>

                {/* Anti-fraud verification note */}
                {activeReceipt?.receiptPin && (
                  <div className="px-4 py-2.5 bg-emerald-50/70 border-b border-emerald-200/70">
                    <p className="text-[11px] text-emerald-900 leading-relaxed">
                      {t.receiptPinNote}
                    </p>
                  </div>
                )}

                {/* Order Meta & Itemized Breakdown */}
                <div className="p-4 space-y-3 text-xs">
                  {activeReceipt && (
                    <div className="space-y-1.5 pb-3 border-b border-stone-100 text-zinc-600">
                      <div className="flex items-center justify-between gap-2">
                        <span>{t.receiptTimeLabel}</span>
                        <span className="font-mono-nums font-medium text-zinc-900" dir="ltr">
                          {new Date(activeReceipt.createdAtIso).toLocaleString()}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span>{t.customerNameLabel}</span>
                        <span className="font-medium text-zinc-900">
                          {activeReceipt.customerName} ({activeReceipt.customerPhone})
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span>{t.paymentMethodLabel}</span>
                        <span className="font-mono-nums font-medium text-zinc-900" dir="ltr">
                          {activeReceipt.paymentMethod} · {activeReceipt.paymentReference}
                        </span>
                      </div>
                    </div>
                  )}

                  {activeReceipt && activeReceipt.items.length > 0 && (
                    <div className="space-y-2 pb-3 border-b border-stone-100">
                      <p className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wide">
                        {t.receiptItemsLabel}
                      </p>
                      {activeReceipt.items.map((item, idx) => (
                        <div
                          key={`${item.menuId}_${idx}`}
                          className="flex items-start justify-between gap-3"
                        >
                          <div className="space-y-0.5">
                            <p className="font-semibold text-zinc-900">
                              {item.qty}x {item.name}
                            </p>
                            <p className="text-[11px] text-zinc-500">
                              {t.spiceLevels[item.spiceLevel as SpiceLevel] || item.spiceLevel}
                              {item.toppings.length > 0 ? ` · ${item.toppings.join(', ')}` : ''}
                            </p>
                          </div>
                          <span className="font-mono-nums font-semibold text-zinc-900 shrink-0" dir="ltr">
                            {t.currency} {item.lineTotalPkr}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex items-baseline justify-between gap-2 pt-0.5">
                    <span className="text-sm font-semibold text-zinc-900">{t.totalLabel}</span>
                    <span className="text-base font-mono-nums font-bold text-amber-800" dir="ltr">
                      {t.currency} {effectiveOrderStatus.totalPkr}
                    </span>
                  </div>
                </div>
              </div>

              {/* Print & Download PNG Receipt Buttons */}
              {receiptForActions && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onPrintReceipt(
                        receiptForActions,
                        t.orderStatuses[effectiveOrderStatus.status]
                      )
                    }
                    className="py-2.5 px-3 text-xs font-semibold bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.printReceiptBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const asset = downloadReceiptPng(
                        receiptForActions,
                        t.orderStatuses[effectiveOrderStatus.status],
                        t.currency,
                        { onStatus: (status) => setPngSaveMode(status) }
                      );
                      if (asset) setPngAsset(asset);
                    }}
                    className="py-2.5 px-3 text-xs font-semibold bg-amber-700 hover:bg-amber-800 text-white rounded-lg transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.downloadReceiptBtn}</span>
                  </button>
                </div>
              )}

              {pngAsset && receiptForActions && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[11px] font-medium text-emerald-950 leading-relaxed">
                      {pngSaveMode === 'saved_documents'
                        ? lang === 'bn'
                          ? `ফোনের Documents/GaromGaromSoup ফোল্ডারে সেভ হয়েছে: ${pngAsset.filename}`
                          : lang === 'ur'
                          ? `فون کے Documents/GaromGaromSoup فولڈر میں محفوظ ہو گئی: ${pngAsset.filename}`
                          : `Saved to Documents/GaromGaromSoup/${pngAsset.filename}`
                        : pngSaveMode === 'iframe'
                        ? lang === 'bn'
                          ? 'প্রিভিউ ফ্রেম থেকে অটো-ডাউনলোড বন্ধ থাকলে "নতুন ট্যাবে খুলুন" চাপুন অথবা নিচের ছবির ওপর চেপে ধরে Save image দিন।'
                          : lang === 'ur'
                          ? 'اگر خود ڈاؤن لوڈ بلاک ہو تو "نئی ٹیب میں کھولیں" دبائیں یا تصویر کو دبا کر Save image منتخب کریں۔'
                          : 'Preview frames often block auto-downloads — tap "Open Image" or long-press the image below.'
                        : lang === 'bn'
                        ? 'রিসিট PNG তৈরি হয়েছে! অটো সেভ না হলে "নতুন ট্যাবে খুলুন" চাপুন বা নিচের ছবির ওপর চেপে ধরে Save image করুন।'
                        : lang === 'ur'
                        ? 'رسید کی تصویر تیار ہے! اگر خود محفوظ نہ ہو تو "نئی ٹیب میں کھولیں" دبائیں یا تصویر کو دبا کر Save image کریں۔'
                        : 'Receipt image ready! If blocked, tap "Open Image" or long-press the image below to Save image.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setPngAsset(null)}
                      className="text-[11px] font-semibold text-emerald-800 hover:text-emerald-950 shrink-0 cursor-pointer"
                    >
                      {t.closeModalBtn}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <a
                      href={pngAsset.blobUrl || pngAsset.dataUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2 px-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1 whitespace-nowrap"
                    >
                      <ExternalLink className="w-3 h-3 shrink-0" />
                      <span>
                        {lang === 'bn'
                          ? 'নতুন ট্যাবে খুলুন'
                          : lang === 'ur'
                          ? 'نئی ٹیب میں کھولیں'
                          : 'Open Image'}
                      </span>
                    </a>
                    <a
                      href={pngAsset.blobUrl || pngAsset.dataUrl}
                      download={pngAsset.filename}
                      className="py-2 px-2.5 rounded-lg bg-white border border-emerald-300 hover:bg-emerald-100/60 text-emerald-900 text-[11px] font-semibold inline-flex items-center justify-center gap-1 whitespace-nowrap"
                    >
                      <Download className="w-3 h-3 shrink-0" />
                      <span>
                        {lang === 'bn'
                          ? 'PNG সেভ লিংক'
                          : lang === 'ur'
                          ? 'PNG محفوظ کریں'
                          : 'Save PNG'}
                      </span>
                    </a>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    {canShareReceipt() && (
                      <button
                        type="button"
                        onClick={() => {
                          void shareReceiptFileOrText(
                            receiptForActions,
                            t.orderStatuses[effectiveOrderStatus.status],
                            t.currency
                          );
                        }}
                        className="py-2 px-2.5 rounded-lg bg-white border border-emerald-300 hover:bg-emerald-100/60 text-emerald-900 text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Share2 className="w-3 h-3 shrink-0" />
                        <span>{t.shareReceiptBtn}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        void handleCopy(
                          'receipt_text',
                          formatReceiptText(
                            receiptForActions,
                            t.orderStatuses[effectiveOrderStatus.status],
                            t.currency
                          )
                        );
                        setCopiedReceiptText(true);
                        setTimeout(() => setCopiedReceiptText(false), 1800);
                      }}
                      className={`py-2 px-2.5 rounded-lg bg-white border border-stone-200 hover:bg-stone-50 text-zinc-800 text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer ${
                        canShareReceipt() ? '' : 'col-span-2'
                      }`}
                    >
                      {copiedReceiptText ? (
                        <Check className="w-3 h-3 text-emerald-700 shrink-0" />
                      ) : (
                        <Copy className="w-3 h-3 shrink-0" />
                      )}
                      <span>
                        {copiedReceiptText
                          ? t.copied
                          : lang === 'bn'
                          ? 'কপি রিসিট'
                          : lang === 'ur'
                          ? 'رسید کاپی'
                          : 'Copy Text'}
                      </span>
                    </button>
                  </div>

                  <img
                    src={pngAsset.blobUrl || pngAsset.dataUrl}
                    alt={`${receiptForActions.orderCode} PNG`}
                    className="w-full rounded-lg border border-emerald-200 bg-white"
                  />
                </div>
              )}

              {/* Live Synced Order Status */}
              <div className="p-4 rounded-xl bg-white border border-stone-200 space-y-2.5">
                <p className="text-xs text-zinc-500">{t.trackStatusTitle}</p>
                <p className="text-base font-bold text-zinc-900">
                  {t.orderStatuses[effectiveOrderStatus.status]}
                </p>
                <div className="grid grid-cols-4 gap-1.5 pt-1">
                  {(['pending', 'preparing', 'ready', 'completed'] as const).map((step, idx) => {
                    const orderIdx = ['pending', 'preparing', 'ready', 'completed'].indexOf(
                      effectiveOrderStatus.status
                    );
                    const reached = orderIdx >= idx && effectiveOrderStatus.status !== 'cancelled';
                    return (
                      <div
                        key={step}
                        className={`h-1.5 rounded-full ${
                          reached ? 'bg-amber-700' : 'bg-stone-200'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={onStartNewOrder}
                  className="w-full py-2.5 px-4 text-sm font-semibold bg-amber-700 text-white rounded-lg hover:bg-amber-800 transition-colors cursor-pointer"
                >
                  {t.clearActiveOrder}
                </button>
                <button
                  type="button"
                  onClick={onClearActiveOrder}
                  className="w-full py-2 px-4 text-xs font-medium bg-[#F3F1EC] text-zinc-700 rounded-lg hover:bg-stone-200 transition-colors cursor-pointer"
                >
                  {lang === 'bn'
                    ? 'রিসিট তালিকা পরিষ্কার করুন'
                    : lang === 'ur'
                    ? 'رسید لسٹ صاف کریں'
                    : 'Clear Receipt History'}
                </button>
              </div>
            </div>
          ) : cart.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <p className="text-sm text-zinc-600 max-w-xs mx-auto leading-relaxed">{t.bagEmpty}</p>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium bg-zinc-900 text-white rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                {t.browseSoups}
              </button>
            </div>
          ) : (
            <>
              <div className="divide-y divide-stone-200 border border-stone-200 rounded-xl overflow-hidden bg-white">
                {cart.map((entry) => {
                  const title =
                    lang === 'bn'
                      ? entry.menuItem.nameBn
                      : lang === 'ur'
                      ? entry.menuItem.nameUr
                      : entry.menuItem.nameEn;
                  const toppingLabels = entry.toppingIds
                    .map((id) => {
                      const found = TOPPING_OPTIONS.find((opt) => opt.id === id);
                      if (!found) return null;
                      return lang === 'bn'
                        ? found.labelBn
                        : lang === 'ur'
                        ? found.labelUr
                        : found.labelEn;
                    })
                    .filter(Boolean);

                  return (
                    <div key={entry.cartId} className="p-3.5 space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-0.5">
                          <p className="text-sm font-semibold text-zinc-900">{title}</p>
                          <p className="text-xs text-zinc-500">
                            {t.spiceLevels[entry.spiceLevel]}
                            {toppingLabels.length > 0 ? ` · ${toppingLabels.join(', ')}` : ''}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(entry.cartId)}
                          aria-label="Remove item"
                          className="text-zinc-400 hover:text-red-700 p-1 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <div className="flex items-center gap-1 border border-stone-200 rounded-lg p-0.5">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(entry.cartId, -1)}
                            className="w-7 h-7 flex items-center justify-center rounded hover:bg-stone-100 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-6 text-center text-xs font-mono-nums font-semibold">
                            {entry.qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(entry.cartId, 1)}
                            className="w-7 h-7 flex items-center justify-center rounded hover:bg-stone-100 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <span className="text-sm font-mono-nums font-semibold text-zinc-900" dir="ltr">
                          {t.currency} {entry.unitTotalPkr * entry.qty}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <form id="checkout-form" onSubmit={handleSubmitOrder} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    {t.customerNameLabel}
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={t.customerNamePlaceholder}
                    className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg bg-white focus:outline-none focus:border-amber-700"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    {t.customerPhoneLabel}
                  </label>
                  <input
                    type="tel"
                    required
                    dir="ltr"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder={t.customerPhonePlaceholder}
                    className="w-full px-3 py-2 text-sm font-mono-nums border border-stone-200 rounded-lg bg-white focus:outline-none focus:border-amber-700"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    {t.deliveryNoteLabel}
                  </label>
                  <input
                    type="text"
                    value={deliveryNote}
                    onChange={(e) => setDeliveryNote(e.target.value)}
                    placeholder={t.deliveryNotePlaceholder}
                    className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg bg-white focus:outline-none focus:border-amber-700"
                  />
                </div>

                <div className="space-y-2 pt-1">
                  <label className="block text-xs font-medium text-zinc-700">
                    {t.paymentMethodLabel}
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'easypaisa', label: t.easypaisaLabel },
                        { id: 'jazzcash', label: t.jazzcashLabel },
                        { id: 'cash_at_cart', label: t.cashAtCartLabel },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPaymentMethod(opt.id)}
                        className={`px-2.5 py-2 rounded-lg text-xs font-medium border text-center transition-colors cursor-pointer ${
                          paymentMethod === opt.id
                            ? 'bg-amber-50 border-amber-700 text-amber-950'
                            : 'bg-white border-stone-200 text-zinc-700 hover:bg-stone-50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {paymentMethod !== 'cash_at_cart' && (
                  <div className="p-3.5 rounded-xl bg-[#F3F1EC] border border-stone-200 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-[11px] text-zinc-500">
                          {paymentMethod === 'easypaisa' ? t.easypaisaLabel : t.jazzcashLabel}
                        </p>
                        <p className="text-base font-mono-nums font-bold text-zinc-900" dir="ltr">
                          {paymentMethod === 'easypaisa'
                            ? shop.easypaisaNumber
                            : shop.jazzcashNumber}
                        </p>
                        <p className="text-xs text-zinc-600">
                          {paymentMethod === 'easypaisa'
                            ? shop.easypaisaTitle
                            : shop.jazzcashTitle}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(
                            paymentMethod,
                            paymentMethod === 'easypaisa'
                              ? shop.easypaisaNumber
                              : shop.jazzcashNumber
                          )
                        }
                        className="px-3 py-1.5 text-xs font-medium bg-white border border-stone-200 rounded-lg hover:bg-stone-50 flex items-center gap-1.5 cursor-pointer shrink-0"
                      >
                        {copiedKey === paymentMethod ? (
                          <Check className="w-3.5 h-3.5 text-emerald-700" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-zinc-700" />
                        )}
                        <span>{copiedKey === paymentMethod ? t.copied : t.copyNumber}</span>
                      </button>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">
                        {t.trxIdLabel}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={paymentReference}
                        onChange={(e) => setPaymentReference(e.target.value)}
                        placeholder={t.trxIdPlaceholder}
                        className="w-full px-3 py-2 text-sm font-mono-nums border border-stone-200 rounded-lg bg-white focus:outline-none focus:border-amber-700"
                      />
                    </div>
                  </div>
                )}

                {errorMsg && (
                  <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    {errorMsg}
                  </p>
                )}
              </form>
            </>
          )}
        </div>

        {isShowingCheckout && (
          <div className="p-4 border-t border-stone-200 bg-[#FAF9F6] space-y-3 shrink-0">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-zinc-700">{t.totalLabel}</span>
              <span className="text-lg font-mono-nums font-bold text-zinc-900" dir="ltr">
                {t.currency} {grandTotal}
              </span>
            </div>
            <button
              type="submit"
              form="checkout-form"
              disabled={submitting}
              className="w-full py-3 px-4 rounded-lg bg-amber-700 hover:bg-amber-800 disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {submitting ? t.placingOrder : t.placeOrder}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
