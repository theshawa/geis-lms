import { asStudent } from "@/lib/assessments/http"
import { startAttempt } from "@/lib/assessments/server"

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  return asStudent((user) => startAttempt(user.uid, id))
}
