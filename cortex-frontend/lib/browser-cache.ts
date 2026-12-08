const CACHE_PREFIX = "cortex_cache:v1:"

type CacheEnvelope<T> = {
  updatedAt: number
  data: T
}

// Fast in-memory layer so switching routes inside the SPA is synchronous.
const memoryCache = new Map<string, CacheEnvelope<unknown>>()

export function getBrowserCache<T>(
  key: string,
  maxAgeMs: number = 30 * 60 * 1000
): T | null {
  if (typeof window === "undefined") return null

  const fullKey = `${CACHE_PREFIX}${key}`
  const memHit = memoryCache.get(fullKey) as CacheEnvelope<T> | undefined
  if (memHit) {
    if (Date.now() - memHit.updatedAt <= maxAgeMs) {
      return memHit.data
    }
    memoryCache.delete(fullKey)
  }

  try {
    const raw = localStorage.getItem(fullKey)
    if (!raw) return null
    const parsed = JSON.parse(raw) as CacheEnvelope<T>
    if (!parsed || typeof parsed.updatedAt !== "number") {
      localStorage.removeItem(fullKey)
      return null
    }
    if (Date.now() - parsed.updatedAt > maxAgeMs) {
      localStorage.removeItem(fullKey)
      return null
    }
    memoryCache.set(fullKey, parsed)
    return parsed.data
  } catch {
    return null
  }
}

export function setBrowserCache<T>(key: string, data: T): void {
  if (typeof window === "undefined") return

  const fullKey = `${CACHE_PREFIX}${key}`
  const envelope: CacheEnvelope<T> = {
    updatedAt: Date.now(),
    data,
  }
  memoryCache.set(fullKey, envelope)

  try {
    localStorage.setItem(fullKey, JSON.stringify(envelope))
  } catch {
    // Ignore quota errors; in-memory cache still works
  }
}

export function invalidateBrowserCacheByPrefix(prefix: string): void {
  const fullPrefix = `${CACHE_PREFIX}${prefix}`

  for (const k of Array.from(memoryCache.keys())) {
    if (k.startsWith(fullPrefix)) {
      memoryCache.delete(k)
    }
  }

  if (typeof window === "undefined") return

  try {
    for (let i = localStorage.length - 1; i >= 0; i -= 1) {
      const k = localStorage.key(i)
      if (k && k.startsWith(fullPrefix)) {
        localStorage.removeItem(k)
      }
    }
  } catch {
    // Ignore storage errors
  }
}

export function clearAllBrowserCache(): void {
  memoryCache.clear()
  if (typeof window === "undefined") return

  try {
    for (let i = localStorage.length - 1; i >= 0; i -= 1) {
      const k = localStorage.key(i)
      if (k && k.startsWith(CACHE_PREFIX)) {
        localStorage.removeItem(k)
      }
    }
  } catch {
    // Ignore storage errors
  }
}

