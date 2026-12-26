import { TrashIcon } from "@sanity/icons"
import { Box, Button, Card, Flex, Grid, Stack, TextInput } from "@sanity/ui"
import { useState, type ReactNode } from "react"

import { plural } from "../../../lib/assessments/format"
import type { AudioClip } from "../../../lib/assessments/types"
import { AudioUploadButton } from "./AudioUploadButton"
import { Field } from "./Field"

/** One audio clip with its questions, which are passed as children */
export function ClipCard({
  clip,
  url,
  questionCount,
  locked,
  onChange,
  onReplace,
  onUploading,
  onRemove,
  children,
}: {
  clip: AudioClip
  url: string | undefined
  questionCount: number
  locked: boolean
  onChange: (changes: Partial<AudioClip>) => void
  onReplace: (path: string, file: File) => void
  onUploading: (active: boolean) => void
  onRemove: () => void
  children: ReactNode
}) {
  const [confirming, setConfirming] = useState(false)

  return (
    <Card padding={4} radius={2} border data-testid="clip">
      <Stack space={4}>
        <audio
          controls
          preload="metadata"
          src={url}
          aria-label={clip.title}
          style={{ width: "100%" }}
        />
        <Grid columns={[1, 2]} gap={4}>
          <Field label="Audio title (students see this)">
            {(id) => (
              <TextInput
                id={id}
                value={clip.title}
                onChange={(e) => onChange({ title: e.currentTarget.value })}
              />
            )}
          </Field>
          <Field label="Plays allowed (empty for no limit)">
            {(id) => (
              <TextInput
                id={id}
                type="number"
                min={1}
                max={20}
                value={clip.maxPlays ?? ""}
                onChange={(e) =>
                  onChange({
                    maxPlays: e.currentTarget.value
                      ? Number(e.currentTarget.value)
                      : null,
                  })
                }
              />
            )}
          </Field>
        </Grid>
        {!locked && (
          <Flex align="center" gap={3} wrap="wrap">
            <Box flex={1}>
              <AudioUploadButton
                text="Replace audio"
                onUploaded={onReplace}
                onUploading={onUploading}
              />
            </Box>
            <Button
              mode="bleed"
              tone="critical"
              icon={TrashIcon}
              text={
                confirming
                  ? `Remove audio and ${plural(questionCount, "question")}`
                  : "Remove"
              }
              fontSize={1}
              padding={3}
              onBlur={() => setConfirming(false)}
              onClick={() =>
                questionCount > 0 && !confirming
                  ? setConfirming(true)
                  : onRemove()
              }
            />
          </Flex>
        )}
        {children}
      </Stack>
    </Card>
  )
}
