import { CartItem, CartTotals, ReceiptData } from '../types';
import { WHATSAPP_NUMBER, formatBs, formatUsd } from '../data/packages';

const MAX_RECEIPT_DIMENSION = 1280;
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB raw limit before compression

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('No se pudo leer la imagen seleccionada.'));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('No se pudo procesar la captura.'));
        }
      },
      mimeType,
      quality
    );
  });
}

/**
 * Comprime y normaliza la captura de pago en cliente:
 * - Reduce fotos pesadas a máximo 1280px manteniendo legibilidad del comprobante.
 * - Genera un Blob PNG para copiar al portapapeles (ClipboardItem universal)
 *   y un File JPEG liviano para compartir directamente por WhatsApp / Share API.
 */
export async function processReceiptImage(file: File): Promise<ReceiptData> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Selecciona un archivo de imagen válido (PNG, JPG o WEBP).');
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('La imagen es demasiado pesada (máximo 15 MB).');
  }

  const img = await loadImageFromFile(file);
  const scale = Math.min(1, MAX_RECEIPT_DIMENSION / Math.max(img.width, img.height, 1));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo inicializar el procesador de imagen.');
  }

  // Fondo blanco por si el comprobante PNG tiene transparencia
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const [shareBlob, pngBlob] = await Promise.all([
    canvasToBlob(canvas, 'image/jpeg', 0.86),
    canvasToBlob(canvas, 'image/png'),
  ]);

  const baseName = file.name.replace(/\.[^.]+$/, '') || 'comprobante_pago';
  const optimizedFile = new File([shareBlob], `${baseName}.jpg`, {
    type: 'image/jpeg',
    lastModified: Date.now(),
  });

  const previewUrl = URL.createObjectURL(shareBlob);

  return {
    file: optimizedFile,
    previewUrl,
    pngBlob,
    originalName: file.name || `${baseName}.jpg`,
    sizeLabel: formatFileSize(optimizedFile.size),
  };
}

/**
 * Copia la imagen PNG de la captura al portapapeles.
 * Devuelve true si se copió correctamente.
 */
export async function copyReceiptImageToClipboard(receipt: ReceiptData): Promise<boolean> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.clipboard ||
    typeof navigator.clipboard.write !== 'function' ||
    typeof ClipboardItem === 'undefined'
  ) {
    return false;
  }

  try {
    const item = new ClipboardItem({ 'image/png': receipt.pngBlob });
    await navigator.clipboard.write([item]);
    return true;
  } catch {
    return false;
  }
}

/**
 * Verifica si el navegador soporta compartir archivo de imagen + texto vía Web Share API.
 */
export function canShareReceiptFile(receipt: ReceiptData | null): boolean {
  if (!receipt || typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return false;
  }
  if (typeof navigator.canShare !== 'function') {
    return false;
  }
  try {
    return navigator.canShare({ files: [receipt.file] });
  } catch {
    return false;
  }
}

/**
 * Invoca la hoja nativa para compartir la captura + el texto del pedido (ideal en móviles con WhatsApp).
 */
export async function shareReceiptWithMessage(receipt: ReceiptData, message: string): Promise<'shared' | 'cancelled' | 'unsupported'> {
  if (!canShareReceiptFile(receipt)) {
    return 'unsupported';
  }
  try {
    await navigator.share({
      title: 'Comprobante de Pago - Recargas Death Zone',
      text: message,
      files: [receipt.file],
    });
    return 'shared';
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return 'cancelled';
    }
    return 'unsupported';
  }
}

/**
 * Descarga la captura optimizada para que aparezca de primera en la galería del dispositivo.
 */
export function downloadReceiptImage(receipt: ReceiptData, referenceNumber: string): void {
  const safeRef = referenceNumber.replace(/\D/g, '') || 'pago';
  const url = URL.createObjectURL(receipt.file);
  const link = document.createElement('a');
  link.href = url;
  link.download = `comprobante_deathzone_${safeRef}.jpg`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Copia texto plano al portapapeles sin usar window.prompt().
 */
export async function copyTextSafely(text: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export interface WhatsAppMessagePayload {
  playerId: string;
  playerNickname?: string;
  isVerified: boolean;
  effectiveCart: CartItem[];
  totals: CartTotals;
  referenceNumber: string;
  appliedCoupon: { code: string; percent: number } | null;
  hasReceipt: boolean;
}

export function buildWhatsAppOrderMessage({
  playerId,
  playerNickname,
  isVerified,
  effectiveCart,
  totals,
  referenceNumber,
  appliedCoupon,
  hasReceipt,
}: WhatsAppMessagePayload): string {
  let itemsList = '';
  if (effectiveCart.length === 1 && effectiveCart[0].quantity === 1) {
    itemsList = `📦 *Producto:* ${effectiveCart[0].packageItem.name}\n`;
  } else {
    itemsList =
      `🛒 *DETALLE DEL PEDIDO (${totals.itemCount} unidades):*\n` +
      effectiveCart
        .map(
          (item) =>
            `• ${item.quantity}x ${item.packageItem.name} - ${formatBs(
              item.packageItem.priceNumeric * item.quantity
            )} (Ref: ${formatUsd(item.packageItem.priceUsd * item.quantity)})`
        )
        .join('\n') +
      `\n━━━━━━━━━━━━━━━━━━━━\n📦 *Total Artículos:* ${totals.itemCount} unidades\n`;
  }

  let mensaje =
    `⚡ *NUEVA RECARGA - DEATH ZONE* ⚡\n\n` +
    `🎮 *Juego:* Blood Strike\n` +
    `🆔 *User ID:* ${playerId.trim()}${playerNickname ? ` (${playerNickname})` : ''}${isVerified ? ' (Verificado ✓)' : ''}\n` +
    itemsList +
    `💳 *Método de Pago:* Pago Móvil\n` +
    `🔢 *N° Referencia Pago Móvil (6 dígitos):* ${referenceNumber.trim()}\n`;

  if (appliedCoupon) {
    mensaje += `🏷️ *Cupón Aplicado:* ${appliedCoupon.code} (-${appliedCoupon.percent}%)\n`;
    mensaje += `💵 *Monto Total:* ${totals.formattedTotalBs} (Ref: ${totals.formattedTotalUsd})\n`;
  } else {
    mensaje += `💰 *Monto Total:* ${totals.formattedTotalBs} (Ref: ${totals.formattedTotalUsd})\n`;
  }

  if (hasReceipt) {
    mensaje += `📸 *Captura de pago:* Adjunta / pegada en este chat\n`;
  } else {
    mensaje += `📸 *Captura de pago:* Por adjuntar en este chat\n`;
  }

  mensaje += `\n📌 *Estado:* Comprobante registrado. Listo para verificación y entrega.`;

  return mensaje;
}

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function isValidReference(referenceNumber: string): boolean {
  return /^\d{6}$/.test(referenceNumber.trim());
}
