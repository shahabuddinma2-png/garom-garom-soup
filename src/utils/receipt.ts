import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { CustomerReceipt } from '../types';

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

export function formatReceiptText(
  receipt: CustomerReceipt,
  statusLabel: string,
  currency: string
): string {
  const dateText = new Date(receipt.createdAtIso).toLocaleString();
  const itemLines =
    receipt.items.length > 0
      ? receipt.items
          .map(
            (it) =>
              `- ${it.qty}x ${it.name} (${it.spiceLevel}${
                it.toppings.length ? `, ${it.toppings.join(', ')}` : ''
              }) = ${currency} ${it.lineTotalPkr}`
          )
          .join('\n')
      : '-';

  return [
    `=== ${receipt.shopName} ===`,
    `${receipt.shopLandmark}`,
    `Order Code: ${receipt.orderCode}`,
    `Secret Pickup PIN: #${receipt.receiptPin}`,
    `Time: ${dateText}`,
    `Customer: ${receipt.customerName} (${receipt.customerPhone})`,
    `Status: ${statusLabel}`,
    `--- Items ---`,
    itemLines,
    `-------------`,
    `Payment: ${receipt.paymentMethod} (${receipt.paymentReference})`,
    `Total: ${currency} ${receipt.totalPkr}`,
  ].join('\n');
}

export function renderReceiptCanvas(
  receipt: CustomerReceipt,
  statusLabel: string,
  currency: string
): HTMLCanvasElement | null {
  const width = 640;
  const lineHeight = 28;
  const itemRows = receipt.items.reduce(
    (sum, item) => sum + 1 + (item.toppings.length ? 1 : 0),
    0
  );
  const height = 490 + Math.max(1, itemRows) * lineHeight;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Background paper
  ctx.fillStyle = '#FAF9F6';
  ctx.fillRect(0, 0, width, height);

  // Outer receipt border
  ctx.strokeStyle = '#D6D3CD';
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 16, width - 32, height - 32);

  // Header band
  ctx.fillStyle = '#18181B';
  ctx.fillRect(16, 16, width - 32, 110);

  ctx.fillStyle = '#FBBF24';
  ctx.font = 'bold 13px "DM Sans", "Hind Siliguri", sans-serif';
  ctx.fillText('OFFICIAL ORDER RECEIPT', 36, 44);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 24px "DM Sans", "Hind Siliguri", sans-serif';
  ctx.fillText(receipt.shopName, 36, 78);

  ctx.fillStyle = '#D6D3D1';
  ctx.font = '13px "DM Sans", "Hind Siliguri", sans-serif';
  ctx.fillText((receipt.shopLandmark || '').slice(0, 62), 36, 106);

  // Order Code + Secret PIN box
  ctx.fillStyle = '#F3F1EC';
  ctx.fillRect(36, 144, width - 72, 84);
  ctx.strokeStyle = '#E7E5E4';
  ctx.lineWidth = 1;
  ctx.strokeRect(36, 144, width - 72, 84);

  ctx.fillStyle = '#52525B';
  ctx.font = '13px "DM Sans", "Hind Siliguri", sans-serif';
  ctx.fillText('ORDER CODE', 54, 170);
  ctx.fillText('SECRET PICKUP PIN', 340, 170);

  ctx.fillStyle = '#18181B';
  ctx.font = 'bold 28px "JetBrains Mono", monospace';
  ctx.fillText(receipt.orderCode, 54, 208);

  ctx.fillStyle = '#B45309';
  ctx.fillText(`#${receipt.receiptPin}`, 340, 208);

  // Meta rows
  let y = 262;
  ctx.fillStyle = '#3F3F46';
  ctx.font = '14px "DM Sans", "Hind Siliguri", sans-serif';
  ctx.fillText(`Time: ${new Date(receipt.createdAtIso).toLocaleString()}`, 36, y);
  y += 24;
  ctx.fillText(
    `Customer: ${receipt.customerName} (${receipt.customerPhone})`.slice(0, 62),
    36,
    y
  );
  y += 24;
  ctx.fillText(`Status: ${statusLabel}`, 36, y);
  y += 22;

  // Divider
  ctx.strokeStyle = '#D6D3CD';
  ctx.beginPath();
  ctx.moveTo(36, y);
  ctx.lineTo(width - 36, y);
  ctx.stroke();
  y += 28;

  // Items
  ctx.fillStyle = '#18181B';
  ctx.font = 'bold 15px "DM Sans", "Hind Siliguri", sans-serif';
  ctx.fillText('ORDERED ITEMS', 36, y);
  y += 26;

  if (receipt.items.length === 0) {
    ctx.fillStyle = '#52525B';
    ctx.font = '14px "DM Sans", "Hind Siliguri", sans-serif';
    ctx.fillText('-', 36, y);
    y += 26;
  } else {
    for (const item of receipt.items) {
      ctx.fillStyle = '#18181B';
      ctx.font = 'bold 15px "DM Sans", "Hind Siliguri", sans-serif';
      ctx.fillText(`${item.qty}x ${item.name}`.slice(0, 46), 36, y);
      const priceText = `${currency} ${item.lineTotalPkr}`;
      const priceWidth = ctx.measureText(priceText).width;
      ctx.fillText(priceText, width - 36 - priceWidth, y);
      y += 22;

      ctx.fillStyle = '#52525B';
      ctx.font = '13px "DM Sans", "Hind Siliguri", sans-serif';
      const meta = item.toppings.length
        ? `${item.spiceLevel} · ${item.toppings.join(', ')}`
        : item.spiceLevel;
      ctx.fillText(meta.slice(0, 68), 48, y);
      y += 24;
    }
  }

  // Total divider
  y += 6;
  ctx.strokeStyle = '#18181B';
  ctx.beginPath();
  ctx.moveTo(36, y);
  ctx.lineTo(width - 36, y);
  ctx.stroke();
  y += 30;

  ctx.fillStyle = '#18181B';
  ctx.font = 'bold 20px "DM Sans", "Hind Siliguri", sans-serif';
  ctx.fillText('TOTAL PAID / DUE', 36, y);
  const totalStr = `${currency} ${receipt.totalPkr}`;
  const totalWidth = ctx.measureText(totalStr).width;
  ctx.fillText(totalStr, width - 36 - totalWidth, y);
  y += 26;

  ctx.fillStyle = '#52525B';
  ctx.font = '13px "DM Sans", "Hind Siliguri", sans-serif';
  ctx.fillText(
    `Payment: ${receipt.paymentMethod} · Ref: ${receipt.paymentReference}`.slice(0, 64),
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

function dataUrlToBlob(dataUrl: string): Blob | null {
  try {
    const parts = dataUrl.split(',');
    if (parts.length < 2) return null;
    const mimeMatch = parts[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : 'image/png';
    const binary = atob(parts[1]);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mime });
  } catch {
    return null;
  }
}

async function saveAndShareOnNativeAndroid(
  receipt: CustomerReceipt,
  statusLabel: string,
  currency: string,
  dataUrl: string,
  onStatus?: (status: 'saved_documents' | 'shared' | 'web') => void
) {
  const base64Data = dataUrl.split(',')[1];
  if (!base64Data) return;

  const filename = `receipt-${receipt.orderCode}.png`;

  try {
    await Filesystem.writeFile({
      path: `GaromGaromSoup/${filename}`,
      data: base64Data,
      directory: Directory.Documents,
      recursive: true,
    });
    onStatus?.('saved_documents');
  } catch {
    // Documents write may fail on restricted storage configs; continue to Cache + Share sheet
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
      text: formatReceiptText(receipt, statusLabel, currency),
      files: [cacheFile.uri],
      dialogTitle: filename,
    });
    onStatus?.('shared');
  } catch {
    // User cancelled share sheet or device share unavailable; inline PNG preview remains visible
  }
}

export function downloadReceiptPng(
  receipt: CustomerReceipt,
  statusLabel: string,
  currency: string,
  options?: {
    onStatus?: (status: 'saved_documents' | 'shared' | 'web') => void;
  }
): string | null {
  const canvas = renderReceiptCanvas(receipt, statusLabel, currency);
  if (!canvas) return null;

  const dataUrl = canvas.toDataURL('image/png');
  const filename = `receipt-${receipt.orderCode}.png`;

  if (Capacitor.isNativePlatform()) {
    void saveAndShareOnNativeAndroid(
      receipt,
      statusLabel,
      currency,
      dataUrl,
      options?.onStatus
    );
    return dataUrl;
  }

  // Synchronous Blob conversion keeps user-gesture activation alive on mobile Chrome & Safari
  const blob = dataUrlToBlob(dataUrl);
  const href = blob ? URL.createObjectURL(blob) : dataUrl;
  const isObjectUrl = Boolean(blob);

  try {
    const link = document.createElement('a');
    link.download = filename;
    link.href = href;
    link.rel = 'noopener';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    options?.onStatus?.('web');

    setTimeout(() => {
      link.remove();
      if (isObjectUrl) {
        URL.revokeObjectURL(href);
      }
    }, 60_000);
  } catch {
    if (isObjectUrl) {
      URL.revokeObjectURL(href);
    }
  }

  return dataUrl;
}

export async function shareReceiptFileOrText(
  receipt: CustomerReceipt,
  statusLabel: string,
  currency: string
): Promise<boolean> {
  const text = formatReceiptText(receipt, statusLabel, currency);
  const canvas = renderReceiptCanvas(receipt, statusLabel, currency);

  if (Capacitor.isNativePlatform() && canvas) {
    const base64Data = canvas.toDataURL('image/png').split(',')[1];
    if (base64Data) {
      try {
        const filename = `receipt-${receipt.orderCode}.png`;
        const cacheFile = await Filesystem.writeFile({
          path: filename,
          data: base64Data,
          directory: Directory.Cache,
          recursive: true,
        });
        await Share.share({
          title: `${receipt.shopName} · ${receipt.orderCode}`,
          text,
          files: [cacheFile.uri],
          dialogTitle: filename,
        });
        return true;
      } catch {
        return false;
      }
    }
  }

  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return false;
  }

  if (canvas) {
    const blob = dataUrlToBlob(canvas.toDataURL('image/png'));
    if (blob) {
      const file = new File([blob], `receipt-${receipt.orderCode}.png`, {
        type: 'image/png',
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
