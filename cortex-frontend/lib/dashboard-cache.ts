import {
  getBrowserCache,
  invalidateBrowserCacheByPrefix,
  setBrowserCache,
} from "./browser-cache"

const DASHBOARD_CACHE_TTL_MS = 30 * 60 * 1000 // 30 minutes (always revalidated in background)

function getUserScope(userId?: number | null): string {
  if (userId != null) return String(userId)
  if (typeof window === "undefined") return "default"
  try {
    const token = localStorage.getItem("access_token")
    if (!token) return "default"
    const payload = JSON.parse(atob(token.split(".")[1] || ""))
    if (payload?.sub) return String(payload.sub)
  } catch {
    // Ignore malformed tokens
  }
  return "default"
}

function buildDashboardCacheKey(
  projectId: string | number,
  startDate: string,
  endDate: string,
  userId?: number | null
): string {
  return `dash:p:${projectId}:u:${getUserScope(userId)}:r:${startDate}:${endDate}`
}

export function readDashboardCache<T>(
  projectId: string | number,
  startDate: string,
  endDate: string,
  userId?: number | null
): T | null {
  return getBrowserCache<T>(
    buildDashboardCacheKey(projectId, startDate, endDate, userId),
    DASHBOARD_CACHE_TTL_MS
  )
}

export function writeDashboardCache<T>(
  projectId: string | number,
  startDate: string,
  endDate: string,
  data: T,
  userId?: number | null
): void {
  setBrowserCache(
    buildDashboardCacheKey(projectId, startDate, endDate, userId),
    data
  )
}

export function invalidateDashboardCache(projectId?: string | number | null): void {
  if (projectId == null || projectId === "") {
    invalidateBrowserCacheByPrefix("dash:")
    return
  }
  invalidateBrowserCacheByPrefix(`dash:p:${projectId}:`)
}

