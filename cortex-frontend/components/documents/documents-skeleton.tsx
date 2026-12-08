"use client"

import { cn } from "@/lib/utils"

const SKELETON_ROWS = [
  { nameWidth: "w-40", isFolder: true },
  { nameWidth: "w-52", isFolder: true },
  { nameWidth: "w-36", isFolder: false },
  { nameWidth: "w-60", isFolder: false },
  { nameWidth: "w-44", isFolder: false },
  { nameWidth: "w-48", isFolder: false },
  { nameWidth: "w-32", isFolder: false },
  { nameWidth: "w-56", isFolder: false },
  { nameWidth: "w-40", isFolder: false },
]

export function DocumentsListSkeleton({ isDark }: { isDark: boolean }) {
  const pulse = isDark ? "animate-pulse bg-zinc-800/80" : "animate-pulse bg-slate-200/80"
  const rowBorder = isDark ? "border-zinc-800/80" : "border-slate-100"

  return (
    <div aria-label="Loading documents" className="divide-y divide-transparent">
      {SKELETON_ROWS.map((row, idx) => (
        <div
          key={idx}
          className={cn("flex h-10 items-center border-b select-none", rowBorder)}
        >
          {/* Name column */}
          <div className="flex flex-1 items-center gap-2.5 pl-4 min-w-0">
            <div
              className={cn(
                "h-4 w-4 shrink-0",
                row.isFolder ? "rounded-sm" : "rounded",
                pulse
              )}
            />
            <div className={cn("h-3.5 rounded-md", row.nameWidth, pulse)} />
          </div>

          {/* Modified column (w-20) */}
          <div className="flex w-20 justify-center">
            <div className={cn("h-3 w-12 rounded", pulse)} />
          </div>

          {/* Size column (w-16) */}
          <div className="flex w-16 justify-center">
            <div className={cn("h-3 w-10 rounded", pulse)} />
          </div>

          {/* User avatar column (w-10) */}
          <div className="flex w-10 justify-center">
            <div className={cn("h-5 w-5 rounded-full", pulse)} />
          </div>

          {/* Action menu column (w-8) */}
          <div className="flex w-8 justify-center pr-2">
            <div className={cn("h-3.5 w-3.5 rounded", pulse)} />
          </div>
        </div>
      ))}
    </div>
  )
}

