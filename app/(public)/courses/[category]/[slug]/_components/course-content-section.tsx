"use client"

import { useEffect, useState } from "react"
import { auth } from "@/lib/firebase/client"
import YouTubePlayer from "@/components/youtube-player"
import ContentProtection from "@/components/content-protection"
import { plural } from "@/lib/assessments/format"
import type { LessonActivity } from "@/lib/assessments/types"
import LessonActivities from "./lesson-activities"
import { ChevronDown, ExternalLink, FileDown, FileText, Loader2, PlayCircle } from "lucide-react"

// ── Types ──────────────────────────────────────────────────────────────────

type PtBlock = { _type: string; children?: { text?: string }[] }

type Material = {
  _type: "video" | "fileDocument" | "externalLink"
  _key: string
  title?: string
  // video
  duration?: number
  notes?: PtBlock[]
  // externalLink
  url?: string
  // fileDocument
  file?: { url?: string; mimeType?: string; extension?: string }
  // fileDocument / externalLink
  description?: string
}

type Lesson = {
  _key: string
  title?: string
  description?: PtBlock[]
  materials?: Material[]
}

type Module = {
  _key: string
  title?: string
  lessons?: Lesson[]
}

// ── Helpers ────────────────────────────────────────────────────────────────

function fmtDuration(min: number) {
  const h = Math.floor(min / 60)
  const m = min % 60
  if (h > 0) return `${h}h ${m > 0 ? `${m}m` : ""}`.trim()
  return `${m} min`
}

function ptToText(blocks?: PtBlock[]): string {
  if (!blocks) return ""
  return blocks
    .filter((b) => b._type === "block")
    .map((b) => (b.children ?? []).map((s) => s.text ?? "").join(""))
    .filter(Boolean)
    .join("\n\n")
}

function materialTypeLabel(type: Material["_type"]) {
  switch (type) {
    case "video":        return "Video"
    case "fileDocument": return "File"
    case "externalLink": return "Link"
  }
}

function materialIcon(type: Material["_type"]) {
  switch (type) {
    case "video":
      return <PlayCircle className="h-4 w-4" />
    case "fileDocument":
      return <FileText className="h-4 w-4" />
    case "externalLink":
      return <ExternalLink className="h-4 w-4" />
  }
}

// ── Material content (viewer only, no card wrapper) ────────────────────────

function MaterialContent({ material, userEmail, courseId }: { material: Material; userEmail: string; courseId: string }) {
  if (material._type === "video") {
    return <YouTubePlayer key={material._key} courseId={courseId} materialKey={material._key} title={material.title} userEmail={userEmail} />
  }

  if (material._type === "fileDocument" && material.file?.url) {
    const isPdf = material.file.mimeType === "application/pdf" || material.file.extension === "pdf"
    if (isPdf) {
      return (
        <div className="overflow-hidden rounded-lg border border-slate-200" style={{ height: 480 }}>
          <iframe src={`${material.file.url}#toolbar=0`} title={material.title ?? "Document"} className="h-full w-full" />
        </div>
      )
    }
    return (
      <a
        href={material.file.url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
      >
        <FileDown className="h-4 w-4 text-slate-500" />
        Download file
        {material.file.extension && (
          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            {material.file.extension}
          </span>
        )}
      </a>
    )
  }

  if (material._type === "externalLink" && material.url) {
    return (
      <a
        href={material.url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
      >
        <ExternalLink className="h-4 w-4 text-slate-500" />
        {material.url}
      </a>
    )
  }

  return (
    <div className="flex h-28 items-center justify-center rounded-lg border border-slate-200 bg-slate-50">
      <p className="text-sm text-slate-400">Content unavailable</p>
    </div>
  )
}

// ── Material card ──────────────────────────────────────────────────────────

function MaterialCard({ material, index, userEmail, courseId }: { material: Material; index: number; userEmail: string; courseId: string }) {
  const notes       = ptToText(material.notes)
  const description = material.description ?? ""
  const hasFooter   = !!(notes || description)

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      {/* Card header */}
      <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500">
          {materialIcon(material._type)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-slate-800">
            {material.title ?? `${materialTypeLabel(material._type)} ${index + 1}`}
          </p>
          {material.duration != null && (
            <p className="text-xs text-slate-400">{fmtDuration(material.duration)}</p>
          )}
        </div>
        <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
          {materialTypeLabel(material._type)}
        </span>
      </div>

      {/* Content */}
      <div className="p-4">
        <MaterialContent material={material} userEmail={userEmail} courseId={courseId} />
      </div>

      {/* Notes / description */}
      {hasFooter && (
        <div className="border-t border-slate-100 bg-slate-50 px-4 py-3">
          {(notes || description).split("\n\n").filter(Boolean).map((para, i) => (
            <p key={i} className="text-sm leading-relaxed text-slate-600 [&+p]:mt-2">
              {para}
            </p>
          ))}
        </div>
      )}
    </div>
  )
}

// ── Lesson accordion item ──────────────────────────────────────────────────

function LessonItem({
  lesson,
  activities,
  index,
  defaultOpen,
  userEmail,
  courseId,
}: {
  lesson: Lesson
  activities: LessonActivity[]
  index: number
  defaultOpen: boolean
  userEmail: string
  courseId: string
}) {
  const [open, setOpen] = useState(defaultOpen)
  const materials       = lesson.materials ?? []
  const lessonDesc      = ptToText(lesson.description)

  return (
    <div className="border-b border-slate-100 last:border-b-0">
      {/* Lesson header row */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-3 px-5 py-4 text-left transition-colors hover:bg-slate-50"
      >
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-bold text-slate-500">
          {index + 1}
        </span>
        <span className="flex-1 text-sm font-medium text-slate-800">
          {lesson.title ?? `Lesson ${index + 1}`}
        </span>
        {(materials.length > 0 || activities.length > 0) && (
          <span className="mr-2 text-xs text-slate-400">
            {[
              materials.length > 0 && plural(materials.length, "item"),
              activities.length > 0 &&
                `${activities.length} ${activities.length === 1 ? "quiz" : "quizzes"}`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </span>
        )}
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {/* Expanded body */}
      {open && (
        <div className="px-5 pb-5 pt-1 space-y-4">
          {/* Lesson description */}
          {lessonDesc && (
            <div className="space-y-1.5">
              {lessonDesc.split("\n\n").filter(Boolean).map((para, i) => (
                <p key={i} className="text-sm leading-relaxed text-slate-500">{para}</p>
              ))}
            </div>
          )}

          {/* Materials */}
          {materials.length === 0 ? (
            activities.length === 0 && (
              <p className="py-2 text-sm text-slate-400">No materials yet.</p>
            )
          ) : (
            <div className="space-y-3">
              {materials.map((mat, mi) => (
                <MaterialCard key={mat._key} material={mat} index={mi} userEmail={userEmail} courseId={courseId} />
              ))}
            </div>
          )}

          <LessonActivities activities={activities} />
        </div>
      )}
    </div>
  )
}

// ── Main component ─────────────────────────────────────────────────────────

export default function CourseContentSection({ courseId }: { courseId: string }) {
  const [modules, setModules]         = useState<Module[]>([])
  const [activities, setActivities]   = useState<Record<string, LessonActivity[]>>({})
  const [loading, setLoading]         = useState(true)
  const [error, setError]             = useState<string | null>(null)
  const [userEmail, setUserEmail]     = useState("")
  const [openModules, setOpenModules] = useState<Set<string>>(new Set())

  useEffect(() => {
    const u = auth.currentUser
    if (u?.email) setUserEmail(u.email)
  }, [])

  useEffect(() => {
    fetch(`/api/courses/${courseId}/content`)
      .then(async (r) => {
        if (!r.ok) throw new Error(await r.text())
        return r.json() as Promise<{ modules: Module[]; activities: Record<string, LessonActivity[]> }>
      })
      .then(({ modules: mods, activities: acts }) => {
        setModules(mods)
        setActivities(acts)
        if (mods[0]) setOpenModules(new Set([mods[0]._key]))
      })
      .catch((e: unknown) =>
        setError(e instanceof Error ? e.message : "Failed to load content")
      )
      .finally(() => setLoading(false))
  }, [courseId])

  function toggleModule(key: string) {
    setOpenModules((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-7 w-7 animate-spin text-slate-400" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-100 bg-red-50 p-6 text-center">
        <p className="text-sm text-red-600">{error}</p>
      </div>
    )
  }

  if (modules.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <p className="text-slate-400">Course content is not available yet.</p>
      </div>
    )
  }

  return (
    <ContentProtection>
    <div className="space-y-6" id="course-content">
      {modules.map((mod, mi) => {
        const isOpen  = openModules.has(mod._key)
        const lessons = mod.lessons ?? []

        return (
          <div key={mod._key} className="overflow-hidden rounded-2xl border border-slate-200">
            {/* Module header */}
            <button
              onClick={() => toggleModule(mod._key)}
              className="flex w-full items-center gap-3 bg-slate-50 px-5 py-4 text-left transition-colors hover:bg-slate-100"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-600">
                {mi + 1}
              </span>
              <span className="flex-1 font-semibold text-slate-900">
                {mod.title ?? `Module ${mi + 1}`}
              </span>
              <span className="mr-2 text-xs text-slate-400">
                {lessons.length} lesson{lessons.length !== 1 ? "s" : ""}
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
              />
            </button>

            {/* Lessons */}
            {isOpen && (
              <div className="bg-white">
                {lessons.length === 0 ? (
                  <p className="px-5 py-6 text-center text-sm text-slate-400">
                    No lessons in this module yet.
                  </p>
                ) : (
                  lessons.map((lesson, li) => (
                    <LessonItem
                      key={lesson._key}
                      lesson={lesson}
                      activities={activities[lesson._key] ?? []}
                      index={li}
                      defaultOpen={mi === 0 && li === 0}
                      userEmail={userEmail}
                      courseId={courseId}
                    />
                  ))
                )}
              </div>
            )}
          </div>
        )
      })}
    </div>
    </ContentProtection>
  )
}
