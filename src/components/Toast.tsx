import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { ToastMessage } from '../types';

interface ToastStackProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  return (
    <div
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-50 flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const toneStyles =
            toast.tone === 'success'
              ? 'border-emerald-400/35 bg-[#121D1A]/95 text-emerald-100'
              : toast.tone === 'error'
              ? 'border-rose-400/35 bg-[#211118]/95 text-rose-100'
              : toast.tone === 'warning'
              ? 'border-amber-400/35 bg-[#211A10]/95 text-amber-100'
              : 'border-[#FF5E7E]/30 bg-[#191224]/95 text-[#F7F4FB]';

          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 24, scale: 0.96 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              role="status"
              className={`pointer-events-auto rounded-2xl border backdrop-blur-md p-4 shadow-2xl flex items-start gap-3 ${toneStyles}`}
            >
              <div className="mt-0.5 shrink-0">
                {toast.tone === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                ) : toast.tone === 'error' || toast.tone === 'warning' ? (
                  <AlertTriangle
                    className={`w-4 h-4 ${
                      toast.tone === 'error' ? 'text-rose-400' : 'text-amber-400'
                    }`}
                    aria-hidden="true"
                  />
                ) : (
                  <Info className="w-4 h-4 text-[#FFC107]" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold leading-snug">{toast.title}</p>
                {toast.description && (
                  <p className="text-xs opacity-80 mt-0.5 leading-relaxed">
                    {toast.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                aria-label="Dismiss notification"
                className="p-1 rounded-lg opacity-70 hover:opacity-100 transition-opacity shrink-0"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
