import { useEffect } from 'react';
import { AlertTriangle, FileSpreadsheet, X } from 'lucide-react';

export interface ConfirmDialogState {
  title: string;
  description: string;
  details?: string[];
  confirmLabel: string;
  tone?: 'primary' | 'danger';
  onConfirm: () => Promise<void> | void;
}

interface ConfirmModalProps {
  dialog: ConfirmDialogState | null;
  isBusy: boolean;
  onClose: () => void;
}

export function ConfirmModal({ dialog, isBusy, onClose }: ConfirmModalProps) {
  useEffect(() => {
    if (!dialog) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isBusy) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [dialog, isBusy, onClose]);

  if (!dialog) return null;

  const isDanger = dialog.tone === 'danger';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-[2px] p-4"
      onClick={() => {
        if (!isBusy) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div
        className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 px-6 pt-5 pb-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                isDanger
                  ? 'bg-red-50 text-red-600'
                  : 'bg-orange-50 text-orange-600'
              }`}
            >
              {isDanger ? (
                <AlertTriangle className="w-5 h-5" aria-hidden="true" />
              ) : (
                <FileSpreadsheet className="w-5 h-5" aria-hidden="true" />
              )}
            </div>
            <h2
              id="confirm-modal-title"
              className="text-lg font-bold text-slate-900 leading-snug"
            >
              {dialog.title}
            </h2>
          </div>

          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-40 transition-colors"
            aria-label="Cancel action"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 pb-5 space-y-3">
          <p className="text-sm text-slate-600 leading-relaxed">
            {dialog.description}
          </p>

          {dialog.details && dialog.details.length > 0 && (
            <ul className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5 text-xs text-slate-700">
              {dialog.details.map((item) => (
                <li key={item} className="font-mono leading-relaxed">
                  {item}
                </li>
              ))}
            </ul>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-3">
            <button
              type="button"
              disabled={isBusy}
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 text-sm font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 disabled:opacity-45 rounded-xl transition-colors whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => dialog.onConfirm()}
              className={`min-h-[44px] px-4 py-2 text-sm font-semibold text-white rounded-xl transition-colors whitespace-nowrap disabled:opacity-55 ${
                isDanger
                  ? 'bg-red-600 hover:bg-red-700'
                  : 'bg-orange-600 hover:bg-orange-700'
              }`}
            >
              {isBusy ? 'Syncing…' : dialog.confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
