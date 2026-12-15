// localStorage 安全封装：浏览器禁用站点数据 / 隐私模式 / 配额耗尽时，
// 访问 window.localStorage 或调用其方法都会抛异常。这里统一捕获，
// 不可用时退化为内存 Map，保证调用方不会因存储异常中断。
type MemoryHost = {
  __etherealMemoryStorage?: Map<string, string>;
};

let storageBlocked = false;

/** 内存降级挂 window：各经典脚本分别打包且 Swup 换页会重执行，挂 window 才能共享 */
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
    } catch {
      // 写入失败（配额 / 存储被禁）时落内存，不阻断调用方
    }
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
