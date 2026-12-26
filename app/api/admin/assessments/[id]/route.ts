import { asTeacher } from "@/lib/assessments/http"
import { AssessmentError } from "@/lib/assessments/error"
import {
  deleteAssessment,
  getAssessmentForEdit,
  updateAssessment,
} from "@/lib/assessments/server"
import { parseAssessmentInput } from "@/lib/assessments/validate"

type Context = { params: Promise<{ id: string }> }

export async function GET(_req: Request, { params }: Context) {
  const { id } = await params
  return asTeacher(() => getAssessmentForEdit(id))
}

export async function PUT(req: Request, { params }: Context) {
  const { id } = await params
  return asTeacher(async () => {
    const parsed = parseAssessmentInput(await req.json().catch(() => null))
    if ("error" in parsed) throw new AssessmentError(parsed.error, 400)
    await updateAssessment(id, parsed.data)
    return { id }
  })
}

export async function DELETE(_req: Request, { params }: Context) {
  const { id } = await params
  return asTeacher(async () => {
    await deleteAssessment(id)
    return { success: true }
  })
}
