"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { set, unset, type ObjectInputProps, type FormPatch } from "sanity"
import {
  Badge,
  Box,
  Button,
  Card,
  Flex,
  Label,
  Spinner,
  Stack,
  Text,
  TextInput,
} from "@sanity/ui"
import { UploadIcon, TrashIcon, WarningOutlineIcon } from "@sanity/icons"
import * as tus from "tus-js-client"

// Bunny status codes: 0=Created 1=Uploaded 2=Processing 3=Transcoding 4=Finished 5=Error 6=UploadFailed
type BunnyStatus = 0 | 1 | 2 | 3 | 4 | 5 | 6

interface BunnyVideoValue {
  _type?:            string
  title?:            string
  videoId?:          string
  libraryId?:        number
  processingStatus?: string  // "processing" | "ready" | "error"
  duration?:         number
  isHidden?:         boolean
}

type UploadPhase =
  | { phase: "idle" }
  | { phase: "creating" }
  | { phase: "uploading"; progress: number }
  | { phase: "processing" }
  | { phase: "ready" }
  | { phase: "error"; message: string }

const POLL_INTERVAL_MS = 5000

function bunnyStatusToPhase(status: BunnyStatus): "processing" | "ready" | "error" {
  if (status === 4)                        return "ready"
  if (status === 5 || status === 6)        return "error"
  return "processing"
}

export function BunnyVideoInput(props: ObjectInputProps) {
  const { value, onChange } = props as {
    value?: BunnyVideoValue
    onChange: (patches: FormPatch | FormPatch[]) => void
  }

  // ── Local state ──────────────────────────────────────────────────────────

  const [phase, setPhase]   = useState<UploadPhase>(() => {
    if (!value?.videoId) return { phase: "idle" }
    if (value.processingStatus === "ready")      return { phase: "ready" }
    if (value.processingStatus === "error")      return { phase: "error", message: "Processing failed on Bunny Stream." }
    if (value.processingStatus === "processing") return { phase: "processing" }
    // videoId exists but no saved status — need to poll
    return { phase: "processing" }
  })

  const [title,    setTitle]    = useState(value?.title    ?? "")
  const [duration, setDuration] = useState(String(value?.duration ?? ""))

  const fileRef    = useRef<HTMLInputElement>(null)
  const tusRef     = useRef<tus.Upload | null>(null)
  const pollRef    = useRef<ReturnType<typeof setTimeout> | null>(null)
  const mountedRef = useRef(true)

  // Sync title/duration when value changes externally
  useEffect(() => {
    setTitle(value?.title    ?? "")
    setDuration(String(value?.duration ?? ""))
  }, [value?.title, value?.duration])

  // ── Polling ──────────────────────────────────────────────────────────────

  const pollStatus = useCallback(async (videoId: string, libraryId: number) => {
    if (!mountedRef.current) return
    try {
      const res  = await fetch(`/api/admin/bunny/video-status?videoId=${videoId}&libraryId=${libraryId}`)
      const data = await res.json() as { status?: BunnyStatus; error?: string }

      if (!mountedRef.current) return

      if (!res.ok || data.status === undefined) {
        // Transient error — keep polling
        pollRef.current = setTimeout(() => void pollStatus(videoId, libraryId), POLL_INTERVAL_MS)
        return
      }

      const derived = bunnyStatusToPhase(data.status)

      if (derived === "ready") {
        setPhase({ phase: "ready" })
        onChange([set("ready", ["processingStatus"])])
      } else if (derived === "error") {
        setPhase({ phase: "error", message: "Bunny Stream processing failed. Please re-upload the video." })
        onChange([set("error", ["processingStatus"])])
      } else {
        // Still processing — poll again
        pollRef.current = setTimeout(() => void pollStatus(videoId, libraryId), POLL_INTERVAL_MS)
      }
    } catch {
      if (mountedRef.current) {
        pollRef.current = setTimeout(() => void pollStatus(videoId, libraryId), POLL_INTERVAL_MS)
      }
    }
  }, [onChange])

  // Start polling on mount if videoId exists and not yet ready/error
  useEffect(() => {
    mountedRef.current = true
    if (
      value?.videoId &&
      value?.libraryId &&
      phase.phase === "processing"
    ) {
      void pollStatus(value.videoId, value.libraryId)
    }
    return () => {
      mountedRef.current = false
      if (pollRef.current) clearTimeout(pollRef.current)
      tusRef.current?.abort()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ── Patch helpers ────────────────────────────────────────────────────────

  function handleTitleBlur()    { onChange([set(title, ["title"])]) }
  function handleDurationBlur() {
    const n = parseFloat(duration)
    if (!isNaN(n) && n >= 0) onChange([set(n, ["duration"])])
  }

  // ── Upload ───────────────────────────────────────────────────────────────

  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return

      const videoTitle = title || file.name.replace(/\.[^.]+$/, "")
      if (!title) {
        setTitle(videoTitle)
        onChange([set(videoTitle, ["title"])])
      }

      setPhase({ phase: "creating" })

      try {
        const res = await fetch("/api/admin/bunny/create-video", {
          method:  "POST",
          headers: { "Content-Type": "application/json" },
          body:    JSON.stringify({ title: videoTitle, fileSize: file.size }),
        })

        if (!res.ok) {
          const err = await res.json() as { error?: string }
          setPhase({ phase: "error", message: err.error ?? "Failed to initialise upload" })
          return
        }

        const { videoId, libraryId, tusEndpoint, authorizationSignature, authorizationExpire } =
          await res.json() as {
            videoId: string; libraryId: string
            tusEndpoint: string; authorizationSignature: string; authorizationExpire: number
          }

        // Persist IDs and mark as processing immediately
        onChange([
          set(videoId,          ["videoId"]),
          set(Number(libraryId), ["libraryId"]),
          set("processing",     ["processingStatus"]),
        ])

        setPhase({ phase: "uploading", progress: 0 })

        const upload = new tus.Upload(file, {
          endpoint:    tusEndpoint,
          retryDelays: [0, 3000, 5000, 10000, 20000],
          headers: {
            AuthorizationSignature: authorizationSignature,
            AuthorizationExpire:    String(authorizationExpire),
            VideoId:                videoId,
            LibraryId:              String(libraryId),
          },
          metadata: { filename: file.name, filetype: file.type },
          onProgress(bytesUploaded, bytesTotal) {
            setPhase({ phase: "uploading", progress: Math.round((bytesUploaded / bytesTotal) * 100) })
          },
          onSuccess() {
            setPhase({ phase: "processing" })
            void pollStatus(videoId, Number(libraryId))
          },
          onError(error) {
            setPhase({ phase: "error", message: String(error) })
            onChange([set("error", ["processingStatus"])])
          },
        })

        tusRef.current = upload
        upload.start()
      } catch (err) {
        setPhase({ phase: "error", message: String(err) })
      }

      if (fileRef.current) fileRef.current.value = ""
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [title, onChange, pollStatus]
  )

  function handleCancel() {
    tusRef.current?.abort()
    tusRef.current = null
    if (pollRef.current) { clearTimeout(pollRef.current); pollRef.current = null }
    setPhase({ phase: "idle" })
    onChange([unset(["videoId"]), unset(["libraryId"]), unset(["processingStatus"])])
  }

  function handleRemove() {
    handleCancel()
  }

  // ── Derived ──────────────────────────────────────────────────────────────

  const isActive = phase.phase === "creating" || phase.phase === "uploading" || phase.phase === "processing"

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <Stack space={4}>
      {/* Title */}
      <Stack space={2}>
        <Label size={0}>Title</Label>
        <TextInput
          value={title}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setTitle(e.currentTarget.value)}
          onBlur={handleTitleBlur}
          placeholder="Video title shown to students"
        />
      </Stack>

      {/* Upload / status area */}
      {value?.videoId ? (
        // ── Has videoId ─────────────────────────────────────────────────────
        <Card padding={3} radius={2} border>
          <Stack space={3}>
            {/* Row: status message (left) · badge + delete (right) */}
            <Flex align="center" gap={2}>
              <Box flex={1} style={{ minWidth: 0 }}>
                {phase.phase === "creating" && (
                  <Flex align="center" gap={2}>
                    <Spinner muted style={{ width: 14, height: 14, flexShrink: 0 }} />
                    <Text size={1} muted>Creating video slot…</Text>
                  </Flex>
                )}
                {phase.phase === "uploading" && (
                  <Flex align="center" gap={2}>
                    <Spinner muted style={{ width: 14, height: 14, flexShrink: 0 }} />
                    <Text size={1} muted>
                      Uploading… {(phase as { phase: "uploading"; progress: number }).progress}%
                    </Text>
                  </Flex>
                )}
                {phase.phase === "processing" && (
                  <Flex align="center" gap={2}>
                    <Spinner muted style={{ width: 14, height: 14, flexShrink: 0 }} />
                    <Text size={1} muted>Processing on Bunny Stream…</Text>
                  </Flex>
                )}
                {phase.phase === "ready" && (
                  <Text size={1} muted>Video ready</Text>
                )}
                {phase.phase === "error" && (
                  <Flex align="center" gap={2}>
                    <WarningOutlineIcon style={{ color: "var(--red-500, #ef4444)", flexShrink: 0 }} />
                    <Text size={1} style={{ color: "var(--red-500, #ef4444)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {(phase as { phase: "error"; message: string }).message}
                    </Text>
                  </Flex>
                )}
              </Box>

              {/* Badge + action — always on the right */}
              <Flex align="center" gap={1} style={{ flexShrink: 0 }}>
                {phase.phase === "ready" && (
                  <Badge tone="positive" fontSize={0} padding={2}>Ready</Badge>
                )}
                {(phase.phase === "processing" || phase.phase === "uploading" || phase.phase === "creating") && (
                  <Badge tone="caution" fontSize={0} padding={2}>Processing</Badge>
                )}
                {phase.phase === "error" && (
                  <Badge tone="critical" fontSize={0} padding={2}>Error</Badge>
                )}
                {isActive ? (
                  <Button
                    mode="ghost"
                    tone="critical"
                    text="Cancel"
                    fontSize={1}
                    padding={2}
                    onClick={handleCancel}
                  />
                ) : (
                  <Button
                    mode="ghost"
                    tone="critical"
                    icon={TrashIcon}
                    padding={2}
                    title="Remove video"
                    onClick={handleRemove}
                  />
                )}
              </Flex>
            </Flex>

            {/* Progress bar — only during upload */}
            {phase.phase === "uploading" && (
              <div style={{ height: 4, background: "var(--card-border-color)", borderRadius: 2, overflow: "hidden" }}>
                <div
                  style={{
                    height: "100%",
                    width: `${(phase as { phase: "uploading"; progress: number }).progress}%`,
                    background: "var(--blue-500, #3b82f6)",
                    transition: "width 0.3s ease",
                    borderRadius: 2,
                  }}
                />
              </div>
            )}
          </Stack>
        </Card>
      ) : (
        // ── No videoId ──────────────────────────────────────────────────────
        <Box>
          <input
            ref={fileRef}
            type="file"
            accept="video/*"
            style={{ display: "none" }}
            onChange={(e) => void handleFileChange(e)}
          />
          <Stack space={2}>
            {phase.phase === "error" && (
              <Card padding={3} radius={2} tone="critical">
                <Text size={1}>{(phase as { phase: "error"; message: string }).message}</Text>
              </Card>
            )}
            <Button
              icon={UploadIcon}
              text="Upload Video"
              mode="default"
              tone="primary"
              fontSize={1}
              padding={3}
              onClick={() => fileRef.current?.click()}
              disabled={phase.phase === "creating"}
            />
            <Text size={0} muted>Supports MP4, MOV, MKV. Large files are uploaded resumably.</Text>
          </Stack>
        </Box>
      )}

      {/* Duration */}
      <Stack space={2}>
        <Label size={0}>Duration (minutes)</Label>
        <TextInput
          type="number"
          value={duration}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setDuration(e.currentTarget.value)}
          onBlur={handleDurationBlur}
          placeholder="e.g. 15"
          style={{ maxWidth: 120 }}
        />
      </Stack>
    </Stack>
  )
}
