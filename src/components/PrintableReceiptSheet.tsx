import React, { useEffect, useState } from 'react';
import { Check, Copy, Download, ExternalLink, FileText, Printer, Share2, X } from 'lucide-react';
import { TranslationSet } from '../i18n/translations';
import { CustomerReceipt, Lang, SpiceLevel } from '../types';
import {
  canShareReceipt,
  downloadReceiptPdf,
  formatReceiptText,
  GeneratedReceiptPdf,
  ReceiptSaveStatus,
  shareReceiptFileOrText,
} from '../utils/receipt';

interface PrintableReceiptSheetProps {
  receipt: CustomerReceipt | null;
  statusLabel: string;
  lang: Lang;
  t: TranslationSet;
  onClose: () => void;
}

export const PrintableReceiptSheet: React.FC<PrintableReceiptSheetProps> = ({
  receipt,
  statusLabel,
  lang,
  t,
  onClose,
}) => {
  const [pdfAsset, setPdfAsset] = useState<GeneratedReceiptPdf | null>(null);
  const [saveMode, setSaveMode] = useState<ReceiptSaveStatus | null>(null);
  const [copiedText, setCopiedText] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);

  useEffect(() => {
    setPdfAsset(null);
    setSaveMode(null);
    setCopiedText(false);
    setShareNote(null);
  }, [receipt?.orderCode]);

  useEffect(() => {
    const currentBlob = pdfAsset?.blobUrl;
    return () => {
      if (currentBlob) {
        URL.revokeObjectURL(currentBlob);
      }
    };
  }, [pdfAsset?.blobUrl]);

  if (!receipt) return null;

  const canShare = canShareReceipt();

  const handlePrintNow = () => {
    try {
      window.print();
    } catch {
      // Fallback handled by Download PDF / Share controls on this same page
    }
  };

  const handleDownloadPdf = () => {
    setShareNote(null);
    const asset = downloadReceiptPdf(receipt, statusLabel, t.currency, {
      onStatus: (status) => setSaveMode(status),
    });
    if (asset) setPdfAsset(asset);
  };

  const handleShareNow = async () => {
    setShareNote(null);
    const ok = await shareReceiptFileOrText(receipt, statusLabel, t.currency);
    if (!ok) {
      setShareNote(
        lang === 'bn'
          ? 'সরাসরি শেয়ার এই ব্রাউজার ফ্রেমে বন্ধ আছে — "PDF ডাউনলোড" বা "নতুন ট্যাবে PDF খুলুন" ব্যবহার করুন।'
          : lang === 'ur'
          ? 'اس فریم میں براہ راست شیئر دستیاب نہیں — "PDF ڈاؤن لوڈ" یا "نئی ٹیب میں کھولیں" استعمال کریں۔'
          : 'Share is unavailable inside this frame — tap "Download PDF" or "Open PDF".'
      );
    }
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(
        formatReceiptText(receipt, statusLabel, t.currency)
      );
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2000);
    } catch {
      // Clipboard fallback silent
    }
  };

  const statusHelperText =
    saveMode === 'saved_documents'
      ? lang === 'bn'
        ? `ফোনের Documents/GaromGaromSoup ফোল্ডারে PDF সেভ হয়েছে: ${pdfAsset?.filename || ''}`
        : lang === 'ur'
        ? `فون کے Documents/GaromGaromSoup فولڈر میں PDF محفوظ ہو گئی: ${pdfAsset?.filename || ''}`
        : `Saved PDF to Documents/GaromGaromSoup/${pdfAsset?.filename || ''}`
      : saveMode === 'iframe'
      ? lang === 'bn'
        ? 'প্রিভিউ ফ্রেম থেকে অটো-ডাউনলোড ব্লক থাকলে "নতুন ট্যাবে PDF খুলুন" চাপ দিয়ে ব্রাউজার থেকে সেভ বা প্রিন্ট করুন।'
        : lang === 'ur'
        ? 'اگر خود ڈاؤن لوڈ بلاک ہو تو "نئی ٹیب میں PDF کھولیں" دبا کر محفوظ یا پرنٹ کریں۔'
        : 'Preview frames may block direct file downloads — tap "Open PDF" to view, save, or print from a browser tab.'
      : saveMode === 'error'
      ? lang === 'bn'
        ? 'সরাসরি PDF ডাউনলোড ব্যর্থ হয়েছে — "নতুন ট্যাবে PDF খুলুন" অথবা "কপি রিসিট" ব্যবহার করুন।'
        : lang === 'ur'
        ? 'براہ راست PDF محفوظ نہیں ہو سکا — "نئی ٹیب میں PDF کھولیں" یا "رسید کاپی" استعمال کریں۔'
        : 'Direct PDF download was blocked — tap "Open PDF" or "Copy Receipt".'
      : lang === 'bn'
      ? `PDF ফাইল তৈরি হয়েছে (${pdfAsset?.filename || ''})! অটো সেভ না হলে নিচের বাটন থেকে সরাসরি খুলুন বা সেভ করুন।`
      : lang === 'ur'
      ? `PDF فائل تیار ہے (${pdfAsset?.filename || ''})! اگر خود محفوظ نہ ہو تو نیچے بٹن سے کھولیں یا محفوظ کریں۔`
      : `PDF ready (${pdfAsset?.filename || ''})! Tap "Open PDF" or "Save PDF" below if it did not auto-download.`;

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

        {/* Unified Print + PDF + Share Action Bar on the Same Page (hidden during printing) */}
        <div className="px-4 py-3 bg-[#F3F1EC] border-b border-stone-200 flex flex-wrap items-center gap-2 shrink-0 print:hidden">
          <button
            type="button"
            onClick={handlePrintNow}
            className="flex-1 min-w-[115px] py-2.5 px-3 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 shrink-0" />
            <span>{t.printReceiptBtn}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="flex-1 min-w-[125px] py-2.5 px-3 rounded-lg bg-amber-700 hover:bg-amber-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 shrink-0" />
            <span>{t.downloadReceiptBtn}</span>
          </button>
          {canShare && (
            <button
              type="button"
              onClick={() => {
                void handleShareNow();
              }}
              className="py-2.5 px-3 rounded-lg bg-white border border-stone-200 hover:bg-stone-50 text-zinc-900 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 shrink-0" />
              <span>{t.shareReceiptBtn}</span>
            </button>
          )}
        </div>

        {/* Scrollable Sheet Body */}
        <div className="flex-1 overflow-y-auto print:overflow-visible">
          {shareNote && (
            <div className="px-4 py-2.5 bg-amber-50 border-b border-amber-200 text-[11px] font-medium text-amber-950 print:hidden">
              {shareNote}
            </div>
          )}

          {pdfAsset && (
            <div className="px-4 py-3 bg-emerald-50 border-b border-emerald-200 space-y-2.5 print:hidden">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[11px] font-medium text-emerald-950 leading-relaxed">
                  {statusHelperText}
                </p>
                <button
                  type="button"
                  onClick={() => setPdfAsset(null)}
                  className="text-[11px] font-semibold text-emerald-800 hover:text-emerald-950 shrink-0 cursor-pointer"
                >
                  {t.closeModalBtn}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={pdfAsset.blobUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-w-[130px] py-2 px-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {lang === 'bn'
                      ? 'নতুন ট্যাবে PDF খুলুন'
                      : lang === 'ur'
                      ? 'نئی ٹیب میں PDF کھولیں'
                      : 'Open PDF'}
                  </span>
                </a>
                <a
                  href={pdfAsset.blobUrl}
                  download={pdfAsset.filename}
                  className="flex-1 min-w-[120px] py-2 px-3 rounded-lg bg-white border border-emerald-300 hover:bg-emerald-100/60 text-emerald-900 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {lang === 'bn'
                      ? 'PDF সেভ লিংক'
                      : lang === 'ur'
                      ? 'PDF محفوظ کریں'
                      : 'Save PDF'}
                  </span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    void handleCopyText();
                  }}
                  className="py-2 px-3 rounded-lg bg-white border border-stone-200 hover:bg-stone-50 text-zinc-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  {copiedText ? (
                    <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>
                    {copiedText
                      ? t.copied
                      : lang === 'bn'
                      ? 'কপি রিসিট'
                      : lang === 'ur'
                      ? 'رسید کاپی'
                      : 'Copy Text'}
                  </span>
                </button>
              </div>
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
