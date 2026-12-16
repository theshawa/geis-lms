/**
 * Extracts the 11-character video ID from a YouTube URL.
 * Supports watch, youtu.be, embed, shorts and live URLs (unlisted videos
 * use the same formats as public ones).
 */
export function getYouTubeId(url?: string | null): string | null {
  if (!url) return null
  let u: URL
  try {
    u = new URL(url.trim())
  } catch {
    return null
  }
  const host = u.hostname.replace(/^www\.|^m\./, "")
  let id: string | null = null
  if (host === "youtu.be") {
    id = u.pathname.split("/")[1] ?? null
  } else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (u.pathname === "/watch") id = u.searchParams.get("v")
    else {
      const m = u.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/?]+)/)
      id = m?.[1] ?? null
    }
  }
  return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null
}

export function isYouTubeUrl(url?: string | null): boolean {
  return getYouTubeId(url) !== null
}
