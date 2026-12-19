type MemoryHost = {
  __etherealMemoryStorage?: Map<string, string>;
};

let storageBlocked = false;

function getMemory(create: boolean): Map<string, string> | null {
  const host = window as unknown as MemoryHost;
  if (!host.__etherealMemoryStorage && create) {
    host.__etherealMemoryStorage = new Map<string, string>();
  }
  return host.__etherealMemoryStorage ?? null;
}

function getLocal(): Storage | null {
  if (storageBlocked) return null;
  try {
    const storage = window.localStorage;
    if (!storage) {
      storageBlocked = true;
      return null;
    }
    return storage;
  } catch {
    storageBlocked = true;
    return null;
  }
}

export function safeGetItem(key: string): string | null {
  const storage = getLocal();
  if (storage) {
    try {
      const value = storage.getItem(key);
      if (value !== null) return value;
    } catch {
      storageBlocked = true;
    }
  }
  return getMemory(false)?.get(key) ?? null;
}

export function safeSetItem(key: string, value: string): void {
  const storage = getLocal();
  if (storage) {
    try {
      storage.setItem(key, value);
      getMemory(false)?.delete(key);
      return;
    } catch {}
  }
  const memory = getMemory(true);
  if (memory) memory.set(key, value);
}

export function safeRemoveItem(key: string): void {
  const storage = getLocal();
  if (storage) {
    try {
      storage.removeItem(key);
      getMemory(false)?.delete(key);
      return;
    } catch {
      storageBlocked = true;
    }
  }
  getMemory(false)?.delete(key);
}
