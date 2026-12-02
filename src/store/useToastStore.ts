import { create } from 'zustand';

export type ToastType = 'success' | 'error';

interface Toast {
  /** Changes on every call so repeating the same message still re-triggers it. */
  id: number;
  type: ToastType;
  message: string;
}

interface ToastState {
  toast: Toast | null;
  show: (type: ToastType, message: string) => void;
  hide: () => void;
}

let nextToastId = 1;

export const useToastStore = create<ToastState>((set) => ({
  toast: null,
  show: (type, message) => set({ toast: { id: nextToastId++, type, message } }),
  hide: () => set({ toast: null }),
}));

/** Show a short message that survives screen changes (e.g. after closing a form). */
export function showToast(type: ToastType, message: string): void {
  useToastStore.getState().show(type, message);
}
