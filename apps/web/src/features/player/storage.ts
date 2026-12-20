import { STORAGE_KEY } from "./constants";

export interface StoredCredentials {
  participantId: string;
  recoveryToken: string;
}

export function readStoredCredentials(): StoredCredentials | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<StoredCredentials> | null;
    if (!parsed?.participantId || !parsed?.recoveryToken) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }

    return {
      participantId: parsed.participantId,
      recoveryToken: parsed.recoveryToken,
    };
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

export function storeCredentials(credentials: StoredCredentials): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(credentials));
}

export function clearStoredCredentials(): void {
  localStorage.removeItem(STORAGE_KEY);
}
