import type { ChatSession, Message } from "@/components/agent-chat/types"
import {
  getBrowserCache,
  invalidateBrowserCacheByPrefix,
  setBrowserCache,
} from "./browser-cache"

const AGENT_CHAT_CACHE_TTL_MS = 30 * 60 * 1000 // 30 minutes (always revalidated in background)
const MAX_CACHED_MESSAGES_PER_CHAT = 100

type CachedChatSummary = Omit<ChatSession, "messages">

type CachedMessagesPayload = {
  messages: Message[]
  hasMoreMessages?: boolean
}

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

function buildChatListKey(projectId: string | number, userId?: number | null): string {
  return `aichats:list:p:${projectId}:u:${getUserScope(userId)}`
}

function buildChatMessagesKey(chatId: number, userId?: number | null): string {
  return `aichats:msgs:c:${chatId}:u:${getUserScope(userId)}`
}

function buildAiQuotaKey(projectId: string | number, userId?: number | null): string {
  return `aichats:quota:p:${projectId}:u:${getUserScope(userId)}`
}

export function readAgentMessagesCache(
  chatId: number,
  userId?: number | null
): CachedMessagesPayload | null {
  if (chatId <= 0) return null
  return getBrowserCache<CachedMessagesPayload>(
    buildChatMessagesKey(chatId, userId),
    AGENT_CHAT_CACHE_TTL_MS
  )
}

export function writeAgentMessagesCache(
  chatId: number,
  messages: Message[],
  hasMoreMessages?: boolean,
  userId?: number | null
): void {
  if (chatId <= 0) return
  const boundedMessages =
    messages.length > MAX_CACHED_MESSAGES_PER_CHAT
      ? messages.slice(-MAX_CACHED_MESSAGES_PER_CHAT)
      : messages

  setBrowserCache<CachedMessagesPayload>(buildChatMessagesKey(chatId, userId), {
    messages: boundedMessages,
    hasMoreMessages:
      hasMoreMessages || messages.length > MAX_CACHED_MESSAGES_PER_CHAT,
  })
}

export function invalidateAgentMessagesCache(chatId?: number | null): void {
  if (chatId == null) {
    invalidateBrowserCacheByPrefix("aichats:msgs:")
    return
  }
  invalidateBrowserCacheByPrefix(`aichats:msgs:c:${chatId}:`)
}

export function readAgentChatsCache(
  projectId: string | number,
  userId?: number | null
): ChatSession[] | null {
  const summaries = getBrowserCache<CachedChatSummary[]>(
    buildChatListKey(projectId, userId),
    AGENT_CHAT_CACHE_TTL_MS
  )
  if (!summaries) return null

  return summaries.map((summary) => {
    const cachedMsgs = readAgentMessagesCache(summary.chatId, userId)
    return {
      ...summary,
      messages: cachedMsgs?.messages ?? [],
      hasMoreMessages: cachedMsgs?.hasMoreMessages ?? summary.hasMoreMessages,
    }
  })
}

export function writeAgentChatsCache(
  projectId: string | number,
  chats: ChatSession[],
  userId?: number | null
): void {
  const summaries: CachedChatSummary[] = chats
    .filter((chat) => chat.chatId > 0)
    .map(({ messages: _messages, ...summary }) => summary)

  setBrowserCache<CachedChatSummary[]>(
    buildChatListKey(projectId, userId),
    summaries
  )
}

export function invalidateAgentChatsCache(projectId?: string | number | null): void {
  if (projectId == null || projectId === "") {
    invalidateBrowserCacheByPrefix("aichats:")
    return
  }
  invalidateBrowserCacheByPrefix(`aichats:list:p:${projectId}:`)
}

export function readAgentQuotaCache<T>(
  projectId: string | number,
  userId?: number | null
): T | null {
  return getBrowserCache<T>(
    buildAiQuotaKey(projectId, userId),
    AGENT_CHAT_CACHE_TTL_MS
  )
}

export function writeAgentQuotaCache<T>(
  projectId: string | number,
  data: T,
  userId?: number | null
): void {
  setBrowserCache<T>(buildAiQuotaKey(projectId, userId), data)
}

