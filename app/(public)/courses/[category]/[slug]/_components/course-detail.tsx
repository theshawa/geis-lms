"use client"

import { useRef, useState } from "react"
import Link from "next/link"
import { PortableText, type PortableTextComponents } from "@portabletext/react"
import { BookOpen, CheckCircle, ChevronRight, Clock, Layers, PlayCircle, Timer } from "lucide-react"
import { urlFor } from "@/sanity/lib/image"
import { useSetNavDark } from "@/app/(public)/_components/nav-shell"
import EnrollModal from "@/app/_components/enroll-modal"
import { useEnrollment } from "@/app/(public)/_components/enrollments-context"
import CourseContentSection from "./course-content-section"

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Block = any

type CourseLesson = { _key: string; title?: string; description?: Block[] }
type CourseModule = { _key: string; title?: string; description?: Block[]; lessonCount?: number; lessons?: CourseLesson[] }

type Course = {
  _id: string
  title?: string
  slug?: { current?: string }
  poster?: Block
  description?: Block[]
  introVideo?: string
  courseCategory?: { title?: string; slug?: string }
  isFree?: boolean
  enrollmentPeriod?: number
  moduleCount?: number
  lessonCount?: number
  modules?: CourseModule[]
}

// ── Helpers ────────────────────────────────────────────────────────────────

function getEmbedUrl(url: string): string | null {
  const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&?/]+)/)
  if (yt) return `https://www.youtube.com/embed/${yt[1]}`
  const vimeo = url.match(/vimeo\.com\/(\d+)/)
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}`
  return null
}

function getTimeRemaining(expiresAt: string | null): string | null {
  if (!expiresAt) return null
  const diff = new Date(expiresAt).getTime() - Date.now()
  if (diff <= 0) return null
  const days = Math.ceil(diff / (1000 * 60 * 60 * 24))
  if (days <= 1) return "Access expires today"
  if (days < 30) return `${days} days remaining`
  const months = Math.floor(days / 30)
  const rem    = days % 30
  if (rem === 0) return `${months} month${months !== 1 ? "s" : ""} remaining`
  return `${months}mo ${rem}d remaining`
}

// ── Rich text ──────────────────────────────────────────────────────────────

const richText: PortableTextComponents = {
  block: { normal: ({ children }) => <p className="mb-4 leading-relaxed text-slate-600 last:mb-0">{children}</p> },
  list: {
    bullet: ({ children }) => <ul className="mb-4 list-disc space-y-1.5 pl-5 text-slate-600">{children}</ul>,
    number: ({ children }) => <ol className="mb-4 list-decimal space-y-1.5 pl-5 text-slate-600">{children}</ol>,
  },
  listItem: {
    bullet: ({ children }) => <li className="leading-relaxed">{children}</li>,
    number: ({ children }) => <li className="leading-relaxed">{children}</li>,
  },
  marks: {
    strong: ({ children }) => <strong className="font-semibold text-slate-900">{children}</strong>,
    em: ({ children }) => <em>{children}</em>,
    "strike-through": ({ children }) => <s>{children}</s>,
  },
}

const smallText: PortableTextComponents = {
  block: { normal: ({ children }) => <p className="text-sm leading-relaxed text-slate-500 last:mb-0">{children}</p> },
  list: {
    bullet: ({ children }) => <ul className="list-disc space-y-0.5 pl-4 text-sm text-slate-500">{children}</ul>,
    number: ({ children }) => <ol className="list-decimal space-y-0.5 pl-4 text-sm text-slate-500">{children}</ol>,
  },
  listItem: {
    bullet: ({ children }) => <li className="leading-relaxed">{children}</li>,
    number: ({ children }) => <li className="leading-relaxed">{children}</li>,
  },
  marks: {
    strong: ({ children }) => <strong className="font-semibold text-slate-700">{children}</strong>,
    em: ({ children }) => <em>{children}</em>,
    "strike-through": ({ children }) => <s>{children}</s>,
  },
}

const STATUS_CONFIG = {
  pending:   { label: "Request Pending",  cls: "bg-amber-400/20 text-amber-200 border border-amber-400/40" },
  active:    { label: "Enrolled",         cls: "bg-emerald-400/20 text-emerald-200 border border-emerald-400/40" },
  rejected:  { label: "Not Approved",     cls: "bg-red-400/20 text-red-300 border border-red-400/40" },
  expired:   { label: "Access Expired",   cls: "bg-white/10 text-slate-300 border border-white/20" },
  cancelled: { label: "Cancelled",        cls: "bg-white/10 text-slate-300 border border-white/20" },
}

// ── Main component ─────────────────────────────────────────────────────────

export default function CourseDetail({ course }: { course: Course }) {
  useSetNavDark(true)

  const [enrollOpen, setEnrollOpen] = useState(false)
  const [tab, setTab]               = useState<"about" | "content">("about")
  const tabsRef                     = useRef<HTMLDivElement>(null)

  const enrollment   = useEnrollment(course._id)
  const canReEnroll  = enrollment?.status === "cancelled" || enrollment?.status === "expired"
  const isActive     = enrollment?.status === "active"
  const timeLeft     = isActive ? getTimeRemaining(enrollment?.expiresAt ?? null) : null
  const categorySlug = course.courseCategory?.slug ?? ""
  const embedUrl     = course.introVideo ? getEmbedUrl(course.introVideo) : null

  function goToContent() {
    setTab("content")
    setTimeout(() => tabsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 10)
  }

  const modalCourse = {
    _id: course._id,
    title: course.title ?? "",
    slug: course.slug?.current ?? "",
    isFree: course.isFree ?? false,
    enrollmentPeriod: course.enrollmentPeriod ?? null,
  }

  return (
    <div className="min-h-screen bg-white">
      <EnrollModal course={modalCourse} isOpen={enrollOpen} onClose={() => setEnrollOpen(false)} />

      {/* ── Hero ──────────────────────────────────────────────── */}
      <section className="bg-gradient-to-br from-slate-800 via-slate-900 to-[#001741]">
        <div className="mx-auto max-w-7xl px-4 pb-12 pt-36 sm:px-6 lg:px-8 lg:pb-16 lg:pt-40">
          {/* Breadcrumb */}
          <nav className="mb-6 flex items-center gap-1.5 text-xs text-slate-500">
            {course.courseCategory?.title && (
              <>
                <Link href={`/courses/${categorySlug}`} className="hover:text-slate-300">
                  {course.courseCategory.title}
                </Link>
                <ChevronRight className="h-3.5 w-3.5" />
              </>
            )}
            <span className="text-slate-400">{course.title}</span>
          </nav>

          <div className="grid items-center gap-10 lg:grid-cols-2">
            {/* Left: info */}
            <div>
              {course.courseCategory?.title && (
                <span className="mb-4 inline-block rounded-full border border-slate-700 px-3 py-1 text-xs font-semibold text-slate-400">
                  {course.courseCategory.title}
                </span>
              )}
              <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
                {course.title}
              </h1>

              {/* Stats */}
              <div className="mt-6 flex flex-wrap items-center gap-4">
                {!!course.moduleCount && (
                  <div className="flex items-center gap-1.5 text-sm text-slate-400">
                    <Layers className="h-4 w-4" />
                    <span>{course.moduleCount} module{course.moduleCount !== 1 ? "s" : ""}</span>
                  </div>
                )}
                {!!course.lessonCount && (
                  <div className="flex items-center gap-1.5 text-sm text-slate-400">
                    <BookOpen className="h-4 w-4" />
                    <span>{course.lessonCount} lesson{course.lessonCount !== 1 ? "s" : ""}</span>
                  </div>
                )}
                {course.enrollmentPeriod && (
                  <div className="flex items-center gap-1.5 text-sm text-slate-400">
                    <Clock className="h-4 w-4" />
                    <span>{course.enrollmentPeriod} months access</span>
                  </div>
                )}
              </div>

              {/* CTA area */}
              <div className="mt-8">
                {isActive ? (
                  <div className="space-y-4">
                    {/* Enrolled status + time remaining */}
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-400/20 px-3 py-1.5 text-sm font-semibold text-emerald-300">
                        <CheckCircle className="h-3.5 w-3.5" />
                        Enrolled
                      </span>
                      {timeLeft && (
                        <span className="inline-flex items-center gap-1.5 text-sm text-slate-400">
                          <Timer className="h-3.5 w-3.5" />
                          {timeLeft}
                        </span>
                      )}
                    </div>
                    {/* View content button */}
                    <button
                      onClick={goToContent}
                      className="inline-flex items-center gap-2 rounded-xl bg-white px-7 py-3.5 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-100"
                    >
                      <PlayCircle className="h-4 w-4" />
                      View Course Content
                    </button>
                  </div>
                ) : enrollment && !canReEnroll ? (
                  <span className={`inline-flex items-center rounded-xl px-7 py-3.5 text-sm font-semibold ${STATUS_CONFIG[enrollment.status].cls}`}>
                    {STATUS_CONFIG[enrollment.status].label}
                  </span>
                ) : (
                  <button
                    onClick={() => setEnrollOpen(true)}
                    className="inline-flex items-center rounded-xl bg-white px-7 py-3.5 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-100"
                  >
                    Enroll
                  </button>
                )}
              </div>
            </div>

            {/* Right: poster */}
            <div className="relative aspect-video overflow-hidden rounded-2xl bg-slate-700">
              {course.poster ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={urlFor(course.poster).width(800).height(450).fit("crop").url()}
                  alt={course.title ?? ""}
                  fetchPriority="high"
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center">
                  <BookOpen className="h-16 w-16 text-slate-600" />
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ── Tab switcher ──────────────────────────────────────── */}
      <div ref={tabsRef} className="sticky top-[72px] z-20 border-b border-slate-200 bg-white scroll-mt-[72px]">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="flex">
            <button
              onClick={() => setTab("about")}
              className={`px-6 py-4 text-sm font-semibold border-b-2 transition-colors ${
                tab === "about"
                  ? "border-slate-900 text-slate-900"
                  : "border-transparent text-slate-400 hover:text-slate-700"
              }`}
            >
              About Course
            </button>
            {isActive && (
              <button
                onClick={() => setTab("content")}
                className={`flex items-center gap-1.5 px-6 py-4 text-sm font-semibold border-b-2 transition-colors ${
                  tab === "content"
                    ? "border-slate-900 text-slate-900"
                    : "border-transparent text-slate-400 hover:text-slate-700"
                }`}
              >
                Course Content
                {tab !== "content" && (
                  <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                    Enrolled
                  </span>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── Tab content ───────────────────────────────────────── */}
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">

        {/* ── ABOUT TAB ─────────────────────────────────────── */}
        {tab === "about" && (
          <div className="space-y-12">
            {course.description && course.description.length > 0 && (
              <section>
                <h2 className="mb-5 text-2xl font-bold text-slate-900">About this course</h2>
                <PortableText value={course.description} components={richText} />
              </section>
            )}

            {embedUrl && (
              <section>
                <div className="overflow-hidden rounded-2xl border border-slate-200">
                  <iframe
                    src={embedUrl}
                    title="Course introduction"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="aspect-video w-full"
                  />
                </div>
              </section>
            )}

            {course.modules && course.modules.length > 0 && (
              <section>
                <div className="mb-6 flex items-baseline justify-between">
                  <h2 className="text-2xl font-bold text-slate-900">Course curriculum</h2>
                  <span className="text-sm text-slate-400">
                    {course.moduleCount} module{course.moduleCount !== 1 ? "s" : ""} &middot;{" "}
                    {course.lessonCount} lesson{course.lessonCount !== 1 ? "s" : ""}
                  </span>
                </div>
                <div className="space-y-4">
                  {course.modules.map((mod) => (
                    <div key={mod._key} className="overflow-hidden rounded-xl border border-slate-200">
                      <div className="bg-slate-50 px-5 py-4">
                        <div className="flex items-center justify-between gap-4">
                          <h3 className="font-semibold text-slate-900">{mod.title}</h3>
                          {mod.lessonCount != null && (
                            <span className="shrink-0 text-xs text-slate-400">
                              {mod.lessonCount} lesson{mod.lessonCount !== 1 ? "s" : ""}
                            </span>
                          )}
                        </div>
                        {mod.description && mod.description.length > 0 && (
                          <div className="mt-1.5">
                            <PortableText value={mod.description} components={smallText} />
                          </div>
                        )}
                      </div>
                      {mod.lessons && mod.lessons.length > 0 && (
                        <ul className="divide-y divide-slate-100 bg-white">
                          {mod.lessons.map((lesson, li) => (
                            <li key={lesson._key} className="flex items-start gap-3 px-5 py-3.5">
                              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[10px] font-bold text-slate-500">
                                {li + 1}
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-medium text-slate-700">{lesson.title}</p>
                                {lesson.description && lesson.description.length > 0 && (
                                  <div className="mt-0.5">
                                    <PortableText value={lesson.description} components={smallText} />
                                  </div>
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Bottom CTA — only in About tab for non-enrolled */}
            {!isActive && (
              <section className="rounded-2xl bg-gradient-to-br from-slate-800 via-slate-900 to-[#001741] px-8 py-12 text-center">
                <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">Ready to begin?</p>
                <h2 className="mt-3 text-3xl font-bold tracking-tight text-white">{course.title}</h2>
                <div className="mt-6">
                  {enrollment && !canReEnroll ? (
                    <span className={`inline-flex items-center rounded-xl px-8 py-4 text-sm font-semibold ${STATUS_CONFIG[enrollment.status].cls}`}>
                      {STATUS_CONFIG[enrollment.status].label}
                    </span>
                  ) : (
                    <button
                      onClick={() => setEnrollOpen(true)}
                      className="inline-flex items-center rounded-xl bg-white px-8 py-4 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-100"
                    >
                      Enroll Now
                    </button>
                  )}
                </div>
              </section>
            )}
          </div>
        )}

        {/* ── COURSE CONTENT TAB ────────────────────────────── */}
        {tab === "content" && isActive && (
          <CourseContentSection courseId={course._id} />
        )}
      </div>
    </div>
  )
}
