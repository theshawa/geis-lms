import "server-only"

import { adminDb } from "@/lib/firebase/admin"

/** True if the student has an active, unexpired enrollment for the course */
export async function hasActiveEnrollment(uid: string, courseId: string) {
  const snap = await adminDb
    .collection("enrollments")
    .where("studentId", "==", uid)
    .where("courseId", "==", courseId)
    .where("status", "==", "active")
    .get()
  const now = Date.now()
  return snap.docs.some((doc) => {
    const expiresAt = doc.get("expiresAt") as string | undefined
    return !expiresAt || Date.parse(expiresAt) > now
  })
}
