import React, { useState, useMemo } from 'react';
import { PackageItem, CartItem, ReceiptData } from '../types';
import { PAYMENT_DETAILS, calculateCartTotals } from '../data/packages';
import { copyTextSafely, isValidReference, processReceiptImage } from '../utils/receiptShare';
import { CreditCard, Copy, Check, Building2, Phone, FileText, Hash, AlertCircle, ArrowRight, ShoppingCart, Camera, Upload, CheckCircle2, Trash2, Loader2, Eye } from 'lucide-react';

interface PagoMovilStepProps {
  playerId: string;
  isVerified?: boolean;
  selectedPackage: PackageItem | null;
  cart?: CartItem[];
  referenceNumber: string;
  setReferenceNumber: (ref: string) => void;
  receipt: ReceiptData | null;
  onReceiptChange: (receipt: ReceiptData | null) => void;
  appliedCoupon: { code: string; percent: number } | null;
  onToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  stepNumber?: number;
  onOpenCart?: () => void;
}

export const PagoMovilStep: React.FC<PagoMovilStepProps> = ({
  selectedPackage,
  cart = [],
  referenceNumber,
  setReferenceNumber,
  receipt,
  onReceiptChange,
  appliedCoupon,
  onToast,
  stepNumber = 3,
  onOpenCart,
}) => {
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isProcessingReceipt, setIsProcessingReceipt] = useState(false);
  const [showFullPreview, setShowFullPreview] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Permitir volver a seleccionar el mismo archivo si el usuario lo quita
    e.target.value = '';
    if (!file) return;

    setIsProcessingReceipt(true);
    try {
      const processed = await processReceiptImage(file);
      onReceiptChange(processed);
      onToast(`Captura lista (${processed.sizeLabel}). Se incluirá al enviar por WhatsApp.`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo cargar la captura.';
      onToast(msg, 'error');
    } finally {
      setIsProcessingReceipt(false);
    }
  };

  const copyToClipboard = async (text: string, label: string) => {
    const ok = await copyTextSafely(text);
    if (ok) {
      setCopiedField(label);
      onToast(`¡${label} copiado!`, 'success');
      setTimeout(() => setCopiedField(null), 2000);
    } else {
      onToast(`No se pudo copiar ${label}.`, 'error');
    }
  };

  const copyAllPaymentData = () => {
    const fullText = `Pago Móvil - Recargas Death Zone\nBanco: ${PAYMENT_DETAILS.bank} (${PAYMENT_DETAILS.bankCode})\nCI: ${PAYMENT_DETAILS.idNumber.replace(/\./g, '')}\nTel: ${PAYMENT_DETAILS.phone}`;
    copyToClipboard(fullText, 'Datos de Pago Móvil');
  };

  const effectiveCart = useMemo<CartItem[]>(() => {
    if (cart && cart.length > 0) return cart;
    if (selectedPackage) return [{ packageItem: selectedPackage, quantity: 1 }];
    return [];
  }, [cart, selectedPackage]);

  const discountPercent = appliedCoupon ? appliedCoupon.percent : 0;
  const totals = useMemo(() => calculateCartTotals(effectiveCart, discountPercent), [effectiveCart, discountPercent]);
  const hasItems = effectiveCart.length > 0;

  const isRefValid = isValidReference(referenceNumber);

  return (
    <section id={`step-${stepNumber}`} className="bg-[#09111f]/90 backdrop-blur-md border border-cyan-500/20 rounded-2xl p-3 sm:p-5 shadow-2xl space-y-3 sm:space-y-4 scroll-mt-20">
      {/* Step Header */}
      <div className="flex items-center gap-2 sm:gap-2.5">
        <span className="flex items-center justify-center w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-cyan-500 text-black font-extrabold font-['Oswald'] text-xs sm:text-sm shadow-md shadow-cyan-500/30 shrink-0">
          {stepNumber}
        </span>
        <div>
          <h2 className="font-['Oswald'] text-sm sm:text-lg uppercase tracking-wider text-white">
            Pago Móvil y Datos de Pago
          </h2>
          <p className="text-[11px] sm:text-xs text-slate-300 hidden xs:block">Realiza tu Pago Móvil e ingresa tu número de referencia</p>
        </div>
      </div>

      {/* Cart Summary Banner */}
      {hasItems && (
        <div className="bg-[#040812] border border-cyan-500/30 rounded-xl p-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 shadow-inner">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              <ShoppingCart className="w-4 h-4" />
            </span>
            <div>
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">
                Monto Exacto a Transferir ({totals.itemCount} {totals.itemCount === 1 ? 'artículo' : 'artículos'}):
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-xl sm:text-2xl font-bold font-['Oswald'] text-emerald-400 tracking-wide">
                  {totals.formattedTotalBs}
                </span>
                <span className="text-xs text-slate-300 font-mono">
                  (Ref: {totals.formattedTotalUsd})
                </span>
              </div>
            </div>
          </div>

          {onOpenCart && effectiveCart.length > 0 && (
            <button
              type="button"
              onClick={onOpenCart}
              className="text-xs text-cyan-400 hover:text-cyan-300 font-bold font-['Oswald'] uppercase tracking-wider flex items-center gap-1 cursor-pointer ml-auto sm:ml-0 px-2.5 py-1 rounded-lg bg-cyan-950/40 border border-cyan-500/30 hover:bg-cyan-900/40 transition-colors"
            >
              <span>Ver Carrito</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* PAGO MÓVIL DETAILS DISPLAY */}
      <div className="space-y-2">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {/* Banco */}
          <div 
            onClick={() => copyToClipboard(`${PAYMENT_DETAILS.bank} (${PAYMENT_DETAILS.bankCode})`, 'Banco')}
            className="bg-[#040812] border border-slate-700/80 hover:border-cyan-400 p-2.5 rounded-xl cursor-pointer transition-all group flex items-start justify-between"
          >
            <div className="space-y-0.5">
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-300 flex items-center gap-1">
                <Building2 className="w-3 h-3 text-cyan-400" /> Banco
              </span>
              <p className="text-xs font-bold text-cyan-200 font-mono group-hover:text-white transition-colors">
                {PAYMENT_DETAILS.bank}
              </p>
              <span className="text-[10px] text-slate-300 font-mono block">Cod: {PAYMENT_DETAILS.bankCode}</span>
            </div>
            <button
              type="button"
              aria-label="Copiar datos del banco"
              className="text-slate-300 group-hover:text-cyan-300 p-0.5"
            >
              {copiedField === 'Banco' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>

          {/* Cédula */}
          <div 
            onClick={() => copyToClipboard(PAYMENT_DETAILS.idNumber.replace(/\./g, ''), 'Cédula')}
            className="bg-[#040812] border border-slate-700/80 hover:border-cyan-400 p-2.5 rounded-xl cursor-pointer transition-all group flex items-start justify-between"
          >
            <div className="space-y-0.5">
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-300 flex items-center gap-1">
                <FileText className="w-3 h-3 text-cyan-400" /> Cédula
              </span>
              <p className="text-xs font-bold text-cyan-200 font-mono group-hover:text-white transition-colors">
                {PAYMENT_DETAILS.idNumber}
              </p>
              <span className="text-[10px] text-slate-300 block">V-{PAYMENT_DETAILS.idNumber.replace(/\./g, '')}</span>
            </div>
            <button
              type="button"
              aria-label="Copiar número de cédula"
              className="text-slate-300 group-hover:text-cyan-300 p-0.5"
            >
              {copiedField === 'Cédula' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>

          {/* Teléfono */}
          <div 
            onClick={() => copyToClipboard(PAYMENT_DETAILS.phone.replace(/-/g, ''), 'Teléfono')}
            className="bg-[#040812] border border-slate-700/80 hover:border-cyan-400 p-2.5 rounded-xl cursor-pointer transition-all group flex items-start justify-between"
          >
            <div className="space-y-0.5">
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-300 flex items-center gap-1">
                <Phone className="w-3 h-3 text-cyan-400" /> Teléfono
              </span>
              <p className="text-xs font-bold text-cyan-200 font-mono group-hover:text-white transition-colors">
                {PAYMENT_DETAILS.phone}
              </p>
              <span className="text-[10px] text-slate-300 font-mono block">{PAYMENT_DETAILS.phone.replace(/-/g, '')}</span>
            </div>
            <button
              type="button"
              aria-label="Copiar número de teléfono"
              className="text-slate-300 group-hover:text-cyan-300 p-0.5"
            >
              {copiedField === 'Teléfono' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Copy All Data Button */}
      <button
        type="button"
        onClick={copyAllPaymentData}
        aria-label="Copiar todos los datos de Pago Móvil"
        className="w-full bg-[#040812] hover:bg-cyan-500 hover:text-black border border-cyan-500/30 hover:border-cyan-400 text-slate-200 font-['Oswald'] uppercase tracking-wider text-xs py-2 px-3 rounded-xl transition-all flex items-center justify-center gap-2 group shadow-md"
      >
        <CreditCard className="w-3.5 h-3.5 text-cyan-400 group-hover:text-black transition-colors" />
        <span>Copiar datos de Pago Móvil</span>
      </button>

      {/* Reference Input */}
      <div className="pt-1">
        <label 
          htmlFor="ref-input" 
          className="block text-xs font-semibold text-slate-200 uppercase tracking-wider mb-1 flex items-center justify-between"
        >
          <span className="flex items-center gap-1.5 text-cyan-300">
            <Hash className="w-3.5 h-3.5 text-cyan-400" />
            N° de Referencia Pago Móvil (6 dígitos)
          </span>
          <span className="text-[10px] font-bold text-amber-400 bg-amber-950/80 border border-amber-500/40 px-2 py-0.5 rounded-md flex items-center gap-1">
            <AlertCircle className="w-3 h-3 text-amber-400" />
            6 dígitos
          </span>
        </label>
        
        <input
          type="text"
          id="ref-input"
          value={referenceNumber}
          onChange={(e) => setReferenceNumber(e.target.value.replace(/\D/g, '').slice(0, 6))}
          placeholder="Ej. 123456 (exactamente 6 dígitos)"
          maxLength={6}
          required
          className={`w-full px-3 py-2 bg-[#040812] border rounded-xl text-white font-mono text-xs placeholder-slate-500 focus:outline-none transition-colors ${
            isRefValid 
              ? 'border-emerald-500/80 focus:border-emerald-400' 
              : 'border-slate-800 focus:border-amber-500'
          }`}
        />
        {referenceNumber.length > 0 && referenceNumber.length < 6 && (
          <p className="text-[10px] text-amber-400 font-medium mt-1">
            Faltan {6 - referenceNumber.length} dígitos (debe tener exactamente 6 dígitos)
          </p>
        )}
      </div>

      {/* CAPTURA DE PAGO (COMPROBANTE) */}
      <div className="pt-1 space-y-2">
        <label
          htmlFor="receipt-upload"
          className="block text-xs font-semibold text-slate-200 uppercase tracking-wider flex items-center justify-between"
        >
          <span className="flex items-center gap-1.5 text-cyan-300">
            <Camera className="w-3.5 h-3.5 text-cyan-400" />
            Captura de Pago (Comprobante)
          </span>
          <span className="text-[10px] text-emerald-300 font-medium">
            Optimizada para WhatsApp
          </span>
        </label>

        {receipt ? (
          <div className="space-y-2">
            <div className="relative bg-[#040812] border border-emerald-500/60 rounded-xl p-3 flex items-center justify-between gap-3 shadow-md shadow-emerald-500/10">
              <div className="flex items-center gap-3 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowFullPreview((prev) => !prev)}
                  className="relative w-12 h-12 rounded-lg border border-emerald-500/40 shrink-0 overflow-hidden cursor-pointer group"
                  title="Ver captura completa"
                  aria-label="Ver captura completa"
                >
                  <img
                    src={receipt.previewUrl}
                    alt="Captura de Pago"
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                    <Eye className="w-4 h-4 text-white" />
                  </span>
                </button>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-emerald-400 font-bold text-xs">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Captura Lista</span>
                  </div>
                  <p className="text-[11px] text-slate-300 truncate font-mono">
                    {receipt.originalName} ({receipt.sizeLabel})
                  </p>
                  <p className="text-[10px] text-cyan-300">
                    Al enviar por WhatsApp podrás enviarla o pegarla en 1 toque.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowFullPreview(false);
                  onReceiptChange(null);
                  onToast('Captura eliminada', 'info');
                }}
                className="p-2 text-rose-400 hover:text-rose-300 hover:bg-rose-950/50 rounded-lg transition-colors shrink-0 cursor-pointer"
                title="Quitar captura"
                aria-label="Quitar captura de pago"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            {showFullPreview && (
              <div className="bg-[#040812] border border-slate-700/80 rounded-xl p-2 flex flex-col items-center gap-1.5">
                <img
                  src={receipt.previewUrl}
                  alt="Vista ampliada del comprobante"
                  className="max-h-72 w-auto rounded-lg object-contain"
                />
                <button
                  type="button"
                  onClick={() => setShowFullPreview(false)}
                  className="text-[11px] text-cyan-400 hover:text-cyan-300 cursor-pointer"
                >
                  Ocultar vista previa
                </button>
              </div>
            )}
          </div>
        ) : (
          <label
            htmlFor="receipt-upload"
            className={`flex flex-col items-center justify-center p-3 bg-[#040812] hover:bg-[#060e1f] border border-dashed border-slate-700/80 hover:border-cyan-400 rounded-xl cursor-pointer transition-colors text-center space-y-1 group ${
              isProcessingReceipt ? 'opacity-70 pointer-events-none' : ''
            }`}
          >
            <div className="w-8 h-8 rounded-full bg-slate-800/80 group-hover:bg-cyan-500/10 border border-slate-700 group-hover:border-cyan-500/40 flex items-center justify-center text-slate-300 group-hover:text-cyan-300 transition-colors">
              {isProcessingReceipt ? <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-400" /> : <Upload className="w-3.5 h-3.5" />}
            </div>
            <div>
              <p className="text-xs font-medium text-slate-300 group-hover:text-cyan-300 transition-colors">
                {isProcessingReceipt ? 'Optimizando captura...' : 'Adjuntar captura de tu comprobante'}
              </p>
              <p className="text-[10px] text-slate-400">PNG, JPG o WEBP • Se comprime automáticamente</p>
            </div>
            <input
              type="file"
              id="receipt-upload"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        )}
      </div>
    </section>
  );
};
