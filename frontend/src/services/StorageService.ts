export class StorageService {
  getString(key: string, fallback = ''): string {
    try {
      return localStorage.getItem(key) ?? fallback;
    } catch {
      return fallback;
    }
  }

  setString(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch { }
  }

  remove(key: string): void {
    try {
      localStorage.removeItem(key);
    } catch { }
  }

  getJson<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }

  setJson(key: string, value: unknown): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch { }
  }

  getSessionOrLocalString(key: string): string | null {
    try {
      return localStorage.getItem(key) || sessionStorage.getItem(key);
    } catch {
      return null;
    }
  }

  clearFromBoth(keys: string[]): void {
    keys.forEach((key) => {
      try {
        localStorage.removeItem(key);
      } catch { }
      try {
        sessionStorage.removeItem(key);
      } catch { }
    });
  }
}

export const storageService = new StorageService();
