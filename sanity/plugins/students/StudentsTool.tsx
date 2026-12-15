import {
  EyeOpenIcon,
  SearchIcon,
  UsersIcon,
} from "@sanity/icons"
import {
  Avatar,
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
  Stack,
  Text,
  TextInput,
} from "@sanity/ui"
import { useEffect, useMemo, useState } from "react"

// ── Types ──────────────────────────────────────────────────────────────────

type EnrollmentStatus = "pending" | "active" | "rejected" | "expired" | "cancelled"

type StudentEnrollment = {
  id: string
  courseTitle: string
  courseId: string
  status: EnrollmentStatus
  requestedAt: string | null
  expiresAt: string | null
}

type Student = {
  uid: string
  fullName: string
  phone: string
  address: string
  school: string
  grade: string
  createdAt: string | null
  enrollments: StudentEnrollment[]
}

// ── Constants ──────────────────────────────────────────────────────────────

const PAGE_SIZE    = 10
const COL_TEMPLATE = "28px 2fr 1.4fr 2fr 1fr 40px"

const ENROLLMENT_TONE: Record<EnrollmentStatus, "positive" | "caution" | "critical" | "default"> = {
  active:    "positive",
  pending:   "caution",
  rejected:  "critical",
  expired:   "default",
  cancelled: "default",
}

const BADGE_STYLE: React.CSSProperties = {
  display: "inline-block", width: "max-content", maxWidth: "100%",
  overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
}

// ── Helpers ────────────────────────────────────────────────────────────────

function initials(name: string) {
  return name.split(" ").map((w) => w[0] ?? "").join("").toUpperCase().slice(0, 2) || "?"
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function formatDate(iso: string | null) {
  if (!iso) return "—"
  return new Date(iso).toLocaleDateString("en-LK", { day: "numeric", month: "short", year: "numeric" })
}

function RowDivider() {
  return <Box style={{ borderTop: "1px solid var(--card-border-color)" }} />
}

// ── Student details dialog ─────────────────────────────────────────────────

function DetailsDialog({
  student,
  onClose,
}: {
  student: Student
  onClose: () => void
}) {
  return (
    <Dialog
      id="student-details-dialog"
      header="Student Details"
      onClose={onClose}
      width={2}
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
        <Stack space={5}>
          {/* Profile */}
          <Flex gap={4} align="center">
            <Avatar size={2} initials={initials(student.fullName)} />
            <Heading size={2}>{student.fullName}</Heading>
          </Flex>

          {/* Info grid */}
          <Grid columns={2} gap={4}>
            <Stack space={2}>
              <Label size={0} muted>Phone</Label>
              <Text size={1} style={{ fontVariantNumeric: "tabular-nums" }}>{student.phone || "—"}</Text>
            </Stack>
            <Stack space={2}>
              <Label size={0} muted>Address</Label>
              <Text size={1}>{student.address || "—"}</Text>
            </Stack>
            <Stack space={2}>
              <Label size={0} muted>School</Label>
              <Text size={1}>{student.school || "—"}</Text>
            </Stack>
            <Stack space={2}>
              <Label size={0} muted>Grade</Label>
              <Text size={1}>{student.grade || "—"}</Text>
            </Stack>
            <Stack space={2}>
              <Label size={0} muted>Joined</Label>
              <Text size={1}>{formatDate(student.createdAt)}</Text>
            </Stack>
          </Grid>

          <RowDivider />

          {/* Enrollments */}
          <Heading size={0}>Enrollments ({student.enrollments.length})</Heading>

          {student.enrollments.length === 0 ? (
            <Text size={1} muted>No enrollments yet.</Text>
          ) : (
            <Card radius={2} overflow="hidden" border>
              <Box padding={3} style={{ background: "var(--card-muted-bg-color)" }}>
                <Grid style={{ gridTemplateColumns: "2fr 110px 90px 110px", gap: "12px" }}>
                  <Label size={0} muted>Course</Label>
                  <Label size={0} muted>Requested</Label>
                  <Label size={0} muted>Status</Label>
                  <Label size={0} muted>Expires</Label>
                </Grid>
              </Box>
              <RowDivider />
              {student.enrollments.map((e, i) => (
                <Box key={e.id}>
                  <Box padding={3}>
                    <Grid style={{ gridTemplateColumns: "2fr 110px 90px 110px", alignItems: "center", gap: "12px" }}>
                      <Text size={1} weight="medium">{e.courseTitle}</Text>
                      <Text size={1} muted>{formatDate(e.requestedAt)}</Text>
                      <Badge tone={ENROLLMENT_TONE[e.status]} fontSize={0} padding={2} radius={2} style={BADGE_STYLE}>
                        {cap(e.status)}
                      </Badge>
                      <Text size={1} muted>{formatDate(e.expiresAt)}</Text>
                    </Grid>
                  </Box>
                  {i < student.enrollments.length - 1 && <RowDivider />}
                </Box>
              ))}
            </Card>
          )}
        </Stack>
      </Box>
    </Dialog>
  )
}

// ── Table ──────────────────────────────────────────────────────────────────

function TableHeader() {
  return (
    <>
      <Box paddingBottom={2} paddingX={3}>
        <Grid style={{ gridTemplateColumns: COL_TEMPLATE, alignItems: "center", gap: "12px" }}>
          <Label size={0} muted>#</Label>
          <Label size={0} muted>Student</Label>
          <Label size={0} muted>Phone</Label>
          <Label size={0} muted>Enrolled Courses</Label>
          <Label size={0} muted>Joined</Label>
          <Box />
        </Grid>
      </Box>
      <RowDivider />
    </>
  )
}

function CoursesBadges({ student }: { student: Student }) {
  const active = student.enrollments.filter((e) => e.status === "active" || e.status === "pending")
  const [first, ...rest] = active.map((e) => e.courseTitle)
  if (!first) return <Text size={1} muted>—</Text>
  return (
    <Flex gap={1} wrap="nowrap" align="center">
      <Badge fontSize={0} padding={2} radius={2} tone="primary" mode="outline">{first}</Badge>
      {rest.length > 0 && <Text size={0} muted>+{rest.length}</Text>}
    </Flex>
  )
}

function StudentRow({
  student, index, onView,
}: {
  student: Student; index: number; onView: (s: Student) => void
}) {
  return (
    <Box paddingY={3} paddingX={3}>
      <Grid style={{ gridTemplateColumns: COL_TEMPLATE, alignItems: "center", gap: "12px" }}>
        <Text size={1} muted>{index + 1}</Text>
        <Flex align="center" gap={2}>
          <Avatar size={0} initials={initials(student.fullName)} />
          <Text size={1} weight="medium">{student.fullName}</Text>
        </Flex>
        <Text size={1} muted style={{ fontVariantNumeric: "tabular-nums" }}>{student.phone}</Text>
        <CoursesBadges student={student} />
        <Text size={1} muted>{formatDate(student.createdAt)}</Text>
        <Flex justify="flex-end">
          <Button
            mode="bleed" icon={EyeOpenIcon} padding={2} fontSize={1}
            title="View details"
            onClick={() => onView(student)}
          />
        </Flex>
      </Grid>
    </Box>
  )
}

function EmptyState({ loading }: { loading: boolean }) {
  return (
    <Flex direction="column" align="center" justify="center" paddingY={6} gap={3}>
      <Text size={4} style={{ opacity: 0.2 }}><UsersIcon /></Text>
      <Stack space={2} style={{ textAlign: "center" }}>
        <Text weight="semibold">{loading ? "Loading students…" : "No students found"}</Text>
        {!loading && <Text size={1} muted>Try adjusting your search.</Text>}
      </Stack>
    </Flex>
  )
}

function Pagination({
  page, totalPages, totalItems, onPrev, onNext,
}: { page: number; totalPages: number; totalItems: number; onPrev: () => void; onNext: () => void }) {
  const from = totalItems === 0 ? 0 : page * PAGE_SIZE + 1
  const to   = Math.min((page + 1) * PAGE_SIZE, totalItems)
  return (
    <Flex align="center" justify="space-between" wrap="wrap" gap={3}>
      <Text size={1} muted>
        {totalItems === 0 ? "No results" : `Showing ${from}–${to} of ${totalItems} student${totalItems !== 1 ? "s" : ""}`}
      </Text>
      <Flex align="center" gap={2}>
        <Button mode="ghost" text="Previous" disabled={page === 0} onClick={onPrev} fontSize={1} padding={2} />
        <Text size={1} muted>Page {totalPages === 0 ? 0 : page + 1} of {totalPages}</Text>
        <Button mode="ghost" text="Next" disabled={page >= totalPages - 1} onClick={onNext} fontSize={1} padding={2} />
      </Flex>
    </Flex>
  )
}

// ── Main tool ──────────────────────────────────────────────────────────────

export function StudentsTool() {
  const [students, setStudents] = useState<Student[]>([])
  const [loading, setLoading]   = useState(true)
  const [search, setSearch]     = useState("")
  const [page, setPage]         = useState(0)
  const [detailsUid, setDetailsUid] = useState<string | null>(null)

  const detailsStudent = detailsUid ? students.find((s) => s.uid === detailsUid) ?? null : null

  useEffect(() => {
    fetch("/api/admin/students")
      .then((r) => r.json())
      .then((data: { students: Student[] }) => setStudents(data.students ?? []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim()
    if (!q) return students
    return students.filter(
      (s) => s.fullName.toLowerCase().includes(q) || s.phone.includes(q)
    )
  }, [students, search])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage   = Math.min(page, totalPages - 1)
  const paged      = filtered.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE)

  return (
    <Box overflow="auto" height="fill">
      {detailsStudent && (
        <DetailsDialog
          student={detailsStudent}
          onClose={() => setDetailsUid(null)}
        />
      )}

      <Container width={4} paddingX={4} paddingY={5}>
        <Stack space={5}>
          <Stack space={2}>
            <Heading size={3}>Students</Heading>
            <Text size={1} muted>
              {loading ? "Loading…" : `${students.length} registered student${students.length !== 1 ? "s" : ""}`}
            </Text>
          </Stack>

          <Card padding={4} radius={2} shadow={1}>
            <Stack space={2}>
              <Label size={0}>Search</Label>
              <TextInput
                icon={SearchIcon}
                placeholder="Name or phone number…"
                value={search}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => { setSearch(e.currentTarget.value); setPage(0) }}
                clearButton={search.length > 0}
                onClear={() => { setSearch(""); setPage(0) }}
              />
            </Stack>
          </Card>

          <Card padding={0} radius={2} shadow={1} overflow="hidden">
            <Box padding={4} paddingBottom={3}><TableHeader /></Box>
            {paged.length === 0 ? <EmptyState loading={loading} /> : (
              <Stack space={0}>
                {paged.map((student, i) => (
                  <Box key={student.uid}>
                    <StudentRow
                      student={student}
                      index={safePage * PAGE_SIZE + i}
                      onView={(s) => setDetailsUid(s.uid)}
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
