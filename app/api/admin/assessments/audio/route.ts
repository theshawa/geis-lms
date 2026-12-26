import { startAudioUpload } from "@/lib/assessments/audio"
import { asTeacher } from "@/lib/assessments/http"

// Body: { name, size }. Returns the address the browser uploads the file to.
export async function POST(req: Request) {
  return asTeacher(async () =>
    startAudioUpload(
      await req.json().catch(() => null),
      req.headers.get("origin")
    )
  )
}
