import React from 'react';
import { useStore } from '../context/StoreContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useStore();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 left-4 z-[80] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none">
      {toasts.map((toast) => {
        const toneStyles =
          toast.tone === 'danger'
            ? 'bg-status-danger-bg border-status-danger-border text-status-danger-text'
            : toast.tone === 'warning'
            ? 'bg-status-warning-bg border-status-warning-border text-status-warning-text'
            : toast.tone === 'info'
            ? 'bg-ai-surface border-tertiary text-tertiary'
            : 'bg-status-success-bg border-status-success-border text-status-success-text';

        const iconName =
          toast.tone === 'danger'
            ? 'error'
            : toast.tone === 'warning'
            ? 'warning'
            : toast.tone === 'info'
            ? 'info'
            : 'check_circle';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto border-2 border-border-dark bg-surface-card shadow-[4px_4px_0px_#1C1917] p-3 flex items-start gap-2.5 animate-in fade-in slide-in-from-bottom-2`}
          >
            <div
              className={`w-8 h-8 border-2 flex items-center justify-center shrink-0 ${toneStyles}`}
            >
              <span className="material-symbols-outlined text-[18px]">{iconName}</span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-display text-xs font-extrabold uppercase text-text-primary">
                {toast.title}
              </div>
              <div className="font-sans text-xs text-text-secondary mt-0.5 leading-snug">
                {toast.message}
              </div>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="w-6 h-6 flex items-center justify-center text-text-secondary hover:text-text-primary cursor-pointer"
              aria-label="Cerrar notificación"
            >
              <span className="material-symbols-outlined text-[16px]">close</span>
            </button>
          </div>
        );
      })}
    </div>
  );
};
