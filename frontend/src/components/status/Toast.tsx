import React, { useEffect, useState, useCallback, useRef } from "react";
import { CheckCircle2, XCircle, X } from "lucide-react";

export interface Toast {
  id: string;
  type: "success" | "error";
  message: string;
}

interface ToastContextValue {
  toasts: Toast[];
  showToast: (type: Toast["type"], message: string) => void;
  dismissToast: (id: string) => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const ctx = React.useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(0);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (type: Toast["type"], message: string) => {
      const id = String(nextId.current++);
      setToasts((prev) => [...prev, { id, type, message }]);
      // Auto-dismiss after 4 seconds
      setTimeout(() => dismissToast(id), 4000);
    },
    [dismissToast]
  );

  return (
    <ToastContext.Provider value={{ toasts, showToast, dismissToast }}>
      {children}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </ToastContext.Provider>
  );
};

const ToastContainer: React.FC<{
  toasts: Toast[];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;
  return (
    <div
      className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 pointer-events-none"
      aria-live="polite"
      aria-relevant="additions removals"
    >
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} onDismiss={onDismiss} />
      ))}
    </div>
  );
};

const ToastItem: React.FC<{
  toast: Toast;
  onDismiss: (id: string) => void;
}> = ({ toast, onDismiss }) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Trigger enter animation
    requestAnimationFrame(() => setVisible(true));
  }, []);

  const isSuccess = toast.type === "success";

  return (
    <div
      className={`
        pointer-events-auto flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg border
        transition-all duration-300 ease-out min-w-[280px] max-w-sm
        ${visible ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}
        ${
          isSuccess
            ? "bg-white dark:bg-gray-800 border-emerald-200 dark:border-emerald-800"
            : "bg-white dark:bg-gray-800 border-rose-200 dark:border-rose-800"
        }
      `}
      role="alert"
    >
      {isSuccess ? (
        <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" aria-hidden />
      ) : (
        <XCircle className="h-4 w-4 text-rose-500 shrink-0" aria-hidden />
      )}
      <span className="text-sm text-gray-800 dark:text-gray-200 flex-1">
        {toast.message}
      </span>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        className="
          p-0.5 rounded text-gray-400 hover:text-gray-600 dark:hover:text-gray-200
          focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500
          transition-colors
        "
        aria-label="Dismiss notification"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};

