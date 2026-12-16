"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react"
import type { User } from "firebase/auth"

export type EnrollmentStatus = "pending" | "active" | "rejected" | "expired" | "cancelled"

export type UserEnrollment = {
  id: string
  courseId: string
  courseTitle: string
  courseSlug: string
  categorySlug?: string
  status: EnrollmentStatus
  requestedAt: string | null
  expiresAt: string | null
  rejectionReason: string | null
}

type EnrollmentsCtx = {
  enrollments: UserEnrollment[]
  getEnrollment: (courseId: string) => UserEnrollment | undefined
  refresh: () => void
}

const EnrollmentsContext = createContext<EnrollmentsCtx>({
  enrollments: [],
  getEnrollment: () => undefined,
  refresh: () => {},
})

export function useEnrollments() {
  return useContext(EnrollmentsContext)
}

export function useEnrollment(courseId: string) {
  return useEnrollments().getEnrollment(courseId)
}

export function EnrollmentsProvider({
  user,
  children,
}: {
  user: User | null | undefined
  children: React.ReactNode
}) {
  const [enrollments, setEnrollments] = useState<UserEnrollment[]>([])

  const load = useCallback(async () => {
    if (user === undefined) return
    if (user === null) { setEnrollments([]); return }
    try {
      const res = await fetch("/api/enrollments")
      if (!res.ok) return
      const data = await res.json()
      setEnrollments(data.enrollments ?? [])
    } catch {
      // silent — stale data is fine
    }
  }, [user])

  useEffect(() => { void load() }, [load])

  const getEnrollment = useCallback(
    (courseId: string) => enrollments.find((e) => e.courseId === courseId),
    [enrollments]
  )

  return (
    <EnrollmentsContext.Provider
      value={{ enrollments, getEnrollment, refresh: load }}
    >
      {children}
    </EnrollmentsContext.Provider>
  )
}
