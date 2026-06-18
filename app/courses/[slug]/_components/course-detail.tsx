"use client"

import Image from "next/image"
import Link from "next/link"
import { PortableText, type PortableTextComponents } from "@portabletext/react"
import {
  BookOpen,
  CheckCircle,
  ChevronRight,
  Clock,
  Layers,
  Lock,
  Unlock,
} from "lucide-react"
import { urlFor } from "@/sanity/lib/image"
import Nav from "@/app/_components/nav"

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Block = any

type CoursePrice = {
  isFree?: boolean
  amount?: number
  discountedAmount?: number
}

type SyllabusSection = {
  _key?: string
  title?: string
  topics?: string[]
}

type CourseModule = {
  _id: string
  title?: string
  lessonCount?: number
}

type Course = {
  _id: string
  title?: string
  slug?: { current?: string }
  poster?: Block
  description?: Block[]
  courseCategory?: { title?: string }
  instructor?: {
    _id?: string
    name?: string
    description?: Block[]
    photo?: Block
  }
  price?: CoursePrice
  enrollmentOpen?: boolean
  enrollmentPeriod?: number
  syllabus?: SyllabusSection[]
  moduleCount?: number
  lessonCount?: number
  modules?: CourseModule[]
}

function formatPrice(amount: number) {
  return `LKR ${amount.toLocaleString("en-US", { minimumFractionDigits: 0 })}`
}

const richTextComponents: PortableTextComponents = {
  block: {
    normal: ({ children }) => (
      <p className="mb-4 leading-relaxed text-gray-600 last:mb-0">{children}</p>
    ),
  },
  list: {
    bullet: ({ children }) => (
      <ul className="mb-4 list-disc space-y-1.5 pl-5 text-gray-600">{children}</ul>
    ),
    number: ({ children }) => (
      <ol className="mb-4 list-decimal space-y-1.5 pl-5 text-gray-600">{children}</ol>
    ),
  },
  listItem: {
    bullet: ({ children }) => <li className="leading-relaxed">{children}</li>,
    number: ({ children }) => <li className="leading-relaxed">{children}</li>,
  },
  marks: {
    strong: ({ children }) => (
      <strong className="font-semibold text-gray-900">{children}</strong>
    ),
    em: ({ children }) => <em>{children}</em>,
    "strike-through": ({ children }) => <s>{children}</s>,
  },
}

export default function CourseDetail({ course }: { course: Course }) {
  const { price } = course
  const isOpen = course.enrollmentOpen ?? false

  let priceLabel: string
  let originalLabel: string | null = null

  if (!price || price.isFree) {
    priceLabel = "Free"
  } else if (price.discountedAmount != null) {
    priceLabel = formatPrice(price.discountedAmount)
    if (price.amount != null) originalLabel = formatPrice(price.amount)
  } else {
    priceLabel = price.amount != null ? formatPrice(price.amount) : "—"
  }

  const isFree = !price || price.isFree

  return (
    <div className="min-h-screen bg-white">
      <Nav />

      {/* ── Hero ──────────────────────────────────────────────── */}
      <section className="bg-gray-950">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          {/* Breadcrumb */}
          <nav className="mb-6 flex items-center gap-1.5 text-xs text-gray-500">
            <Link href="/" className="hover:text-gray-300">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link href="/courses" className="hover:text-gray-300">
              Courses
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="text-gray-400">{course.title}</span>
          </nav>

          <div className="grid items-center gap-10 lg:grid-cols-2">
            {/* Left: info */}
            <div>
              {course.courseCategory?.title && (
                <span className="mb-4 inline-block rounded-full border border-gray-700 px-3 py-1 text-xs font-semibold text-gray-400">
                  {course.courseCategory.title}
                </span>
              )}

              <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
                {course.title}
              </h1>

              {course.instructor?.name && (
                <p className="mt-3 text-base text-gray-400">
                  by{" "}
                  <span className="font-medium text-gray-200">
                    {course.instructor.name}
                  </span>
                </p>
              )}

              {/* Stats */}
              <div className="mt-6 flex flex-wrap items-center gap-4">
                {!!course.moduleCount && (
                  <div className="flex items-center gap-1.5 text-sm text-gray-400">
                    <Layers className="h-4 w-4" />
                    <span>
                      {course.moduleCount} module
                      {course.moduleCount !== 1 ? "s" : ""}
                    </span>
                  </div>
                )}
                {!!course.lessonCount && (
                  <div className="flex items-center gap-1.5 text-sm text-gray-400">
                    <BookOpen className="h-4 w-4" />
                    <span>
                      {course.lessonCount} lesson
                      {course.lessonCount !== 1 ? "s" : ""}
                    </span>
                  </div>
                )}
                {course.enrollmentPeriod && (
                  <div className="flex items-center gap-1.5 text-sm text-gray-400">
                    <Clock className="h-4 w-4" />
                    <span>{course.enrollmentPeriod} months access</span>
                  </div>
                )}
              </div>

              {/* Price + CTA */}
              <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center">
                <div>
                  {originalLabel && (
                    <p className="text-sm text-gray-500 line-through">
                      {originalLabel}
                    </p>
                  )}
                  <p
                    className={`text-3xl font-bold ${
                      isFree ? "text-emerald-400" : "text-white"
                    }`}
                  >
                    {priceLabel}
                  </p>
                </div>

                {isOpen ? (
                  <Link
                    href={`/enroll/${course.slug?.current ?? ""}`}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-7 py-3.5 text-sm font-semibold text-gray-900 transition-colors hover:bg-gray-100"
                  >
                    <Unlock className="h-4 w-4" />
                    Enroll Now
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-2 rounded-xl border border-gray-700 px-7 py-3.5 text-sm font-medium text-gray-500">
                    <Lock className="h-4 w-4" />
                    Enrollment Closed
                  </span>
                )}
              </div>

              {isOpen && course.enrollmentPeriod && (
                <p className="mt-2 text-xs text-gray-600">
                  Enroll and get full access for {course.enrollmentPeriod} month
                  {course.enrollmentPeriod !== 1 ? "s" : ""}
                </p>
              )}
            </div>

            {/* Right: poster */}
            <div className="relative aspect-video overflow-hidden rounded-2xl bg-gray-800 shadow-2xl">
              {course.poster ? (
                <Image
                  src={urlFor(course.poster).width(800).height(450).fit("crop").url()}
                  alt={course.title ?? ""}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                  priority
                />
              ) : (
                <div className="flex h-full items-center justify-center">
                  <BookOpen className="h-16 w-16 text-gray-600" />
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ── Content ───────────────────────────────────────────── */}
      <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
        {/* About this course */}
        {course.description && course.description.length > 0 && (
          <section className="mb-14">
            <h2 className="mb-5 text-2xl font-bold text-gray-900">
              About this course
            </h2>
            <PortableText
              value={course.description}
              components={richTextComponents}
            />
          </section>
        )}

        {/* Syllabus / What you'll learn */}
        {course.syllabus && course.syllabus.length > 0 && (
          <section className="mb-14">
            <h2 className="mb-5 text-2xl font-bold text-gray-900">
              What you&apos;ll learn
            </h2>
            <div className="space-y-6">
              {course.syllabus.map((section, i) => (
                <div key={section._key ?? i}>
                  {section.title && (
                    <h3 className="mb-3 text-base font-semibold text-gray-800">
                      {section.title}
                    </h3>
                  )}
                  {section.topics && section.topics.length > 0 && (
                    <ul className="grid gap-2.5 sm:grid-cols-2">
                      {section.topics.map((topic, j) => (
                        <li key={j} className="flex items-start gap-2.5">
                          <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                          <span className="text-sm text-gray-600">{topic}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Curriculum */}
        {course.modules && course.modules.length > 0 && (
          <section className="mb-14">
            <h2 className="mb-5 text-2xl font-bold text-gray-900">
              Course curriculum
            </h2>
            <div className="overflow-hidden rounded-xl border border-gray-200">
              {course.modules.map((mod, i) => (
                <div
                  key={mod._id}
                  className={`flex items-center justify-between px-5 py-4 ${
                    i !== 0 ? "border-t border-gray-100" : ""
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xs font-semibold text-gray-500">
                      {i + 1}
                    </span>
                    <span className="text-sm font-medium text-gray-800">
                      {mod.title}
                    </span>
                  </div>
                  {mod.lessonCount != null && (
                    <span className="ml-4 shrink-0 text-xs text-gray-400">
                      {mod.lessonCount} lesson{mod.lessonCount !== 1 ? "s" : ""}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Instructor */}
        {course.instructor && (
          <section className="mb-14">
            <h2 className="mb-6 text-2xl font-bold text-gray-900">
              Your instructor
            </h2>
            <div className="flex items-start gap-5">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full bg-gray-100 ring-2 ring-gray-200">
                {course.instructor.photo ? (
                  <Image
                    src={urlFor(course.instructor.photo)
                      .width(128)
                      .height(128)
                      .fit("crop")
                      .url()}
                    alt={course.instructor.name ?? ""}
                    fill
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-lg font-bold text-gray-400">
                    {course.instructor.name?.[0] ?? "?"}
                  </div>
                )}
              </div>
              <div className="flex-1">
                <p className="text-base font-semibold text-gray-900">
                  {course.instructor.name}
                </p>
                {course.instructor.description &&
                  course.instructor.description.length > 0 && (
                    <div className="mt-2">
                      <PortableText
                        value={course.instructor.description}
                        components={richTextComponents}
                      />
                    </div>
                  )}
              </div>
            </div>
          </section>
        )}
      </div>

      {/* ── Enroll CTA ────────────────────────────────────────── */}
      {isOpen && (
        <section className="bg-gray-950 py-20">
          <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
            <p className="text-xs font-semibold uppercase tracking-widest text-gray-500">
              Ready to begin?
            </p>
            <h2 className="mt-3 text-4xl font-bold tracking-tight text-white">
              {course.title}
            </h2>
            <div className="mt-4 flex items-center justify-center gap-3">
              {originalLabel && (
                <span className="text-base text-gray-500 line-through">
                  {originalLabel}
                </span>
              )}
              <span
                className={`text-2xl font-bold ${
                  isFree ? "text-emerald-400" : "text-white"
                }`}
              >
                {priceLabel}
              </span>
            </div>
            <Link
              href={`/enroll/${course.slug?.current ?? ""}`}
              className="mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-8 py-4 text-sm font-semibold text-gray-900 transition-colors hover:bg-gray-100"
            >
              <Unlock className="h-4 w-4" />
              Enroll Now
            </Link>
            {course.enrollmentPeriod && (
              <p className="mt-3 text-xs text-gray-600">
                {course.enrollmentPeriod} month
                {course.enrollmentPeriod !== 1 ? "s" : ""} of full access
              </p>
            )}
          </div>
        </section>
      )}
    </div>
  )
}
