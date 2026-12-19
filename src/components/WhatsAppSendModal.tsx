import React, { useEffect, useState } from 'react';
import { ReceiptData } from '../types';
import {
  canShareReceiptFile,
  copyReceiptImageToClipboard,
  copyTextSafely,
  downloadReceiptImage,
  shareReceiptWithMessage,
} from '../utils/receiptShare';
import {
  Check,
  CheckCircle2,
  ClipboardCopy,
  Download,
  ExternalLink,
  Image as ImageIcon,
  MessageSquareText,
  Share2,
  X,
} from 'lucide-react';

interface WhatsAppSendModalProps {
  isOpen: boolean;
  onClose: () => void;
  whatsappUrl: string;
  orderMessage: string;
  referenceNumber: string;
  receipt: ReceiptData | null;
  copiedOnOpen: boolean;
  onToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const WhatsAppSendModal: React.FC<WhatsAppSendModalProps> = ({
  isOpen,
  onClose,
  whatsappUrl,
  orderMessage,
  referenceNumber,
  receipt,
  copiedOnOpen,
  onToast,
}) => {
  const [imageCopied, setImageCopied] = useState(copiedOnOpen);
  const [textCopied, setTextCopied] = useState(false);

  useEffect(() => {
    setImageCopied(copiedOnOpen);
  }, [copiedOnOpen, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const supportsFileShare = canShareReceiptFile(receipt);

  const handleCopyImage = async () => {
    if (!receipt) return;
    const ok = await copyReceiptImageToClipboard(receipt);
    if (ok) {
      setImageCopied(true);
      onToast('Captura copiada. Solo pégala en el chat de WhatsApp.', 'success');
    } else {
      onToast('Tu navegador no permite copiar imágenes directo. Usa Descargar o Compartir.', 'info');
    }
  };

  const handleShareAll = async () => {
    if (!receipt) return;
    const result = await shareReceiptWithMessage(receipt, orderMessage);
    if (result === 'shared') {
      onToast('Captura y pedido enviados desde compartir.', 'success');
    } else if (result === 'unsupported') {
      onToast('Usa "Abrir WhatsApp" y pega o adjunta la captura.', 'info');
    }
  };

  const handleDownload = () => {
    if (!receipt) return;
    downloadReceiptImage(receipt, referenceNumber);
    onToast('Captura guardada en tus descargas / galería.', 'success');
  };

  const handleCopyText = async () => {
    const ok = await copyTextSafely(orderMessage);
    if (ok) {
      setTextCopied(true);
      onToast('Texto del pedido copiado.', 'success');
      setTimeout(() => setTextCopied(false), 2000);
    } else {
      onToast('No se pudo copiar el texto.', 'error');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="wa-send-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[#09111f] border border-emerald-500/40 rounded-2xl p-4 sm:p-5 text-white shadow-[0_0_50px_rgba(0,0,0,0.9)] space-y-4"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 shrink-0">
              <MessageSquareText className="w-5 h-5" />
            </div>
            <div>
              <h2 id="wa-send-title" className="font-['Oswald'] text-lg uppercase tracking-wider text-white leading-tight">
                Enviar Pedido por WhatsApp
              </h2>
              <p className="text-[11px] text-slate-300">
                WhatsApp web/enlaces no adjuntan fotos automáticamente
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Receipt preview & step status */}
        {receipt ? (
          <div className="bg-[#040812] border border-emerald-500/30 rounded-xl p-3 space-y-2.5">
            <div className="flex items-center gap-3">
              <img
                src={receipt.previewUrl}
                alt="Captura de pago lista para enviar"
                className="w-14 h-14 object-cover rounded-lg border border-emerald-500/40 shrink-0 bg-black"
              />
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex items-center gap-1.5 text-emerald-400 font-bold text-xs">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{imageCopied ? 'Captura copiada al portapapeles' : 'Captura lista para adjuntar'}</span>
                </div>
                <p className="text-[11px] text-slate-300 leading-snug">
                  {imageCopied
                    ? 'Al abrir el chat de WhatsApp, presiona Pegar (Ctrl+V o mantener pulsado) para enviar la foto junto con tu pedido.'
                    : 'Usa "Compartir Captura + Pedido" en tu teléfono, o descarga/copia la foto y adjúntala en el chat.'}
                </p>
                <p className="text-[10px] text-slate-400 font-mono truncate">
                  Ref: #{referenceNumber} • {receipt.sizeLabel}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={handleCopyImage}
                className="py-1.5 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-semibold text-cyan-200 flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                {imageCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <ImageIcon className="w-3.5 h-3.5 text-cyan-400" />}
                <span>{imageCopied ? 'Copiada' : 'Copiar Captura'}</span>
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="py-1.5 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-semibold text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-amber-400" />
                <span>Descargar</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-amber-950/30 border border-amber-500/40 rounded-xl p-3 text-xs text-amber-200 leading-relaxed">
            No adjuntaste captura en el Paso 3. Puedes enviar el pedido ahora y adjuntar tu comprobante directamente dentro del chat de WhatsApp.
          </div>
        )}

        {/* Action buttons */}
        <div className="space-y-2">
          {receipt && supportsFileShare && (
            <button
              type="button"
              onClick={handleShareAll}
              className="w-full py-2.5 px-4 rounded-xl font-['Oswald'] uppercase tracking-wider text-sm font-bold bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-black shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Share2 className="w-4 h-4" />
              <span>Enviar Captura + Pedido</span>
            </button>
          )}

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onToast(receipt ? 'Abriendo WhatsApp — pega o adjunta tu captura en el chat.' : 'Abriendo WhatsApp...', 'success')}
            className={`w-full py-2.5 px-4 rounded-xl font-['Oswald'] uppercase tracking-wider text-sm font-bold flex items-center justify-center gap-2 transition-colors ${
              receipt && supportsFileShare
                ? 'bg-[#040812] hover:bg-emerald-950/60 border border-emerald-500/60 text-emerald-300'
                : 'bg-emerald-500 hover:bg-emerald-400 text-black shadow-lg shadow-emerald-500/25'
            }`}
          >
            <MessageSquareText className="w-4 h-4" />
            <span>Abrir Chat de WhatsApp</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-80" />
          </a>

          <button
            type="button"
            onClick={handleCopyText}
            className="w-full py-2 px-3 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-xs font-semibold text-slate-300 flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            {textCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <ClipboardCopy className="w-3.5 h-3.5 text-slate-400" />}
            <span>{textCopied ? 'Texto del pedido copiado' : 'Copiar texto del pedido'}</span>
          </button>
        </div>

        <p className="text-[10px] text-center text-slate-400">
          Al abrir WhatsApp recuerda enviar tanto el mensaje como la foto de tu comprobante.
        </p>
      </div>
    </div>
  );
};
