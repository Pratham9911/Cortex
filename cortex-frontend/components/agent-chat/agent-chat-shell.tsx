"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { useTheme } from "next-themes"
import { useAuth } from "@/components/auth/protected-route"
import {
  ProjectDocumentItem,
  createChat,
  deleteChat,
  listChats,
  listMessages,
  stopChatExecution,
  streamChatAsk,
  streamChatReconnect,
  streamResumeAgent,
  updateChatTitle,
} from "@/lib/ai-agent"
import { cn } from "@/lib/utils"
import {
  invalidateAnalyticsCache,
  invalidateReportCache,
} from "@/lib/insights-cache"
import {
  invalidateAgentMessagesCache,
  readAgentChatsCache,
  readAgentMessagesCache,
  readAgentQuotaCache,
  writeAgentChatsCache,
  writeAgentMessagesCache,
  writeAgentQuotaCache,
} from "@/lib/agent-chat-cache"
import { AgentChatMain } from "./agent-chat-main"
import { AgentChatSidebar } from "./agent-chat-sidebar"
import { PROMPT_POOLS } from "./mock-data"
import type { ActivityItem, ChatSession, HITLPermissionState, Message, MessageSources, ThinkingEvent } from "./types"

function selectedProjectId() {
  const rawProjectId = localStorage.getItem("selected_project_id")
  return rawProjectId ? Number(rawProjectId) : null
}

function optimisticUserMessage(content: string): Message {
  return {
    id: `user-${Date.now()}`,
    role: "user",
    content,
  }
}

function optimisticAssistantMessage(
  content: string,
  sources: MessageSources | null,
  latencyMs: number
): Message {
  return {
    id: `assistant-${Date.now()}`,
    role: "assistant",
    content,
    sources,
    latencyMs,
  }
}

export function AgentChatShell() {
  const { user } = useAuth()
  const { theme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const [chats, setChats] = useState<ChatSession[]>([])
  const [activeChatId, setActiveChatId] = useState<string | null>(null)
  const [isChatsLoading, setIsChatsLoading] = useState(true)
  const [loadingChatId, setLoadingChatId] = useState<string | null>(null)
  const [isThinking, setIsThinking] = useState(false)
  const [aiQuota, setAiQuota] = useState<{
    can_request: boolean
    request_count: number
    request_limit: number
    total_tokens: number
    token_limit: number
    token_reserve: number
    limit_reason: string | null
  } | null>(null)
  const [aiQuotaError, setAiQuotaError] = useState("")
  const [executionChatId, setExecutionChatId] = useState<string | null>(null)
  const [thinkingEvents, setThinkingEvents] = useState<ThinkingEvent[]>([])
  const [promptPoolIndex] = useState(0)

  // Agent Mode States
  const [isAgentMode, setIsAgentMode] = useState(false)
  const [agentActivities, setAgentActivities] = useState<ActivityItem[]>([])
  // Ref to always have latest agentActivities in event callbacks (avoids stale closure)
  const agentActivitiesRef = useRef<ActivityItem[]>([])
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [startedAt, setStartedAt] = useState<number>(Date.now())
  const [hitlPermission, setHitlPermission] = useState<HITLPermissionState | null>(null)
  // Selected Documents Filter State
  const [selectedDocs, setSelectedDocs] = useState<ProjectDocumentItem[]>([])
  const handleRemoveDoc = useCallback((docId: number) => {
    setSelectedDocs((prev) => prev.filter((d) => d.document_id !== docId))
  }, [])

  // When user stops execution, suppress message polling for a few seconds so
  // the DB save can complete before we re-fetch (avoids overwriting local cancelled msg)
  const suppressRefreshUntilRef = useRef<number>(0)

  useEffect(() => {
    setMounted(true)
  }, [])

  const refreshAiQuota = useCallback(async () => {
    const projectId = selectedProjectId()
    const token = localStorage.getItem("access_token") || localStorage.getItem("token")
    if (!projectId || !token) {
      setAiQuota(null)
      setAiQuotaError("")
      return
    }
    const cachedQuota = readAgentQuotaCache<{
      can_request: boolean
      request_count: number
      request_limit: number
      total_tokens: number
      token_limit: number
      token_reserve: number
      limit_reason: string | null
    }>(projectId, user?.user_id)
    if (cachedQuota) {
      setAiQuota((prev) => prev ?? cachedQuota)
    }
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL!}/me/ai-usage?project_id=${projectId}`,
        { headers: { Authorization: ["Bearer", token].join(" ") }, cache: "no-store" }
      )
      if (!response.ok) throw new Error("Could not load AI usage.")
      const data = await response.json().catch(() => null)
      if (response.ok && typeof data?.can_request === "boolean") {
        setAiQuota(data)
        setAiQuotaError("")
        writeAgentQuotaCache(projectId, data, user?.user_id)
      } else {
        throw new Error("AI usage response was invalid.")
      }
    } catch {
      if (!cachedQuota) {
        setAiQuota(null)
        setAiQuotaError("Unable to check your daily AI usage. Please try again.")
      }
    }
  }, [user?.user_id])

  useEffect(() => {
    if (mounted) void refreshAiQuota()
  }, [mounted, refreshAiQuota])

  useEffect(() => {
    if (!isThinking) return
    const timer = window.setInterval(() => {
      setElapsedSeconds(Math.max(1, Math.floor((Date.now() - startedAt) / 1000)))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [isThinking, startedAt])

  const isDark = mounted && theme === "dark"
  const userInitials = user?.name ? user.name.slice(0, 2).toUpperCase() : "U"
  const activeChat = activeChatId ? chats.find((c) => c.id === activeChatId) : null
  const isActiveChatThinking = isThinking && executionChatId === activeChatId

  const replaceChatMessages = useCallback((chatId: number, messages: Message[]) => {
    setChats((prev) =>
      prev.map((chat) => {
        if (chat.chatId !== chatId) return chat
        writeAgentMessagesCache(chatId, messages, chat.hasMoreMessages, user?.user_id)
        return {
          ...chat,
          messages,
        }
      })
    )
  }, [user?.user_id])

  const mergeChatMessages = useCallback((chatId: number, messages: Message[], hasMoreMessages?: boolean) => {
    setChats((prev) => prev.map((chat) => {
      if (chat.chatId !== chatId) return chat
      const existingMessages = [...chat.messages]

      messages.forEach((message) => {
        const optimisticIndex = existingMessages.findIndex(
          (existing) =>
            existing.messageId == null &&
            existing.role === message.role &&
            existing.content === message.content
        )
        if (optimisticIndex !== -1) existingMessages.splice(optimisticIndex, 1)
        existingMessages.push(message)
      })

      const byId = new Map(existingMessages.map((message) => [message.id, message]))
      const mergedMessages = Array.from(byId.values()).sort(
        (left, right) => (left.messageId ?? Number.MAX_SAFE_INTEGER) - (right.messageId ?? Number.MAX_SAFE_INTEGER)
      )
      const nextHasMore = hasMoreMessages ?? chat.hasMoreMessages
      writeAgentMessagesCache(chatId, mergedMessages, nextHasMore, user?.user_id)
      return {
        ...chat,
        messages: mergedMessages,
        hasMoreMessages: nextHasMore,
      }
    }))
  }, [user?.user_id])

  const loadOlderMessages = useCallback(async (chatId: number, beforeMessageId: number) => {
    const page = await listMessages(chatId, { beforeMessageId })
    setChats((prev) => prev.map((chat) => {
      if (chat.chatId !== chatId) return chat
      const existingIds = new Set(chat.messages.map((message) => message.id))
      const nextMessages = [...page.messages.filter((message) => !existingIds.has(message.id)), ...chat.messages]
      writeAgentMessagesCache(chatId, nextMessages, page.hasMore, user?.user_id)
      return {
        ...chat,
        messages: nextMessages,
        hasMoreMessages: page.hasMore,
      }
    }))
    return page
  }, [user?.user_id])

  const refreshChats = useCallback(async () => {
    const projectId = selectedProjectId()
    if (!projectId) {
      setIsChatsLoading(false)
      return
    }

    const cachedChats = readAgentChatsCache(projectId, user?.user_id)
    if (cachedChats) {
      setChats((prev) => {
        const pendingTempChats = prev.filter((item) => item.chatId < 0)
        const mergedCached = cachedChats.map((chat) => {
          const existing = prev.find((item) => item.chatId === chat.chatId)
          if (existing && existing.messages.length > 0) {
            return {
              ...chat,
              messages: existing.messages,
              hasMoreMessages: existing.hasMoreMessages,
            }
          }
          return chat
        })
        return [...pendingTempChats, ...mergedCached]
      })
      setIsChatsLoading(false)
    }

    try {
      const loadedChats = await listChats(projectId)
      setChats((prev) => {
        const pendingTempChats = prev.filter((item) => item.chatId < 0)
        const nextChats = [
          ...pendingTempChats,
          ...loadedChats.map((chat) => {
            const existing = prev.find((item) => item.chatId === chat.chatId)
            if (existing && existing.messages.length > 0) {
              return {
                ...chat,
                messages: existing.messages,
                hasMoreMessages: existing.hasMoreMessages,
              }
            }
            const cachedMsgs = readAgentMessagesCache(chat.chatId, user?.user_id)
            return {
              ...chat,
              messages: cachedMsgs?.messages ?? [],
              hasMoreMessages: cachedMsgs?.hasMoreMessages ?? chat.hasMoreMessages,
            }
          }),
        ]
        writeAgentChatsCache(projectId, nextChats, user?.user_id)
        return nextChats
      })
    } catch {
      // Keep cached chats visible if background sync fails
    } finally {
      setIsChatsLoading(false)
    }
  }, [user?.user_id])

  const reconnectToOngoingChat = useCallback(
    async (chat: ChatSession) => {
      if (isThinking && executionChatId === chat.id) return

      const controller = new AbortController()
      abortControllerRef.current = controller

      setIsThinking(true)
      setExecutionChatId(chat.id)
      setThinkingEvents([])
      agentActivitiesRef.current = []
      setAgentActivities([])
      setHitlPermission(null)
      setStartedAt(Date.now())
      setElapsedSeconds(1)

      const AGENT_TOOLS = new Set(["web_agent", "retrieval_agent", "github_agent", "gmail_agent"])
      const getAgentDisplayName = (agent: string) => {
        if (agent === "web_agent") return "Web"
        if (agent === "retrieval_agent") return "Project"
        if (agent === "github_agent") return "GitHub"
        if (agent === "gmail_agent") return "Gmail"
        return "Main"
      }

      const addActivity = (item: Omit<ActivityItem, "id">) => {
        if (!item.content.trim()) return
        const newItem: ActivityItem = { ...item, id: `act-${Date.now()}-${Math.random().toString(36).slice(2)}` }
        agentActivitiesRef.current = [...agentActivitiesRef.current, newItem]
        setAgentActivities([...agentActivitiesRef.current])
      }

      try {
        await streamChatReconnect(chat.chatId, {
          signal: controller.signal,
          onEvent: (event) => {
            const agentName = event.agent || "main"

            if (event.type === "status" && event.message) {
              setThinkingEvents((prev) => [
                ...prev,
                {
                  id: `${Date.now()}-${prev.length}`,
                  step: event.step,
                  message: event.message,
                },
              ])
            }

            if (event.type === "activity" && event.content) {
              addActivity({
                agent: agentName,
                kind: event.kind || "thought",
                label: event.label,
                content: event.content,
              })
            } else if (event.type === "agent_started") {
              addActivity({
                agent: agentName,
                kind: "status",
                content: agentName === "main" ? "Planning the request..." : `${getAgentDisplayName(agentName)} agent started`,
              })
            } else if (event.type === "reasoning") {
              addActivity({
                agent: agentName,
                kind: "thought",
                content: event.content || "",
              })
            } else if (event.type === "tool_started") {
              const tool = event.tool || "unknown"
              const toolAgent = AGENT_TOOLS.has(tool) ? tool : agentName
              const label = tool === "web_agent" ? "Searching web" : tool === "retrieval_agent" ? "Searching project" : tool === "github_agent" ? "Searching GitHub" : `Using ${tool}`
              addActivity({
                agent: toolAgent,
                kind: "tool",
                label,
                content: AGENT_TOOLS.has(tool) ? label : `${label}${event.args ? ` ${JSON.stringify(event.args)}` : ""}`,
              })
            } else if (event.type === "tool_completed") {
              const tool = event.tool || ""
              if (AGENT_TOOLS.has(tool)) {
                addActivity({
                  agent: tool,
                  kind: "status",
                  content: `${getAgentDisplayName(tool)} search complete`,
                })
              }
            } else if (event.type === "agent_completed" && agentName !== "main") {
              addActivity({
                agent: agentName,
                kind: "status",
                content: `${getAgentDisplayName(agentName)} agent finished`,
              })
            }

            // Dismiss thinking immediately when final answer arrives during live reconnect
            if ((event.type === "final" || event.type === "agent_completed") && (agentName === "main" || event.type === "final")) {
              setIsThinking(false)
              setExecutionChatId(null)
              setThinkingEvents([])
              setAgentActivities([])
              agentActivitiesRef.current = []
            }

            if (event.type === "sources" && Array.isArray(event.sources)) {
              const count = event.sources.length
              if (count > 0) {
                setThinkingEvents((prev) => [
                  ...prev,
                  {
                    id: `${Date.now()}-${prev.length}`,
                    step: event.step,
                    message: `Found ${count} web source${count === 1 ? "" : "s"}.`,
                  },
                ])
              }
            }
          },
        })

        const updatedPage = await listMessages(chat.chatId)
        replaceChatMessages(chat.chatId, updatedPage.messages)
        // Clear thinking state BEFORE async refreshes to avoid intermediate
        // React renders that show the answer with "Thinking..." still visible
        setIsThinking(false)
        setExecutionChatId(null)
        setThinkingEvents([])
        setAgentActivities([])
        agentActivitiesRef.current = []
        await refreshChats()
        await refreshAiQuota()
      } catch {
        try {
          const updatedPage = await listMessages(chat.chatId)
          replaceChatMessages(chat.chatId, updatedPage.messages)
        } catch {}
      } finally {
        // Safety net — always ensure thinking state is cleared
        setIsThinking(false)
        setExecutionChatId(null)
        setThinkingEvents([])
        setAgentActivities([])
        agentActivitiesRef.current = []
      }
    },
    [isThinking, executionChatId, replaceChatMessages, refreshChats, refreshAiQuota]
  )

  const refreshActiveMessages = useCallback(async () => {
    if (!activeChatId || isThinking) return
    // Suppress polling briefly after stop so DB save can complete
    if (Date.now() < suppressRefreshUntilRef.current) return

    const chat = chats.find((item) => item.id === activeChatId)
    if (!chat) return

    const page = await listMessages(chat.chatId)
    mergeChatMessages(chat.chatId, page.messages, page.hasMore)

    if (page.isProcessing) {
      void reconnectToOngoingChat(chat)
    }
  }, [activeChatId, chats, isThinking, mergeChatMessages, reconnectToOngoingChat])

  useEffect(() => {
    void refreshChats()
  }, [refreshChats])

  useEffect(() => {
    const handleFocus = () => {
      void refreshActiveMessages()
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void refreshActiveMessages()
      }
    }

    window.addEventListener("focus", handleFocus)
    document.addEventListener("visibilitychange", handleVisibilityChange)

    return () => {
      window.removeEventListener("focus", handleFocus)
      document.removeEventListener("visibilitychange", handleVisibilityChange)
    }
  }, [refreshActiveMessages])

  useEffect(() => {
    setAgentActivities([])
    agentActivitiesRef.current = []
    setThinkingEvents([])
  }, [activeChatId])

  const handleNewChat = useCallback(() => {
    setActiveChatId(null)
    setThinkingEvents([])
    setAgentActivities([])
    setHitlPermission(null)
  }, [])

  const handleSelectChat = useCallback(
    (id: string) => {
      const chat = chats.find((item) => item.id === id)
      if (!chat) return

      setActiveChatId(id)
      setThinkingEvents([])
      setAgentActivities([])
      setHitlPermission(null)

      if (chat.chatId < 0) return

      const cachedMsgs =
        chat.messages && chat.messages.length > 0
          ? null
          : readAgentMessagesCache(chat.chatId, user?.user_id)

      if (cachedMsgs && cachedMsgs.messages.length > 0) {
        setChats((prev) =>
          prev.map((item) =>
            item.chatId === chat.chatId
              ? {
                  ...item,
                  messages: cachedMsgs.messages,
                  hasMoreMessages: cachedMsgs.hasMoreMessages ?? item.hasMoreMessages,
                }
              : item
          )
        )
        setLoadingChatId(null)
      } else if (!chat.messages || chat.messages.length === 0) {
        setLoadingChatId(id)
      }

      void listMessages(chat.chatId)
        .then((page) => {
          setChats((prev) =>
            prev.map((item) => {
              if (item.chatId !== chat.chatId) return item
              const isStreamingThisChat = isThinking && executionChatId === item.id
              if (isStreamingThisChat && item.messages.length > 0) {
                return item
              }
              writeAgentMessagesCache(chat.chatId, page.messages, page.hasMore, user?.user_id)
              return {
                ...item,
                messages: page.messages,
                hasMoreMessages: page.hasMore,
              }
            })
          )
          if (page.isProcessing) {
            void reconnectToOngoingChat(chat)
          }
        })
        .finally(() => {
          setLoadingChatId((current) => (current === id ? null : current))
        })
    },
    [chats, executionChatId, isThinking, reconnectToOngoingChat, user?.user_id]
  )

  const handleRenameChat = useCallback(
    async (chatId: number, title: string) => {
      const trimmedTitle = title.trim()
      if (!trimmedTitle) return
      const projectId = selectedProjectId()
      const existingChat = chats.find((chat) => chat.chatId === chatId)
      const previousChat = existingChat
        ? { title: existingChat.title, avatarLetter: existingChat.avatarLetter }
        : null

      setChats((prev) => {
        const nextChats = prev.map((chat) =>
          chat.chatId === chatId
            ? {
                ...chat,
                title: trimmedTitle,
                avatarLetter: trimmedTitle.charAt(0).toUpperCase() || "C",
              }
            : chat
        )
        if (projectId) writeAgentChatsCache(projectId, nextChats, user?.user_id)
        return nextChats
      })

      if (chatId < 0) return

      try {
        const updatedChat = await updateChatTitle(chatId, trimmedTitle)
        setChats((prev) => {
          const nextChats = prev.map((chat) =>
            chat.chatId === chatId
              ? {
                  ...chat,
                  title: updatedChat.title,
                  avatarLetter: updatedChat.avatarLetter,
                }
              : chat
          )
          if (projectId) writeAgentChatsCache(projectId, nextChats, user?.user_id)
          return nextChats
        })
      } catch (error) {
        if (previousChat) {
          setChats((prev) => {
            const nextChats = prev.map((chat) =>
              chat.chatId === chatId
                ? {
                    ...chat,
                    title: previousChat.title,
                    avatarLetter: previousChat.avatarLetter,
                  }
                : chat
            )
            if (projectId) writeAgentChatsCache(projectId, nextChats, user?.user_id)
            return nextChats
          })
        }
        throw error
      }
    },
    [chats, user?.user_id]
  )

  const handleDeleteChat = useCallback(
    async (chatId: number) => {
      const projectId = selectedProjectId()
      const prevChatsSnapshot = chats
      const prevActiveChatId = activeChatId
      const deletedActiveChat = chats.some(
        (chat) => chat.chatId === chatId && chat.id === activeChatId
      )

      const optimisticNext = chats.filter((chat) => chat.chatId !== chatId)
      setChats(optimisticNext)
      if (projectId) writeAgentChatsCache(projectId, optimisticNext, user?.user_id)
      invalidateAgentMessagesCache(chatId)

      if (deletedActiveChat) {
        setActiveChatId(null)
        setThinkingEvents([])
        setAgentActivities([])
        setHitlPermission(null)
      }

      if (chatId < 0) return

      try {
        await deleteChat(chatId)
      } catch (error) {
        setChats(prevChatsSnapshot)
        if (projectId) writeAgentChatsCache(projectId, prevChatsSnapshot, user?.user_id)
        if (deletedActiveChat) {
          setActiveChatId(prevActiveChatId)
        }
        throw error
      }
    },
    [activeChatId, chats, user?.user_id]
  )

  const abortControllerRef = useRef<AbortController | null>(null)

  const handleStop = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
    }

    const stoppingChat = chats.find(
      (c) => c.id === executionChatId || c.id === activeChatId
    )
    if (stoppingChat && stoppingChat.chatId > 0) {
      const content = "⚠️ *Execution stopped by user.*"
      const sources = {
        mode: isAgentMode ? "agent" : "normal",
        reasoning: [...agentActivitiesRef.current],
      }
      // Suppress polls for 4s so the DB POST can complete before we re-fetch
      suppressRefreshUntilRef.current = Date.now() + 4000
      void stopChatExecution(stoppingChat.chatId, content, sources)
    }

    setIsThinking(false)
    setExecutionChatId(null)
    setThinkingEvents([])
    setAgentActivities([])
    agentActivitiesRef.current = []
  }, [activeChatId, chats, executionChatId, isAgentMode])

  const handleSend = useCallback(
    async (text?: string, forceIsAgent?: boolean) => {
      const trimmed = text?.trim() ?? ""
      if (!trimmed || isThinking) return

      const projectId = selectedProjectId()
      if (!projectId) return
      if (aiQuota && !aiQuota.can_request) {
        setAiQuotaError(
          aiQuota.limit_reason === "request_limit"
            ? "Your daily AI request limit has been reached."
            : "Your daily AI token limit has been reached."
        )
        return
      }
      if (!aiQuota) {
        void refreshAiQuota()
      }
      setAiQuotaError("")

      const isAgent = forceIsAgent ?? isAgentMode

      const controller = new AbortController()
      abortControllerRef.current = controller

      const userMessage = optimisticUserMessage(trimmed)
      let targetChatId = activeChat?.chatId ?? -Date.now()
      const tempId = activeChat ? activeChat.id : `temp-${Math.abs(targetChatId)}`

      setIsThinking(true)
      setExecutionChatId(tempId)
      setThinkingEvents([])
      agentActivitiesRef.current = []
      setAgentActivities([])
      setHitlPermission(null)
      setStartedAt(Date.now())
      setElapsedSeconds(1)

      if (activeChat) {
        setChats((prev) =>
          prev.map((chat) => {
            if (chat.chatId !== activeChat.chatId) return chat
            const nextMessages = [...(chat.messages ?? []), userMessage]
            writeAgentMessagesCache(chat.chatId, nextMessages, chat.hasMoreMessages, user?.user_id)
            return {
              ...chat,
              messages: nextMessages,
            }
          })
        )
      } else {
        const previewTitle =
          trimmed.length > 42 ? `${trimmed.slice(0, 42).trimEnd()}...` : trimmed
        const optimisticChat: ChatSession = {
          id: tempId,
          chatId: targetChatId,
          title: previewTitle,
          group: "today",
          avatarLetter: previewTitle.charAt(0).toUpperCase() || "C",
          avatarColor: "bg-sky-500",
          messages: [userMessage],
        }
        setChats((prev) => [optimisticChat, ...prev])
        setActiveChatId(tempId)
        setIsChatsLoading(false)
      }

      const startTime = performance.now()
      let finalAnswer = ""

      const appendMessageToTargetChat = (message: Message) => {
        setChats((prev) =>
          prev.map((chat) => {
            if (chat.chatId !== targetChatId) return chat
            const nextMessages = [...chat.messages, message]
            if (chat.chatId > 0) {
              writeAgentMessagesCache(chat.chatId, nextMessages, chat.hasMoreMessages, user?.user_id)
            }
            return {
              ...chat,
              messages: nextMessages,
            }
          })
        )
      }

      try {
        if (!activeChat) {
          const createdChat = await createChat(projectId)
          const oldTempChatId = targetChatId
          targetChatId = createdChat.chatId

          setChats((prev) => {
            const nextChats = prev.map((chat) => {
              if (chat.chatId !== oldTempChatId) return chat
              const mergedChat: ChatSession = {
                ...createdChat,
                title:
                  createdChat.title && createdChat.title !== "New chat"
                    ? createdChat.title
                    : chat.title,
                avatarLetter:
                  createdChat.title && createdChat.title !== "New chat"
                    ? createdChat.avatarLetter
                    : chat.avatarLetter,
                messages: chat.messages,
              }
              writeAgentMessagesCache(
                createdChat.chatId,
                mergedChat.messages,
                mergedChat.hasMoreMessages,
                user?.user_id
              )
              return mergedChat
            })
            writeAgentChatsCache(projectId, nextChats, user?.user_id)
            return nextChats
          })
          setActiveChatId((current) => (current === tempId ? createdChat.id : current))
          setExecutionChatId((current) => (current === tempId ? createdChat.id : current))

          if (controller.signal.aborted) {
            throw new DOMException("Aborted", "AbortError")
          }
        }

        await streamChatAsk(targetChatId, trimmed, {
          isAgent,
          documentIds: selectedDocs.length > 0 ? selectedDocs.map((d) => d.document_id) : undefined,
          signal: controller.signal,
          onEvent: (event) => {
            const agentName = event.agent || "main"

            if (event.type === "status" && event.message) {
              setThinkingEvents((prev) => [
                ...prev,
                {
                  id: `${Date.now()}-${prev.length}`,
                  step: event.step,
                  message: event.message,
                },
              ])
            }

            if (event.type === "activity" && event.content) {
              const newItem: ActivityItem = {
                id: `act-${Date.now()}-${Math.random().toString(36).slice(2)}`,
                agent: agentName,
                kind: event.kind || "thought",
                label: event.label,
                content: event.content,
              }
              agentActivitiesRef.current = [...agentActivitiesRef.current, newItem]
              setAgentActivities([...agentActivitiesRef.current])
            }

            const AGENT_TOOLS = new Set(["web_agent", "retrieval_agent", "github_agent", "gmail_agent"])
            const getAgentDisplayName = (agent: string) => {
              if (agent === "web_agent") return "Web"
              if (agent === "retrieval_agent") return "Project"
              if (agent === "github_agent") return "GitHub"
              if (agent === "gmail_agent") return "Gmail"
              return "Main"
            }

            const addActivity = (item: Omit<ActivityItem, "id">) => {
              if (!item.content.trim()) return
              const newItem: ActivityItem = { ...item, id: `act-${Date.now()}-${Math.random().toString(36).slice(2)}` }
              agentActivitiesRef.current = [...agentActivitiesRef.current, newItem]
              setAgentActivities([...agentActivitiesRef.current])
            }

            if (event.type === "agent_started") {
              addActivity({
                agent: agentName,
                kind: "status",
                content: agentName === "main" ? "Planning the request..." : `${getAgentDisplayName(agentName)} agent started`,
              })
            } else if (event.type === "reasoning") {
              addActivity({
                agent: agentName,
                kind: "thought",
                content: event.content || "",
              })
            } else if (event.type === "tool_started") {
              const tool = event.tool || "unknown"
              const toolAgent = AGENT_TOOLS.has(tool) ? tool : agentName
              const label = tool === "web_agent" ? "Searching web" : tool === "retrieval_agent" ? "Searching project" : tool === "github_agent" ? "Searching GitHub" : `Using ${tool}`
              addActivity({
                agent: toolAgent,
                kind: "tool",
                label,
                content: AGENT_TOOLS.has(tool) ? label : `${label}${event.args ? ` ${JSON.stringify(event.args)}` : ""}`,
              })
            } else if (event.type === "tool_completed") {
              const tool = event.tool || ""
              if (AGENT_TOOLS.has(tool)) {
                addActivity({
                  agent: tool,
                  kind: "status",
                  content: `${getAgentDisplayName(tool)} search complete`,
                })
              }
            } else if (event.type === "agent_completed" && agentName !== "main") {
              addActivity({
                agent: agentName,
                kind: "status",
                content: `${getAgentDisplayName(agentName)} agent finished`,
              })
            } else if (event.type === "interrupt") {
              setHitlPermission({
                thread_id: event.thread_id,
                agent: event.agent || "main",
                action: event.action || "tool_approval",
                tool: event.tool,
                args: event.args,
                risk: event.risk,
                description: event.description,
                to: event.to,
                subject: event.subject,
                body: event.body,
              })
            }

            if (event.type === "sources" && Array.isArray(event.sources)) {
              const count = event.sources.length
              if (count > 0) {
                setThinkingEvents((prev) => [
                  ...prev,
                  {
                    id: `${Date.now()}-${prev.length}`,
                    step: event.step,
                    message: `Found ${count} web source${count === 1 ? "" : "s"}.`,
                  },
                ])
              }
            }

            if ((event.type === "final" || event.type === "agent_completed") && (agentName === "main" || event.type === "final")) {
              finalAnswer = event.answer || ""
              const latencyMs = performance.now() - startTime

              const webSources = Array.isArray(event.sources) ? event.sources : (event.sources?.web || [])
              const docSources = Array.isArray(event.chunks) ? event.chunks : (event.sources?.documents || [])

              const sourcesData: MessageSources = {
                web: webSources,
                documents: docSources,
                mode: isAgent ? "agent" : "normal",
                latency_ms: Math.round(latencyMs),
                reasoning: [...agentActivitiesRef.current],
                input_tokens: event.input_tokens,
                output_tokens: event.output_tokens,
                total_tokens: event.total_tokens,
              }

              const assistantMessage = optimisticAssistantMessage(
                finalAnswer || "Task complete.",
                sourcesData,
                Math.round(latencyMs)
              )
              if (isAgent) {
                assistantMessage.mode = "agent"
                assistantMessage.reasoning = [...agentActivitiesRef.current]
              }
              if (event.input_tokens != null) assistantMessage.inputTokens = Number(event.input_tokens)
              if (event.output_tokens != null) assistantMessage.outputTokens = Number(event.output_tokens)
              if (event.total_tokens != null) assistantMessage.totalTokens = Number(event.total_tokens)

              appendMessageToTargetChat(assistantMessage)
              setIsThinking(false)
              setExecutionChatId(null)
              setThinkingEvents([])
              setAgentActivities([])
              agentActivitiesRef.current = []
            }
          },
        })

        void refreshChats()
        void refreshAiQuota()
        invalidateAnalyticsCache()
        invalidateReportCache(projectId)

      } catch (error) {
        void refreshAiQuota()
        invalidateAnalyticsCache()
        invalidateReportCache(projectId)
        if (error instanceof Error && error.name === "AbortError") {
          const cancelledMessage = optimisticAssistantMessage(
            "⚠️ *Execution stopped by user.*",
            {
              mode: isAgent ? "agent" : "normal",
              latency_ms: Math.round(performance.now() - startTime),
              reasoning: [...agentActivitiesRef.current],
            },
            Math.round(performance.now() - startTime)
          )
          if (isAgent) {
            cancelledMessage.mode = "agent"
            cancelledMessage.reasoning = [...agentActivitiesRef.current]
          }

          appendMessageToTargetChat(cancelledMessage)
          return
        }

        const fallbackMessage = optimisticAssistantMessage(
          error instanceof Error ? error.message : "Unable to generate an answer.",
          null,
          performance.now() - startTime
        )

        appendMessageToTargetChat(fallbackMessage)
      } finally {
        setIsThinking(false)
        setExecutionChatId(null)
        setThinkingEvents([])
        setAgentActivities([])
        agentActivitiesRef.current = []
      }
    },
    [activeChat, aiQuota, isAgentMode, isThinking, refreshAiQuota, refreshChats, selectedDocs, user?.user_id]
  )

  const handleHITLResponse = useCallback(
    async (decision: "yes" | "no" | "tell_agent", feedbackText?: string) => {
      if (!hitlPermission || !activeChat) return
      const projectId = selectedProjectId()
      if (!projectId) return
      if (!aiQuota) {
        setAiQuotaError("Checking your daily AI usage. Please try again in a moment.")
        await refreshAiQuota()
        return
      }
      if (!aiQuota.can_request) {
        setAiQuotaError(
          aiQuota.limit_reason === "request_limit"
            ? "Your daily AI request limit has been reached."
            : "Your daily AI token limit has been reached."
        )
        return
      }

      const controller = new AbortController()
      abortControllerRef.current = controller

      const perm = hitlPermission
      const targetChat = activeChat
      setHitlPermission(null)
      setIsThinking(true)
      setExecutionChatId(activeChat.id)
      const startTime = performance.now()
      let hitlAssistantMsg: Message | null = null

      const resumeLabel = decision === "yes" ? "Approval granted" : decision === "no" ? "Action rejected" : "User instruction sent"
      const newItem: ActivityItem = {
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        agent: "main",
        kind: "status",
        content: `Resuming after ${resumeLabel}${feedbackText?.trim() ? `: "${feedbackText.trim()}"` : ""}`,
      }
      agentActivitiesRef.current = [...agentActivitiesRef.current, newItem]
      setAgentActivities([...agentActivitiesRef.current])

      try {
        let finalAnswer = ""
        await streamResumeAgent(projectId, perm.thread_id, decision, feedbackText, {
          signal: controller.signal,
          onEvent: (event) => {
            const agentName = event.agent || "main"

            const AGENT_TOOLS = new Set(["web_agent", "retrieval_agent", "github_agent", "gmail_agent"])
            const getAgentDisplayName = (agent: string) => {
              if (agent === "web_agent") return "Web"
              if (agent === "retrieval_agent") return "Project"
              if (agent === "github_agent") return "GitHub"
              if (agent === "gmail_agent") return "Gmail"
              return "Main"
            }

            const addActivity = (item: Omit<ActivityItem, "id">) => {
              if (!item.content.trim()) return
              const act: ActivityItem = { ...item, id: `act-${Date.now()}-${Math.random().toString(36).slice(2)}` }
              agentActivitiesRef.current = [...agentActivitiesRef.current, act]
              setAgentActivities([...agentActivitiesRef.current])
            }

            if (event.type === "agent_started") {
              addActivity({
                agent: agentName,
                kind: "status",
                content: agentName === "main" ? "Planning..." : `${getAgentDisplayName(agentName)} agent started`,
              })
            } else if (event.type === "reasoning") {
              addActivity({
                agent: agentName,
                kind: "thought",
                content: event.content || "",
              })
            } else if (event.type === "tool_started") {
              const tool = event.tool || "unknown"
              const toolAgent = AGENT_TOOLS.has(tool) ? tool : agentName
              const label = tool === "web_agent" ? "Searching web" : tool === "retrieval_agent" ? "Searching project" : tool === "github_agent" ? "Searching GitHub" : `Using ${tool}`
              addActivity({
                agent: toolAgent,
                kind: "tool",
                label,
                content: AGENT_TOOLS.has(tool) ? label : `${label}${event.args ? ` ${JSON.stringify(event.args)}` : ""}`,
              })
            } else if (event.type === "tool_completed") {
              const tool = event.tool || ""
              if (AGENT_TOOLS.has(tool)) {
                addActivity({
                  agent: tool,
                  kind: "status",
                  content: `${getAgentDisplayName(tool)} search complete`,
                })
              }
            } else if (event.type === "agent_completed" && agentName !== "main") {
              addActivity({
                agent: agentName,
                kind: "status",
                content: `${getAgentDisplayName(agentName)} agent finished`,
              })
            } else if (event.type === "interrupt") {
              setHitlPermission({
                thread_id: event.thread_id || perm.thread_id,
                agent: event.agent || "main",
                action: event.action || "tool_approval",
                tool: event.tool,
                args: event.args,
                risk: event.risk,
                description: event.description,
                to: event.to,
                subject: event.subject,
                body: event.body,
              })
            }

            if ((event.type === "final" || event.type === "agent_completed") && (agentName === "main" || event.type === "final")) {
              finalAnswer = event.answer || ""
              const latencyMs = performance.now() - startTime

              const webSources = Array.isArray(event.sources) ? event.sources : (event.sources?.web || [])
              const docSources = Array.isArray(event.chunks) ? event.chunks : (event.sources?.documents || [])

              const sourcesData: MessageSources = {
                web: webSources,
                documents: docSources,
                mode: "agent",
                latency_ms: Math.round(latencyMs),
                reasoning: [...agentActivitiesRef.current],
                input_tokens: event.input_tokens,
                output_tokens: event.output_tokens,
                total_tokens: event.total_tokens,
              }

              const assistantMessage = optimisticAssistantMessage(
                finalAnswer || "Task complete.",
                sourcesData,
                Math.round(latencyMs)
              )
              assistantMessage.mode = "agent"
              assistantMessage.reasoning = [...agentActivitiesRef.current]

              if (event.input_tokens != null) assistantMessage.inputTokens = Number(event.input_tokens)
              if (event.output_tokens != null) assistantMessage.outputTokens = Number(event.output_tokens)
              if (event.total_tokens != null) assistantMessage.totalTokens = Number(event.total_tokens)

              setChats((prev) =>
                prev.map((chat) => {
                  if (chat.chatId !== targetChat.chatId) return chat
                  const nextMessages = [...chat.messages, assistantMessage]
                  writeAgentMessagesCache(chat.chatId, nextMessages, chat.hasMoreMessages, user?.user_id)
                  return { ...chat, messages: nextMessages }
                })
              )
              setIsThinking(false)
              setExecutionChatId(null)
              setThinkingEvents([])
              setAgentActivities([])
              agentActivitiesRef.current = []
            }
          },
        })

        void refreshChats()

      } catch (e) {
        if (e instanceof Error && e.name === "AbortError") {
          const cancelledMessage = optimisticAssistantMessage(
            "⚠️ *Execution stopped by user.*",
            {
              mode: "agent",
              latency_ms: Math.round(performance.now() - startTime),
              reasoning: [...agentActivitiesRef.current],
            },
            Math.round(performance.now() - startTime)
          )
          cancelledMessage.mode = "agent"
          cancelledMessage.reasoning = [...agentActivitiesRef.current]

          setChats((prev) =>
            prev.map((chat) => {
              if (chat.chatId !== targetChat.chatId) return chat
              const nextMessages = [...chat.messages, cancelledMessage]
              writeAgentMessagesCache(chat.chatId, nextMessages, chat.hasMoreMessages, user?.user_id)
              return { ...chat, messages: nextMessages }
            })
          )
          return
        }
        console.error("HITL resume error", e)
      } finally {
        // Clear thinking state BEFORE async refresh to avoid intermediate renders
        setIsThinking(false)
        setExecutionChatId(null)
        setThinkingEvents([])
        setAgentActivities([])
        agentActivitiesRef.current = []
        void refreshAiQuota()
        invalidateAnalyticsCache()
        invalidateReportCache(projectId)
      }
    },
    [activeChat, aiQuota, hitlPermission, refreshAiQuota, refreshChats, user?.user_id]
  )

  return (
    <div
      className={cn(
        "flex h-[100dvh] w-full overflow-hidden",
        isDark ? "bg-[#0A0A0A]" : "bg-white"
      )}
    >
      <AgentChatSidebar
        chats={chats}
        activeChatId={activeChatId}
        onNewChat={handleNewChat}
        onSelectChat={handleSelectChat}
        onRenameChat={handleRenameChat}
        onDeleteChat={handleDeleteChat}
        isDark={isDark}
        isChatsLoading={isChatsLoading}
      />

      <AgentChatMain
        messages={activeChat?.messages ?? []}
        prompts={PROMPT_POOLS[promptPoolIndex]}
        thinkingEvents={isActiveChatThinking ? thinkingEvents : []}
        onSend={(text, forceIsAgent) => void handleSend(text, forceIsAgent)}
        isThinking={isActiveChatThinking}
        isPipelineRunning={isThinking}
        isDark={isDark}
        userInitials={userInitials}
        activeChatTitle={activeChat?.title}
        activeChatId={activeChatId}
        hasMoreMessages={activeChat?.hasMoreMessages}
        onLoadOlder={activeChat && activeChat.chatId > 0
          ? (beforeMessageId: number) => loadOlderMessages(activeChat.chatId, beforeMessageId)
          : undefined}
        onSourceAccessChanged={() => void refreshActiveMessages()}
        isAgentMode={isAgentMode}
        setIsAgentMode={setIsAgentMode}
        agentActivities={isActiveChatThinking ? agentActivities : []}
        elapsedSeconds={elapsedSeconds}
        hitlPermission={hitlPermission}
        onHITLResponse={(decision, feedback) => void handleHITLResponse(decision, feedback)}
        aiQuotaMessage={aiQuotaError || undefined}
        isMessagesLoading={Boolean(activeChatId && loadingChatId === activeChatId && (!activeChat || activeChat.messages.length === 0))}
        onStop={handleStop}
        projectId={selectedProjectId() || 1}
        selectedDocs={selectedDocs}
        onSelectDocs={setSelectedDocs}
        onRemoveDoc={handleRemoveDoc}
      />
    </div>
  )
}
