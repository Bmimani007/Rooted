// Thin, failure-tolerant wrapper around localStorage. Swap this file for API calls to move to a real backend.
const NS = 'rooted:';
const memory = new Map<string, string>();

export function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(NS + key) ?? memory.get(key) ?? null;
    return raw == null ? fallback : (JSON.parse(raw) as T);
  } catch {
    const raw = memory.get(key);
    try { return raw ? (JSON.parse(raw) as T) : fallback; } catch { return fallback; }
  }
}

export class QuotaError extends Error {}
export function write<T>(key: string, value: T): void {
  const raw = JSON.stringify(value);
  memory.set(key, raw);
  try {
    window.localStorage.setItem(NS + key, raw);
  } catch (e) {
    if (e instanceof DOMException && /quota/i.test(e.name + e.message)) throw new QuotaError('Browser storage is full. Remove some images or products and try again.');
  }
  emit(key);
}
export function remove(key: string) {
  memory.delete(key);
  try { window.localStorage.removeItem(NS + key); } catch { /* ignore */ }
  emit(key);
}
export function usageBytes(): number {
  let total = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)!;
      if (k.startsWith(NS)) total += (localStorage.getItem(k) || '').length * 2;
    }
  } catch { /* ignore */ }
  return total;
}

type Listener = (key: string) => void;
const listeners = new Set<Listener>();
export const subscribe = (fn: Listener) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
function emit(key: string) { listeners.forEach((l) => l(key)); }

export const uid = (prefix = '') => prefix + Date.now().toString(36).toUpperCase().slice(-5) + Math.random().toString(36).slice(2, 6).toUpperCase();
