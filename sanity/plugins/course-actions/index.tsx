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
  const [checkFailed, setCheckFailed]         = useState(false)
  const [confirming, setConfirming]           = useState(false)
  const [deleting, setDeleting]               = useState(false)

  useEffect(() => {
    let cancelled = false
    fetch(`/api/admin/courses/${publishedId}/enrollments`)
      .then((r) => {
        if (!r.ok) throw new Error()
        return r.json()
      })
      .then((data: { total: number }) => {
        if (!cancelled) setEnrollmentTotal(data.total ?? 0)
      })
      .catch(() => {
        // Unknown is not zero: deleting now could orphan enrollment records
        if (!cancelled) setCheckFailed(true)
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
    disabled: loading || checkFailed || deleting,
    title: checkFailed
      ? "Could not check enrollments. Sign in to the website as a teacher (/login), then reload the Studio."
      : loading
        ? "Checking enrollments…"
        : undefined,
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
                const res = await fetch(`/api/admin/courses/${publishedId}/enrollments`, { method: "DELETE" })
                if (!res.ok) throw new Error()
              }
            } catch {
              // Keep the course if its enrollments could not be removed
              setDeleting(false)
              setCheckFailed(true)
              onComplete()
              return
            }
            deleteOp.execute()
            onComplete()
          },
        }
      : undefined,
    onHandle: () => setConfirming(true),
  }
}
