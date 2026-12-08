export type DocGroupId =
  | "getting-started"
  | "core-features"
  | "under-the-hood"
  | "security-help"

export type DocHeading = {
  id: string
  label: string
  level?: 2 | 3
}

export type DocTopicMeta = {
  id: string
  title: string
  category: string
  groupId: DocGroupId
  description: string
  headings: DocHeading[]
  keywords: string[]
}

export type DocGroup = {
  id: DocGroupId
  title: string
}

export const DOC_GROUPS: DocGroup[] = [
  { id: "getting-started", title: "Getting Started" },
  { id: "core-features", title: "Core Features" },
  { id: "under-the-hood", title: "Architecture & Pipelines" },
  { id: "security-help", title: "Security & Support" },
]

export const QUICK_NAV_CATEGORIES: Array<{
  label: string
  topicId: string
  iconName: "book" | "sparkles" | "layers" | "users" | "cpu" | "shield"
}> = [
  { label: "Documentation", topicId: "introduction", iconName: "book" },
  { label: "Knowledge & Docs", topicId: "knowledge-documents", iconName: "layers" },
  { label: "AI Chat & Agents", topicId: "ai-chat-search", iconName: "sparkles" },
  { label: "Teams & Decisions", topicId: "decisions-collaboration", iconName: "users" },
  { label: "Architecture", topicId: "system-architecture", iconName: "cpu" },
  { label: "Security & FAQ", topicId: "security-permissions", iconName: "shield" },
]

export const DOC_TOPICS: DocTopicMeta[] = [
  {
    id: "introduction",
    title: "Introduction to Cortex",
    category: "Getting Started",
    groupId: "getting-started",
    description:
      "What Cortex is, why teams use it as an organizational memory system, and its core capabilities.",
    headings: [
      { id: "what-is-cortex", label: "What is Cortex?" },
      { id: "core-capabilities", label: "Core Capabilities" },
      { id: "how-cortex-differs", label: "Beyond Basic RAG Chatbots" },
    ],
    keywords: [
      "overview",
      "organizational memory",
      "decision support",
      "philosophy",
      "capabilities",
      "rag",
    ],
  },
  {
    id: "getting-started",
    title: "Getting Started",
    category: "Getting Started",
    groupId: "getting-started",
    description:
      "Sign in, select or create a project workspace, and navigate the Cortex interface.",
    headings: [
      { id: "sign-in-and-account", label: "Sign In & Authentication" },
      { id: "workspace-switcher", label: "Selecting a Project Workspace" },
      { id: "dashboard-and-navigation", label: "Dashboard & Sidebar Navigation" },
      { id: "quick-command-search", label: "Global Search (Ctrl+K)" },
    ],
    keywords: [
      "login",
      "register",
      "google oauth",
      "supabase",
      "workspace",
      "dashboard",
      "sidebar",
      "ctrl+k",
    ],
  },
  {
    id: "workspace-teams",
    title: "Workspace & Team Management",
    category: "Core Features",
    groupId: "core-features",
    description:
      "Organize projects into teams, invite members via Inbox, and manage project roles.",
    headings: [
      { id: "projects-and-teams", label: "Projects & Teams" },
      { id: "inviting-members", label: "Inviting & Accepting Members" },
      { id: "roles-and-capabilities", label: "Project Roles" },
      { id: "team-workspace-tabs", label: "Inside a Team Workspace" },
    ],
    keywords: [
      "project",
      "team",
      "general",
      "invite",
      "inbox",
      "admin",
      "member",
      "owner",
      "roles",
    ],
  },
  {
    id: "knowledge-documents",
    title: "Knowledge & Documents",
    category: "Core Features",
    groupId: "core-features",
    description:
      "Upload documents, organize folders, manage version history, and recover items from Trash.",
    headings: [
      { id: "supported-formats", label: "Supported File Formats" },
      { id: "uploading-and-folders", label: "Uploading & Organizing Files" },
      { id: "version-control", label: "Document Versioning" },
      { id: "trash-and-recovery", label: "Soft Delete & Trash Recovery" },
    ],
    keywords: [
      "pdf",
      "docx",
      "pptx",
      "txt",
      "md",
      "upload",
      "folders",
      "versions",
      "trash",
      "restore",
    ],
  },
  {
    id: "ai-chat-search",
    title: "AI Chat & Search",
    category: "Core Features",
    groupId: "core-features",
    description:
      "Ask questions in Normal or Agent mode, scope specific documents, and inspect source citations.",
    headings: [
      { id: "chat-modes", label: "Normal Mode vs AI Agent Mode" },
      { id: "scoping-documents", label: "Scoping Questions to Documents" },
      { id: "streaming-and-reconnect", label: "Live Streaming & Background Runs" },
      { id: "understanding-citations", label: "Citations & Source Attribution" },
    ],
    keywords: [
      "ai chat",
      "ask",
      "citations",
      "sources",
      "page number",
      "sse",
      "streaming",
      "reconnect",
      "quota",
    ],
  },
  {
    id: "ai-agents-workflows",
    title: "AI Agents & Workflows",
    category: "Core Features",
    groupId: "core-features",
    description:
      "How the LangGraph orchestrator delegates tasks across internal retrieval, web search, GitHub, and Gmail.",
    headings: [
      { id: "langgraph-orchestrator", label: "Multi-Agent Orchestration" },
      { id: "specialized-sub-agents", label: "Specialized Sub-Agents" },
      { id: "short-term-memory", label: "Rolling Short-Term Memory" },
      { id: "connectors-setup", label: "Connecting GitHub & Gmail" },
    ],
    keywords: [
      "langgraph",
      "retrieval_agent",
      "web_agent",
      "github_agent",
      "gmail_agent",
      "connectors",
      "read-only",
      "stm",
    ],
  },
  {
    id: "decisions-collaboration",
    title: "Decisions & Collaboration",
    category: "Core Features",
    groupId: "core-features",
    description:
      "Real-time team discussions, @Cortex mentions, and structured decision approval workflows.",
    headings: [
      { id: "team-discussions", label: "Real-Time Team Discussions" },
      { id: "cortex-in-chat", label: "Invoking @Cortex in Discussions" },
      { id: "decision-lifecycle", label: "Decision Proposals & Approvals" },
    ],
    keywords: [
      "discussions",
      "websocket",
      "decisions",
      "proposal",
      "approve",
      "reject",
      "@cortex",
      "reactions",
      "pin",
    ],
  },
  {
    id: "tasks-analytics",
    title: "Tasks & Analytics",
    category: "Core Features",
    groupId: "core-features",
    description:
      "Track team tasks on Kanban boards and Timelines, and monitor AI usage, storage, and audit trails.",
    headings: [
      { id: "kanban-and-subtasks", label: "Tasks & Subtasks" },
      { id: "timeline-view", label: "Project Timelines" },
      { id: "analytics-and-reports", label: "Analytics & Storage Reporting" },
      { id: "audit-logs", label: "Audit Logs" },
    ],
    keywords: [
      "tasks",
      "kanban",
      "subtasks",
      "timelines",
      "analytics",
      "tokens",
      "cost",
      "reports",
      "storage",
      "audit logs",
    ],
  },
  {
    id: "how-cortex-works",
    title: "How Cortex Works",
    category: "Architecture & Pipelines",
    groupId: "under-the-hood",
    description:
      "A clear walk-through of document ingestion, 400-token chunking, hybrid RRF search, and reranking.",
    headings: [
      { id: "end-to-end-flow", label: "End-to-End Knowledge Pipeline" },
      { id: "ingestion-and-chunking", label: "Ingestion & Chunking" },
      { id: "hybrid-retrieval-rrf", label: "Hybrid Search & RRF Fusion" },
      { id: "reranking-and-synthesis", label: "Reranking & Grounded Answers" },
    ],
    keywords: [
      "ingestion",
      "chunking",
      "400 tokens",
      "80 overlap",
      "pgvector",
      "full-text search",
      "rrf",
      "rerank",
      "qwen3",
    ],
  },
  {
    id: "system-architecture",
    title: "System Architecture",
    category: "Architecture & Pipelines",
    groupId: "under-the-hood",
    description:
      "High-level system overview spanning the Next.js frontend, FastAPI backend, workers, PostgreSQL, and AI services.",
    headings: [
      { id: "architecture-diagram", label: "High-Level Architecture" },
      { id: "component-responsibilities", label: "Core System Layers" },
      { id: "async-processing", label: "Asynchronous Workers & Streaming" },
    ],
    keywords: [
      "nextjs",
      "fastapi",
      "uvicorn",
      "postgresql",
      "pgvector",
      "supabase",
      "redis",
      "bullmq",
      "fireworks",
      "vercel",
      "ec2",
    ],
  },
  {
    id: "security-permissions",
    title: "Security & Permissions",
    category: "Security & Support",
    groupId: "security-help",
    description:
      "Authentication, project RBAC, encrypted OAuth tokens, and database-enforced document ACLs.",
    headings: [
      { id: "auth-and-tokens", label: "Authentication & Token Security" },
      { id: "document-acl-matrix", label: "Document Access Control (ACL)" },
      { id: "retrieval-layer-enforcement", label: "Query-Layer ACL Enforcement" },
    ],
    keywords: [
      "security",
      "acl",
      "rbac",
      "search_access_level",
      "download_access_level",
      "encryption",
      "jwt",
      "team access",
    ],
  },
  {
    id: "faqs-troubleshooting",
    title: "FAQs & Troubleshooting",
    category: "Security & Support",
    groupId: "security-help",
    description:
      "Answers to common questions about uploads, permissions, AI quotas, connectors, and background runs.",
    headings: [
      { id: "common-questions", label: "Frequently Asked Questions" },
      { id: "troubleshooting-guide", label: "Quick Troubleshooting" },
    ],
    keywords: [
      "faq",
      "help",
      "troubleshooting",
      "scanned pdf",
      "quota",
      "limit",
      "missing document",
      "error",
    ],
  },
]

export function getTopicById(topicId: string): DocTopicMeta {
  return DOC_TOPICS.find((topic) => topic.id === topicId) ?? DOC_TOPICS[0]
}

