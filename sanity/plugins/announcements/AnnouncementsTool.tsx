import {
  AddIcon,
  BellIcon,
  TrashIcon,
} from "@sanity/icons"
import {
  Box,
  Button,
  Card,
  Container,
  Dialog,
  Flex,
  Heading,
  Label,
  Stack,
  Text,
  TextArea,
  TextInput,
  useToast,
} from "@sanity/ui"
import { useId, useMemo, useState } from "react"

// ── Types ──────────────────────────────────────────────────────────────────

interface Announcement {
  id: number
  title: string
  description: string
  createdAt: string
}

// ── Initial data ───────────────────────────────────────────────────────────

const INITIAL_ANNOUNCEMENTS: Announcement[] = [
  {
    id: 1,
    title: "Welcome to the new term!",
    description: "We are excited to kick off the new term. All classes will resume as scheduled. Please check your timetable for any updates and feel free to reach out if you have any questions.",
    createdAt: "2026-01-05T09:00:00Z",
  },
  {
    id: 2,
    title: "Cambridge English — Class Cancelled (Jan 18)",
    description: "Due to a public holiday, the Cambridge English class scheduled for Saturday, 18 January is cancelled. A replacement session will be announced shortly. We apologise for any inconvenience caused.",
    createdAt: "2026-01-15T14:30:00Z",
  },
  {
    id: 3,
    title: "New Study Materials: Grade 11 English",
    description: "New practice papers and video lessons have been added to the Grade 11 English course. Students can access them from the student portal under Course Materials. These cover the latest syllabus changes for the upcoming examination.",
    createdAt: "2026-02-20T11:00:00Z",
  },
  {
    id: 4,
    title: "Annual Awards Ceremony — March 15",
    description: "We are delighted to invite all students and parents to our Annual Awards Ceremony on 15 March at 4:00 PM in the main hall. Refreshments will be served. Please RSVP by 10 March to confirm your attendance.",
    createdAt: "2026-03-01T10:00:00Z",
  },
]

let nextId = INITIAL_ANNOUNCEMENTS.length + 1

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-LK", {
    day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  })
}

function RowDivider() {
  return <Box style={{ borderTop: "1px solid var(--card-border-color)" }} />
}

// ── Compose Dialog ─────────────────────────────────────────────────────────

function ComposeDialog({
  onClose,
  onSubmit,
}: {
  onClose: () => void
  onSubmit: (a: Omit<Announcement, "id" | "createdAt">) => void
}) {
  const [title, setTitle]         = useState("")
  const [description, setDesc]    = useState("")
  const [errors, setErrors]       = useState<{ title?: string; description?: string }>({})
  const titleId = useId()
  const descId  = useId()

  function handleSubmit() {
    const e: typeof errors = {}
    if (!title.trim())       e.title       = "Title is required."
    if (!description.trim()) e.description = "Description is required."
    if (Object.keys(e).length > 0) { setErrors(e); return }
    onSubmit({ title: title.trim(), description: description.trim() })
  }

  return (
    <Dialog
      id="compose-announcement-dialog"
      header="New Announcement"
      onClose={onClose}
      width={1}
      animate
      footer={
        <Box padding={3}>
          <Flex gap={2} justify="flex-end">
            <Button mode="ghost" text="Cancel" fontSize={1} padding={3} onClick={onClose} />
            <Button icon={BellIcon} tone="primary" text="Publish" fontSize={1} padding={3} onClick={handleSubmit} />
          </Flex>
        </Box>
      }
    >
      <Box padding={4}>
        <Stack space={4}>
          <Stack space={2}>
            <Label htmlFor={titleId} size={0}>Title</Label>
            <TextInput
              id={titleId}
              placeholder="Announcement title…"
              value={title}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                setTitle(e.currentTarget.value)
                setErrors((p) => ({ ...p, title: undefined }))
              }}
              customValidity={errors.title}
            />
            {errors.title && (
              <Text size={0} style={{ color: "var(--card-critical-fg-color)" }}>{errors.title}</Text>
            )}
          </Stack>

          <Stack space={2}>
            <Label htmlFor={descId} size={0}>Description</Label>
            <TextArea
              id={descId}
              placeholder="Write your announcement here…"
              value={description}
              rows={6}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => {
                setDesc(e.currentTarget.value)
                setErrors((p) => ({ ...p, description: undefined }))
              }}
              customValidity={errors.description}
            />
            {errors.description && (
              <Text size={0} style={{ color: "var(--card-critical-fg-color)" }}>{errors.description}</Text>
            )}
          </Stack>
        </Stack>
      </Box>
    </Dialog>
  )
}

// ── Delete Dialog ──────────────────────────────────────────────────────────

function DeleteDialog({
  announcement,
  onClose,
  onConfirm,
}: {
  announcement: Announcement
  onClose: () => void
  onConfirm: () => void
}) {
  return (
    <Dialog
      id="delete-announcement-dialog"
      header="Delete Announcement"
      onClose={onClose}
      width={0}
      animate
      footer={
        <Box padding={3}>
          <Flex gap={2} justify="flex-end">
            <Button mode="ghost" text="Cancel" fontSize={1} padding={3} onClick={onClose} />
            <Button tone="critical" icon={TrashIcon} text="Delete" fontSize={1} padding={3} onClick={onConfirm} />
          </Flex>
        </Box>
      }
    >
      <Box padding={4}>
        <Text size={1}>
          Delete <strong>"{announcement.title}"</strong>? This cannot be undone.
        </Text>
      </Box>
    </Dialog>
  )
}

// ── Announcement card ──────────────────────────────────────────────────────

function AnnouncementCard({
  announcement,
  onDelete,
}: {
  announcement: Announcement
  onDelete: () => void
}) {
  return (
    <Card padding={4} radius={2} shadow={1}>
      <Flex gap={3} align="flex-start">
        <Box flex={1}>
          <Stack space={3}>
            <Text size={0} muted>{formatDate(announcement.createdAt)}</Text>
            <Heading size={1}>{announcement.title}</Heading>
            <Text size={1} muted style={{ whiteSpace: "pre-wrap", lineHeight: 1.6 }}>
              {announcement.description}
            </Text>
          </Stack>
        </Box>
        <Button
          mode="bleed"
          tone="critical"
          icon={TrashIcon}
          padding={2}
          fontSize={1}
          title="Delete announcement"
          onClick={onDelete}
        />
      </Flex>
    </Card>
  )
}

// ── Main tool ──────────────────────────────────────────────────────────────

export function AnnouncementsTool() {
  const toast = useToast()

  const [announcements, setAnnouncements] = useState<Announcement[]>(INITIAL_ANNOUNCEMENTS)
  const [composeOpen, setComposeOpen]     = useState(false)
  const [deleteId, setDeleteId]           = useState<number | null>(null)

  const sorted       = useMemo(() => [...announcements].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [announcements])
  const deleteTarget = deleteId != null ? announcements.find((a) => a.id === deleteId) ?? null : null

  function handlePublish(data: Omit<Announcement, "id" | "createdAt">) {
    setAnnouncements((prev) => [...prev, { ...data, id: nextId++, createdAt: new Date().toISOString() }])
    setComposeOpen(false)
    toast.push({ title: "Announcement published", status: "success", duration: 3000 })
  }

  function handleDelete() {
    if (deleteId == null) return
    setAnnouncements((prev) => prev.filter((a) => a.id !== deleteId))
    toast.push({ title: "Announcement deleted", status: "success", duration: 3000 })
    setDeleteId(null)
  }

  return (
    <Box overflow="auto" height="fill">
      {composeOpen && <ComposeDialog onClose={() => setComposeOpen(false)} onSubmit={handlePublish} />}
      {deleteTarget && <DeleteDialog announcement={deleteTarget} onClose={() => setDeleteId(null)} onConfirm={handleDelete} />}

      <Container width={2} paddingX={4} paddingY={5}>
        <Stack space={5}>
          {/* Header */}
          <Flex align="center" justify="space-between" wrap="wrap" gap={3}>
            <Stack space={2}>
              <Heading size={3}>Announcements</Heading>
              <Text size={1} muted>
                {announcements.length} announcement{announcements.length !== 1 ? "s" : ""}
              </Text>
            </Stack>
            <Button
              icon={AddIcon}
              tone="primary"
              text="New Announcement"
              fontSize={1}
              padding={3}
              onClick={() => setComposeOpen(true)}
            />
          </Flex>

          {/* Divider line */}
          <RowDivider />

          {/* List */}
          {sorted.length === 0 ? (
            <Flex direction="column" align="center" justify="center" paddingY={6} gap={3}>
              <Stack space={2} style={{ textAlign: "center" }}>
                <Text weight="semibold">No announcements yet</Text>
                <Text size={1} muted>Click "New Announcement" to create one.</Text>
              </Stack>
            </Flex>
          ) : (
            <Stack space={3}>
              {sorted.map((a) => (
                <AnnouncementCard key={a.id} announcement={a} onDelete={() => setDeleteId(a.id)} />
              ))}
            </Stack>
          )}
        </Stack>
      </Container>
    </Box>
  )
}
