import {
  getBrowserCache,
  invalidateBrowserCacheByPrefix,
  setBrowserCache,
} from "./browser-cache"

const ACTIVITY_CACHE_TTL_MS = 30 * 60 * 1000 // 30 minutes (always revalidated in background)
const AUDIT_CACHE_TTL_MS = 60 * 60 * 1000 // 60 minutes (always revalidated in background)

export const NOTIFICATIONS_UPDATED_EVENT = "cortex-notifications-updated"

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

// ─── Inbox Cache ──────────────────────────────────────────────────────────────

function buildInboxKey(userId?: number | null): string {
  return `inbox:u:${getUserScope(userId)}`
}

export function readInboxCache<T>(userId?: number | null): T | null {
  return getBrowserCache<T>(buildInboxKey(userId), ACTIVITY_CACHE_TTL_MS)
}

export function writeInboxCache<T>(data: T, userId?: number | null): void {
  setBrowserCache(buildInboxKey(userId), data)
}

export function invalidateInboxCache(): void {
  invalidateBrowserCacheByPrefix("inbox:")
}

// ─── Notifications Cache ──────────────────────────────────────────────────────

function buildNotificationsListKey(
  projectId: string | number,
  userId?: number | null
): string {
  return `notif:p:${projectId}:u:${getUserScope(userId)}:list`
}

function buildNotificationUnreadKey(
  projectId: string | number,
  userId?: number | null
): string {
  return `notif:p:${projectId}:u:${getUserScope(userId)}:unread`
}

export function emitNotificationsUpdated(
  projectId: string | number | null,
  unreadCount?: number
): void {
  if (typeof window === "undefined") return
  window.dispatchEvent(
    new CustomEvent(NOTIFICATIONS_UPDATED_EVENT, {
      detail: { projectId: projectId != null ? String(projectId) : null, unreadCount },
    })
  )
}

export function readNotificationsCache<T>(
  projectId: string | number,
  userId?: number | null
): T | null {
  return getBrowserCache<T>(
    buildNotificationsListKey(projectId, userId),
    ACTIVITY_CACHE_TTL_MS
  )
}

export function writeNotificationsCache<T>(
  projectId: string | number,
  data: T,
  userId?: number | null
): void {
  setBrowserCache(buildNotificationsListKey(projectId, userId), data)
}

export function readNotificationUnreadCountCache(
  projectId: string | number,
  userId?: number | null
): number | null {
  return getBrowserCache<number>(
    buildNotificationUnreadKey(projectId, userId),
    ACTIVITY_CACHE_TTL_MS
  )
}

export function writeNotificationUnreadCountCache(
  projectId: string | number,
  count: number,
  userId?: number | null
): void {
  setBrowserCache(buildNotificationUnreadKey(projectId, userId), count)
}

export function invalidateNotificationsCache(
  projectId?: string | number | null
): void {
  if (projectId == null || projectId === "") {
    invalidateBrowserCacheByPrefix("notif:")
  } else {
    invalidateBrowserCacheByPrefix(`notif:p:${projectId}:`)
  }
  emitNotificationsUpdated(projectId ?? null)
}

// ─── Audit Logs Cache ─────────────────────────────────────────────────────────

function buildAuditStatsKey(
  projectId: string | number,
  filterKey: string,
  userId?: number | null
): string {
  return `audit:p:${projectId}:u:${getUserScope(userId)}:stats:${filterKey}`
}

function buildAuditLogsKey(
  projectId: string | number,
  filterKey: string,
  page: number,
  userId?: number | null
): string {
  return `audit:p:${projectId}:u:${getUserScope(userId)}:logs:${page}:${filterKey}`
}

function buildAuditAvatarsKey(
  projectId: string | number,
  userId?: number | null
): string {
  return `audit:p:${projectId}:u:${getUserScope(userId)}:avatars`
}

export function readAuditAvatarsCache(
  projectId: string | number,
  userId?: number | null
): Record<string, string | null> | null {
  return getBrowserCache<Record<string, string | null>>(
    buildAuditAvatarsKey(projectId, userId),
    AUDIT_CACHE_TTL_MS
  )
}

export function writeAuditAvatarsCache(
  projectId: string | number,
  avatars: Record<string, string | null>,
  userId?: number | null
): void {
  setBrowserCache(buildAuditAvatarsKey(projectId, userId), avatars)
}

export function readAuditStatsCache<T>(
  projectId: string | number,
  filterKey: string,
  userId?: number | null
): T | null {
  return getBrowserCache<T>(
    buildAuditStatsKey(projectId, filterKey, userId),
    AUDIT_CACHE_TTL_MS
  )
}

export function writeAuditStatsCache<T>(
  projectId: string | number,
  filterKey: string,
  data: T,
  userId?: number | null
): void {
  setBrowserCache(buildAuditStatsKey(projectId, filterKey, userId), data)
}

export function readAuditLogsCache<T>(
  projectId: string | number,
  filterKey: string,
  page: number,
  userId?: number | null
): T | null {
  return getBrowserCache<T>(
    buildAuditLogsKey(projectId, filterKey, page, userId),
    AUDIT_CACHE_TTL_MS
  )
}

export function writeAuditLogsCache<T>(
  projectId: string | number,
  filterKey: string,
  page: number,
  data: T,
  userId?: number | null
): void {
  setBrowserCache(buildAuditLogsKey(projectId, filterKey, page, userId), data)
}

export function invalidateAuditCache(
  projectId?: string | number | null
): void {
  if (projectId == null || projectId === "") {
    invalidateBrowserCacheByPrefix("audit:")
    return
  }
  invalidateBrowserCacheByPrefix(`audit:p:${projectId}:`)
}

