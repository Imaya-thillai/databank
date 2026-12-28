import type { DataBankState } from '../types/databank';

const STORAGE_KEY = 'databank_state_v1';

export const AMPLIFY_BACKEND_URL = (import.meta.env.VITE_AMPLIFY_BACKEND_URL as string) || '';
export const AMPLIFY_PUBLISHABLE_KEY =
  (import.meta.env.VITE_AMPLIFY_BACKEND_PUBLISHABLE_KEY as string) || '';

export function isAmplifyBackendConfigured(): boolean {
  return Boolean(AMPLIFY_BACKEND_URL && AMPLIFY_PUBLISHABLE_KEY);
}

export function loadLocalState(): DataBankState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as DataBankState;
  } catch {
    return null;
  }
}

export function saveLocalState(state: DataBankState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors in restricted browsing modes
  }
}

export function clearLocalState(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
