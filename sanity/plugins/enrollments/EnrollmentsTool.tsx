import {
  AddIcon,
  CheckmarkCircleIcon,
  CloseCircleIcon,
  EllipsisVerticalIcon,
  RefreshIcon,
  SearchIcon,
} from "@sanity/icons"
import {
  Badge,
  Box,
  Button,
  Card,
  Container,
  Dialog,
  Flex,
  Grid,
  Heading,
  Label,
  Menu,
  MenuButton,
  MenuItem,
  Select,
  Stack,
  Text,
  TextArea,
  TextInput,
  useToast,
} from "@sanity/ui"
import { useCallback, useEffect, useMemo, useState } from "react"
import { useClient } from "sanity"

// ── Types ──────────────────────────────────────────────────────────────────

export type EnrollmentStatus = "pending" | "active" | "rejected" | "expired" | "cancelled"

export interface EnrollmentRecord {
  id: string
  studentId: string
  studentName: string
  studentPhone: string
  studentAddress?: string
  studentSchool: string
  studentGrade: string
  courseId: string
  courseSlug: string
  courseTitle: string
  isFree: boolean
  enrollmentPeriod: number | null
  guardianName?: string
  guardianPhone?: string
  message?: string
  status: EnrollmentStatus
  requestedAt: string | null
  approvedAt?: string
  rejectedAt?: string
  rejectionReason?: string
  cancelledAt?: string
  expiresAt?: string
}

// ── Constants ──────────────────────────────────────────────────────────────

const PAGE_SIZE    = 12
const COL_TEMPLATE = "28px 2fr 2fr 1.2fr 1fr 1.2fr 40px"

const STATUS_TONE: Record<EnrollmentStatus, "caution" | "positive" | "critical" | "default"> = {
  pending:   "caution",
  active:    "positive",
  rejected:  "critical",
  expired:   "default",
  cancelled: "default",
}

const STATUS_LABEL: Record<EnrollmentStatus, string> = {
  pending:   "Pending",
  active:    "Active",
  rejected:  "Rejected",
  expired:   "Expired",
  cancelled: "Cancelled",
}

const BADGE_STYLE: React.CSSProperties = {
  display: "inline-block", width: "max-content", maxWidth: "100%",
  overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
}

function formatDate(iso: string | null | undefined) {
  if (!iso) return "—"
  return new Date(iso).toLocaleDateString("en-LK", { day: "numeric", month: "short", year: "numeric" })
}

function RowDivider() {
  return <Box style={{ borderTop: "1px solid var(--card-border-color)" }} />
}

// ── Detail dialog ──────────────────────────────────────────────────────────

function DetailDialog({ row, onClose }: { row: EnrollmentRecord; onClose: () => void }) {
  return (
    <Dialog
      id="enrollment-detail-dialog"
      header="Enrollment Details"
      onClose={onClose}
      width={1}
      animate
      footer={
        <Box padding={3}>
          <Flex justify="flex-end">
            <Button mode="default" text="Close" fontSize={1} padding={3} onClick={onClose} />
          </Flex>
        </Box>
      }
    >
      <Box padding={4}>
        <Stack space={4}>
          <Stack space={2}>
            <Label size={0} muted>Student</Label>
            <Text size={1} weight="semibold">{row.studentName}</Text>
            <Text size={0} muted>{[row.studentPhone, row.studentAddress].filter(Boolean).join(" · ")}</Text>
            <Text size={0} muted>{row.studentSchool} · {row.studentGrade}</Text>
          </Stack>

          <Box style={{ borderTop: "1px solid var(--card-border-color)" }} />

          <Grid columns={2} gap={4}>
            <Stack space={2}>
              <Label size={0} muted>Course</Label>
              <Text size={1}>{row.courseTitle}</Text>
            </Stack>
            <Stack space={2}>
              <Label size={0} muted>Requested</Label>
              <Text size={1}>{formatDate(row.requestedAt)}</Text>
            </Stack>
            <Stack space={2}>
              <Label size={0} muted>Status</Label>
              <Badge tone={STATUS_TONE[row.status]} fontSize={0} padding={2} radius={2} style={BADGE_STYLE}>
                {STATUS_LABEL[row.status]}
              </Badge>
            </Stack>
            {row.approvedAt && (
              <Stack space={2}>
                <Label size={0} muted>Approved On</Label>
                <Text size={1}>{formatDate(row.approvedAt)}</Text>
              </Stack>
            )}
            {row.expiresAt && (
              <Stack space={2}>
                <Label size={0} muted>Expires On</Label>
                <Text size={1}>{formatDate(row.expiresAt)}</Text>
              </Stack>
            )}
            {row.rejectedAt && (
              <Stack space={2}>
                <Label size={0} muted>Rejected On</Label>
                <Text size={1}>{formatDate(row.rejectedAt)}</Text>
              </Stack>
            )}
            {row.cancelledAt && (
              <Stack space={2}>
                <Label size={0} muted>Cancelled On</Label>
                <Text size={1}>{formatDate(row.cancelledAt)}</Text>
              </Stack>
            )}
          </Grid>

          {!row.isFree && (row.guardianName ?? row.guardianPhone ?? row.message) && (
            <>
              <Box style={{ borderTop: "1px solid var(--card-border-color)" }} />
              <Stack space={3}>
                <Label size={0} muted>Enrollment Request Details</Label>
                {row.guardianName && (
                  <Stack space={1}>
                    <Label size={0} muted>Guardian Name</Label>
                    <Text size={1}>{row.guardianName}</Text>
                  </Stack>
                )}
                {row.guardianPhone && (
                  <Stack space={1}>
                    <Label size={0} muted>Guardian Phone</Label>
                    <Text size={1}>{row.guardianPhone}</Text>
                  </Stack>
                )}
                {row.message && (
                  <Stack space={1}>
                    <Label size={0} muted>Message</Label>
                    <Text size={1}>{row.message}</Text>
                  </Stack>
                )}
              </Stack>
            </>
          )}

          {row.rejectionReason && (
            <>
              <Box style={{ borderTop: "1px solid var(--card-border-color)" }} />
              <Stack space={2}>
                <Label size={0} muted>Rejection Reason</Label>
                <Text size={1}>{row.rejectionReason}</Text>
              </Stack>
            </>
          )}
        </Stack>
      </Box>
    </Dialog>
  )
}

// ── Reject dialog ──────────────────────────────────────────────────────────

function RejectDialog({
  row,
  onClose,
  onConfirm,
}: {
  row: EnrollmentRecord
  onClose: () => void
  onConfirm: (reason: string) => void
}) {
  const [reason, setReason] = useState("")
  return (
    <Dialog
      id="enrollment-reject-dialog"
      header="Reject Enrollment"
      onClose={onClose}
      width={0}
      animate
      footer={
        <Box padding={3}>
          <Flex gap={2} justify="flex-end">
            <Button mode="ghost" text="Cancel" fontSize={1} padding={3} onClick={onClose} />
            <Button tone="critical" icon={CloseCircleIcon} text="Reject" fontSize={1} padding={3} onClick={() => onConfirm(reason)} />
          </Flex>
        </Box>
      }
    >
      <Box padding={4}>
        <Stack space={4}>
          <Text size={1}>
            Reject <strong>{row.studentName}</strong>&apos;s enrollment in <strong>{row.courseTitle}</strong>?
          </Text>
          <Stack space={2}>
            <Label size={0}>
              Reason{" "}
              <span style={{ fontWeight: 400, color: "var(--card-muted-fg-color)" }}>(optional)</span>
            </Label>
            <TextArea
              fontSize={1}
              padding={3}
              rows={3}
              placeholder="Provide a reason for the student…"
              value={reason}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setReason(e.currentTarget.value)}
            />
          </Stack>
        </Stack>
      </Box>
    </Dialog>
  )
}

// ── Cancel dialog ─────────────────────────────────────────────────────────

function CancelDialog({
  row,
  onClose,
  onConfirm,
}: {
  row: EnrollmentRecord
  onClose: () => void
  onConfirm: () => void
}) {
  return (
    <Dialog
      id="enrollment-cancel-dialog"
      header="Cancel Enrollment"
      onClose={onClose}
      width={0}
      animate
      footer={
        <Box padding={3}>
          <Flex gap={2} justify="flex-end">
            <Button mode="ghost" text="Keep" fontSize={1} padding={3} onClick={onClose} />
            <Button tone="critical" text="Cancel Enrollment" fontSize={1} padding={3} onClick={onConfirm} />
          </Flex>
        </Box>
      }
    >
      <Box padding={4}>
        <Text size={1}>
          Cancel <strong>{row.studentName}</strong>&apos;s active enrollment in{" "}
          <strong>{row.courseTitle}</strong>? Their access will be removed immediately.
        </Text>
      </Box>
    </Dialog>
  )
}

// ── Create enrollment dialog ───────────────────────────────────────────────

type StudentOption = { uid: string; fullName: string; phone: string }
type CourseOption  = { _id: string; title: string; slug: string; isFree: boolean; enrollmentPeriod: number | null }

function CreateEnrollmentDialog({
  onClose,
  onCreated,
  client,
}: {
  onClose: () => void
  onCreated: () => void
  client: ReturnType<typeof useClient>
}) {
  const toast = useToast()

  const [students, setStudents]     = useState<StudentOption[]>([])
  const [courses, setCourses]       = useState<CourseOption[]>([])
  const [loadingData, setLoadingData] = useState(true)

  const [studentId, setStudentId]   = useState("")
  const [courseId, setCourseId]     = useState("")
  const [status, setStatus]         = useState<"active" | "pending">("active")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError]           = useState("")

  useEffect(() => {
    Promise.all([
      fetch("/api/admin/students").then((r) => r.json()) as Promise<{ students: StudentOption[] }>,
      client.fetch<CourseOption[]>(
        `*[_type == "course" && isPublished == true] | order(title asc) {
          _id, title, "slug": slug.current, isFree,
          "enrollmentPeriod": enrollmentPeriod
        }`
      ),
    ])
      .then(([studentsRes, coursesRes]) => {
        setStudents(studentsRes.students ?? [])
        setCourses(coursesRes ?? [])
        if (studentsRes.students?.[0]) setStudentId(studentsRes.students[0].uid)
        if (coursesRes?.[0]) setCourseId(coursesRes[0]._id)
      })
      .catch(() => setError("Failed to load data. Please close and retry."))
      .finally(() => setLoadingData(false))
  }, [client])

  const selectedCourse = courses.find((c) => c._id === courseId) ?? null

  async function handleSubmit() {
    if (!studentId || !courseId) { setError("Please select a student and a course."); return }
    setSubmitting(true)
    setError("")
    try {
      const course = selectedCourse!
      const res = await fetch("/api/admin/enrollments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId,
          courseId: course._id,
          courseSlug: course.slug,
          courseTitle: course.title,
          isFree: course.isFree,
          enrollmentPeriod: course.enrollmentPeriod,
          status,
        }),
      })
      if (!res.ok) {
        const data = await res.json() as { error?: string }
        setError(data.error ?? "Failed to create enrollment.")
        return
      }
      toast.push({ title: "Enrollment created", status: "success", duration: 3000 })
      onCreated()
      onClose()
    } catch {
      setError("Something went wrong. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog
      id="create-enrollment-dialog"
      header="Create Enrollment"
      onClose={onClose}
      width={1}
      animate
      footer={
        <Box padding={3}>
          <Flex gap={2} justify="flex-end">
            <Button mode="ghost" text="Cancel" fontSize={1} padding={3} onClick={onClose} disabled={submitting} />
            <Button
              icon={AddIcon} tone="primary" text="Create Enrollment"
              fontSize={1} padding={3}
              onClick={() => void handleSubmit()}
              disabled={loadingData || submitting || !studentId || !courseId}
            />
          </Flex>
        </Box>
      }
    >
      <Box padding={4}>
        {loadingData ? (
          <Flex align="center" justify="center" paddingY={4}>
            <Text size={1} muted>Loading students and courses…</Text>
          </Flex>
        ) : (
          <Stack space={4}>
            <Stack space={2}>
              <Label size={0}>Student</Label>
              <Select
                value={studentId}
                onChange={(e: React.ChangeEvent<HTMLSelectElement>) => { setStudentId(e.currentTarget.value); setError("") }}
              >
                {students.length === 0 ? (
                  <option value="">No students registered</option>
                ) : (
                  students.map((s) => (
                    <option key={s.uid} value={s.uid}>
                      {s.fullName}{s.phone ? ` — ${s.phone}` : ""}
                    </option>
                  ))
                )}
              </Select>
            </Stack>

            <Stack space={2}>
              <Label size={0}>Course</Label>
              <Select
                value={courseId}
                onChange={(e: React.ChangeEvent<HTMLSelectElement>) => { setCourseId(e.currentTarget.value); setError("") }}
              >
                {courses.length === 0 ? (
                  <option value="">No published courses</option>
                ) : (
                  courses.map((c) => (
                    <option key={c._id} value={c._id}>{c.title}</option>
                  ))
                )}
              </Select>
              {selectedCourse && (
                <Text size={0} muted>
                  {selectedCourse.isFree ? "Free for everyone" : "Requires approval"} ·{" "}
                  {selectedCourse.enrollmentPeriod
                    ? `${selectedCourse.enrollmentPeriod} month${selectedCourse.enrollmentPeriod !== 1 ? "s" : ""} access`
                    : "No expiry set"}
                </Text>
              )}
            </Stack>

            <Stack space={2}>
              <Label size={0}>Initial Status</Label>
              <Select
                value={status}
                onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setStatus(e.currentTarget.value as "active" | "pending")}
              >
                <option value="active">Active — grant access immediately</option>
                <option value="pending">Pending — student must wait for approval</option>
              </Select>
            </Stack>

            {error && (
              <Card padding={3} radius={2} tone="critical">
                <Text size={1}>{error}</Text>
              </Card>
            )}
          </Stack>
        )}
      </Box>
    </Dialog>
  )
}

// ── Table header ───────────────────────────────────────────────────────────

function TableHeader() {
  return (
    <>
      <Box paddingBottom={2} paddingX={3}>
        <Grid style={{ gridTemplateColumns: COL_TEMPLATE, alignItems: "center", gap: "12px" }}>
          <Label size={0} muted>#</Label>
          <Label size={0} muted>Student</Label>
          <Label size={0} muted>Course</Label>
          <Label size={0} muted>Requested</Label>
          <Label size={0} muted>Status</Label>
          <Label size={0} muted>Expires</Label>
          <Box />
        </Grid>
      </Box>
      <RowDivider />
    </>
  )
}

// ── Enrollment row ─────────────────────────────────────────────────────────

function EnrollmentRow({
  row,
  index,
  onDetail,
  onApprove,
  onReject,
  onCancel,
}: {
  row: EnrollmentRecord
  index: number
  onDetail: () => void
  onApprove: () => void
  onReject: () => void
  onCancel: () => void
}) {
  return (
    <Box paddingY={3} paddingX={3}>
      <Grid style={{ gridTemplateColumns: COL_TEMPLATE, alignItems: "center", gap: "12px" }}>
        <Text size={1} muted>{index + 1}</Text>

        <Stack space={1}>
          <Text size={1} weight="medium">{row.studentName}</Text>
          <Text size={0} muted>{row.studentPhone}</Text>
        </Stack>

        <Text size={1}>{row.courseTitle}</Text>

        <Text size={1} muted>{formatDate(row.requestedAt)}</Text>

        <Badge tone={STATUS_TONE[row.status]} fontSize={0} padding={2} radius={2} style={BADGE_STYLE}>
          {STATUS_LABEL[row.status]}
        </Badge>

        <Text size={1} muted>
          {(row.status === "active" || row.status === "expired") ? formatDate(row.expiresAt) : "—"}
        </Text>

        <Flex justify="flex-end">
          <MenuButton
            id={`enrollment-actions-${row.id}`}
            button={<Button mode="bleed" icon={EllipsisVerticalIcon} padding={2} fontSize={1} />}
            menu={
              <Menu>
                <MenuItem text="View Details" onClick={onDetail} />
                {row.status === "pending" && (
                  <>
                    <MenuItem icon={CheckmarkCircleIcon} text="Approve" tone="positive" onClick={onApprove} />
                    <MenuItem icon={CloseCircleIcon} text="Reject" tone="critical" onClick={onReject} />
                  </>
                )}
                {row.status === "active" && (
                  <MenuItem icon={CloseCircleIcon} text="Cancel Enrollment" tone="critical" onClick={onCancel} />
                )}
              </Menu>
            }
          />
        </Flex>
      </Grid>
    </Box>
  )
}

// ── Empty / loading states ──────────────────────────────────────────────────

function EmptyState({ loading }: { loading: boolean }) {
  return (
    <Flex direction="column" align="center" justify="center" paddingY={6} gap={3}>
      <Stack space={2} style={{ textAlign: "center" }}>
        <Text weight="semibold">{loading ? "Loading…" : "No enrollments found"}</Text>
        <Text size={1} muted>
          {loading ? "Fetching from Firestore" : "Try adjusting your search or filters."}
        </Text>
      </Stack>
    </Flex>
  )
}

// ── Pagination ─────────────────────────────────────────────────────────────

function Pagination({ page, totalPages, totalItems, onPrev, onNext }: {
  page: number; totalPages: number; totalItems: number; onPrev: () => void; onNext: () => void
}) {
  const from = totalItems === 0 ? 0 : page * PAGE_SIZE + 1
  const to   = Math.min((page + 1) * PAGE_SIZE, totalItems)
  return (
    <Flex align="center" justify="space-between" wrap="wrap" gap={3}>
      <Text size={1} muted>
        {totalItems === 0 ? "No results" : `Showing ${from}–${to} of ${totalItems}`}
      </Text>
      <Flex align="center" gap={2}>
        <Button mode="ghost" text="Previous" disabled={page === 0}             onClick={onPrev} fontSize={1} padding={2} />
        <Text size={1} muted>Page {totalPages === 0 ? 0 : page + 1} of {totalPages}</Text>
        <Button mode="ghost" text="Next"     disabled={page >= totalPages - 1} onClick={onNext} fontSize={1} padding={2} />
      </Flex>
    </Flex>
  )
}

// ── Summary cards ──────────────────────────────────────────────────────────

function SummaryCards({ rows }: { rows: EnrollmentRecord[] }) {
  const total    = rows.length
  const pending  = rows.filter((r) => r.status === "pending").length
  const active   = rows.filter((r) => r.status === "active").length
  const rejected = rows.filter((r) => r.status === "rejected").length

  const stats = [
    { label: "Total Requests", value: String(total)    },
    { label: "Pending",        value: String(pending),  tone: "caution"  as const },
    { label: "Active",         value: String(active),   tone: "positive" as const },
    { label: "Rejected",       value: String(rejected), tone: "critical" as const },
  ]

  return (
    <Grid columns={4} gap={3}>
      {stats.map((s) => (
        <Card key={s.label} padding={3} radius={2} shadow={1} tone={s.tone ?? "default"}>
          <Stack space={2}>
            <Label size={0} muted>{s.label}</Label>
            <Heading size={1}>{s.value}</Heading>
          </Stack>
        </Card>
      ))}
    </Grid>
  )
}

// ── Main tool ──────────────────────────────────────────────────────────────

export function EnrollmentsTool() {
  const toast  = useToast()
  const client = useClient({ apiVersion: "2024-01-01" })

  const [enrollments, setEnrollments] = useState<EnrollmentRecord[]>([])
  const [loading, setLoading]         = useState(true)
  const [search, setSearch]           = useState("")
  const [statusFilter, setStatus]     = useState("all")
  const [page, setPage]               = useState(0)
  const [detailId, setDetailId]       = useState<string | null>(null)
  const [rejectId, setRejectId]       = useState<string | null>(null)
  const [cancelId, setCancelId]       = useState<string | null>(null)
  const [createOpen, setCreateOpen]   = useState(false)

  const fetchEnrollments = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch("/api/admin/enrollments")
      if (!res.ok) throw new Error()
      const data = await res.json()
      setEnrollments(data.enrollments ?? [])
    } catch {
      toast.push({ title: "Failed to load enrollments", status: "error" })
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => { void fetchEnrollments() }, [fetchEnrollments])

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim()
    return enrollments.filter((r) => {
      if (q &&
        !r.studentName.toLowerCase().includes(q) &&
        !r.studentPhone.includes(q) &&
        !r.courseTitle.toLowerCase().includes(q)) return false
      if (statusFilter !== "all" && r.status !== statusFilter) return false
      return true
    })
  }, [enrollments, search, statusFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage   = Math.min(page, totalPages - 1)
  const paged      = filtered.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE)

  const detailRow  = detailId  ? (enrollments.find((r) => r.id === detailId)  ?? null) : null
  const rejectRow  = rejectId  ? (enrollments.find((r) => r.id === rejectId)  ?? null) : null
  const cancelRow  = cancelId  ? (enrollments.find((r) => r.id === cancelId)  ?? null) : null

  async function handleApprove(id: string) {
    try {
      const res = await fetch(`/api/admin/enrollments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "approve" }),
      })
      if (!res.ok) throw new Error()
      toast.push({ title: "Enrollment approved", status: "success", duration: 3000 })
      await fetchEnrollments()
    } catch {
      toast.push({ title: "Failed to approve enrollment", status: "error" })
    }
  }

  async function handleReject(id: string, reason: string) {
    try {
      const res = await fetch(`/api/admin/enrollments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reject", rejectionReason: reason }),
      })
      if (!res.ok) throw new Error()
      toast.push({ title: "Enrollment rejected", status: "success", duration: 3000 })
      setRejectId(null)
      await fetchEnrollments()
    } catch {
      toast.push({ title: "Failed to reject enrollment", status: "error" })
    }
  }

  async function handleCancel(id: string) {
    try {
      const res = await fetch(`/api/admin/enrollments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel" }),
      })
      if (!res.ok) throw new Error()
      toast.push({ title: "Enrollment cancelled", status: "success", duration: 3000 })
      setCancelId(null)
      await fetchEnrollments()
    } catch {
      toast.push({ title: "Failed to cancel enrollment", status: "error" })
    }
  }

  const hasFilters = search !== "" || statusFilter !== "all"
  const pendingCount = enrollments.filter((e) => e.status === "pending").length

  return (
    <Box overflow="auto" height="fill">
      {detailRow && <DetailDialog row={detailRow} onClose={() => setDetailId(null)} />}
      {rejectRow && (
        <RejectDialog
          row={rejectRow}
          onClose={() => setRejectId(null)}
          onConfirm={(reason) => void handleReject(rejectRow.id, reason)}
        />
      )}
      {cancelRow && (
        <CancelDialog
          row={cancelRow}
          onClose={() => setCancelId(null)}
          onConfirm={() => void handleCancel(cancelRow.id)}
        />
      )}
      {createOpen && (
        <CreateEnrollmentDialog
          client={client}
          onClose={() => setCreateOpen(false)}
          onCreated={() => { setCreateOpen(false); void fetchEnrollments() }}
        />
      )}

      <Container width={4} paddingX={4} paddingY={5}>
        <Stack space={5}>
          <Flex align="center" justify="space-between" wrap="wrap" gap={3}>
            <Stack space={2}>
              <Heading size={3}>Enrollments</Heading>
              <Text size={1} muted>
                {loading ? "Loading…" : `${enrollments.length} enrollment request${enrollments.length !== 1 ? "s" : ""}`}
              </Text>
            </Stack>
            <Flex gap={2}>
              <Button
                mode="ghost"
                icon={RefreshIcon}
                text="Refresh"
                fontSize={1}
                padding={3}
                onClick={() => void fetchEnrollments()}
                disabled={loading}
              />
              <Button
                tone="primary"
                icon={AddIcon}
                text="Create Enrollment"
                fontSize={1}
                padding={3}
                onClick={() => setCreateOpen(true)}
              />
            </Flex>
          </Flex>

          <SummaryCards rows={enrollments} />

          {/* Pending notice */}
          {!loading && pendingCount > 0 && (
            <Card padding={4} radius={2} tone="caution">
              <Text size={1}>
                <strong>{pendingCount}</strong> pending enrollment request{pendingCount !== 1 ? "s" : ""} awaiting review.
                Use the ⋯ menu on each row to approve or reject.
              </Text>
            </Card>
          )}

          {/* Filters */}
          <Card padding={4} radius={2} shadow={1}>
            <Flex gap={3} align="flex-end" wrap="wrap">
              <Box flex={1} style={{ minWidth: "200px" }}>
                <Stack space={2}>
                  <Label size={0}>Search</Label>
                  <TextInput
                    icon={SearchIcon}
                    placeholder="Student name, phone or course…"
                    value={search}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => { setSearch(e.currentTarget.value); setPage(0) }}
                    clearButton={search.length > 0}
                    onClear={() => { setSearch(""); setPage(0) }}
                  />
                </Stack>
              </Box>

              <Box style={{ minWidth: "150px" }}>
                <Stack space={2}>
                  <Label size={0}>Status</Label>
                  <Select
                    value={statusFilter}
                    onChange={(e: React.ChangeEvent<HTMLSelectElement>) => { setStatus(e.currentTarget.value); setPage(0) }}
                  >
                    <option value="all">All statuses</option>
                    <option value="pending">Pending</option>
                    <option value="active">Active</option>
                    <option value="rejected">Rejected</option>
                    <option value="expired">Expired</option>
                    <option value="cancelled">Cancelled</option>
                  </Select>
                </Stack>
              </Box>

              {hasFilters && (
                <Button
                  mode="ghost" tone="critical" text="Clear"
                  onClick={() => { setSearch(""); setStatus("all"); setPage(0) }}
                  fontSize={1} padding={3}
                />
              )}
            </Flex>
          </Card>

          {/* Table */}
          <Card padding={0} radius={2} shadow={1} overflow="hidden">
            <Box padding={4} paddingBottom={3}><TableHeader /></Box>

            {paged.length === 0 ? (
              <EmptyState loading={loading} />
            ) : (
              <Stack space={0}>
                {paged.map((row, i) => (
                  <Box key={row.id}>
                    <EnrollmentRow
                      row={row}
                      index={safePage * PAGE_SIZE + i}
                      onDetail={() => setDetailId(row.id)}
                      onApprove={() => void handleApprove(row.id)}
                      onReject={() => setRejectId(row.id)}
                      onCancel={() => setCancelId(row.id)}
                    />
                    {i < paged.length - 1 && <RowDivider />}
                  </Box>
                ))}
              </Stack>
            )}

            <Box padding={4} paddingTop={3}>
              <RowDivider />
              <Box paddingTop={3}>
                <Pagination
                  page={safePage}
                  totalPages={filtered.length === 0 ? 1 : totalPages}
                  totalItems={filtered.length}
                  onPrev={() => setPage((p) => Math.max(0, p - 1))}
                  onNext={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                />
              </Box>
            </Box>
          </Card>
        </Stack>
      </Container>
    </Box>
  )
}
