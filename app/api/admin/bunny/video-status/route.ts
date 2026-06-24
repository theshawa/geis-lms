import { type NextRequest, NextResponse } from "next/server"

// Bunny Stream video status codes
// 0 = Created  1 = Uploaded  2 = Processing  3 = Transcoding  4 = Finished  5 = Error  6 = UploadFailed
export type BunnyVideoStatus = 0 | 1 | 2 | 3 | 4 | 5 | 6

export async function GET(req: NextRequest) {
  const videoId   = req.nextUrl.searchParams.get("videoId")
  const libraryId = req.nextUrl.searchParams.get("libraryId")
  const apiKey    = process.env.BUNNY_STREAM_API_KEY

  if (!videoId || !libraryId)  return NextResponse.json({ error: "Missing videoId or libraryId" }, { status: 400 })
  if (!apiKey)                 return NextResponse.json({ error: "Bunny API key not configured" }, { status: 500 })

  const res = await fetch(
    `https://video.bunnycdn.com/library/${libraryId}/videos/${videoId}`,
    { headers: { AccessKey: apiKey }, next: { revalidate: 0 } }
  )

  if (!res.ok) {
    return NextResponse.json({ error: `Bunny API error: ${res.status}` }, { status: res.status })
  }

  const data = await res.json() as { status: BunnyVideoStatus; thumbnailFileName?: string }
  return NextResponse.json({ status: data.status })
}
