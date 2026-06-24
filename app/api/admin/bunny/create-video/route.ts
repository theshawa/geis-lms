import { createHash } from "crypto"
import { type NextRequest, NextResponse } from "next/server"

export async function POST(req: NextRequest) {
  const libraryId = process.env.BUNNY_STREAM_LIBRARY_ID
  const apiKey    = process.env.BUNNY_STREAM_API_KEY

  if (!libraryId || !apiKey) {
    return NextResponse.json({ error: "Bunny Stream not configured" }, { status: 500 })
  }

  const { title, fileSize } = await req.json() as { title?: string; fileSize?: number }

  // 1. Create a video object in Bunny Stream
  const createRes = await fetch(
    `https://video.bunnycdn.com/library/${libraryId}/videos`,
    {
      method: "POST",
      headers: { AccessKey: apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({ title: title ?? "Untitled" }),
    }
  )

  if (!createRes.ok) {
    const text = await createRes.text()
    return NextResponse.json({ error: `Bunny create failed: ${text}` }, { status: 502 })
  }

  const video = await createRes.json() as { guid: string }
  const videoId = video.guid

  // 2. Generate TUS auth signature (expires in 1 hour)
  const expirationTime = Math.floor(Date.now() / 1000) + 3600
  const signature = createHash("sha256")
    .update(libraryId + apiKey + expirationTime + videoId)
    .digest("hex")

  return NextResponse.json({
    videoId,
    libraryId,
    fileSize: fileSize ?? null,
    tusEndpoint: "https://video.bunnycdn.com/tusupload",
    authorizationSignature: signature,
    authorizationExpire: expirationTime,
  })
}
