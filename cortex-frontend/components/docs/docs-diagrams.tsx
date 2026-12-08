"use client"

import React from "react"
import {
  ArrowDown,
  ArrowRight,
  Bot,
  Cpu,
  Database,
  FileText,
  Filter,
  GitBranch,
  Globe,
  HardDrive,
  Layers,
  Lock,
  Mail,
  MessageSquareQuote,
  Search,
  Server,
  ShieldCheck,
  Sparkles,
  UploadCloud,
} from "lucide-react"
import { cn } from "@/lib/utils"

function DiagramFrame({
  title,
  caption,
  children,
}: {
  title: string
  caption?: string
  children: React.ReactNode
}) {
  return (
    <figure className="my-6 overflow-hidden rounded-xl border border-slate-200/90 bg-slate-50/70 dark:border-zinc-800 dark:bg-zinc-900/40">
      <div className="flex items-center justify-between border-b border-slate-200/80 bg-white/80 px-4 py-2.5 dark:border-zinc-800 dark:bg-zinc-900/80">
        <span className="text-xs font-semibold tracking-wide text-slate-700 dark:text-zinc-200">
          {title}
        </span>
        {caption ? (
          <span className="text-[11px] text-slate-500 dark:text-zinc-400">
            {caption}
          </span>
        ) : null}
      </div>
      <div className="p-4 sm:p-6">{children}</div>
    </figure>
  )
}

function FlowStepNode({
  icon: Icon,
  step,
  title,
  detail,
  accent = "indigo",
}: {
  icon: React.ComponentType<{ className?: string }>
  step?: string
  title: string
  detail: string
  accent?: "indigo" | "emerald" | "amber" | "slate"
}) {
  const badgeClasses = {
    indigo: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30",
    emerald: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30",
    amber: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30",
    slate: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700",
  }[accent]

  return (
    <div className="flex flex-col rounded-lg border border-slate-200/90 bg-white p-3.5 shadow-2xs dark:border-zinc-800 dark:bg-zinc-950/80">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className={cn("inline-flex size-7 items-center justify-center rounded-md border", badgeClasses)}>
          <Icon className="size-3.5" />
        </span>
        {step ? (
          <span className="font-mono text-[10px] font-medium text-slate-400 dark:text-zinc-500">
            {step}
          </span>
        ) : null}
      </div>
      <div className="text-xs font-semibold text-slate-900 dark:text-zinc-100">{title}</div>
      <div className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-zinc-400">
        {detail}
      </div>
    </div>
  )
}

export function KnowledgePipelineDiagram() {
  return (
    <DiagramFrame
      title="End-to-End Document to Cited Answer Flow"
      caption="Ingestion → Indexing → Hybrid RAG"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <FlowStepNode
          icon={UploadCloud}
          step="01"
          title="Document Upload"
          detail="Admin uploads PDF, DOCX, PPTX, TXT, or MD with team ACLs."
        />
        <FlowStepNode
          icon={Layers}
          step="02"
          title="Extract & Chunk"
          detail="Text extracted per page and split into 400-token chunks (80 overlap)."
        />
        <FlowStepNode
          icon={Database}
          step="03"
          title="Dual Indexing"
          detail="1024-d pgvector embeddings + PostgreSQL tsvector FTS."
          accent="emerald"
        />
        <FlowStepNode
          icon={Search}
          step="04"
          title="Hybrid Retrieval"
          detail="ACL-filtered semantic + keyword search fused via RRF & reranked."
          accent="amber"
        />
        <FlowStepNode
          icon={MessageSquareQuote}
          step="05"
          title="Cited Answer"
          detail="LLM synthesizes grounded reply with document & page citations."
          accent="indigo"
        />
      </div>
    </DiagramFrame>
  )
}

export function HybridRagDiagram() {
  return (
    <DiagramFrame
      title="Hybrid Retrieval, RRF Fusion & Cross-Encoder Reranking"
      caption="ACL predicates applied inside both DB queries"
    >
      <div className="flex flex-col items-center gap-3">
        <div className="w-full max-w-md rounded-lg border border-indigo-200 bg-indigo-50/70 px-4 py-2.5 text-center dark:border-indigo-500/30 dark:bg-indigo-500/10">
          <div className="text-xs font-semibold text-indigo-900 dark:text-indigo-200">
            User Query + Project &amp; Team ACL Context
          </div>
        </div>

        <ArrowDown className="size-4 text-slate-400 dark:text-zinc-500" />

        <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-950/80">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-zinc-100">
              <Database className="size-3.5 text-indigo-600 dark:text-indigo-400" />
              Semantic Search (pgvector)
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-zinc-400">
              Embeds query with <code className="font-mono text-indigo-600 dark:text-indigo-400">qwen3-embedding-8b</code> (1024 dims) and ranks chunks by cosine distance.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-950/80">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-zinc-100">
              <Search className="size-3.5 text-emerald-600 dark:text-emerald-400" />
              Lexical Search (PostgreSQL FTS)
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-zinc-400">
              Matches exact terms, IDs, and acronyms via <code className="font-mono text-indigo-600 dark:text-indigo-400">ts_rank</code> + trigram similarity (top 10).
            </p>
          </div>
        </div>

        <ArrowDown className="size-4 text-slate-400 dark:text-zinc-500" />

        <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-3">
          <FlowStepNode
            icon={Filter}
            title="Reciprocal Rank Fusion"
            detail="Combines semantic & keyword rankings (k = 60) into top 20 candidates."
            accent="slate"
          />
          <FlowStepNode
            icon={Sparkles}
            title="Neural Reranker"
            detail="Fireworks qwen3-reranker-8b scores query-chunk pairs and selects top 7."
            accent="amber"
          />
          <FlowStepNode
            icon={MessageSquareQuote}
            title="Grounded Synthesis"
            detail="Streams final response with clickable [cite] badges & page links."
            accent="emerald"
          />
        </div>
      </div>
    </DiagramFrame>
  )
}

export function AgentOrchestrationDiagram() {
  return (
    <DiagramFrame
      title="LangGraph Multi-Agent Orchestration"
      caption="Up to 6 reasoning iterations with rolling STM"
    >
      <div className="flex flex-col items-center gap-3">
        <div className="flex w-full flex-col items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3.5 sm:flex-row dark:border-zinc-800 dark:bg-zinc-950/80">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex size-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
              <Bot className="size-4" />
            </span>
            <div>
              <div className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
                Main Planner Agent (StateGraph)
              </div>
              <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                Resolves history via rolling Short-Term Memory &amp; plans tool calls
              </div>
            </div>
          </div>
          <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 font-mono text-[10px] font-medium text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
            SSE Live Stream
          </span>
        </div>

        <ArrowDown className="size-4 text-slate-400 dark:text-zinc-500" />

        <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <FlowStepNode
            icon={FileText}
            title="retrieval_agent"
            detail="Searches ACL-filtered project documents via Hybrid RAG."
            accent="indigo"
          />
          <FlowStepNode
            icon={Globe}
            title="web_agent"
            detail="Fetches real-time public web info when external context is needed."
            accent="emerald"
          />
          <FlowStepNode
            icon={GitBranch}
            title="github_agent"
            detail="Read-only inspection of connected repositories, PRs, and files."
            accent="slate"
          />
          <FlowStepNode
            icon={Mail}
            title="gmail_agent"
            detail="Read-only search of connected Gmail threads (writes disabled)."
            accent="amber"
          />
        </div>
      </div>
    </DiagramFrame>
  )
}

export function SystemArchitectureDiagram() {
  return (
    <DiagramFrame
      title="High-Level Cortex Architecture"
      caption="Frontend, API, Workers, Data & AI Services"
    >
      <div className="space-y-4">
        {/* Layer 1: Client */}
        <div className="rounded-lg border border-slate-200 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-950/80">
          <div className="mb-1 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
              Frontend Client (Next.js App Router on Vercel)
            </span>
            <span className="font-mono text-[10px] text-indigo-600 dark:text-indigo-400">
              HTTPS · SSE · WebSockets
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-zinc-400">
            Workspace Dashboard, Document Library, AI Agent Chat with live SSE activity &amp; reconnect, Team Discussions, Kanban Tasks, Timelines, Analytics &amp; Audit Logs.
          </p>
        </div>

        <div className="flex justify-center">
          <ArrowDown className="size-4 text-slate-400 dark:text-zinc-500" />
        </div>

        {/* Layer 2: Backend & Async Worker */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="rounded-lg border border-indigo-200/80 bg-white p-3.5 dark:border-indigo-500/30 dark:bg-zinc-950/80">
            <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-zinc-100">
              <Server className="size-3.5 text-indigo-600 dark:text-indigo-400" />
              FastAPI Backend (Nginx + Uvicorn / Systemd)
            </div>
            <ul className="space-y-1 text-[11px] text-slate-500 dark:text-zinc-400">
              <li>• Auth verification, RBAC &amp; audit logging</li>
              <li>• Normal RAG orchestrator &amp; LangGraph multi-agent engine</li>
              <li>• Background chat execution with in-memory SSE ring buffer</li>
              <li>• Real-time WebSocket server for team discussions &amp; decisions</li>
            </ul>
          </div>

          <div className="rounded-lg border border-amber-200/80 bg-white p-3.5 dark:border-amber-500/30 dark:bg-zinc-950/80">
            <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-zinc-100">
              <Cpu className="size-3.5 text-amber-600 dark:text-amber-400" />
              Background Ingestion Worker (Redis + BullMQ)
            </div>
            <ul className="space-y-1 text-[11px] text-slate-500 dark:text-zinc-400">
              <li>• Consumes <code className="font-mono text-indigo-600 dark:text-indigo-400">document-ingestion</code> queue jobs</li>
              <li>• Extracts text (PyMuPDF, pypdfium2, python-docx, python-pptx)</li>
              <li>• Splits into 400-token chunks (80 overlap) &amp; batches embeddings</li>
              <li>• Updates PostgreSQL vector &amp; <code className="font-mono text-indigo-600 dark:text-indigo-400">tsvector</code> indexes</li>
            </ul>
          </div>
        </div>

        <div className="flex justify-center">
          <ArrowDown className="size-4 text-slate-400 dark:text-zinc-500" />
        </div>

        {/* Layer 3: Data & AI Services */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <FlowStepNode
            icon={Database}
            title="PostgreSQL + pgvector"
            detail="Projects, ACLs, versions, 1024-d embeddings, FTS, tasks & audit logs."
            accent="emerald"
          />
          <FlowStepNode
            icon={HardDrive}
            title="Supabase Auth & Storage"
            detail="JWT authentication, Google OAuth, and encrypted raw document files."
            accent="slate"
          />
          <FlowStepNode
            icon={Sparkles}
            title="AI & Connector APIs"
            detail="Fireworks LLMs, Embeddings & Reranker, Web Search, GitHub App & Gmail."
            accent="indigo"
          />
        </div>
      </div>
    </DiagramFrame>
  )
}

export function AclEnforcementDiagram() {
  return (
    <DiagramFrame
      title="Dual-Layer Document ACL Enforcement"
      caption="Zero unauthorized chunks ever reach the LLM"
    >
      <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
        <div className="flex-1 rounded-lg border border-slate-200 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-950/80">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-zinc-100">
            <Lock className="size-3.5 text-indigo-600 dark:text-indigo-400" />
            1. API Gateway Check
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-zinc-400">
            Verifies Supabase JWT, resolves <code className="font-mono text-indigo-600 dark:text-indigo-400">user_id</code>, project membership, role (<code className="font-mono">admin</code>/<code className="font-mono">member</code>), and team IDs.
          </p>
        </div>

        <ArrowRight className="mx-auto hidden size-4 shrink-0 text-slate-400 sm:block dark:text-zinc-500" />
        <ArrowDown className="mx-auto block size-4 shrink-0 text-slate-400 sm:hidden dark:text-zinc-500" />

        <div className="flex-1 rounded-lg border border-emerald-200 bg-white p-3.5 dark:border-emerald-500/30 dark:bg-zinc-950/80">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-zinc-100">
            <ShieldCheck className="size-3.5 text-emerald-600 dark:text-emerald-400" />
            2. SQL Search Predicates
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-zinc-400">
            Filters <code className="font-mono">document_chunks</code> directly in PostgreSQL by owner override, <code className="font-mono">search_access_level</code>, and <code className="font-mono">allowed_team_ids</code>.
          </p>
        </div>

        <ArrowRight className="mx-auto hidden size-4 shrink-0 text-slate-400 sm:block dark:text-zinc-500" />
        <ArrowDown className="mx-auto block size-4 shrink-0 text-slate-400 sm:hidden dark:text-zinc-500" />

        <div className="flex-1 rounded-lg border border-slate-200 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-950/80">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-zinc-100">
            <MessageSquareQuote className="size-3.5 text-indigo-600 dark:text-indigo-400" />
            3. Safe Grounded Output
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-zinc-400">
            LLM only sees authorized chunks; downloads further require <code className="font-mono">download_access_level</code> permission.
          </p>
        </div>
      </div>
    </DiagramFrame>
  )
}

