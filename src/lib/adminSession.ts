import { useSyncExternalStore } from "react";

const STORAGE_KEY = "porto_panel_slug";
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

let memorySlug: string | null = null;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

function generateRandomSlug(length = 16): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let slug = "";
  for (let i = 0; i < length; i++) {
    slug += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return slug;
}

export function getAdminSlug(): string | null {
  try {
    return sessionStorage.getItem(STORAGE_KEY) ?? memorySlug;
  } catch {
    return memorySlug;
  }
}

export function createAdminSession(): string {
  const slug = generateRandomSlug(16);
  memorySlug = slug;
  try {
    sessionStorage.setItem(STORAGE_KEY, slug);
  } catch {
    // Fallback to in-memory slug if sessionStorage is unavailable
  }
  notify();
  return slug;
}

export function clearAdminSession(): void {
  memorySlug = null;
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  notify();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const handleStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) listener();
  };
  window.addEventListener("storage", handleStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

export function useAdminSlug(): string | null {
  return useSyncExternalStore(subscribe, getAdminSlug, () => null);
}

export function useAdminBasePath(): string {
  const slug = useAdminSlug();
  return slug ? `/${slug}` : "/";
}
