import React, { useEffect } from 'react';
import { CheckCircle, AlertCircle, Info, X } from 'lucide-react';

interface ToastProps {
  message: string | null;
  type?: 'success' | 'error' | 'info';
  onClose: () => void;
}

export const Toast: React.FC<ToastProps> = ({ message, type = 'success', onClose }) => {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(onClose, 3800);
    return () => clearTimeout(timer);
  }, [message, onClose]);

  if (!message) return null;

  return (
    <div
      role="alert"
      className="fixed top-3 left-3 right-3 sm:left-auto sm:top-4 sm:right-4 z-[60] sm:max-w-sm animate-toast-in pointer-events-none"
    >
      <div
        className={`pointer-events-auto flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border shadow-2xl backdrop-blur-md transition-colors ${
          type === 'success'
            ? 'bg-emerald-950/95 border-emerald-500/80 text-emerald-100 shadow-emerald-950/50'
            : type === 'error'
            ? 'bg-rose-950/95 border-rose-500/80 text-rose-100 shadow-rose-950/50'
            : 'bg-cyan-950/95 border-cyan-500/80 text-cyan-100 shadow-cyan-950/50'
        }`}
      >
        {type === 'success' && <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />}
        {type === 'error' && <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />}
        {type === 'info' && <Info className="w-4 h-4 text-cyan-400 shrink-0" />}

        <p className="text-xs sm:text-sm font-medium tracking-wide flex-1 leading-snug">{message}</p>

        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar notificación"
          className="p-1 hover:bg-white/10 rounded-lg transition-colors text-slate-300 hover:text-white cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
