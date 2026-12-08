"use client"

import React from "react"
import Link from "next/link"
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ClipboardList,
  FileText,
  FolderKanban,
  GitBranch,
  Info,
  KeyRound,
  Layers,
  Lock,
  Mail,
  MessageSquare,
  Search,
  Shield,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import {
  AclEnforcementDiagram,
  AgentOrchestrationDiagram,
  HybridRagDiagram,
  KnowledgePipelineDiagram,
  SystemArchitectureDiagram,
} from "./docs-diagrams"

function SectionHeading({
  id,
  children,
  eyebrow,
}: {
  id: string
  children: React.ReactNode
  eyebrow?: string
}) {
  return (
    <div id={id} className="scroll-mt-24 pt-8 first:pt-2">
      {eyebrow ? (
        <div className="mb-1 text-xs font-semibold tracking-wide text-indigo-600 dark:text-indigo-400">
          {eyebrow}
        </div>
      ) : null}
      <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
        {children}
      </h2>
    </div>
  )
}

function Callout({
  variant = "info",
  title,
  children,
}: {
  variant?: "info" | "tip" | "warning"
  title: string
  children: React.ReactNode
}) {
  const styles = {
    info: {
      wrap: "border-indigo-200/80 bg-indigo-50/50 dark:border-indigo-500/30 dark:bg-indigo-500/10",
      icon: "text-indigo-600 dark:text-indigo-400",
      Icon: Info,
    },
    tip: {
      wrap: "border-emerald-200/80 bg-emerald-50/50 dark:border-emerald-500/30 dark:bg-emerald-500/10",
      icon: "text-emerald-600 dark:text-emerald-400",
      Icon: CheckCircle2,
    },
    warning: {
      wrap: "border-amber-200/80 bg-amber-50/50 dark:border-amber-500/30 dark:bg-amber-500/10",
      icon: "text-amber-600 dark:text-amber-400",
      Icon: AlertTriangle,
    },
  }[variant]

  const Icon = styles.Icon

  return (
    <div className={`my-5 flex gap-3 rounded-xl border p-4 ${styles.wrap}`}>
      <Icon className={`mt-0.5 size-4 shrink-0 ${styles.icon}`} />
      <div className="min-w-0 text-sm leading-relaxed text-slate-700 dark:text-zinc-300">
        <div className="font-semibold text-slate-900 dark:text-zinc-100">{title}</div>
        <div className="mt-0.5">{children}</div>
      </div>
    </div>
  )
}

function DocsTable({
  headers,
  rows,
}: {
  headers: string[]
  rows: Array<Array<React.ReactNode>>
}) {
  return (
    <div className="my-5 overflow-x-auto rounded-xl border border-slate-200/90 dark:border-zinc-800">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200/90 bg-slate-50/70 dark:border-zinc-800 dark:bg-zinc-900/50">
            {headers.map((header) => (
              <th
                key={header}
                className="px-4 py-3 text-xs font-semibold text-slate-600 dark:text-zinc-300"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200/80 dark:divide-zinc-800/80">
          {rows.map((row, rowIndex) => (
            <tr
              key={rowIndex}
              className="transition-colors hover:bg-indigo-50/40 dark:hover:bg-indigo-500/5"
            >
              {row.map((cell, cellIndex) => (
                <td
                  key={cellIndex}
                  className={
                    cellIndex === 0
                      ? "px-4 py-3 font-mono text-xs font-medium text-indigo-600 dark:text-indigo-400"
                      : "px-4 py-3 text-slate-600 dark:text-zinc-300"
                  }
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function InlineCode({ children }: { children: React.ReactNode }) {
  return (
    <code className="rounded-md border border-slate-200/80 bg-slate-100/80 px-1.5 py-0.5 font-mono text-[12px] font-medium text-indigo-600 dark:border-zinc-700/80 dark:bg-zinc-800/80 dark:text-indigo-300">
      {children}
    </code>
  )
}

function FeatureGrid({
  items,
}: {
  items: Array<{
    icon: React.ComponentType<{ className?: string }>
    title: string
    description: string
  }>
}) {
  return (
    <div className="my-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
      {items.map((item) => {
        const Icon = item.icon
        return (
          <div
            key={item.title}
            className="rounded-xl border border-slate-200/90 bg-white p-4 transition-colors hover:border-indigo-200 dark:border-zinc-800 dark:bg-zinc-900/40 dark:hover:border-indigo-500/40"
          >
            <div className="mb-2 inline-flex size-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
              <Icon className="size-4" />
            </div>
            <div className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
              {item.title}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-zinc-400">
              {item.description}
            </p>
          </div>
        )
      })}
    </div>
  )
}

function StepList({
  steps,
}: {
  steps: Array<{ title: string; detail: string }>
}) {
  return (
    <ol className="my-5 space-y-3">
      {steps.map((step, index) => (
        <li
          key={step.title}
          className="flex gap-3.5 rounded-xl border border-slate-200/80 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900/40"
        >
          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 font-mono text-[11px] font-semibold text-white dark:bg-indigo-500">
            {index + 1}
          </span>
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
              {step.title}
            </div>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-zinc-400">
              {step.detail}
            </p>
          </div>
        </li>
      ))}
    </ol>
  )
}

export function DocTopicContent({
  topicId,
  onNavigateTopic,
}: {
  topicId: string
  onNavigateTopic: (topicId: string) => void
}) {
  switch (topicId) {
    case "introduction":
      return (
        <div>
          <SectionHeading id="what-is-cortex" eyebrow="Philosophy">
            What is Cortex?
          </SectionHeading>
          <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-zinc-300">
            Cortex is an internal AI knowledge management and decision-support platform built around one goal:{" "}
            <strong className="font-semibold text-slate-900 dark:text-zinc-100">
              your team&apos;s knowledge should never be lost.
            </strong>{" "}
            Instead of letting specs, decisions, and discussions scatter across private folders and chat threads, Cortex unifies project documents, team collaboration, and grounded AI reasoning inside one permission-aware workspace.
          </p>

          <SectionHeading id="core-capabilities" eyebrow="Platform">
            Core Capabilities
          </SectionHeading>
          <FeatureGrid
            items={[
              {
                icon: Layers,
                title: "Knowledge & Versioning",
                description:
                  "Upload PDF, DOCX, PPTX, TXT, and Markdown files into folders with full version history and Trash recovery.",
              },
              {
                icon: Search,
                title: "Hybrid RAG & Citations",
                description:
                  "Combines pgvector semantic search, PostgreSQL full-text search, RRF fusion, and neural reranking with page citations.",
              },
              {
                icon: Bot,
                title: "Multi-Agent Workflows",
                description:
                  "LangGraph orchestrator delegates across internal documents, web search, and read-only GitHub & Gmail connectors.",
              },
              {
                icon: MessageSquare,
                title: "Discussions & Decisions",
                description:
                  "Real-time WebSocket team chat with @Cortex mentions to propose, edit, and approve structured team decisions.",
              },
              {
                icon: FolderKanban,
                title: "Tasks & Timelines",
                description:
                  "Kanban boards, subtasks, assignees, priority tags, and calendar timeline views scoped to each team.",
              },
              {
                icon: Shield,
                title: "DB-Enforced Security",
                description:
                  "Project roles and document-level search/download ACLs are enforced directly inside SQL retrieval queries.",
              },
            ]}
          />

          <SectionHeading id="how-cortex-differs" eyebrow="Why Cortex">
            Beyond Basic RAG Chatbots
          </SectionHeading>
          <DocsTable
            headers={["Area", "Basic PDF Chatbot", "Cortex Platform"]}
            rows={[
              ["Access Control", "All uploaded files shared openly", "Team-scoped ACLs filtered inside PostgreSQL queries"],
              ["Retrieval", "Single vector similarity lookup", "Hybrid vector + FTS + RRF fusion + cross-encoder reranking"],
              ["Team Context", "Isolated prompt history only", "Linked team discussions, formal decisions, tasks & audit logs"],
              ["Reliability", "Lost response if tab closes", "Background execution continues and streams reconnect via SSE"],
            ]}
          />
        </div>
      )

    case "getting-started":
      return (
        <div>
          <SectionHeading id="sign-in-and-account" eyebrow="Authentication">
            Sign In &amp; Authentication
          </SectionHeading>
          <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-zinc-300">
            Cortex uses Supabase Auth for session management. You can register or sign in from{" "}
            <Link href="/login" className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
              /login
            </Link>{" "}
            using either:
          </p>
          <DocsTable
            headers={["Method", "How it Works", "Session Sync"]}
            rows={[
              ["Email & Password", "Standard sign-up / sign-in with email verification support", "JWT verified on every FastAPI call"],
              ["Google OAuth", "One-click sign-in via your Google account", "Auto-provisions Cortex profile & Free plan"],
            ]}
          />

          <SectionHeading id="workspace-switcher" eyebrow="Projects">
            Selecting a Project Workspace
          </SectionHeading>
          <StepList
            steps={[
              {
                title: "Open Workspace (/workspace)",
                detail:
                  "After signing in, you land on the workspace switcher showing all projects you created or joined.",
              },
              {
                title: "Create or Select a Project",
                detail:
                  "Create a new project (which automatically creates a default general team and assigns you as admin) or click an existing project card.",
              },
              {
                title: "Check Your Inbox for Invites",
                detail:
                  "Click the Inbox icon in the workspace header to accept or decline pending project invitations.",
              },
            ]}
          />

          <SectionHeading id="dashboard-and-navigation" eyebrow="Interface">
            Dashboard &amp; Sidebar Navigation
          </SectionHeading>
          <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-zinc-300">
            Once inside a project, the collapsible left sidebar organizes every module:
          </p>
          <DocsTable
            headers={["Section", "Route", "Purpose"]}
            rows={[
              ["Dashboard", "/dashboard", "Project counts, storage usage, admin roster, and task activity trend chart"],
              ["AI Agent", "/ai-agent", "Normal RAG chat and multi-agent chat with live thinking & citations"],
              ["Documents", "/documents", "Folders, document uploads, version history, and access controls"],
              ["Teams", "/teams", "Team discussions, decisions, Kanban tasks, timelines, and files"],
              ["Analytics & Reporting", "/analytics, /reports", "AI token/cost metrics and daily project storage trends"],
              ["Audit Logs & Trash", "/audit-logs, /trash", "Full activity trail and deleted document version recovery"],
              ["Settings", "/settings", "Profile, capabilities, and GitHub / Gmail OAuth connectors"],
            ]}
          />

          <SectionHeading id="quick-command-search" eyebrow="Productivity">
            Global Search (Ctrl+K)
          </SectionHeading>
          <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-zinc-300">
            Press <InlineCode>Ctrl+K</InlineCode> (or <InlineCode>⌘K</InlineCode> on macOS) anywhere in the workspace to open the Command Search dialog. Quickly jump between pages, switch active projects, toggle light/dark mode, or check recent notifications.
          </p>
        </div>
      )

    case "workspace-teams":
      return (
        <div>
          <SectionHeading id="projects-and-teams" eyebrow="Structure">
            Projects &amp; Teams
          </SectionHeading>
          <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-zinc-300">
            A <strong>Project</strong> is an isolated organizational workspace with its own members, documents, teams, chats, and storage quota. Inside a project, admins organize collaborators into <strong>Teams</strong> (each with a name, description, and up to 3 tags). Every new project automatically includes a <InlineCode>general</InlineCode> team.
          </p>

          <SectionHeading id="inviting-members" eyebrow="Onboarding">
            Inviting &amp; Accepting Members
          </SectionHeading>
          <StepList
            steps={[
              {
                title: "Search & Invite User",
                detail:
                  "Project admins search registered Cortex users by name or email and send a project invitation.",
              },
              {
                title: "Deliver to Recipient Inbox",
                detail:
                  "The invite appears in the recipient's Inbox (/inbox) with project details and unread badge indicator.",
              },
              {
                title: "Accept & Assign to Teams",
                detail:
                  "Once accepted, the user joins as a project member and can be added to specific teams to unlock team files and discussions.",
              },
            ]}
          />

          <SectionHeading id="roles-and-capabilities" eyebrow="Permissions">
            Project Roles
          </SectionHeading>
          <DocsTable
            headers={["Role", "Scope", "Capabilities"]}
            rows={[
              [
                "Project Owner",
                "Project creator",
                "Full admin rights; cannot be removed or downgraded by other admins; always bypasses document ACL blocks",
              ],
              [
                "admin",
                "Project-wide",
                "Invite/remove members, change roles, create teams & discussions, upload/edit documents, approve/reject decisions, manage tasks",
              ],
              [
                "member",
                "Assigned teams",
                "Access assigned teams, chat with AI over permitted docs, participate in discussions, update assigned task status & subtasks",
              ],
            ]}
          />

          <SectionHeading id="team-workspace-tabs" eyebrow="Team View">
            Inside a Team Workspace
          </SectionHeading>
          <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-zinc-300">
            Opening any team (<InlineCode>/teams/[teamId]</InlineCode>) provides five focused tabs:
          </p>
          <DocsTable
            headers={["Tab", "What You Can Do"]}
            rows={[
              ["Discussions", "Real-time team chat channels, file attachments, emoji reactions, and @Cortex decision proposals"],
              ["Tasks", "Drag-and-drop Kanban board & list view with priorities, due dates, assignees, and subtasks"],
              ["Timelines", "Zoomable calendar timeline (1d / 30d / 12m / max) showing task start-to-due duration bars"],
              ["Files", "Browse and filter documents accessible to the team across PDFs, Docs, and Others"],
              ["Overview", "View team metadata, tags, member roster, and team settings (admin)"],
            ]}
          />
        </div>
      )

    case "knowledge-documents":
      return (
        <div>
          <SectionHeading id="supported-formats" eyebrow="Ingestion">
            Supported File Formats
          </SectionHeading>
          <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-zinc-300">
            Cortex validates uploaded files on both the UI and API and extracts text for hybrid search indexing.
          </p>
          <DocsTable
            headers={["Extension", "Format", "Extraction & Page Metadata"]}
            rows={[
              [".pdf", "PDF Document", "Extracted page-by-page (PyMuPDF / pypdfium2); preserves exact page numbers for citations"],
              [".docx", "Microsoft Word", "Extracts paragraphs and tables using python-docx (mapped to page 1)"],
              [".pptx", "PowerPoint", "Extracts slide shapes and tables via python-pptx; each slide maps to its slide/page number"],
              [".md", "Markdown", "Decoded as UTF-8 text and chunked cleanly with structure preserved"],
              [".txt", "Plain Text", "Decoded as UTF-8 text and chunked directly"],
            ]}
          />
          <Callout variant="warning" title="Scanned or Image-Only PDFs">
            The lightweight ingestion worker requires an embedded text layer. Password-protected, corrupted, or image-only scanned PDFs without selectable text will fail extraction.
          </Callout>

          <SectionHeading id="uploading-and-folders" eyebrow="Organization">
            Uploading &amp; Organizing Files
          </SectionHeading>
          <StepList
            steps={[
              {
                title: "Upload Document (Admin Only)",
                detail:
                  "From /documents, provide a unique title, optional description/tags, optional folder, allowed teams, and search/download access levels.",
              },
              {
                title: "Folder Grouping",
                detail:
                  "Create folders to structure project knowledge. Folders can also be restricted to specific teams so unauthorized members see them as locked.",
              },
              {
                title: "Background Processing",
                detail:
                  "Files are stored in Supabase Storage and queued for chunking (400 tokens, 80 overlap) and embedding. Failed jobs can be retried from the document actions menu.",
              },
            ]}
          />

          <SectionHeading id="version-control" eyebrow="History">
            Document Versioning
          </SectionHeading>
          <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-zinc-300">
            Instead of creating duplicate entries when a policy or spec changes, upload a new version directly onto the existing document. Cortex records <InlineCode>v1</InlineCode>, <InlineCode>v2</InlineCode>, etc., keeps only the <strong>active version</strong> indexed for AI search, and lets admins roll back by activating any earlier version.
          </p>

          <SectionHeading id="trash-and-recovery" eyebrow="Lifecycle">
            Soft Delete &amp; Trash Recovery
          </SectionHeading>
          <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-zinc-300">
            Deleting a document version moves it to <strong>Trash</strong> (<InlineCode>/trash</InlineCode>) rather than erasing it immediately. From Trash, admins can filter deleted items, <strong>Restore</strong> single or multiple versions, or <strong>Permanently Delete</strong> them to reclaim project storage quota.
          </p>
        </div>
      )

    case "ai-chat-search":
      return (
        <div>
          <SectionHeading id="chat-modes" eyebrow="Assistant">
            Normal Mode vs AI Agent Mode
          </SectionHeading>
          <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-zinc-300">
            In <InlineCode>/ai-agent</InlineCode>, the composer provides a mode switch between fast single-pass retrieval and multi-step agent reasoning:
          </p>
          <DocsTable
            headers={["Mode", "Best For", "How It Responds"]}
            rows={[
              [
                "Normal Mode",
                "Direct Q&A over project docs, quick lookups, general chat",
                "Runs intent classification (project_knowledge, web_search, multi_hop, general_chat) and streams a fast cited response",
              ],
              [
                "AI Agent Mode",
                "Multi-step synthesis across docs, live web, GitHub & Gmail",
                "Invokes the LangGraph Planner Agent, streams live tool/thought cards, and merges sub-agent findings",
              ],
            ]}
          />

          <SectionHeading id="scoping-documents" eyebrow="Precision">
            Scoping Questions to Documents
          </SectionHeading>
          <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-zinc-300">
            Click the document attachment picker in the chat composer to select one or more specific project documents (<InlineCode>document_ids</InlineCode>). Both semantic and keyword search will restrict retrieval strictly to those selected documents.
          </p>

          <SectionHeading id="streaming-and-reconnect" eyebrow="Resilience">
            Live Streaming &amp; Background Runs
          </SectionHeading>
          <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-zinc-300">
            Cortex decouples AI execution from your browser tab connection:
          </p>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-600 dark:text-zinc-300">
            <li>Tokens, thinking steps, and tool activities stream live over Server-Sent Events (SSE).</li>
            <li>You can stop an active run anytime using the <strong>Stop</strong> button.</li>
            <li>If you refresh, switch chats, or close the browser mid-generation, the backend finishes the task and saves the answer to the database. Returning while it is still running automatically reconnects via <InlineCode>/chats/&#123;id&#125;/stream</InlineCode> and replays recent activity.</li>
          </ul>

          <SectionHeading id="understanding-citations" eyebrow="Trust & Grounding">
            Citations &amp; Source Attribution
          </SectionHeading>
          <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-zinc-300">
            Grounded answers include inline citation markers and an expandable Sources drawer showing:
          </p>
          <DocsTable
            headers={["Field", "Description"]}
            rows={[
              ["Document & Version", "Exact document title, filename, and active version number"],
              ["Page / Slide Number", "Exact page (for PDF) or slide (for PPTX) where the chunk originated"],
              ["Web URLs", "External links used when web search was invoked"],
              ["Metrics & Download", "Total latency, input/output token counts, and direct file download (when permitted by ACL)"],
            ]}
          />
        </div>
      )

    case "ai-agents-workflows":
      return (
        <div>
          <SectionHeading id="langgraph-orchestrator" eyebrow="Workflow">
            Multi-Agent Orchestration
          </SectionHeading>
          <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-zinc-300">
            Cortex&apos;s agentic workflow runs on an in-memory compiled <strong>LangGraph StateGraph</strong>. The Main Planner Agent evaluates your prompt, decides whether tools are needed, invokes specialized sub-agents, collects results, and iterates up to 6 steps before synthesizing a structured response.
          </p>
          <AgentOrchestrationDiagram />

          <SectionHeading id="specialized-sub-agents" eyebrow="Capabilities">
            Specialized Sub-Agents
          </SectionHeading>
          <DocsTable
            headers={["Sub-Agent", "Access Level", "What It Does"]}
            rows={[
              ["retrieval_agent", "Project ACL-enforced", "Runs hybrid vector + FTS search + reranking over internal project documents"],
              ["web_agent", "Public Web", "Performs live web research when external up-to-date information is requested"],
              ["github_agent", "Read-Only", "Inspects repositories, code/files, issues, and PRs via your connected GitHub App"],
              ["gmail_agent", "Read-Only", "Searches and summarizes email threads from your connected Gmail account (send/write actions disabled)"],
            ]}
          />
          <Callout variant="tip" title="Read-Only Safety for External Connectors">
            All write operations for Gmail and GitHub (such as sending emails or modifying repositories) are disabled in the agent layer, removing the risk of unintended side effects.
          </Callout>

          <SectionHeading id="short-term-memory" eyebrow="Context">
            Rolling Short-Term Memory
          </SectionHeading>
          <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-zinc-300">
            To handle multi-turn conversations without overflowing model token limits, Cortex uses a rolling Short-Term Memory (STM) strategy: older conversation history is condensed into a summary while recent turns remain intact so follow-up references like <em>&ldquo;expand on the second point&rdquo;</em> work reliably.
          </p>

          <SectionHeading id="connectors-setup" eyebrow="Integrations">
            Connecting GitHub &amp; Gmail
          </SectionHeading>
          <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-zinc-300">
            Navigate to <InlineCode>/settings/connectors</InlineCode> to connect your personal <strong>Google Gmail</strong> (OAuth 2.0 with PKCE) or <strong>GitHub App</strong> installation. OAuth access and refresh tokens are encrypted at rest before being saved to the database.
          </p>
        </div>
      )

    case "decisions-collaboration":
      return (
        <div>
          <SectionHeading id="team-discussions" eyebrow="Messaging">
            Real-Time Team Discussions
          </SectionHeading>
          <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-zinc-300">
            Inside each team&apos;s <strong>Discussions</strong> tab, members collaborate in named discussion channels backed by WebSockets. Supported features include:
          </p>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-600 dark:text-zinc-300">
            <li>Instant WebSocket message delivery, replies, message editing, and emoji reaction counts.</li>
            <li>Attaching team-accessible project documents directly to a discussion prompt.</li>
            <li>Pinning important discussions and managing discussion metadata (admins).</li>
          </ul>

          <SectionHeading id="cortex-in-chat" eyebrow="AI Teammate">
            Invoking @Cortex in Discussions
          </SectionHeading>
          <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-zinc-300">
            Type <InlineCode>@Cortex</InlineCode> anywhere in a discussion message to summon the AI assistant into the team thread. You can ask questions against attached team documents or ask Cortex to formalize a team decision based on the conversation.
          </p>

          <SectionHeading id="decision-lifecycle" eyebrow="Governance">
            Decision Proposals &amp; Approvals
          </SectionHeading>
          <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-zinc-300">
            When the Decision Agent detects or is asked to create a decision, it posts an interactive <strong>Decision Proposal Card</strong> directly inside the chat stream with real-time WebSocket state synchronization:
          </p>
          <DocsTable
            headers={["Status", "Who Can Act", "Result"]}
            rows={[
              ["pending_approval", "Project Admin", "Admin can Edit title/description/participants, Approve, or Reject the proposal"],
              ["approved", "Recorded", "Decision is finalized, attributed to the approving admin, and preserved in project history"],
              ["rejected", "Recorded", "Proposal is marked rejected with attribution so context on declined paths isn't lost"],
            ]}
          />
        </div>
      )

    case "tasks-analytics":
      return (
        <div>
          <SectionHeading id="kanban-and-subtasks" eyebrow="Execution">
            Tasks &amp; Subtasks
          </SectionHeading>
          <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-zinc-300">
            Each team includes a dedicated <strong>Tasks</strong> tab with both a drag-and-drop Kanban board and a List view.
          </p>
          <DocsTable
            headers={["Field", "Supported Values / Behavior"]}
            rows={[
              ["Statuses", "TODO (New request), IN_PROGRESS (In progress), DONE (Completed)"],
              ["Priorities", "LOW, MEDIUM, HIGH (color-coded badges & timeline bars)"],
              ["Subtasks", "Required checklist items inside every task; completion percentage updates live"],
              ["Metadata", "Due date, up to 3 tags per task, and multiple team member assignees"],
            ]}
          />

          <SectionHeading id="timeline-view" eyebrow="Scheduling">
            Project Timelines
          </SectionHeading>
          <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-zinc-300">
            The <strong>Timelines</strong> tab renders tasks horizontally from creation date to due date across zoom presets (<InlineCode>1d</InlineCode>, <InlineCode>30d</InlineCode>, <InlineCode>12m</InlineCode>, <InlineCode>max</InlineCode>), complete with weekend shading, assignee avatars, and inline subtask progress.
          </p>

          <SectionHeading id="analytics-and-reports" eyebrow="Visibility">
            Analytics &amp; Storage Reporting
          </SectionHeading>
          <FeatureGrid
            items={[
              {
                icon: Sparkles,
                title: "AI Analytics (/analytics)",
                description:
                  "Tracks requests, success/failure counts, input/output/total tokens, and estimated USD model cost across 7d, 14d, 30d, 90d, or custom ranges.",
              },
              {
                icon: ClipboardList,
                title: "Project Reports (/reports)",
                description:
                  "Combines daily storage consumption trends (MB) with project-specific AI token and request area charts.",
              },
            ]}
          />

          <SectionHeading id="audit-logs" eyebrow="Accountability">
            Audit Logs
          </SectionHeading>
          <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-zinc-300">
            The <strong>Audit logs</strong> page (<InlineCode>/audit-logs</InlineCode>) records key project events—uploads, version updates, folder moves, deletions, team changes, and member actions—with filters for event type, action (<InlineCode>create</InlineCode>, <InlineCode>update</InlineCode>, <InlineCode>delete</InlineCode>, <InlineCode>system</InlineCode>), status, actor, and date range.
          </p>
        </div>
      )

    case "how-cortex-works":
      return (
        <div>
          <SectionHeading id="end-to-end-flow" eyebrow="Overview">
            End-to-End Knowledge Pipeline
          </SectionHeading>
          <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-zinc-300">
            Every document uploaded to Cortex passes through an automated pipeline that prepares it for both conceptual similarity search and exact keyword matching before an AI agent ever queries it.
          </p>
          <KnowledgePipelineDiagram />

          <SectionHeading id="ingestion-and-chunking" eyebrow="Step 1 — Ingestion">
            Ingestion &amp; Chunking
          </SectionHeading>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-600 dark:text-zinc-300">
            <li>
              <strong>Page-Aware Extraction:</strong> PDFs are parsed with PyMuPDF (with pypdfium2 fallback) and PPTX files per slide so every chunk retains its exact page or slide number.
            </li>
            <li>
              <strong>400-Token Chunking:</strong> Extracted text is split using <InlineCode>RecursiveCharacterTextSplitter</InlineCode> (tiktoken encoder) at <strong>400 tokens per chunk with 80 tokens of overlap</strong> to preserve context across boundaries.
            </li>
            <li>
              <strong>Dual Indexing:</strong> Each chunk is embedded into a <strong>1024-dimensional vector</strong> (<InlineCode>fireworks/qwen3-embedding-8b</InlineCode>) and indexed with PostgreSQL <InlineCode>to_tsvector(&apos;english&apos;, content)</InlineCode>.
            </li>
          </ul>

          <SectionHeading id="hybrid-retrieval-rrf" eyebrow="Step 2 — Retrieval">
            Hybrid Search &amp; RRF Fusion
          </SectionHeading>
          <HybridRagDiagram />
          <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-zinc-300">
            Semantic vector search captures paraphrased meaning, while PostgreSQL full-text search (<InlineCode>ts_rank</InlineCode> + <InlineCode>word_similarity</InlineCode>) catches exact codes, acronyms, and identifiers. <strong>Reciprocal Rank Fusion (RRF)</strong> merges both ranked lists using <InlineCode>1 / (60 + rank)</InlineCode> and keeps the top 20 candidates.
          </p>

          <SectionHeading id="reranking-and-synthesis" eyebrow="Step 3 — Rerank & Generate">
            Reranking &amp; Grounded Answers
          </SectionHeading>
          <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-zinc-300">
            The top 20 RRF candidates are scored by <InlineCode>fireworks/qwen3-reranker-8b</InlineCode>, which evaluates query-and-chunk pairs jointly and promotes the <strong>top 7 most relevant chunks</strong> (with graceful fallback to hybrid results if reranking fails). The LLM then generates an answer strictly grounded in those chunks and attaches verifiable citations.
          </p>
        </div>
      )

    case "system-architecture":
      return (
        <div>
          <SectionHeading id="architecture-diagram" eyebrow="Blueprint">
            High-Level Architecture
          </SectionHeading>
          <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-zinc-300">
            Cortex separates user-facing web delivery, low-latency API &amp; agent orchestration, asynchronous ingestion workers, and persistent vector/relational storage.
          </p>
          <SystemArchitectureDiagram />

          <SectionHeading id="component-responsibilities" eyebrow="Stack">
            Core System Layers
          </SectionHeading>
          <DocsTable
            headers={["Layer", "Technology", "Responsibility"]}
            rows={[
              ["Frontend", "Next.js 16, React 19, Tailwind CSS (Vercel)", "Responsive UI, SSE event stream reader, WebSocket team chat, Command Search"],
              ["Backend API", "FastAPI, Python 3.12, Uvicorn (EC2 + Nginx)", "Auth guards, REST endpoints, SSE background execution registry, WebSocket manager"],
              ["Agent Runtime", "LangGraph & LangChain", "In-memory compiled StateGraph, sub-agent routing, rolling Short-Term Memory"],
              ["Worker Queue", "Redis + BullMQ Python Worker", "Offloads PDF/DOCX/PPTX extraction, chunking, and batched embedding writes"],
              ["Database & Auth", "PostgreSQL + pgvector, Supabase", "ACLs, relational models, 1024-d HNSW vectors, FTS indexes, JWT & object storage"],
              ["AI Inference", "Fireworks AI", "Chat/reasoning LLMs, qwen3-embedding-8b, and qwen3-reranker-8b"],
            ]}
          />

          <SectionHeading id="async-processing" eyebrow="Resilience">
            Asynchronous Workers &amp; Streaming
          </SectionHeading>
          <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-zinc-300">
            Heavy ingestion runs asynchronously in a dedicated worker consuming the <InlineCode>document-ingestion</InlineCode> Redis queue, keeping chat and API endpoints responsive. Meanwhile, AI chat responses execute in background <InlineCode>asyncio</InlineCode> tasks paired with an in-memory SSE event buffer so client disconnects never abort in-flight answers.
          </p>
        </div>
      )

    case "security-permissions":
      return (
        <div>
          <SectionHeading id="auth-and-tokens" eyebrow="Identity">
            Authentication &amp; Token Security
          </SectionHeading>
          <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-zinc-300">
            Every protected backend route validates the user&apos;s Supabase Bearer token via <InlineCode>get_current_user</InlineCode>, checks account deletion status, and maps the identity to project and team memberships. Connector tokens for Gmail and GitHub are encrypted before storage using server-side encryption keys.
          </p>

          <SectionHeading id="document-acl-matrix" eyebrow="Access Control">
            Document Access Control (ACL)
          </SectionHeading>
          <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-zinc-300">
            Every document carries independent <InlineCode>search_access_level</InlineCode> and <InlineCode>download_access_level</InlineCode> controls combined with <InlineCode>allowed_team_ids</InlineCode>:
          </p>
          <DocsTable
            headers={["Level", "Who Can Search in AI / UI", "Who Can Download Raw File"]}
            rows={[
              ["member", "Project admins, document owner, project creator, and members of allowed_team_ids", "Same as search, provided download_access_level also permits"],
              ["admin", "Project admins, document owner, and project creator only", "Project admins, document owner, and project creator only"],
              ["none", "Document owner and project creator override only", "Document owner and project creator override only"],
            ]}
          />
          <Callout variant="info" title="Search Required Before Download">
            Downloading a document always requires passing the search access check first. If a user cannot search a document, they cannot download it either.
          </Callout>

          <SectionHeading id="retrieval-layer-enforcement" eyebrow="Defense in Depth">
            Query-Layer ACL Enforcement
          </SectionHeading>
          <AclEnforcementDiagram />
          <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-zinc-300">
            Cortex injects ACL filters directly into both the <InlineCode>pgvector</InlineCode> similarity query and the PostgreSQL full-text search query. Even during autonomous multi-agent retrieval, unauthorized chunks are filtered out inside PostgreSQL before ranking and never enter the LLM prompt.
          </p>
        </div>
      )

    case "faqs-troubleshooting":
    default:
      return (
        <div>
          <SectionHeading id="common-questions" eyebrow="FAQ">
            Frequently Asked Questions
          </SectionHeading>
          <Accordion type="single" collapsible className="my-5 rounded-xl border border-slate-200/90 px-4 dark:border-zinc-800">
            <AccordionItem value="q1">
              <AccordionTrigger className="text-sm font-medium text-slate-900 dark:text-zinc-100">
                Why can&apos;t a team member see or search an uploaded document?
              </AccordionTrigger>
              <AccordionContent className="text-sm leading-relaxed text-slate-600 dark:text-zinc-300">
                Check three things: (1) the user is a member of one of the document&apos;s <InlineCode>allowed_team_ids</InlineCode>, (2) <InlineCode>search_access_level</InlineCode> is set to <InlineCode>member</InlineCode> (not <InlineCode>admin</InlineCode> or <InlineCode>none</InlineCode>), and (3) the document&apos;s active version finished ingestion without errors.
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="q2">
              <AccordionTrigger className="text-sm font-medium text-slate-900 dark:text-zinc-100">
                What happens if I close the browser while the AI Agent is still thinking?
              </AccordionTrigger>
              <AccordionContent className="text-sm leading-relaxed text-slate-600 dark:text-zinc-300">
                The backend continues executing the chat request in a background task and saves the final answer to PostgreSQL. If you reopen the chat while it is still running, Cortex reconnects to the live SSE stream and replays recent events.
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="q3">
              <AccordionTrigger className="text-sm font-medium text-slate-900 dark:text-zinc-100">
                Can the Gmail or GitHub agents send emails or modify my repositories?
              </AccordionTrigger>
              <AccordionContent className="text-sm leading-relaxed text-slate-600 dark:text-zinc-300">
                No. Both connectors operate strictly in <strong>read-only</strong> mode inside the agent pipeline. Write operations (such as sending emails) are disabled for safety.
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="q4">
              <AccordionTrigger className="text-sm font-medium text-slate-900 dark:text-zinc-100">
                Can regular members upload documents or approve decisions?
              </AccordionTrigger>
              <AccordionContent className="text-sm leading-relaxed text-slate-600 dark:text-zinc-300">
                No. Uploading documents, creating discussions, and approving or rejecting Decision Proposals require the <InlineCode>admin</InlineCode> project role.
              </AccordionContent>
            </AccordionItem>
          </Accordion>

          <SectionHeading id="troubleshooting-guide" eyebrow="Diagnostics">
            Quick Troubleshooting
          </SectionHeading>
          <DocsTable
            headers={["Symptom", "Likely Cause", "How to Resolve"]}
            rows={[
              [
                "PDF ingestion fails with 'No extractable text'",
                "Scanned or image-only PDF without a text layer",
                "Run OCR on the PDF before uploading, or export as searchable PDF / DOCX / Markdown",
              ],
              [
                "Upload blocked by storage or document limit",
                "Project reached Free/Pro plan document count or MB cap",
                "Delete unused older versions and permanently empty them from /trash to free quota",
              ],
              [
                "AI Chat blocked with daily quota error",
                "Daily request or token allowance reached for your plan",
                "Check current usage in Analytics (/analytics) or wait for the daily quota reset",
              ],
              [
                "GitHub or Gmail agent says connector unavailable",
                "OAuth token not linked or expired",
                "Re-connect your account under Settings → Connectors (/settings/connectors)",
              ],
              [
                "Need to revisit earlier sections",
                "Jumping between topics",
                "Use Ctrl+K Quick Search or the topic navigation tree on the left",
              ],
            ]}
          />
          <Callout variant="tip" title="Still exploring Cortex?">
            Jump back to{" "}
            <button
              type="button"
              onClick={() => onNavigateTopic("how-cortex-works")}
              className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              How Cortex Works
            </button>{" "}
            or launch{" "}
            <Link href="/ai-agent" className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
              AI Agent
            </Link>{" "}
            to try hybrid search firsthand.
          </Callout>
        </div>
      )
  }
}

