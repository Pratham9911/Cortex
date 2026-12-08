import { Suspense } from "react"
import type { Metadata } from "next"
import { DocsShell } from "@/components/docs/docs-shell"

export const metadata: Metadata = {
  title: "Documentation | Cortex",
  description:
    "Explore Cortex documentation: getting started, teams, document ACLs, hybrid RAG retrieval, LangGraph AI agents, decisions, tasks, and architecture.",
}

function DocsFallback() {
  return (
    <div className="min-h-screen bg-white p-8 dark:bg-[#0B0B0E]">
      <div className="mx-auto max-w-[1440px] animate-pulse space-y-6">
        <div className="h-12 w-full rounded-lg bg-slate-100 dark:bg-zinc-900" />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[260px_1fr_240px]">
          <div className="hidden h-96 rounded-xl bg-slate-100 lg:block dark:bg-zinc-900" />
          <div className="h-96 rounded-xl bg-slate-100 dark:bg-zinc-900" />
          <div className="hidden h-72 rounded-xl bg-slate-100 xl:block dark:bg-zinc-900" />
        </div>
      </div>
    </div>
  )
}

export default function DocsPage() {
  return (
    <Suspense fallback={<DocsFallback />}>
      <DocsShell />
    </Suspense>
  )
}

