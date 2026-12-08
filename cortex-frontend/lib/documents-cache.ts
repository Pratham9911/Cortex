import {
  getBrowserCache,
  invalidateBrowserCacheByPrefix,
  setBrowserCache,
} from "./browser-cache"

export type CachedDocumentsPayload<
  TFolder = any,
  TDocument = any,
  TUserInfo = any,
  TTeam = any,
> = {
  folders: TFolder[]
  allDocuments?: TDocument[]
  documents: TDocument[]
  folderName?: string
  allFolders?: TFolder[]
  userMap: Record<number, TUserInfo>
  avatars: Record<string, string | null>
  currentUserRole: "admin" | "member"
  projectTeams: TTeam[]
}

const DOCS_CACHE_TTL_MS = 30 * 60 * 1000 // 30 minutes (always revalidated in background)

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

function buildDocsCacheKey(
  projectId: string | number,
  scope: "root" | `folder:${string}`,
  userId?: number | null
): string {
  return `docs:p:${projectId}:u:${getUserScope(userId)}:${scope}`
}

export function readDocumentsCache<TFolder, TDocument, TUserInfo, TTeam>(
  projectId: string | number,
  scope: "root" | `folder:${string}`,
  userId?: number | null
): CachedDocumentsPayload<TFolder, TDocument, TUserInfo, TTeam> | null {
  return getBrowserCache<CachedDocumentsPayload<TFolder, TDocument, TUserInfo, TTeam>>(
    buildDocsCacheKey(projectId, scope, userId),
    DOCS_CACHE_TTL_MS
  )
}

export function writeDocumentsCache<TFolder, TDocument, TUserInfo, TTeam>(
  projectId: string | number,
  scope: "root" | `folder:${string}`,
  data: CachedDocumentsPayload<TFolder, TDocument, TUserInfo, TTeam>,
  userId?: number | null
): void {
  setBrowserCache(buildDocsCacheKey(projectId, scope, userId), data)
}

export function invalidateDocumentsCache(projectId?: string | number | null): void {
  if (projectId == null || projectId === "") {
    invalidateBrowserCacheByPrefix("docs:")
    return
  }
  invalidateBrowserCacheByPrefix(`docs:p:${projectId}:`)
}

