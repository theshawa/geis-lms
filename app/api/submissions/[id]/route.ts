import { asStudent } from "@/lib/assessments/http"
import { saveAttempt } from "@/lib/assessments/server"

// Body: { answers, submit }. Used for autosave and for handing in.
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  return asStudent(async (user) => {
    const body = await req.json().catch(() => null)
    return saveAttempt(user.uid, id, body?.answers, body?.submit === true)
  })
}
