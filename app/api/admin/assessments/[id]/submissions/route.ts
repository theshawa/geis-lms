import { asTeacher } from "@/lib/assessments/http"
import { listSubmissions } from "@/lib/assessments/server"

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  return asTeacher(async () => ({ submissions: await listSubmissions(id) }))
}
