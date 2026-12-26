import { UploadIcon } from "@sanity/icons"
import { Button, Flex, Text } from "@sanity/ui"
import { useRef, useState } from "react"

import { AUDIO_TYPES, MAX_AUDIO_MB } from "../../../lib/assessments/audio-rules"
import { uploadAudio } from "./upload"

const ACCEPT = Object.keys(AUDIO_TYPES)
  .map((extension) => `.${extension}`)
  .join(",")

export function AudioUploadButton({
  text,
  onUploaded,
  onUploading,
}: {
  text: string
  onUploaded: (path: string, file: File) => void
  onUploading: (active: boolean) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [percent, setPercent] = useState<number | null>(null)
  const [error, setError] = useState("")

  async function upload(file: File) {
    setError("")
    setPercent(0)
    onUploading(true)
    try {
      onUploaded(await uploadAudio(file, setPercent), file)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setPercent(null)
      onUploading(false)
    }
  }

  return (
    <Flex align="center" gap={3} wrap="wrap">
      <input
        ref={input}
        type="file"
        accept={ACCEPT}
        hidden
        aria-label={text}
        onChange={(e) => {
          const file = e.currentTarget.files?.[0]
          // Lets the same file be chosen again after an error
          e.currentTarget.value = ""
          if (file) void upload(file)
        }}
      />
      <Button
        mode="ghost"
        icon={UploadIcon}
        text={percent === null ? text : `Uploading… ${percent}%`}
        fontSize={1}
        padding={3}
        disabled={percent !== null}
        onClick={() => input.current?.click()}
      />
      {error ? (
        <Text size={1} role="alert" style={{ color: "#c0392b" }}>
          {error}
        </Text>
      ) : (
        <Text size={1} muted>
          MP3, M4A or WAV, up to {MAX_AUDIO_MB} MB
        </Text>
      )}
    </Flex>
  )
}
