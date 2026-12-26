import { asTeacher } from "@/lib/assessments/http"
import { AssessmentError } from "@/lib/assessments/error"
import { createAssessment, listAssessments } from "@/lib/assessments/server"
import { parseAssessmentInput } from "@/lib/assessments/validate"

export async function GET() {
  return asTeacher(async () => ({ assessments: await listAssessments() }))
}

export async function POST(req: Request) {
  return asTeacher(async () => {
    const parsed = parseAssessmentInput(await req.json().catch(() => null))
    if ("error" in parsed) throw new AssessmentError(parsed.error, 400)
    return { id: await createAssessment(parsed.data) }
  })
}
