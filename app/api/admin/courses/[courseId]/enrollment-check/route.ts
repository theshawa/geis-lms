import { type NextRequest, NextResponse } from "next/server"
import { adminDb } from "@/lib/firebase/admin"
import { getTeacher } from "@/lib/firebase/session"

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  if (!(await getTeacher())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { courseId } = await params

  const [activeSnap, pendingSnap] = await Promise.all([
    adminDb.collection("enrollments").where("courseId", "==", courseId).where("status", "==", "active").get(),
    adminDb.collection("enrollments").where("courseId", "==", courseId).where("status", "==", "pending").get(),
  ])

  return NextResponse.json({ activeCount: activeSnap.size, pendingCount: pendingSnap.size })
}
