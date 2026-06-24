"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { BookOpen, CheckCircle, Clock, Layers, XCircle } from "lucide-react"
import { urlFor } from "@/sanity/lib/image"
import EnrollModal from "./enroll-modal"
import { useEnrollment } from "@/app/(public)/_components/enrollments-context"

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type CourseImage = any

export type CourseCardData = {
  _id: string
  title?: string
  slug?: { current?: string }
  poster?: CourseImage
  courseCategory?: { title?: string; slug?: string }
  isFree?: boolean
  enrollmentPeriod?: number | null
  moduleCount?: number
  lessonCount?: number
}

type EnrollBadgeProps = {
  status: "pending" | "active" | "rejected" | "expired" | "cancelled"
}

function EnrollBadge({ status }: EnrollBadgeProps) {
  const config = {
    pending: {
      icon: <Clock className="h-3 w-3" />,
      label: "Pending Review",
      cls: "bg-amber-100 text-amber-700",
    },
    active: {
      icon: <CheckCircle className="h-3 w-3" />,
      label: "Enrolled",
      cls: "bg-emerald-100 text-emerald-700",
    },
    rejected: {
      icon: <XCircle className="h-3 w-3" />,
      label: "Not Approved",
      cls: "bg-red-100 text-red-600",
    },
    expired: {
      icon: <Clock className="h-3 w-3" />,
      label: "Access Expired",
      cls: "bg-slate-100 text-slate-500",
    },
    cancelled: {
      icon: <XCircle className="h-3 w-3" />,
      label: "Cancelled",
      cls: "bg-slate-100 text-slate-500",
    },
  }
  const { icon, label, cls } = config[status]
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold ${cls}`}>
      {icon}
      {label}
    </span>
  )
}

export default function CourseCard({ course }: { course: CourseCardData }) {
  const [enrollOpen, setEnrollOpen] = useState(false)
  const enrollment = useEnrollment(course._id)
  const canReEnroll = enrollment?.status === "cancelled" || enrollment?.status === "expired"

  const isFree = course.isFree ?? false
  const categorySlug = course.courseCategory?.slug ?? ""
  const courseSlug = course.slug?.current ?? ""
  const courseHref = `/courses/${categorySlug}/${courseSlug}`

  const modalCourse = {
    _id: course._id,
    title: course.title ?? "",
    slug: courseSlug,
    isFree,
    enrollmentPeriod: course.enrollmentPeriod ?? null,
  }

  return (
    <>
      <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-400">
        {/* Poster — links to course detail */}
        <Link href={courseHref} className="relative block aspect-video overflow-hidden bg-slate-100">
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
              <BookOpen className="h-10 w-10 text-slate-300" />
            </div>
          )}
        </Link>

        {/* Body */}
        <div className="flex flex-1 flex-col p-5">
          {course.courseCategory?.title && (
            <span className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
              {course.courseCategory.title}
            </span>
          )}

          <Link href={courseHref}>
            <h3 className="text-sm font-semibold leading-snug text-slate-900 transition-colors hover:text-slate-600">
              {course.title}
            </h3>
          </Link>

          {(!!course.moduleCount || !!course.lessonCount) && (
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-400">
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

          {/* Enroll area */}
          <div className="mt-auto pt-4">
            {enrollment && !canReEnroll ? (
              <EnrollBadge status={enrollment.status} />
            ) : (
              <button
                onClick={() => setEnrollOpen(true)}
                className={`inline-flex items-center rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  isFree
                    ? "bg-emerald-500 text-white hover:bg-emerald-600"
                    : "bg-slate-900 text-white hover:bg-slate-700"
                }`}
              >
                {isFree ? "Enroll Free" : "Enroll"}
              </button>
            )}
          </div>
        </div>
      </div>

      <EnrollModal
        course={modalCourse}
        isOpen={enrollOpen}
        onClose={() => setEnrollOpen(false)}
      />
    </>
  )
}
