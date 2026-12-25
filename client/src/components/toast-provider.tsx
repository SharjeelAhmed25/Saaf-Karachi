"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";

type ToastTone = "success" | "error";
interface ToastItem { id: number; tone: ToastTone; message: string }
interface ToastApi { success: (message: string) => void; error: (message: string) => void }

const ToastContext = createContext<ToastApi | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(0);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const dismiss = useCallback((id: number) => {
    const timer = timers.current.get(id);
    if (timer) clearTimeout(timer);
    timers.current.delete(id);
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const add = useCallback((tone: ToastTone, message: string) => {
    const id = ++nextId.current;
    setItems((current) => [...current.slice(-2), { id, tone, message }]);
    timers.current.set(id, setTimeout(() => dismiss(id), 5000));
  }, [dismiss]);

  const api = useMemo<ToastApi>(() => ({
    success: (message) => add("success", message),
    error: (message) => add("error", message),
  }), [add]);

  return <ToastContext.Provider value={api}>
    {children}
    <div className="pointer-events-none fixed right-4 top-4 z-[100] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2" aria-live="polite">
      {items.map((item) => <div key={item.id} role={item.tone === "error" ? "alert" : "status"} className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg ${item.tone === "success" ? "border-emerald-200 bg-white text-green-950" : "border-rose-200 bg-white text-rose-950"}`}>
        <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-xs font-bold text-white ${item.tone === "success" ? "bg-[#15803d]" : "bg-rose-600"}`} aria-hidden="true">{item.tone === "success" ? "✓" : "!"}</span>
        <p className="min-w-0 flex-1 leading-5">{item.message}</p>
        <button type="button" onClick={() => dismiss(item.id)} aria-label="Dismiss notification" className="rounded px-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700">×</button>
      </div>)}
    </div>
  </ToastContext.Provider>;
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside ToastProvider");
  return context;
}
