"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { RiCheckboxCircleFill, RiErrorWarningFill, RiInformationFill } from "@remixicon/react";

/** Kratka obaveštenja ("toast") u donjem desnom uglu, npr. "Anketa je objavljena". */
type ToastType = "success" | "error" | "info";
type Toast = { id: number; type: ToastType; message: string };

const ToastContext = createContext<{ toast: (message: string, type?: ToastType) => void } | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toast = useCallback((message: string, type: ToastType = "success") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, type, message }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000);
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-full max-w-sm flex-col gap-2" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="animate-in pointer-events-auto flex items-start gap-3 rounded-xl bg-white p-4 text-sm shadow-lg ring-1 ring-slate-200"
          >
            {t.type === "success" && <RiCheckboxCircleFill className="size-5 shrink-0 text-emerald-500" />}
            {t.type === "error" && <RiErrorWarningFill className="size-5 shrink-0 text-rose-500" />}
            {t.type === "info" && <RiInformationFill className="size-5 shrink-0 text-brand-500" />}
            <span className="text-slate-700">{t.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast mora biti korišćen unutar <ToastProvider>");
  return ctx.toast;
}
