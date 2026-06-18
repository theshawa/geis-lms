"use client"

import Image from "next/image"
import Link from "next/link"
import { useMemo, useState } from "react"
import { BookOpen, Layers, Lock, Unlock } from "lucide-react"
import { urlFor } from "@/sanity/lib/image"
import Nav from "./nav"

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type CourseImage = any

type CoursePrice = {
  isFree?: boolean
  amount?: number
  discountedAmount?: number
}

type Course = {
  _id: string
  title?: string
  slug?: { current?: string }
  poster?: CourseImage
  courseCategory?: { title?: string }
  instructor?: { name?: string }
  price?: CoursePrice
  enrollmentOpen?: boolean
  enrollmentPeriod?: number
  moduleCount?: number
  lessonCount?: number
}

function formatPrice(amount: number) {
  return `LKR ${amount.toLocaleString("en-US", { minimumFractionDigits: 0 })}`
}

function CourseCard({ course }: { course: Course }) {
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

  return (
    <Link
      href={`/courses/${course.slug?.current ?? ""}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
    >
      {/* Poster */}
      <div className="relative aspect-video overflow-hidden bg-gray-100">
        {course.poster ? (
          <Image
            src={urlFor(course.poster).width(640).height(360).fit("crop").url()}
            alt={course.title ?? ""}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <BookOpen className="h-10 w-10 text-gray-300" />
          </div>
        )}
        {course.courseCategory?.title && (
          <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-semibold text-gray-700 shadow-sm backdrop-blur-sm">
            {course.courseCategory.title}
          </span>
        )}
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-sm font-semibold leading-snug text-gray-900 group-hover:text-gray-600">
          {course.title}
        </h3>

        {course.instructor?.name && (
          <p className="mt-1 text-xs text-gray-400">by {course.instructor.name}</p>
        )}

        {(!!course.moduleCount || !!course.lessonCount) && (
          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-gray-400">
            {!!course.moduleCount && (
              <span className="flex items-center gap-1">
                <Layers className="h-3.5 w-3.5" />
                {course.moduleCount} module{course.moduleCount !== 1 ? "s" : ""}
              </span>
            )}
            {!!course.lessonCount && (
              <span className="flex items-center gap-1">
                <BookOpen className="h-3.5 w-3.5" />
                {course.lessonCount} lesson{course.lessonCount !== 1 ? "s" : ""}
              </span>
            )}
          </div>
        )}

        {/* Price + enrollment */}
        <div className="mt-auto flex items-end justify-between pt-4">
          <div>
            {originalLabel && (
              <p className="text-xs text-gray-400 line-through">{originalLabel}</p>
            )}
            <p
              className={`text-base font-bold ${
                !price || price.isFree ? "text-emerald-600" : "text-gray-900"
              }`}
            >
              {priceLabel}
            </p>
          </div>

          <span
            className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${
              isOpen ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500"
            }`}
          >
            {isOpen ? <Unlock className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
            {isOpen ? "Enroll" : "Closed"}
          </span>
        </div>
      </div>
    </Link>
  )
}

export default function CoursesPage({ courses }: { courses: Course[] }) {
  const categories = useMemo(() => {
    const cats = new Set(
      courses
        .map((c) => c.courseCategory?.title)
        .filter((t): t is string => Boolean(t)),
    )
    return ["All", ...Array.from(cats)]
  }, [courses])

  const [active, setActive] = useState("All")

  const filtered = useMemo(
    () =>
      active === "All"
        ? courses
        : courses.filter((c) => c.courseCategory?.title === active),
    [courses, active],
  )

  return (
    <div className="min-h-screen bg-white">
      <Nav />

      {/* ── Hero ────────────────────────────────────────────── */}
      <section className="border-b border-gray-100 bg-neutral-50 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-gray-400">
            Library
          </p>
          <h1 className="mt-2 text-5xl font-bold tracking-tight text-gray-900 sm:text-6xl">
            Courses
          </h1>
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-gray-500">
            Master English with expertly crafted courses for school students and
            lifelong learners — from grammar and writing to exam preparation.
          </p>
          <p className="mt-2 text-sm text-gray-400">
            {courses.length} course{courses.length !== 1 ? "s" : ""} available
          </p>
        </div>
      </section>

      {/* ── Content ─────────────────────────────────────────── */}
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Category filters */}
        <div
          className="flex items-center gap-2 overflow-x-auto pb-1"
          style={{ scrollbarWidth: "none" }}
        >
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActive(cat)}
              className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium transition-all duration-150 ${
                active === cat
                  ? "bg-gray-900 text-white shadow-sm"
                  : "border border-gray-200 bg-white text-gray-600 hover:border-gray-400 hover:text-gray-900"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Result count when filtering */}
        {active !== "All" && (
          <p className="mt-4 text-sm text-gray-400">
            {filtered.length} course{filtered.length !== 1 ? "s" : ""} in{" "}
            <span className="font-medium text-gray-700">{active}</span>
          </p>
        )}

        {/* Grid / empty state */}
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center py-24 text-center">
            <BookOpen className="mb-4 h-12 w-12 text-gray-200" />
            <p className="text-base font-medium text-gray-400">
              No courses in this category yet.
            </p>
            <button
              onClick={() => setActive("All")}
              className="mt-4 text-sm font-medium text-gray-900 underline underline-offset-4"
            >
              View all courses
            </button>
          </div>
        ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((course) => (
              <CourseCard key={course._id} course={course} />
            ))}
          </div>
        )}
      </main>

      {/* ── CTA ─────────────────────────────────────────────── */}
      <section className="mt-20 bg-gray-950 py-24">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-gray-500">
            Get started
          </p>
          <h2 className="mt-3 text-4xl font-bold tracking-tight text-white">
            Start learning English with John Doe
          </h2>
          <p className="mx-auto mt-4 max-w-md text-lg text-gray-400">
            Join students who are building confidence and excelling in English —
            from school exams to everyday communication.
          </p>
          <Link
            href="/signup"
            className="mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-7 py-3.5 text-sm font-semibold text-gray-900 transition-colors hover:bg-gray-100"
          >
            Start your journey
          </Link>
        </div>
      </section>
    </div>
  )
}
