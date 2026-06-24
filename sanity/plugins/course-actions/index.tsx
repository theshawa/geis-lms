import { useState, useEffect } from "react"
import { PublishIcon, TrashIcon } from "@sanity/icons"
import type { DocumentActionProps, SanityDocument } from "sanity"
import { useDocumentOperation } from "sanity"

export function CoursePublishAction(props: DocumentActionProps) {
  const { id, type, draft, published, onComplete } = props
  const { publish } = useDocumentOperation(id, type)
  const publishedId = id.replace(/^drafts\./, "")

  const [isPublishing, setIsPublishing] = useState(false)

  const draftIsFree = Boolean((draft as (SanityDocument & { isFree?: boolean }) | null)?.isFree)
  const publishedIsFree = Boolean((published as (SanityDocument & { isFree?: boolean }) | null)?.isFree)
  const switchingToFree = draftIsFree && !publishedIsFree

  return {
    disabled: !!publish.disabled || isPublishing,
    label: isPublishing ? "Publishing…" : "Publish",
    tone: "primary" as const,
    icon: PublishIcon,
    shortcut: "Ctrl+Alt+P",
    onHandle: async () => {
      if (switchingToFree) {
        setIsPublishing(true)
        try {
          await fetch(`/api/admin/courses/${publishedId}/approve-pending`, { method: "POST" })
        } catch {
          // Don't block publish if the API call fails
        }
      }
      publish.execute()
      onComplete()
    },
  }
}

export function CourseDeleteAction(props: DocumentActionProps) {
  const { id, type, onComplete } = props
  const { delete: deleteOp } = useDocumentOperation(id, type)
  const publishedId = id.replace(/^drafts\./, "")

  const [enrollmentTotal, setEnrollmentTotal] = useState<number | null>(null)
  const [confirming, setConfirming]           = useState(false)
  const [deleting, setDeleting]               = useState(false)

  useEffect(() => {
    let cancelled = false
    fetch(`/api/admin/courses/${publishedId}/enrollments`)
      .then((r) => r.json())
      .then((data: { total: number }) => {
        if (!cancelled) setEnrollmentTotal(data.total ?? 0)
      })
      .catch(() => {
        if (!cancelled) setEnrollmentTotal(0)
      })
    return () => { cancelled = true }
  }, [publishedId])

  const loading = enrollmentTotal === null

  const enrollmentWarning =
    enrollmentTotal !== null && enrollmentTotal > 0
      ? ` This will also permanently delete ${enrollmentTotal} enrollment record${enrollmentTotal !== 1 ? "s" : ""}.`
      : ""

  return {
    label: deleting ? "Deleting…" : "Delete",
    tone: "critical" as const,
    icon: TrashIcon,
    disabled: loading || deleting,
    title: loading ? "Checking enrollments…" : undefined,
    dialog: confirming
      ? {
          type: "confirm" as const,
          tone: "critical" as const,
          header: "Delete this course?",
          message: `This will permanently delete the course and all its content.${enrollmentWarning} This action cannot be undone.`,
          onCancel: () => {
            setConfirming(false)
            onComplete()
          },
          onConfirm: async () => {
            setConfirming(false)
            setDeleting(true)
            try {
              // Delete all Firestore enrollments for this course first
              if (enrollmentTotal && enrollmentTotal > 0) {
                await fetch(`/api/admin/courses/${publishedId}/enrollments`, { method: "DELETE" })
              }
            } catch {
              // Don't block course deletion if enrollment cleanup fails
            }
            deleteOp.execute()
            onComplete()
          },
        }
      : undefined,
    onHandle: () => setConfirming(true),
  }
}
