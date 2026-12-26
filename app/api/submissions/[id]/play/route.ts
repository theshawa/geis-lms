import { asStudent } from "@/lib/assessments/http"
import { playClip } from "@/lib/assessments/server"

// Body: { clipId }. Uses up one play and returns a link to the audio.
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  return asStudent(async (user) => {
    const body = await req.json().catch(() => null)
    return playClip(user.uid, id, body?.clipId)
  })
}
