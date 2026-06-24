"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { PortableText, type PortableTextComponents } from "@portabletext/react"
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Layers,
  PlayCircle,
} from "lucide-react"
import type { WatchCourse, WatchLesson, WatchMaterial, WatchModule } from "../page"
import { useSetNavDark } from "@/app/(public)/_components/nav-shell"

// ── Rich text ──────────────────────────────────────────────────────────────

const richText: PortableTextComponents = {
  block: { normal: ({ children }) => <p className="mb-4 leading-relaxed text-slate-600 last:mb-0">{children}</p> },
  list: {
    bullet: ({ children }) => <ul className="mb-4 list-disc space-y-1 pl-5 text-slate-600">{children}</ul>,
    number: ({ children }) => <ol className="mb-4 list-decimal space-y-1 pl-5 text-slate-600">{children}</ol>,
  },
  listItem: {
    bullet: ({ children }) => <li className="leading-relaxed">{children}</li>,
    number: ({ children }) => <li className="leading-relaxed">{children}</li>,
  },
  marks: {
    strong: ({ children }) => <strong className="font-semibold text-slate-900">{children}</strong>,
    em: ({ children }) => <em>{children}</em>,
  },
}

const notesText: PortableTextComponents = {
  block: { normal: ({ children }) => <p className="mb-3 text-sm leading-relaxed text-slate-600 last:mb-0">{children}</p> },
  list: {
    bullet: ({ children }) => <ul className="mb-3 list-disc space-y-1 pl-4 text-sm text-slate-600">{children}</ul>,
    number: ({ children }) => <ol className="mb-3 list-decimal space-y-1 pl-4 text-sm text-slate-600">{children}</ol>,
  },
  listItem: {
    bullet: ({ children }) => <li>{children}</li>,
    number: ({ children }) => <li>{children}</li>,
  },
  marks: {
    strong: ({ children }) => <strong className="font-semibold text-slate-800">{children}</strong>,
    em: ({ children }) => <em>{children}</em>,
  },
}

// ── Watermark ─────────────────────────────────────────────────────────────

function Watermark({ email }: { email: string }) {
  return (
    <>
      <style>{`
        @keyframes wm-float {
          0%   { transform: translate(0px, 0px); }
          20%  { transform: translate(55px, -25px); }
          40%  { transform: translate(-35px, 40px); }
          60%  { transform: translate(45px, 30px); }
          80%  { transform: translate(-50px, -15px); }
          100% { transform: translate(0px, 0px); }
        }
      `}</style>
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        aria-hidden
        style={{ zIndex: 10 }}
      >
        <span
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            animation: "wm-float 22s ease-in-out infinite",
            opacity: 0.14,
            fontSize: 13,
            color: "#ffffff",
            fontFamily: "monospace",
            userSelect: "none",
            whiteSpace: "nowrap",
            letterSpacing: 1,
          }}
        >
          {email}
        </span>
      </div>
    </>
  )
}

// ── Bunny player ──────────────────────────────────────────────────────────

function BunnyPlayer({ material, userEmail }: { material: WatchMaterial; userEmail: string }) {
  const containerRef = useRef<HTMLDivElement>(null)

  // Context-menu / right-click block on the container
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    function prevent(e: MouseEvent) { e.preventDefault() }
    el.addEventListener("contextmenu", prevent)
    return () => el.removeEventListener("contextmenu", prevent)
  }, [])

  if (!material.signedEmbedUrl) {
    return (
      <div className="flex aspect-video w-full items-center justify-center rounded-xl bg-slate-100">
        <p className="text-sm text-slate-400">Video is being processed. Check back shortly.</p>
      </div>
    )
  }

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black" ref={containerRef}>
      <iframe
        src={material.signedEmbedUrl}
        title={material.title ?? "Video"}
        allow="accelerometer;gyroscope;autoplay;encrypted-media;picture-in-picture"
        sandbox="allow-forms allow-scripts allow-same-origin allow-presentation allow-popups"
        className="absolute inset-0 h-full w-full border-0"
      />
      <Watermark email={userEmail} />
    </div>
  )
}

// ── Legacy URL video ──────────────────────────────────────────────────────

function getEmbedUrl(url: string): string | null {
  const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&?/]+)/)
  if (yt) return `https://www.youtube.com/embed/${yt[1]}?rel=0`
  const vimeo = url.match(/vimeo\.com\/(\d+)/)
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}`
  return null
}

function LegacyVideoPlayer({ material, userEmail }: { material: WatchMaterial; userEmail: string }) {
  const embedUrl = material.url ? getEmbedUrl(material.url) : null
  if (!embedUrl) return <p className="text-sm text-slate-400">Invalid video URL.</p>
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black">
      <iframe
        src={embedUrl}
        title={material.title ?? "Video"}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        className="absolute inset-0 h-full w-full border-0"
      />
      <Watermark email={userEmail} />
    </div>
  )
}

// ── Material viewer ───────────────────────────────────────────────────────

function MaterialViewer({ material, userEmail }: { material: WatchMaterial; userEmail: string }) {
  switch (material._type) {
    case "bunnyVideo":
      return (
        <div className="space-y-5">
          <BunnyPlayer material={material} userEmail={userEmail} />
          {Array.isArray(material.notes) && material.notes.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
              <h4 className="mb-3 text-sm font-semibold text-slate-700">Notes</h4>
              <PortableText value={material.notes} components={notesText} />
            </div>
          )}
        </div>
      )

    case "video":
      return (
        <div className="space-y-5">
          <LegacyVideoPlayer material={material} userEmail={userEmail} />
          {Array.isArray(material.notes) && material.notes.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
              <h4 className="mb-3 text-sm font-semibold text-slate-700">Notes</h4>
              <PortableText value={material.notes} components={notesText} />
            </div>
          )}
        </div>
      )

    case "pdf":
    case "worksheet": {
      const fileUrl = material.file?.url
      return (
        <div className="space-y-4">
          {fileUrl ? (
            <>
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <iframe
                  src={`${fileUrl}#toolbar=0&navpanes=0&scrollbar=0`}
                  title={material.title ?? "Document"}
                  className="h-[65vh] w-full border-0"
                />
              </div>
              <a
                href={fileUrl}
                download
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                <Download className="h-4 w-4" />
                Download {material._type === "pdf" ? "PDF" : "File"}
              </a>
            </>
          ) : (
            <p className="text-sm text-slate-400">File not available.</p>
          )}
          {Array.isArray(material.description) && material.description.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
              <PortableText value={material.description} components={notesText} />
            </div>
          )}
        </div>
      )
    }

    default:
      return <p className="text-sm text-slate-400">Unsupported material type.</p>
  }
}

function materialIcon(type: WatchMaterial["_type"]) {
  if (type === "bunnyVideo" || type === "video") return <PlayCircle className="h-3.5 w-3.5" />
  return <FileText className="h-3.5 w-3.5" />
}

// ── Lesson view ───────────────────────────────────────────────────────────

function LessonView({ lesson, userEmail }: { lesson: WatchLesson; userEmail: string }) {
  const [activeMatKey, setActiveMatKey] = useState(lesson.materials?.[0]?._key ?? null)
  const activeMat = lesson.materials?.find((m) => m._key === activeMatKey) ?? lesson.materials?.[0]

  // Reset active material when lesson changes
  useEffect(() => {
    setActiveMatKey(lesson.materials?.[0]?._key ?? null)
  }, [lesson._key, lesson.materials])

  return (
    <div className="space-y-6">
      {/* Lesson title & description */}
      <div>
        <h2 className="text-xl font-bold text-slate-900">{lesson.title}</h2>
        {Array.isArray(lesson.description) && lesson.description.length > 0 && (
          <div className="mt-3">
            <PortableText value={lesson.description} components={richText} />
          </div>
        )}
      </div>

      {/* Materials */}
      {lesson.materials && lesson.materials.length > 0 ? (
        <>
          {/* Material tabs (when more than 1) */}
          {lesson.materials.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {lesson.materials.map((mat) => (
                <button
                  key={mat._key}
                  onClick={() => setActiveMatKey(mat._key)}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                    mat._key === activeMatKey
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {materialIcon(mat._type)}
                  {mat.title ?? mat._type}
                  {mat.duration ? <span className="text-xs opacity-70">{mat.duration}m</span> : null}
                </button>
              ))}
            </div>
          )}

          {activeMat && <MaterialViewer material={activeMat} userEmail={userEmail} />}
        </>
      ) : (
        <div className="flex items-center justify-center rounded-xl border border-dashed border-slate-200 py-12">
          <p className="text-sm text-slate-400">No materials in this lesson yet.</p>
        </div>
      )}
    </div>
  )
}

// ── Sidebar ───────────────────────────────────────────────────────────────

function Sidebar({
  course,
  activeLessonId,
  onSelect,
}: {
  course: WatchCourse
  activeLessonId: string
  onSelect: (id: string) => void
}) {
  const categorySlug = course.courseCategory?.slug ?? ""
  const courseSlug   = course.slug?.current ?? ""

  return (
    <aside className="flex h-full flex-col overflow-hidden border-r border-slate-200 bg-slate-50">
      {/* Back link */}
      <div className="shrink-0 border-b border-slate-200 px-4 py-3">
        <Link
          href={`/courses/${categorySlug}/${courseSlug}`}
          className="flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-800"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Course Overview
        </Link>
        <p className="mt-1.5 text-sm font-semibold leading-tight text-slate-800 line-clamp-2">
          {course.title}
        </p>
      </div>

      {/* Module / lesson list */}
      <nav className="flex-1 overflow-y-auto py-2">
        {(course.modules ?? []).map((mod) => (
          <div key={mod._key}>
            <p className="sticky top-0 bg-slate-50 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
              {mod.title}
            </p>
            <ul>
              {(mod.lessons ?? []).map((lesson, li) => {
                const active = lesson._key === activeLessonId
                const matCount = lesson.materials?.length ?? 0
                return (
                  <li key={lesson._key}>
                    <button
                      onClick={() => onSelect(lesson._key)}
                      className={`flex w-full items-start gap-3 px-4 py-2.5 text-left transition-colors ${
                        active
                          ? "bg-slate-800 text-white"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                          active ? "bg-white/20 text-white" : "bg-slate-200 text-slate-500"
                        }`}
                      >
                        {li + 1}
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block text-sm font-medium leading-snug">{lesson.title}</span>
                        {matCount > 0 && (
                          <span className={`mt-0.5 flex items-center gap-1 text-xs ${active ? "text-white/60" : "text-slate-400"}`}>
                            <Layers className="h-3 w-3" />
                            {matCount} material{matCount !== 1 ? "s" : ""}
                          </span>
                        )}
                      </span>
                      {active && <ChevronRight className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-60" />}
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  )
}

// ── Main component ────────────────────────────────────────────────────────

export default function CourseWatchView({
  course,
  initialLessonId,
  userEmail,
}: {
  course: WatchCourse
  initialLessonId: string
  userEmail: string
}) {
  useSetNavDark(false)

  const router      = useRouter()
  const searchParams = useSearchParams()
  const [activeLessonId, setActiveLessonId] = useState(initialLessonId)
  const [sidebarOpen, setSidebarOpen]       = useState(false)

  const allModules = course.modules ?? []
  const allLessons: WatchLesson[] = allModules.flatMap((m) => m.lessons ?? [])
  const activeLesson = allLessons.find((l) => l._key === activeLessonId) ?? allLessons[0]

  const activeIdx  = allLessons.findIndex((l) => l._key === activeLessonId)
  const prevLesson = activeIdx > 0 ? allLessons[activeIdx - 1] : null
  const nextLesson = activeIdx < allLessons.length - 1 ? allLessons[activeIdx + 1] : null

  function selectLesson(id: string) {
    setActiveLessonId(id)
    setSidebarOpen(false)
    // Update URL query param without triggering a full navigation
    const params = new URLSearchParams(searchParams.toString())
    params.set("lesson", id)
    router.replace(`?${params.toString()}`, { scroll: false })
  }

  return (
    // pt-[80px] clears the floating nav (top-4 16px + h-14 56px = 72px + 8px buffer)
    <div className="flex h-screen flex-col pt-[80px]">
      {/* Mobile header bar */}
      <div className="flex shrink-0 items-center gap-3 border-b border-slate-200 bg-white px-4 py-2.5 lg:hidden">
        <button
          onClick={() => setSidebarOpen((o) => !o)}
          className="flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-700"
          aria-expanded={sidebarOpen}
        >
          <BookOpen className="h-4 w-4" />
          Contents
        </button>
        <p className="min-w-0 flex-1 truncate text-sm font-medium text-slate-600">
          {activeLesson?.title}
        </p>
      </div>

      <div className="relative flex min-h-0 flex-1">
        {/* Mobile sidebar overlay */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-30 bg-black/40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Sidebar */}
        <div
          className={`
            absolute inset-y-0 left-0 z-40 w-72 lg:static lg:block lg:w-72 xl:w-80
            transition-transform duration-200
            ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
          `}
        >
          <Sidebar
            course={course}
            activeLessonId={activeLessonId}
            onSelect={selectLesson}
          />
        </div>

        {/* Main content */}
        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
            {activeLesson ? (
              <LessonView lesson={activeLesson} userEmail={userEmail} />
            ) : (
              <div className="flex flex-col items-center justify-center py-24 text-center">
                <BookOpen className="mb-4 h-12 w-12 text-slate-200" />
                <p className="text-slate-500">No lessons available yet.</p>
              </div>
            )}

            {/* Lesson navigation */}
            {allLessons.length > 1 && (
              <div className="mt-10 flex items-center justify-between border-t border-slate-100 pt-6">
                <div>
                  {prevLesson && (
                    <button
                      onClick={() => selectLesson(prevLesson._key)}
                      className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      <span className="max-w-[160px] truncate">{prevLesson.title}</span>
                    </button>
                  )}
                </div>
                <div>
                  {nextLesson && (
                    <button
                      onClick={() => selectLesson(nextLesson._key)}
                      className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50"
                    >
                      <span className="max-w-[160px] truncate">{nextLesson.title}</span>
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}
