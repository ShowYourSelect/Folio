import { EncryptedEnvelope } from '../types/vault';

const DB_NAME = 'folio_secure_vault_db';
const DB_VERSION = 1;
const STORE_NAME = 'vault';
const VAULT_KEY = 'primary_envelope';

const PREFS_THEME_KEY = 'folio_theme_pref';
const PREFS_AUTOLOCK_KEY = 'folio_autolock_minutes';

function openVaultDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function loadEncryptedEnvelope(): Promise<EncryptedEnvelope | null> {
  try {
    const db = await openVaultDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(VAULT_KEY);
      req.onsuccess = () => resolve((req.result as EncryptedEnvelope) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function saveEncryptedEnvelope(envelope: EncryptedEnvelope): Promise<void> {
  const db = await openVaultDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(envelope, VAULT_KEY);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function clearEncryptedVault(): Promise<void> {
  const db = await openVaultDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(VAULT_KEY);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export function getSavedTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(PREFS_THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) return 'dark';
  } catch {
    // ignore storage errors
  }
  return 'light';
}

export function saveThemePref(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(PREFS_THEME_KEY, theme);
  } catch {
    // ignore
  }
}

export function getAutoLockMinutes(): number {
  try {
    const raw = localStorage.getItem(PREFS_AUTOLOCK_KEY);
    const num = raw ? Number(raw) : 15;
    if ([0, 5, 15, 30].includes(num)) return num;
  } catch {
    // ignore
  }
  return 15;
}

export function saveAutoLockMinutes(minutes: number): void {
  try {
    localStorage.setItem(PREFS_AUTOLOCK_KEY, String(minutes));
  } catch {
    // ignore
  }
}

export function downloadEncryptedBackup(envelope: EncryptedEnvelope): void {
  const blob = new Blob([JSON.stringify(envelope, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const dateStr = new Date().toISOString().slice(0, 10);
  const link = document.createElement('a');
  link.href = url;
  link.download = `folio-backup-${dateStr}.folio`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
