import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { CustomerReceipt } from '../types';

export type ReceiptSaveStatus =
  | 'saved_documents'
  | 'shared'
  | 'web'
  | 'iframe'
  | 'error';

export interface GeneratedReceiptPdf {
  blobUrl: string;
  filename: string;
}

export function generateReceiptPin(): string {
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    window.crypto.getRandomValues(arr);
    return String(1000 + (arr[0] % 9000));
  }
  return String(1000 + Math.floor(Math.random() * 9000));
}

export function canShareReceipt(): boolean {
  if (Capacitor.isNativePlatform()) return true;
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
}

export function isEmbeddedIframe(): boolean {
  try {
    return typeof window !== 'undefined' && window.self !== window.top;
  } catch {
    return true;
  }
}

export function formatReceiptText(
  receipt: CustomerReceipt,
  statusLabel: string,
  currency: string
): string {
  const dateText = receipt.createdAtIso
    ? new Date(receipt.createdAtIso).toLocaleString()
    : new Date().toLocaleString();
  const safeItems = Array.isArray(receipt.items) ? receipt.items : [];
  const itemLines =
    safeItems.length > 0
      ? safeItems
          .map((it) => {
            const toppings = Array.isArray(it.toppings) ? it.toppings : [];
            return `- ${it.qty}x ${it.name} (${it.spiceLevel || ''}${
              toppings.length ? `, ${toppings.join(', ')}` : ''
            }) = ${currency} ${it.lineTotalPkr}`;
          })
          .join('\n')
      : '-';

  return [
    `=== ${receipt.shopName || 'Garom Garom Chicken Soup'} ===`,
    `${receipt.shopLandmark || ''}`,
    `Order Code: ${receipt.orderCode}`,
    `Secret Pickup PIN: #${receipt.receiptPin || '----'}`,
    `Time: ${dateText}`,
    `Customer: ${receipt.customerName || '-'} (${receipt.customerPhone || '-'})`,
    `Status: ${statusLabel}`,
    `--- Items ---`,
    itemLines,
    `-------------`,
    `Payment: ${receipt.paymentMethod} (${receipt.paymentReference || '-'})`,
    `Total: ${currency} ${receipt.totalPkr}`,
  ].join('\n');
}

function renderReceiptCanvas(
  receipt: CustomerReceipt,
  statusLabel: string,
  currency: string
): HTMLCanvasElement | null {
  const safeItems = Array.isArray(receipt.items) ? receipt.items : [];
  const scale = 2;
  const logicalWidth = 640;
  const lineHeight = 28;
  const itemRows = safeItems.reduce((sum, item) => {
    const toppings = Array.isArray(item.toppings) ? item.toppings : [];
    return sum + 1 + (toppings.length ? 1 : 0);
  }, 0);
  const logicalHeight = 490 + Math.max(1, itemRows) * lineHeight;

  const canvas = document.createElement('canvas');
  canvas.width = logicalWidth * scale;
  canvas.height = logicalHeight * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.scale(scale, scale);

  // Crisp white background for clean PDF & printing
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, logicalWidth, logicalHeight);

  // Outer receipt border
  ctx.strokeStyle = '#D4D4D8';
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 16, logicalWidth - 32, logicalHeight - 32);

  // Header band
  ctx.fillStyle = '#18181B';
  ctx.fillRect(16, 16, logicalWidth - 32, 110);

  ctx.fillStyle = '#FBBF24';
  ctx.font = 'bold 13px "DM Sans", "Hind Siliguri", sans-serif';
  ctx.fillText('OFFICIAL ORDER RECEIPT', 36, 44);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 24px "DM Sans", "Hind Siliguri", sans-serif';
  ctx.fillText(String(receipt.shopName || 'Garom Garom Chicken Soup'), 36, 78);

  ctx.fillStyle = '#D6D3D1';
  ctx.font = '13px "DM Sans", "Hind Siliguri", sans-serif';
  ctx.fillText(String(receipt.shopLandmark || '').slice(0, 62), 36, 106);

  // Order Code + Secret PIN box
  ctx.fillStyle = '#F4F4F5';
  ctx.fillRect(36, 144, logicalWidth - 72, 84);
  ctx.strokeStyle = '#E4E4E7';
  ctx.lineWidth = 1;
  ctx.strokeRect(36, 144, logicalWidth - 72, 84);

  ctx.fillStyle = '#52525B';
  ctx.font = '13px "DM Sans", "Hind Siliguri", sans-serif';
  ctx.fillText('ORDER CODE', 54, 170);
  ctx.fillText('SECRET PICKUP PIN', 340, 170);

  ctx.fillStyle = '#18181B';
  ctx.font = 'bold 28px "JetBrains Mono", monospace';
  ctx.fillText(String(receipt.orderCode || ''), 54, 208);

  ctx.fillStyle = '#B45309';
  ctx.fillText(`#${receipt.receiptPin || '----'}`, 340, 208);

  // Meta rows
  let y = 262;
  ctx.fillStyle = '#3F3F46';
  ctx.font = '14px "DM Sans", "Hind Siliguri", sans-serif';
  const dateText = receipt.createdAtIso
    ? new Date(receipt.createdAtIso).toLocaleString()
    : new Date().toLocaleString();
  ctx.fillText(`Time: ${dateText}`, 36, y);
  y += 24;
  ctx.fillText(
    `Customer: ${receipt.customerName || '-'} (${receipt.customerPhone || '-'})`.slice(0, 62),
    36,
    y
  );
  y += 24;
  ctx.fillText(`Status: ${statusLabel || ''}`, 36, y);
  y += 22;

  // Divider
  ctx.strokeStyle = '#D4D4D8';
  ctx.beginPath();
  ctx.moveTo(36, y);
  ctx.lineTo(logicalWidth - 36, y);
  ctx.stroke();
  y += 28;

  // Items
  ctx.fillStyle = '#18181B';
  ctx.font = 'bold 15px "DM Sans", "Hind Siliguri", sans-serif';
  ctx.fillText('ORDERED ITEMS', 36, y);
  y += 26;

  if (safeItems.length === 0) {
    ctx.fillStyle = '#52525B';
    ctx.font = '14px "DM Sans", "Hind Siliguri", sans-serif';
    ctx.fillText('-', 36, y);
    y += 26;
  } else {
    for (const item of safeItems) {
      const toppings = Array.isArray(item.toppings) ? item.toppings : [];
      ctx.fillStyle = '#18181B';
      ctx.font = 'bold 15px "DM Sans", "Hind Siliguri", sans-serif';
      ctx.fillText(`${item.qty}x ${item.name || ''}`.slice(0, 46), 36, y);
      const priceText = `${currency} ${item.lineTotalPkr ?? 0}`;
      const priceWidth = ctx.measureText(priceText).width;
      ctx.fillText(priceText, logicalWidth - 36 - priceWidth, y);
      y += 22;

      ctx.fillStyle = '#52525B';
      ctx.font = '13px "DM Sans", "Hind Siliguri", sans-serif';
      const spice = String(item.spiceLevel || '');
      const meta = toppings.length ? `${spice} · ${toppings.join(', ')}` : spice;
      ctx.fillText(meta.slice(0, 68), 48, y);
      y += 24;
    }
  }

  // Total divider
  y += 6;
  ctx.strokeStyle = '#18181B';
  ctx.beginPath();
  ctx.moveTo(36, y);
  ctx.lineTo(logicalWidth - 36, y);
  ctx.stroke();
  y += 30;

  ctx.fillStyle = '#18181B';
  ctx.font = 'bold 20px "DM Sans", "Hind Siliguri", sans-serif';
  ctx.fillText('TOTAL PAID / DUE', 36, y);
  const totalStr = `${currency} ${receipt.totalPkr ?? 0}`;
  const totalWidth = ctx.measureText(totalStr).width;
  ctx.fillText(totalStr, logicalWidth - 36 - totalWidth, y);
  y += 26;

  ctx.fillStyle = '#52525B';
  ctx.font = '13px "DM Sans", "Hind Siliguri", sans-serif';
  ctx.fillText(
    `Payment: ${receipt.paymentMethod || '-'} · Ref: ${receipt.paymentReference || '-'}`.slice(
      0,
      64
    ),
    36,
    y
  );
  y += 32;

  ctx.fillStyle = '#065F46';
  ctx.font = 'bold 12px "DM Sans", "Hind Siliguri", sans-serif';
  ctx.fillText(
    'Present this receipt & Secret PIN at the cart to prevent false order claims.',
    36,
    y
  );

  return canvas;
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

/**
 * Wraps a high-DPI JPEG receipt image inside a standards-compliant PDF 1.4 document.
 * Preserves Bengali, Urdu, and English Unicode rendering cleanly with zero external font dependencies.
 */
function buildPdfBytesFromCanvas(canvas: HTMLCanvasElement): Uint8Array | null {
  try {
    const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.94);
    const jpegBase64 = jpegDataUrl.split(',')[1];
    if (!jpegBase64) return null;

    const jpegBytes = base64ToUint8Array(jpegBase64);
    const pxW = canvas.width;
    const pxH = canvas.height;
    const pdfW = 595; // A4 width in PDF points
    const pdfH = Math.max(200, Math.round((pxH / pxW) * pdfW));

    const encoder = new TextEncoder();
    const chunks: Uint8Array[] = [];
    const offsets: number[] = [];
    let offset = 0;

    const pushBytes = (bytes: Uint8Array) => {
      chunks.push(bytes);
      offset += bytes.length;
    };

    const pushStr = (str: string) => {
      pushBytes(encoder.encode(str));
    };

    // PDF 1.4 Header + binary marker
    pushBytes(
      new Uint8Array([
        0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3,
        0xcf, 0xd3, 0x0a,
      ])
    );

    offsets.push(offset);
    pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

    offsets.push(offset);
    pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

    offsets.push(offset);
    pushStr(
      `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pdfW} ${pdfH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
    );

    offsets.push(offset);
    pushStr(
      `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${pxW} /Height ${pxH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
    );
    pushBytes(jpegBytes);
    pushStr('\nendstream\nendobj\n');

    const contentStream = `q ${pdfW} 0 0 ${pdfH} 0 0 cm /Im0 Do Q\n`;
    const contentBytes = encoder.encode(contentStream);
    offsets.push(offset);
    pushStr(`5 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n`);
    pushBytes(contentBytes);
    pushStr('endstream\nendobj\n');

    const xrefStart = offset;
    pushStr(`xref\n0 ${offsets.length + 1}\n`);
    pushStr('0000000000 65535 f \n');
    for (const off of offsets) {
      pushStr(`${String(off).padStart(10, '0')} 00000 n \n`);
    }
    pushStr(
      `trailer\n<< /Size ${offsets.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`
    );

    const totalLen = chunks.reduce((sum, c) => sum + c.length, 0);
    const out = new Uint8Array(totalLen);
    let cursor = 0;
    for (const chunk of chunks) {
      out.set(chunk, cursor);
      cursor += chunk.length;
    }
    return out;
  } catch {
    return null;
  }
}

function generatePdfBytes(
  receipt: CustomerReceipt,
  statusLabel: string,
  currency: string
): Uint8Array | null {
  const canvas = renderReceiptCanvas(receipt, statusLabel, currency);
  if (!canvas) return null;
  return buildPdfBytesFromCanvas(canvas);
}

async function saveAndSharePdfOnNativeAndroid(
  receipt: CustomerReceipt,
  pdfBytes: Uint8Array,
  onStatus?: (status: ReceiptSaveStatus) => void
) {
  const filename = `receipt-${receipt.orderCode}.pdf`;
  const base64Data = uint8ArrayToBase64(pdfBytes);
  let savedToDocs = false;

  try {
    await Filesystem.writeFile({
      path: `GaromGaromSoup/${filename}`,
      data: base64Data,
      directory: Directory.Documents,
      recursive: true,
    });
    savedToDocs = true;
    onStatus?.('saved_documents');
  } catch {
    // Fallback to Cache + native Share sheet
  }

  try {
    const cacheFile = await Filesystem.writeFile({
      path: filename,
      data: base64Data,
      directory: Directory.Cache,
      recursive: true,
    });
    await Share.share({
      title: `${receipt.shopName} · ${receipt.orderCode}`,
      files: [cacheFile.uri],
      dialogTitle: filename,
    });
    if (!savedToDocs) {
      onStatus?.('shared');
    }
  } catch {
    if (!savedToDocs) {
      onStatus?.('error');
    }
  }
}

export function downloadReceiptPdf(
  receipt: CustomerReceipt,
  statusLabel: string,
  currency: string,
  options?: {
    onStatus?: (status: ReceiptSaveStatus) => void;
  }
): GeneratedReceiptPdf | null {
  const pdfBytes = generatePdfBytes(receipt, statusLabel, currency);
  if (!pdfBytes) {
    options?.onStatus?.('error');
    return null;
  }

  const filename = `receipt-${receipt.orderCode}.pdf`;
  const copyBuffer = new Uint8Array(pdfBytes.length);
  copyBuffer.set(pdfBytes);
  const blob = new Blob([copyBuffer.buffer], { type: 'application/pdf' });
  const blobUrl = URL.createObjectURL(blob);

  if (Capacitor.isNativePlatform()) {
    void saveAndSharePdfOnNativeAndroid(receipt, pdfBytes, options?.onStatus);
    return { blobUrl, filename };
  }

  try {
    const link = document.createElement('a');
    link.download = filename;
    link.href = blobUrl;
    link.rel = 'noopener';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      link.remove();
    }, 5_000);
    options?.onStatus?.(isEmbeddedIframe() ? 'iframe' : 'web');
  } catch {
    options?.onStatus?.(isEmbeddedIframe() ? 'iframe' : 'error');
  }

  return { blobUrl, filename };
}

export async function shareReceiptFileOrText(
  receipt: CustomerReceipt,
  statusLabel: string,
  currency: string
): Promise<boolean> {
  const text = formatReceiptText(receipt, statusLabel, currency);
  const pdfBytes = generatePdfBytes(receipt, statusLabel, currency);

  if (Capacitor.isNativePlatform() && pdfBytes) {
    try {
      const filename = `receipt-${receipt.orderCode}.pdf`;
      const cacheFile = await Filesystem.writeFile({
        path: filename,
        data: uint8ArrayToBase64(pdfBytes),
        directory: Directory.Cache,
        recursive: true,
      });
      await Share.share({
        title: `${receipt.shopName} · ${receipt.orderCode}`,
        files: [cacheFile.uri],
        dialogTitle: filename,
      });
      return true;
    } catch {
      return false;
    }
  }

  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return false;
  }

  if (pdfBytes) {
    const copyBuffer = new Uint8Array(pdfBytes.length);
    copyBuffer.set(pdfBytes);
    const pdfBlob = new Blob([copyBuffer.buffer], { type: 'application/pdf' });
    const file = new File([pdfBlob], `receipt-${receipt.orderCode}.pdf`, {
      type: 'application/pdf',
    });
    if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          title: `${receipt.shopName} · ${receipt.orderCode}`,
          text,
          files: [file],
        });
        return true;
      } catch {
        return false;
      }
    }
  }

  try {
    await navigator.share({
      title: `${receipt.shopName} · ${receipt.orderCode}`,
      text,
    });
    return true;
  } catch {
    return false;
  }
}
