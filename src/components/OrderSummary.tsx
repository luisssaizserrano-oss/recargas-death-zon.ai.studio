import React, { useMemo } from 'react';
import { PackageItem, CartItem, ReceiptData } from '../types';
import { calculateCartTotals, formatBs } from '../data/packages';
import { isValidReference } from '../utils/receiptShare';
import { Sparkles, Gamepad2, UserCheck, CreditCard, AlertTriangle, CheckCircle2, MessageSquareText, ArrowRight, ShieldCheck, ShoppingCart, Camera } from 'lucide-react';

interface OrderSummaryProps {
  playerId: string;
  isVerified?: boolean;
  playerNickname?: string;
  selectedPackage: PackageItem | null;
  cart?: CartItem[];
  referenceNumber: string;
  receipt: ReceiptData | null;
  appliedCoupon: { code: string; percent: number } | null;
  stepNumber?: number;
  onOpenCart?: () => void;
  onSendWhatsApp: () => void;
}

export const OrderSummary: React.FC<OrderSummaryProps> = ({
  playerId,
  isVerified = false,
  selectedPackage,
  cart = [],
  referenceNumber,
  receipt,
  appliedCoupon,
  stepNumber = 4,
  onOpenCart,
  onSendWhatsApp,
}) => {
  const effectiveCart = useMemo<CartItem[]>(() => {
    if (cart && cart.length > 0) return cart;
    if (selectedPackage) return [{ packageItem: selectedPackage, quantity: 1 }];
    return [];
  }, [cart, selectedPackage]);

  const discountPercent = appliedCoupon ? appliedCoupon.percent : 0;
  const totals = useMemo(() => calculateCartTotals(effectiveCart, discountPercent), [effectiveCart, discountPercent]);
  const hasItems = effectiveCart.length > 0;
  const isRefReady = isValidReference(referenceNumber);
  const canSend = Boolean(playerId.trim().length >= 5 && hasItems && isRefReady);

  return (
    <section id={`step-${stepNumber}`} className="bg-[#09111f]/90 backdrop-blur-md border border-cyan-500/20 rounded-2xl p-3 sm:p-5 shadow-2xl space-y-2.5 sm:space-y-3.5 scroll-mt-20">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800/80 pb-2 sm:pb-2.5">
        <div className="flex items-center gap-2 sm:gap-2.5">
          <span className="flex items-center justify-center w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-cyan-500 text-black font-extrabold font-['Oswald'] text-xs sm:text-sm shadow-md shadow-cyan-500/30 shrink-0">
            {stepNumber}
          </span>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-400" />
            <h2 className="font-['Oswald'] text-sm sm:text-lg uppercase tracking-wider text-white">
              Resumen de Pedido
            </h2>
          </div>
        </div>
        <span className="text-[9px] sm:text-[10px] bg-cyan-950 text-cyan-400 border border-cyan-800/60 px-2 sm:px-2.5 py-0.5 rounded-full font-mono font-semibold">
          Blood Strike
        </span>
      </div>

      {/* Ticket Body */}
      <div className="bg-[#040812] border border-slate-800/80 rounded-xl p-2.5 sm:p-3.5 space-y-2 sm:space-y-2.5 font-sans text-xs">
        {/* Game */}
        <div className="flex items-center justify-between py-1 border-b border-slate-900/80">
          <span className="text-slate-300 flex items-center gap-1.5 font-medium">
            <Gamepad2 className="w-3.5 h-3.5 text-cyan-400" /> Juego:
          </span>
          <span className="font-semibold text-slate-100">Blood Strike</span>
        </div>

        {/* Player ID & Nickname */}
        <div className="flex items-center justify-between py-1 border-b border-slate-900/80">
          <span className="text-slate-300 flex items-center gap-1.5 font-medium">
            <UserCheck className="w-3.5 h-3.5 text-cyan-400" /> ID de Usuario:
          </span>
          {playerId ? (
            <div className="flex flex-col items-end">
              <span className="font-mono font-bold text-cyan-200 bg-cyan-950/80 px-2.5 py-0.5 rounded-lg border border-cyan-500/50 flex items-center gap-1.5">
                {playerId}
                {isVerified && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
              </span>
            </div>
          ) : (
            <span className="text-rose-300 italic text-[11px] font-medium">Pendiente en Paso 1...</span>
          )}
        </div>

        {/* Products in Cart or Selected Package */}
        <div className="py-1.5 border-b border-slate-900/80">
          <div className="flex items-center justify-between mb-1">
            <span className="text-slate-300 flex items-center gap-1.5 font-medium">
              <ShoppingCart className="w-3.5 h-3.5 text-cyan-400" />
              <span>{effectiveCart.length > 1 || (effectiveCart[0]?.quantity > 1) ? `Pedido (${totals.itemCount} artículos):` : 'Producto:'}</span>
            </span>

            {onOpenCart && effectiveCart.length > 0 && (
              <button
                type="button"
                onClick={onOpenCart}
                className="text-[11px] text-cyan-400 hover:text-cyan-300 underline cursor-pointer"
              >
                Ver / Modificar Carrito
              </button>
            )}
          </div>

          {effectiveCart.length > 0 ? (
            <div className="space-y-1.5 mt-1.5">
              {effectiveCart.map((item) => (
                <div
                  key={item.packageItem.id}
                  className="flex items-center justify-between gap-2 text-xs bg-slate-900/60 p-1.5 sm:p-2 rounded-lg border border-slate-800"
                >
                  <div className="flex items-center gap-2 truncate">
                    {item.packageItem.image ? (
                      <img
                        src={item.packageItem.image}
                        alt={item.packageItem.name}
                        width="24"
                        height="24"
                        className="w-6 h-6 rounded object-cover border border-white/20 shrink-0"
                      />
                    ) : (
                      <span className="text-xs">🪙</span>
                    )}
                    <span className="font-semibold text-white truncate">
                      <span className="text-emerald-400 font-bold font-mono mr-1.5">x{item.quantity}</span>
                      {item.packageItem.name}
                    </span>
                  </div>
                  <span className="font-mono text-cyan-200 shrink-0 text-right">
                    {formatBs(item.packageItem.priceNumeric * item.quantity)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <span className="text-rose-300 italic text-[11px] font-medium">Selecciona al menos un paquete en Paso 2</span>
          )}
        </div>

        {/* Reference Number status */}
        <div className="flex items-center justify-between py-1 border-b border-slate-900/80">
          <span className="text-slate-300 flex items-center gap-1.5 font-medium">
            <CreditCard className="w-3.5 h-3.5 text-cyan-400" /> N° Referencia / ID:
          </span>
          {referenceNumber.trim() ? (
            <span className="font-mono font-bold text-emerald-300 bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-500/50">
              #{referenceNumber}
            </span>
          ) : (
            <span className="text-amber-300 italic text-[11px] font-medium flex items-center gap-1">
              <AlertTriangle className="w-3 h-3 text-amber-400" /> Requerido en Paso 3 (Pago)
            </span>
          )}
        </div>

        {/* Payment Receipt Status */}
        <div className="flex items-center justify-between py-1 border-b border-slate-900/80 gap-2">
          <span className="text-slate-300 flex items-center gap-1.5 font-medium">
            <Camera className="w-3.5 h-3.5 text-cyan-400" /> Captura de Pago:
          </span>
          {receipt ? (
            <div className="flex items-center gap-2 min-w-0">
              <img
                src={receipt.previewUrl}
                alt="Vista previa de captura"
                width="24"
                height="24"
                className="w-6 h-6 rounded object-cover border border-emerald-500/60 shrink-0"
              />
              <span className="text-emerald-300 font-semibold text-[11px] flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> Lista ({receipt.sizeLabel})
              </span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => document.getElementById('receipt-upload')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
              className="text-amber-300 hover:text-amber-200 italic text-[11px] font-medium underline cursor-pointer"
            >
              Adjuntar en Paso 3
            </button>
          )}
        </div>

        {/* Coupon applied badge if any */}
        {appliedCoupon && (
          <div className="flex items-center justify-between py-1 border-b border-slate-900 text-emerald-300">
            <span className="flex items-center gap-1 text-[11px]">
              <Sparkles className="w-3 h-3" /> Cupón "{appliedCoupon.code}":
            </span>
            <span className="font-mono font-bold text-[11px]">-{appliedCoupon.percent}% OFF (-{totals.formattedDiscountBs})</span>
          </div>
        )}

        {/* Total Price Display */}
        <div className="pt-2 flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-300 block">Total a Pagar</span>
            <div className="flex flex-col">
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold font-['Oswald'] text-emerald-400 tracking-wide">
                  {hasItems ? totals.formattedTotalBs : '0,00 Bs'}
                </span>
                {appliedCoupon && hasItems && (
                  <span className="text-xs text-slate-300 line-through font-mono">
                    {totals.formattedSubtotalBs}
                  </span>
                )}
              </div>
              {hasItems && (
                <span className="text-xs text-slate-300 font-mono font-medium">
                  Referencia en Dólares: <strong className="text-slate-100">{totals.formattedTotalUsd}</strong>
                </span>
              )}
            </div>
          </div>

          {appliedCoupon && (
            <span className="bg-emerald-950 text-emerald-300 border border-emerald-500/60 text-[10px] font-bold px-2.5 py-1 rounded-lg shadow-sm">
              -{appliedCoupon.percent}% APLICADO
            </span>
          )}
        </div>

        {/* Final WhatsApp Button at the bottom of the Ticket (Step 4) */}
        <div className="pt-3 border-t border-slate-800/80 space-y-1.5">
          <button
            type="button"
            onClick={onSendWhatsApp}
            aria-label="Enviar pedido por WhatsApp al soporte oficial"
            className={`w-full py-3 px-4 rounded-xl font-['Oswald'] uppercase tracking-wider text-sm font-bold transition-all flex items-center justify-center gap-2.5 shadow-xl cursor-pointer ${
              canSend
                ? 'bg-emerald-500 hover:bg-emerald-400 text-black shadow-emerald-500/30 active:scale-[0.99]'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700/60'
            }`}
          >
            <MessageSquareText className="w-5 h-5" />
            <span>{receipt ? 'Enviar Pedido y Captura por WhatsApp' : 'Enviar Pedido por WhatsApp'}</span>
            <ArrowRight className="w-4 h-4 ml-auto opacity-70" />
          </button>
          <div className="flex items-center justify-center gap-1.5 text-[10px] text-slate-300">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>Verificación rápida por User ID y entrega en 5 a 15 minutos</span>
          </div>
        </div>
      </div>
    </section>
  );
};

