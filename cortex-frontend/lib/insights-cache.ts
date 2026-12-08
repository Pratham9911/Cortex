import {
  getBrowserCache,
  invalidateBrowserCacheByPrefix,
  setBrowserCache,
} from "./browser-cache"

const INSIGHTS_CACHE_TTL_MS = 30 * 60 * 1000 // 30 minutes (always revalidated in background)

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

function buildAnalyticsCacheKey(
  selectedProject: string,
  startDate: string,
  endDate: string,
  userId?: number | null
): string {
  return `analytics:u:${getUserScope(userId)}:p:${selectedProject}:r:${startDate}:${endDate}`
}

export function readAnalyticsCache<T>(
  selectedProject: string,
  startDate: string,
  endDate: string,
  userId?: number | null
): T | null {
  return getBrowserCache<T>(
    buildAnalyticsCacheKey(selectedProject, startDate, endDate, userId),
    INSIGHTS_CACHE_TTL_MS
  )
}

export function writeAnalyticsCache<T>(
  selectedProject: string,
  startDate: string,
  endDate: string,
  data: T,
  userId?: number | null
): void {
  setBrowserCache(
    buildAnalyticsCacheKey(selectedProject, startDate, endDate, userId),
    data
  )
}

export function invalidateAnalyticsCache(): void {
  invalidateBrowserCacheByPrefix("analytics:")
}

function buildReportCacheKey(
  projectId: string | number,
  startDate: string,
  endDate: string,
  userId?: number | null
): string {
  return `reports:p:${projectId}:u:${getUserScope(userId)}:r:${startDate}:${endDate}`
}

export function readReportCache<T>(
  projectId: string | number,
  startDate: string,
  endDate: string,
  userId?: number | null
): T | null {
  return getBrowserCache<T>(
    buildReportCacheKey(projectId, startDate, endDate, userId),
    INSIGHTS_CACHE_TTL_MS
  )
}

export function writeReportCache<T>(
  projectId: string | number,
  startDate: string,
  endDate: string,
  data: T,
  userId?: number | null
): void {
  setBrowserCache(
    buildReportCacheKey(projectId, startDate, endDate, userId),
    data
  )
}

export function invalidateReportCache(projectId?: string | number | null): void {
  if (projectId == null || projectId === "") {
    invalidateBrowserCacheByPrefix("reports:")
    return
  }
  invalidateBrowserCacheByPrefix(`reports:p:${projectId}:`)
}

