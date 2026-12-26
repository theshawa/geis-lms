import "server-only"

import { randomUUID } from "crypto"

import { adminStorage } from "@/lib/firebase/admin"
import { AUDIO_TYPES, MAX_AUDIO_MB } from "./audio-rules"
import { AssessmentError } from "./error"
import type { AudioClip } from "./types"

const MAX_BYTES = MAX_AUDIO_MB * 1024 * 1024
// Long enough to pause and come back during a quiz
const LINK_LIFETIME_MS = 6 * 60 * 60 * 1000

const file = (path: string) => adminStorage.bucket().file(path)

const isMissing = (err: unknown) =>
  Number((err as { code?: unknown }).code) === 404

/**
 * Prepares an upload that goes from the browser straight to Firebase Storage,
 * because hosts limit how large a request to this app may be.
 */
export async function startAudioUpload(input: unknown, origin: string | null) {
  const { name, size } = (input ?? {}) as { name?: unknown; size?: unknown }
  const extension =
    typeof name === "string" ? name.split(".").pop()!.toLowerCase() : ""
  if (!Object.hasOwn(AUDIO_TYPES, extension))
    throw new AssessmentError("Choose an MP3, M4A or WAV file.", 400)
  if (typeof size !== "number" || !Number.isInteger(size) || size <= 0)
    throw new AssessmentError("This file is empty.", 400)
  if (size > MAX_BYTES)
    throw new AssessmentError(
      `The file is too large (maximum ${MAX_AUDIO_MB} MB).`,
      400
    )

  const path = `assessments/audio/${randomUUID()}.${extension}`
  const contentType = AUDIO_TYPES[extension]
  try {
    const [uploadUrl] = await file(path).createResumableUpload({
      // Storage only accepts the upload from a browser on this origin
      origin: origin ?? undefined,
      metadata: { contentType, contentLength: size },
    })
    return { path, uploadUrl, contentType }
  } catch (err) {
    if (isMissing(err))
      throw new AssessmentError(
        "Audio storage is not set up yet. Turn on Storage in the Firebase console, then try again.",
        503
      )
    throw err
  }
}

/** Makes sure every clip was really uploaded before a quiz refers to it */
export async function checkAudio(clips: AudioClip[]) {
  await Promise.all(
    clips.map(async (clip) => {
      const again = `“${clip.title}” did not upload properly. Upload it again.`
      try {
        const [metadata] = await file(clip.path).getMetadata()
        const size = Number(metadata.size)
        if (!size || size > MAX_BYTES) throw new AssessmentError(again, 400)
      } catch (err) {
        if (isMissing(err)) throw new AssessmentError(again, 400)
        throw err
      }
    })
  )
}

export async function audioUrl(path: string) {
  const [url] = await file(path).getSignedUrl({
    version: "v4",
    action: "read",
    expires: Date.now() + LINK_LIFETIME_MS,
  })
  return url
}

/** A leftover file is harmless, so a failure here must not fail the request */
export async function deleteAudio(clips: AudioClip[]) {
  await Promise.all(
    clips.map((clip) =>
      file(clip.path)
        .delete({ ignoreNotFound: true })
        .catch((err) => console.error("[assessments] audio not deleted", err))
    )
  )
}
