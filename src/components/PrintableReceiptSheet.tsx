import React, { useEffect, useState } from 'react';
import { Download, Printer, Share2, X } from 'lucide-react';
import { TranslationSet } from '../i18n/translations';
import { CustomerReceipt, Lang, SpiceLevel } from '../types';
import {
  canShareReceipt,
  downloadReceiptPng,
  shareReceiptFileOrText,
} from '../utils/receipt';

interface PrintableReceiptSheetProps {
  receipt: CustomerReceipt | null;
  statusLabel: string;
  initialPngUrl?: string | null;
  lang: Lang;
  t: TranslationSet;
  onClose: () => void;
}

export const PrintableReceiptSheet: React.FC<PrintableReceiptSheetProps> = ({
  receipt,
  statusLabel,
  initialPngUrl = null,
  lang,
  t,
  onClose,
}) => {
  const [savedPngUrl, setSavedPngUrl] = useState<string | null>(initialPngUrl);
  const [saveMode, setSaveMode] = useState<'saved_documents' | 'shared' | 'web' | null>(
    null
  );

  useEffect(() => {
    setSavedPngUrl(initialPngUrl || null);
    setSaveMode(null);
  }, [receipt?.orderCode, initialPngUrl]);

  if (!receipt) return null;

  const canShare = canShareReceipt();

  const handlePrintNow = () => {
    try {
      window.print();
    } catch {
      // Fallback handled by PDF/PNG/Share controls visible right below
    }
  };

  const handleDownloadPng = () => {
    const url = downloadReceiptPng(receipt, statusLabel, t.currency, {
      onStatus: (status) => setSaveMode(status),
    });
    if (url) setSavedPngUrl(url);
  };

  const statusHelperText =
    saveMode === 'saved_documents'
      ? lang === 'bn'
        ? `ফোনের Documents/GaromGaromSoup ফোল্ডারে সেভ হয়েছে: receipt-${receipt.orderCode}.png`
        : lang === 'ur'
        ? `فون کے Documents/GaromGaromSoup فولڈر میں محفوظ ہو گئی: receipt-${receipt.orderCode}.png`
        : `Saved to Documents/GaromGaromSoup/receipt-${receipt.orderCode}.png`
      : lang === 'bn'
      ? 'রিসিট PNG ছবি তৈরি হয়েছে! অটো ডাউনলোড না হলে শেয়ার বাটনে চাপ দিন অথবা নিচের ছবির ওপর চেপে ধরে (Long Press) Save / Download image করুন।'
      : lang === 'ur'
      ? 'رسید کی PNG تصویر تیار ہے! اگر خود محفوظ نہ ہو تو شیئر بٹن دبائیں یا نیچے تصویر کو دبا کر Save / Download image منتخب کریں۔'
      : 'Receipt PNG ready! If auto-download did not trigger, tap Share or long-press the image below to Save image.';

  return (
    <div
      className="fixed inset-0 z-50 bg-zinc-950/65 backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-6 print:static print:inset-auto print:bg-white print:p-0 print:block"
      role="dialog"
      aria-modal="true"
      aria-label={t.printPreviewTitle}
      dir={lang === 'ur' ? 'rtl' : 'ltr'}
    >
      <div className="w-full max-w-lg max-h-[92dvh] flex flex-col bg-[#FAF9F6] border border-stone-200 rounded-2xl overflow-hidden shadow-xl print:max-w-md print:max-h-none print:block print:border-0 print:rounded-none print:shadow-none print:bg-white print:mx-auto">
        {/* Interactive Modal Toolbar (hidden during printing) */}
        <div className="px-4 py-3 bg-white border-b border-stone-200 flex items-center justify-between gap-2 shrink-0 print:hidden">
          <span className="text-sm font-bold text-zinc-900 truncate">
            {t.printPreviewTitle} · <span className="font-mono-nums">{receipt.orderCode}</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeModalBtn}
            className="px-2.5 py-1.5 rounded-lg bg-[#F3F1EC] hover:bg-stone-200 text-zinc-800 text-xs font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>{t.closeModalBtn}</span>
          </button>
        </div>

        {/* One-Click Print / PNG / Share Bar (hidden during printing) */}
        <div className="px-4 py-3 bg-[#F3F1EC] border-b border-stone-200 flex flex-wrap items-center gap-2 shrink-0 print:hidden">
          <button
            type="button"
            onClick={handlePrintNow}
            className="flex-1 min-w-[115px] py-2 px-3 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 shrink-0" />
            <span>{t.printReceiptBtn}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            className="flex-1 min-w-[115px] py-2 px-3 rounded-lg bg-amber-700 hover:bg-amber-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>{t.downloadReceiptBtn}</span>
          </button>
          {canShare && (
            <button
              type="button"
              onClick={() => {
                void shareReceiptFileOrText(receipt, statusLabel, t.currency);
              }}
              className="py-2 px-3 rounded-lg bg-white border border-stone-200 hover:bg-stone-50 text-zinc-900 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 shrink-0" />
              <span>{t.shareReceiptBtn}</span>
            </button>
          )}
        </div>

        {/* Scrollable Sheet Body */}
        <div className="flex-1 overflow-y-auto print:overflow-visible">
          {savedPngUrl && (
            <div className="px-4 py-3 bg-emerald-50 border-b border-emerald-200 space-y-2.5 print:hidden">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[11px] font-medium text-emerald-900 leading-relaxed">
                  {statusHelperText}
                </p>
                <button
                  type="button"
                  onClick={() => setSavedPngUrl(null)}
                  className="text-[11px] font-semibold text-emerald-800 hover:text-emerald-950 shrink-0 cursor-pointer"
                >
                  {t.closeModalBtn}
                </button>
              </div>
              <img
                src={savedPngUrl}
                alt={`${receipt.orderCode} PNG`}
                className="w-full max-w-xs mx-auto rounded-lg border border-emerald-200 bg-white shadow-sm"
              />
            </div>
          )}

          {/* Clean Printable Thermal / A4 Receipt Sheet */}
          <div className="p-4 sm:p-5 print:p-0">
            <div className="p-5 bg-white text-black max-w-md mx-auto border border-zinc-300 rounded-xl print:rounded-none print:border print:border-zinc-400">
              <div className="border-b border-zinc-800 pb-3 mb-3 space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-700">
                  {t.receiptHeader}
                </p>
                <h1 className="text-xl font-bold text-black">{receipt.shopName}</h1>
                <p className="text-xs text-zinc-700">{receipt.shopLandmark}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 border border-zinc-300 p-3 mb-3 bg-zinc-50">
                <div>
                  <p className="text-[10px] uppercase text-zinc-600">{t.orderCodeLabel}</p>
                  <p className="text-lg font-mono-nums font-bold text-black" dir="ltr">
                    {receipt.orderCode}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase text-zinc-600">{t.receiptPinLabel}</p>
                  <p className="text-lg font-mono-nums font-bold text-black" dir="ltr">
                    #{receipt.receiptPin}
                  </p>
                </div>
              </div>

              <div className="text-xs space-y-1 border-b border-zinc-300 pb-3 mb-3">
                <div className="flex justify-between gap-2">
                  <span className="text-zinc-600">{t.receiptTimeLabel}:</span>
                  <span className="font-mono-nums" dir="ltr">
                    {new Date(receipt.createdAtIso).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-zinc-600">{t.customerNameLabel}:</span>
                  <span className="font-semibold">
                    {receipt.customerName} ({receipt.customerPhone})
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-zinc-600">{t.paymentMethodLabel}:</span>
                  <span className="font-mono-nums" dir="ltr">
                    {receipt.paymentMethod} · {receipt.paymentReference}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-zinc-600">{t.trackStatusTitle}:</span>
                  <span className="font-semibold">{statusLabel}</span>
                </div>
              </div>

              <div className="space-y-2 border-b border-zinc-800 pb-3 mb-3">
                <p className="text-[11px] font-bold uppercase text-zinc-700">
                  {t.receiptItemsLabel}
                </p>
                {receipt.items.length === 0 ? (
                  <p className="text-xs text-zinc-600">-</p>
                ) : (
                  receipt.items.map((item, idx) => (
                    <div
                      key={`${item.menuId}_${idx}`}
                      className="flex justify-between gap-3 text-xs"
                    >
                      <div>
                        <p className="font-semibold">
                          {item.qty}x {item.name}
                        </p>
                        <p className="text-[11px] text-zinc-600">
                          {t.spiceLevels[item.spiceLevel as SpiceLevel] || item.spiceLevel}
                          {item.toppings.length > 0 ? ` · ${item.toppings.join(', ')}` : ''}
                        </p>
                      </div>
                      <span className="font-mono-nums font-semibold shrink-0" dir="ltr">
                        {t.currency} {item.lineTotalPkr}
                      </span>
                    </div>
                  ))
                )}
              </div>

              <div className="flex justify-between items-baseline text-base font-bold mb-3">
                <span>{t.totalLabel}</span>
                <span className="font-mono-nums" dir="ltr">
                  {t.currency} {receipt.totalPkr}
                </span>
              </div>

              <p className="text-[11px] text-zinc-700 border-t border-zinc-200 pt-2 leading-relaxed">
                {t.receiptPinNote}
              </p>
            </div>

            <p className="mt-3 text-[11px] text-zinc-600 text-center leading-relaxed print:hidden">
              {t.printIframeHint}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
