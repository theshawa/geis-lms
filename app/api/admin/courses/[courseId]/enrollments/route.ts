import { type NextRequest, NextResponse } from "next/server"
import { adminDb } from "@/lib/firebase/admin"
import { getTeacher } from "@/lib/firebase/session"

// DELETE /api/admin/courses/[courseId]/enrollments
// Deletes all Firestore enrollment documents for the given course.
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  if (!(await getTeacher())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { courseId } = await params

  const snap = await adminDb
    .collection("enrollments")
    .where("courseId", "==", courseId)
    .get()

  if (snap.empty) return NextResponse.json({ deleted: 0 })

  // Firestore batch allows max 500 ops per commit
  const BATCH_SIZE = 500
  let deleted = 0

  for (let i = 0; i < snap.docs.length; i += BATCH_SIZE) {
    const batch = adminDb.batch()
    snap.docs.slice(i, i + BATCH_SIZE).forEach((doc) => batch.delete(doc.ref))
    await batch.commit()
    deleted += Math.min(BATCH_SIZE, snap.docs.length - i)
  }

  return NextResponse.json({ deleted })
}

// GET /api/admin/courses/[courseId]/enrollments
// Returns the total enrollment count for a course (all statuses).
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  if (!(await getTeacher())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { courseId } = await params

  const snap = await adminDb
    .collection("enrollments")
    .where("courseId", "==", courseId)
    .get()

  return NextResponse.json({ total: snap.size })
}
