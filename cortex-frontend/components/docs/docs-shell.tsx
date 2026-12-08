"use client"

import React, { useCallback, useEffect, useMemo, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useTheme } from "next-themes"
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Cpu,
  ExternalLink,
  HelpCircle,
  Layers,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  Users,
} from "lucide-react"
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { GitHubStarsButton } from "@/components/ui/github-stars-button"
import { cn } from "@/lib/utils"
import {
  DOC_GROUPS,
  DOC_TOPICS,
  QUICK_NAV_CATEGORIES,
  getTopicById,
  type DocTopicMeta,
} from "./docs-data"
import { DocTopicContent } from "./docs-content"

const CATEGORY_ICONS = {
  book: BookOpen,
  layers: Layers,
  sparkles: Sparkles,
  users: Users,
  cpu: Cpu,
  shield: ShieldCheck,
} as const

function ThemePillToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const isDark = mounted && resolvedTheme === "dark"

  return (
    <div
      role="group"
      aria-label="Theme switcher"
      className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100/80 p-0.5 dark:border-zinc-800 dark:bg-zinc-900"
    >
      <button
        type="button"
        onClick={() => setTheme("light")}
        aria-label="Light mode"
        className={cn(
          "inline-flex size-7 items-center justify-center rounded-full transition-colors",
          !isDark
            ? "bg-white text-slate-900 shadow-xs"
            : "text-zinc-400 hover:text-zinc-200"
        )}
      >
        <Sun className="size-3.5" />
      </button>
      <button
        type="button"
        onClick={() => setTheme("dark")}
        aria-label="Dark mode"
        className={cn(
          "inline-flex size-7 items-center justify-center rounded-full transition-colors",
          isDark
            ? "bg-zinc-800 text-white shadow-xs"
            : "text-slate-500 hover:text-slate-900"
        )}
      >
        <Moon className="size-3.5" />
      </button>
    </div>
  )
}

function SidebarNav({
  activeTopicId,
  onSelectTopic,
  onOpenSearch,
}: {
  activeTopicId: string
  onSelectTopic: (topicId: string) => void
  onOpenSearch: () => void
}) {
  const activeTopic = getTopicById(activeTopicId)

  return (
    <div className="flex flex-col gap-5 py-6 pr-4 pl-1">
      {/* Quick Search Trigger */}
      <button
        type="button"
        onClick={onOpenSearch}
        className="flex h-9 w-full items-center justify-between rounded-lg border border-slate-200/90 bg-slate-50/70 px-3 text-left text-xs text-slate-500 transition-colors hover:border-slate-300 hover:bg-white dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:bg-zinc-900"
      >
        <span className="flex items-center gap-2 truncate">
          <Search className="size-3.5 shrink-0 text-slate-400 dark:text-zinc-500" />
          <span className="truncate">Quick Search</span>
        </span>
        <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400">
          CTRL+K
        </kbd>
      </button>

      {/* Top Category Quick Links */}
      <div className="space-y-1">
        {QUICK_NAV_CATEGORIES.map((item) => {
          const Icon = CATEGORY_ICONS[item.iconName]
          const isGroupActive =
            activeTopic.id === item.topicId ||
            (item.topicId === "system-architecture" &&
              activeTopic.groupId === "under-the-hood") ||
            (item.topicId === "security-permissions" &&
              activeTopic.groupId === "security-help")

          return (
            <button
              key={item.label}
              type="button"
              onClick={() => onSelectTopic(item.topicId)}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[13px] font-medium transition-colors",
                isGroupActive
                  ? "bg-indigo-50/80 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300"
                  : "text-slate-600 hover:bg-slate-100/70 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
              )}
            >
              <span
                className={cn(
                  "inline-flex size-6 items-center justify-center rounded-md border text-xs",
                  isGroupActive
                    ? "border-indigo-200 bg-white text-indigo-600 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-400"
                    : "border-slate-200/80 bg-white text-slate-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400"
                )}
              >
                <Icon className="size-3.5" />
              </span>
              <span className="truncate">{item.label}</span>
            </button>
          )
        })}
      </div>

      <div className="h-px bg-slate-200/80 dark:bg-zinc-800/80" />

      {/* Grouped Documentation Tree */}
      <nav aria-label="Documentation topics" className="space-y-6">
        {DOC_GROUPS.map((group) => {
          const topics = DOC_TOPICS.filter((topic) => topic.groupId === group.id)
          return (
            <div key={group.id}>
              <div className="mb-2.5 px-2 text-xs font-semibold text-slate-900 dark:text-zinc-100">
                {group.title}
              </div>
              <ul className="space-y-0.5 border-l border-slate-200 dark:border-zinc-800">
                {topics.map((topic) => {
                  const isActive = topic.id === activeTopicId
                  return (
                    <li key={topic.id}>
                      <button
                        type="button"
                        onClick={() => onSelectTopic(topic.id)}
                        className={cn(
                          "-ml-px block w-full border-l-2 py-1.5 pr-2 pl-3.5 text-left text-[13px] transition-colors",
                          isActive
                            ? "border-indigo-600 font-medium text-indigo-600 dark:border-indigo-400 dark:text-indigo-400"
                            : "border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:text-zinc-400 dark:hover:border-zinc-600 dark:hover:text-zinc-100"
                        )}
                      >
                        {topic.title}
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          )
        })}
      </nav>
    </div>
  )
}

export function DocsShell() {
  const searchParams = useSearchParams()
  const initialTopicParam = searchParams.get("topic")
  const [activeTopicId, setActiveTopicId] = useState<string>(() =>
    initialTopicParam ? getTopicById(initialTopicParam).id : DOC_TOPICS[0].id
  )
  const [activeHeadingId, setActiveHeadingId] = useState<string>(
    () => getTopicById(initialTopicParam || DOC_TOPICS[0].id).headings[0]?.id ?? ""
  )
  const [searchOpen, setSearchOpen] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [tocSectionsOpen, setTocSectionsOpen] = useState(true)
  const [tocRelatedOpen, setTocRelatedOpen] = useState(true)
  const [tocLinksOpen, setTocLinksOpen] = useState(true)

  const activeTopic = useMemo(() => getTopicById(activeTopicId), [activeTopicId])

  const activeIndex = useMemo(
    () => DOC_TOPICS.findIndex((t) => t.id === activeTopic.id),
    [activeTopic.id]
  )
  const prevTopic: DocTopicMeta | null =
    activeIndex > 0 ? DOC_TOPICS[activeIndex - 1] : null
  const nextTopic: DocTopicMeta | null =
    activeIndex >= 0 && activeIndex < DOC_TOPICS.length - 1
      ? DOC_TOPICS[activeIndex + 1]
      : null

  const relatedTopics = useMemo(
    () =>
      DOC_TOPICS.filter(
        (t) => t.groupId === activeTopic.groupId && t.id !== activeTopic.id
      ),
    [activeTopic.groupId, activeTopic.id]
  )

  const selectTopic = useCallback((topicId: string, headingId?: string) => {
    const target = getTopicById(topicId)
    setActiveTopicId(target.id)
    const nextHeading = headingId || target.headings[0]?.id || ""
    setActiveHeadingId(nextHeading)
    setMobileNavOpen(false)

    if (typeof window !== "undefined") {
      const url = new URL(window.location.href)
      url.searchParams.set("topic", target.id)
      url.hash = headingId ? `#${headingId}` : ""
      window.history.replaceState({}, "", url.toString())

      if (headingId) {
        requestAnimationFrame(() => {
          const el = document.getElementById(headingId)
          if (el) {
            el.scrollIntoView({ behavior: "smooth", block: "start" })
          }
        })
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" })
      }
    }
  }, [])

  const scrollToHeading = useCallback((headingId: string) => {
    setActiveHeadingId(headingId)
    const el = document.getElementById(headingId)
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" })
      if (typeof window !== "undefined") {
        const url = new URL(window.location.href)
        url.hash = `#${headingId}`
        window.history.replaceState({}, "", url.toString())
      }
    }
  }, [])

  // Sync URL ?topic=... & #hash on initial load
  useEffect(() => {
    const paramTopic = searchParams.get("topic")
    if (paramTopic) {
      const matched = getTopicById(paramTopic)
      setActiveTopicId(matched.id)
      const hashId = typeof window !== "undefined" ? window.location.hash.replace(/^#/, "") : ""
      if (hashId && matched.headings.some((h) => h.id === hashId)) {
        setActiveHeadingId(hashId)
        requestAnimationFrame(() => {
          document.getElementById(hashId)?.scrollIntoView({ behavior: "smooth", block: "start" })
        })
      } else {
        setActiveHeadingId(matched.headings[0]?.id ?? "")
      }
    }
  }, [searchParams])

  // Keyboard shortcut: Ctrl+K / Cmd+K opens Docs Quick Search
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        setSearchOpen((prev) => !prev)
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [])

  // Scroll-spy for Right Sidebar ("On This Page")
  useEffect(() => {
    const headingIds = activeTopic.headings.map((h) => h.id)
    if (headingIds.length === 0) return

    const elements = headingIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el))

    if (elements.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible.length > 0) {
          setActiveHeadingId(visible[0].target.id)
        }
      },
      {
        rootMargin: "-90px 0px -60% 0px",
        threshold: [0, 0.25, 0.75],
      }
    )

    elements.forEach((el) => observer.observe(el))

    const onScroll = () => {
      const scrollBottom = window.innerHeight + window.scrollY
      const docHeight = document.documentElement.scrollHeight
      if (docHeight - scrollBottom < 40 && headingIds.length > 0) {
        setActiveHeadingId(headingIds[headingIds.length - 1])
      }
    }

    window.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      observer.disconnect()
      window.removeEventListener("scroll", onScroll)
    }
  }, [activeTopic])

  return (
    <div className="min-h-screen bg-white text-slate-900 dark:bg-[#0B0B0E] dark:text-zinc-100">
      {/* Top Sticky Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-zinc-800/80 dark:bg-[#0B0B0E]/90">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Left: Brand + Version + Pill */}
          <div className="flex min-w-0 items-center gap-3">
            {/* Mobile Left Drawer Trigger */}
            <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
              <SheetTrigger asChild>
                <button
                  type="button"
                  aria-label="Open documentation navigation"
                  className="inline-flex size-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 lg:hidden dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
                >
                  <Menu className="size-4" />
                </button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 overflow-y-auto px-4">
                <SheetHeader className="border-b border-slate-200 pb-3 dark:border-zinc-800">
                  <SheetTitle className="flex items-center gap-2 text-sm font-semibold">
                    <Image
                      src="/cortex-iconb.png"
                      alt="Cortex"
                      width={20}
                      height={20}
                      className="block rounded object-contain dark:hidden"
                    />
                    <Image
                      src="/cortex_icon.png"
                      alt="Cortex"
                      width={20}
                      height={20}
                      className="hidden rounded object-contain dark:block"
                    />
                    Cortex Docs
                  </SheetTitle>
                </SheetHeader>
                <SidebarNav
                  activeTopicId={activeTopic.id}
                  onSelectTopic={(id) => selectTopic(id)}
                  onOpenSearch={() => {
                    setMobileNavOpen(false)
                    setSearchOpen(true)
                  }}
                />
                <div className="mt-4 border-t border-slate-200/80 pt-4 pb-6 dark:border-zinc-800/80">
                  <div className="mb-2 px-2 text-xs font-semibold text-slate-900 dark:text-zinc-100">
                    Cortex App
                  </div>
                  <div className="flex flex-col gap-1">
                    <Link
                      href="/"
                      onClick={() => setMobileNavOpen(false)}
                      className="rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
                    >
                      Home
                    </Link>
                    <Link
                      href="/workspace"
                      onClick={() => setMobileNavOpen(false)}
                      className="rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
                    >
                      Workspace
                    </Link>
                    <Link
                      href="/ai-agent"
                      onClick={() => setMobileNavOpen(false)}
                      className="rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
                    >
                      AI Agent
                    </Link>
                  </div>
                </div>
              </SheetContent>
            </Sheet>

            <Link href="/" className="flex shrink-0 items-center gap-2.5">
              <Image
                src="/cortex-iconb.png"
                alt="Cortex Logo"
                width={26}
                height={26}
                className="block rounded-md object-contain dark:hidden"
              />
              <Image
                src="/cortex_icon.png"
                alt="Cortex Logo"
                width={26}
                height={26}
                className="hidden rounded-md object-contain dark:block"
              />
              <span className="font-semibold tracking-tight text-slate-900 dark:text-white">
                Cortex <span className="font-normal text-slate-500 dark:text-zinc-400">Docs</span>
              </span>
            </Link>

            <span className="hidden rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-600 sm:inline-flex dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
              v2.0
            </span>

            <button
              type="button"
              onClick={() => selectTopic("how-cortex-works")}
              className="hidden items-center gap-1.5 rounded-full border border-indigo-200/80 bg-indigo-50/70 px-3 py-1 text-xs font-medium text-indigo-700 transition-colors hover:bg-indigo-100/80 xl:inline-flex dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300 dark:hover:bg-indigo-500/20"
            >
              <Sparkles className="size-3" />
              <span>Hybrid RAG + LangGraph Agents</span>
            </button>
          </div>

          {/* Right: Top Navigation + Theme Pill */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3 lg:gap-5">
            <nav className="hidden items-center gap-5 text-sm font-medium lg:flex">
              <Link
                href="/docs"
                className="text-indigo-600 dark:text-indigo-400"
              >
                Docs
              </Link>
              <Link
                href="/"
                className="text-slate-600 transition-colors hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100"
              >
                Home
              </Link>
              <Link
                href="/workspace"
                className="text-slate-600 transition-colors hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100"
              >
                Workspace
              </Link>
              <Link
                href="/ai-agent"
                className="text-slate-600 transition-colors hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100"
              >
                AI Agent
              </Link>
            </nav>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search documentation"
              className="inline-flex size-8 items-center justify-center rounded-full border border-slate-200 text-slate-600 hover:bg-slate-100 lg:hidden dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
            >
              <Search className="size-3.5" />
            </button>

            <GitHubStarsButton
              compact
              className="border-slate-200 bg-slate-50/80 text-slate-700 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-white"
            />

            <ThemePillToggle />
          </div>
        </div>
      </header>

      {/* Three-Column Layout Container */}
      <div className="mx-auto flex max-w-[1440px] px-4 sm:px-6 lg:px-8">
        {/* Left Sidebar (Desktop) */}
        <aside className="hidden w-64 shrink-0 border-r border-slate-200/80 lg:block xl:w-72 dark:border-zinc-800/80">
          <div className="sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto">
            <SidebarNav
              activeTopicId={activeTopic.id}
              onSelectTopic={(id) => selectTopic(id)}
              onOpenSearch={() => setSearchOpen(true)}
            />
          </div>
        </aside>

        {/* Center Main Documentation Content */}
        <main className="min-w-0 flex-1 py-8 sm:px-8 lg:px-12 xl:px-14">
          <div className="mx-auto max-w-3xl">
            {/* Topic Breadcrumb / Category Eyebrow */}
            <div className="mb-2 text-xs font-semibold tracking-wide text-indigo-600 dark:text-indigo-400">
              {activeTopic.category}
            </div>

            <h1 className="text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
              {activeTopic.title}
            </h1>

            <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-zinc-400">
              {activeTopic.description}
            </p>

            {/* Compact "On this page" bar for mobile / tablet (< xl) */}
            <div className="mt-5 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 xl:hidden dark:border-zinc-800 dark:bg-zinc-900/50">
              <span className="text-xs font-semibold text-slate-500 dark:text-zinc-400">
                On this page:
              </span>
              {activeTopic.headings.map((heading) => (
                <button
                  key={heading.id}
                  type="button"
                  onClick={() => scrollToHeading(heading.id)}
                  className={cn(
                    "rounded-md px-2 py-1 text-xs font-medium transition-colors",
                    activeHeadingId === heading.id
                      ? "bg-indigo-600 text-white dark:bg-indigo-500"
                      : "bg-white text-slate-600 hover:text-slate-900 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:text-white"
                  )}
                >
                  {heading.label}
                </button>
              ))}
            </div>

            <div className="my-6 h-px bg-slate-200/80 dark:bg-zinc-800/80" />

            {/* Active Topic Content */}
            <DocTopicContent
              topicId={activeTopic.id}
              onNavigateTopic={(id) => selectTopic(id)}
            />

            {/* Previous / Next Topic Footer Pagination */}
            <div className="mt-12 grid grid-cols-1 gap-3 border-t border-slate-200/80 pt-6 sm:grid-cols-2 dark:border-zinc-800/80">
              {prevTopic ? (
                <button
                  type="button"
                  onClick={() => selectTopic(prevTopic.id)}
                  className="group flex flex-col items-start rounded-xl border border-slate-200/90 p-4 text-left transition-colors hover:border-indigo-300 hover:bg-indigo-50/30 dark:border-zinc-800 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/5"
                >
                  <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-zinc-400">
                    <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5" />
                    Previous
                  </span>
                  <span className="mt-1 text-sm font-semibold text-slate-900 group-hover:text-indigo-600 dark:text-zinc-100 dark:group-hover:text-indigo-400">
                    {prevTopic.title}
                  </span>
                </button>
              ) : (
                <div />
              )}

              {nextTopic ? (
                <button
                  type="button"
                  onClick={() => selectTopic(nextTopic.id)}
                  className="group flex flex-col items-end rounded-xl border border-slate-200/90 p-4 text-right transition-colors hover:border-indigo-300 hover:bg-indigo-50/30 dark:border-zinc-800 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/5"
                >
                  <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-zinc-400">
                    Next
                    <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                  <span className="mt-1 text-sm font-semibold text-slate-900 group-hover:text-indigo-600 dark:text-zinc-100 dark:group-hover:text-indigo-400">
                    {nextTopic.title}
                  </span>
                </button>
              ) : null}
            </div>
          </div>
        </main>

        {/* Right Sidebar ("On This Page") */}
        <aside className="hidden w-60 shrink-0 border-l border-slate-200/80 xl:block xl:w-64 dark:border-zinc-800/80">
          <div className="sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto py-8 pl-6">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                On This Page
              </span>
              <button
                type="button"
                onClick={() => selectTopic("faqs-troubleshooting")}
                title="FAQs & Troubleshooting"
                className="text-slate-400 transition-colors hover:text-slate-700 dark:text-zinc-500 dark:hover:text-zinc-300"
              >
                <HelpCircle className="size-4" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Group 1: Sections on active page */}
              <div className="border-b border-slate-200/70 pb-3 dark:border-zinc-800/70">
                <button
                  type="button"
                  onClick={() => setTocSectionsOpen((prev) => !prev)}
                  className="flex w-full items-center justify-between py-1 text-left text-xs font-semibold text-slate-800 dark:text-zinc-200"
                >
                  <span>Sections</span>
                  {tocSectionsOpen ? (
                    <ChevronDown className="size-3.5 text-slate-400" />
                  ) : (
                    <ChevronRight className="size-3.5 text-slate-400" />
                  )}
                </button>
                {tocSectionsOpen ? (
                  <ul className="mt-2 space-y-1.5">
                    {activeTopic.headings.map((heading) => {
                      const isActive = activeHeadingId === heading.id
                      return (
                        <li key={heading.id}>
                          <button
                            type="button"
                            onClick={() => scrollToHeading(heading.id)}
                            className={cn(
                              "block w-full text-left text-[13px] leading-snug transition-colors",
                              isActive
                                ? "font-medium text-indigo-600 dark:text-indigo-400"
                                : "text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                            )}
                          >
                            {heading.label}
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                ) : null}
              </div>

              {/* Group 2: Related Topics in same category */}
              {relatedTopics.length > 0 ? (
                <div className="border-b border-slate-200/70 pb-3 dark:border-zinc-800/70">
                  <button
                    type="button"
                    onClick={() => setTocRelatedOpen((prev) => !prev)}
                    className="flex w-full items-center justify-between py-1 text-left text-xs font-semibold text-slate-800 dark:text-zinc-200"
                  >
                    <span>Related Topics</span>
                    {tocRelatedOpen ? (
                      <ChevronDown className="size-3.5 text-slate-400" />
                    ) : (
                      <ChevronRight className="size-3.5 text-slate-400" />
                    )}
                  </button>
                  {tocRelatedOpen ? (
                    <ul className="mt-2 space-y-1.5">
                      {relatedTopics.map((topic) => (
                        <li key={topic.id}>
                          <button
                            type="button"
                            onClick={() => selectTopic(topic.id)}
                            className="block w-full text-left text-[13px] leading-snug text-slate-500 transition-colors hover:text-indigo-600 dark:text-zinc-400 dark:hover:text-indigo-400"
                          >
                            {topic.title}
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              ) : null}

              {/* Group 3: Quick App Links */}
              <div>
                <button
                  type="button"
                  onClick={() => setTocLinksOpen((prev) => !prev)}
                  className="flex w-full items-center justify-between py-1 text-left text-xs font-semibold text-slate-800 dark:text-zinc-200"
                >
                  <span>Workspace Links</span>
                  {tocLinksOpen ? (
                    <ChevronDown className="size-3.5 text-slate-400" />
                  ) : (
                    <ChevronRight className="size-3.5 text-slate-400" />
                  )}
                </button>
                {tocLinksOpen ? (
                  <ul className="mt-2 space-y-1.5">
                    <li>
                      <Link
                        href="/workspace"
                        className="inline-flex items-center gap-1.5 text-[13px] text-slate-500 transition-colors hover:text-indigo-600 dark:text-zinc-400 dark:hover:text-indigo-400"
                      >
                        <span>Open Workspace</span>
                        <ExternalLink className="size-3" />
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/ai-agent"
                        className="inline-flex items-center gap-1.5 text-[13px] text-slate-500 transition-colors hover:text-indigo-600 dark:text-zinc-400 dark:hover:text-indigo-400"
                      >
                        <span>Launch AI Agent</span>
                        <ExternalLink className="size-3" />
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/documents"
                        className="inline-flex items-center gap-1.5 text-[13px] text-slate-500 transition-colors hover:text-indigo-600 dark:text-zinc-400 dark:hover:text-indigo-400"
                      >
                        <span>Manage Documents</span>
                        <ExternalLink className="size-3" />
                      </Link>
                    </li>
                  </ul>
                ) : null}
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Quick Search Modal (Ctrl+K / Cmd+K) */}
      <CommandDialog
        open={searchOpen}
        onOpenChange={setSearchOpen}
        title="Search Cortex Documentation"
        description="Jump to any documentation topic or section heading."
      >
        <CommandInput placeholder="Search topics, features, or architecture..." />
        <CommandList>
          <CommandEmpty>No documentation matches found.</CommandEmpty>
          {DOC_GROUPS.map((group) => {
            const topics = DOC_TOPICS.filter((t) => t.groupId === group.id)
            return (
              <CommandGroup key={group.id} heading={group.title}>
                {topics.map((topic) => (
                  <React.Fragment key={topic.id}>
                    <CommandItem
                      value={`${topic.title} ${topic.description} ${topic.keywords.join(" ")}`}
                      onSelect={() => {
                        setSearchOpen(false)
                        selectTopic(topic.id)
                      }}
                    >
                      <BookOpen className="size-4 text-indigo-600 dark:text-indigo-400" />
                      <div className="flex min-w-0 flex-col">
                        <span className="font-medium">{topic.title}</span>
                        <span className="truncate text-xs text-muted-foreground">
                          {topic.description}
                        </span>
                      </div>
                    </CommandItem>
                    {topic.headings.map((heading) => (
                      <CommandItem
                        key={`${topic.id}-${heading.id}`}
                        value={`${topic.title} ${heading.label} ${topic.keywords.join(" ")}`}
                        onSelect={() => {
                          setSearchOpen(false)
                          selectTopic(topic.id, heading.id)
                        }}
                      >
                        <span className="ml-2 text-xs text-muted-foreground">#</span>
                        <span className="text-sm">{heading.label}</span>
                        <span className="ml-auto text-xs text-muted-foreground">
                          {topic.title}
                        </span>
                      </CommandItem>
                    ))}
                  </React.Fragment>
                ))}
              </CommandGroup>
            )
          })}
        </CommandList>
      </CommandDialog>
    </div>
  )
}

