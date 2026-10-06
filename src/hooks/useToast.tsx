import { useSyncExternalStore } from 'react';
import type { Toast } from '../types';

// One toast list for the whole app (Phase 46G). Every useToast() call reads and
// writes this list, so a toast raised in any component is drawn by the single
// <ToastContainer> in App.tsx. Before, each call kept its own useState list and
// only App's own list was ever rendered.

let toastId = 0;
let toastList: Toast[] = [];
const listeners = new Set<() => void>();

const setToastList = (next: Toast[]) => {
  toastList = next;
  listeners.forEach(listener => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const getSnapshot = () => toastList;

const removeToast = (id: string) => {
  if (!toastList.some(t => t.id === id)) return;
  setToastList(toastList.filter(t => t.id !== id));
};

const showToast = (message: string, type: Toast['type'] = 'info', duration = 3000) => {
  const id = `toast-${toastId++}`;
  const toast: Toast = { id, message, type, duration };

  setToastList([...toastList, toast]);

  if (duration > 0) {
    setTimeout(() => removeToast(id), duration);
  }

  return id;
};

const success = (message: string, duration?: number) => showToast(message, 'success', duration);
const error = (message: string, duration?: number) => showToast(message, 'error', duration);
const info = (message: string, duration?: number) => showToast(message, 'info', duration);
const warning = (message: string, duration?: number) => showToast(message, 'warning', duration);

export const useToast = () => {
  const toasts = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  return {
    toasts,
    showToast,
    removeToast,
    success,
    error,
    info,
    warning
  };
};
