import {
  CheckmarkCircleIcon,
  CloseCircleIcon,
  EllipsisVerticalIcon,
  EyeOpenIcon,
  SearchIcon,
  TrashIcon,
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
  Menu,
  MenuButton,
  MenuDivider,
  MenuItem,
  Select,
  Stack,
  Text,
  TextInput,
  useToast,
} from "@sanity/ui"
import { useMemo, useState } from "react"

import { COURSES, STUDENTS, type EnrollmentStatus, type Student, type StudentStatus } from "./data"

// ── Constants ──────────────────────────────────────────────────────────────

const PAGE_SIZE = 10
const COL_TEMPLATE = "28px 2fr 1.4fr 2fr 1fr 0.8fr 40px"

const STATUS_TONE: Record<StudentStatus, "positive" | "default"> = {
  active: "positive",
  inactive: "default",
}

const ENROLLMENT_TONE: Record<EnrollmentStatus, "positive" | "caution" | "primary"> = {
  approved:  "positive",
  pending:   "caution",
  completed: "primary",
}

// ── Helpers ────────────────────────────────────────────────────────────────

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-LK", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

function RowDivider() {
  return <Box style={{ borderTop: "1px solid var(--card-border-color)" }} />
}

// ── Course badges (compact for table) ─────────────────────────────────────

function CoursesBadges({ student }: { student: Student }) {
  const courses = student.enrollments.map((e) => e.course)
  const [first, ...rest] = courses
  if (!first) return <Text size={1} muted>—</Text>
  return (
    <Flex gap={1} wrap="nowrap" align="center">
      <Badge fontSize={0} padding={2} radius={2} tone="primary" mode="outline">
        {first}
      </Badge>
      {rest.length > 0 && (
        <Text size={0} muted>+{rest.length}</Text>
      )}
    </Flex>
  )
}

// ── Student details dialog ─────────────────────────────────────────────────

interface DetailsDialogProps {
  student: Student
  onClose: () => void
  onToggleStatus: (student: Student) => void
  onRequestDelete: (student: Student) => void
}

function DetailsDialog({ student, onClose, onToggleStatus, onRequestDelete }: DetailsDialogProps) {
  return (
    <Dialog
      id="student-details-dialog"
      header={student.name}
      onClose={onClose}
      onClickOutside={onClose}
      width={1}
      animate
      footer={
        <Box padding={3}>
          <Flex gap={2} justify="flex-end" align="center">
            {student.status === "inactive" && (
              <Button
                mode="ghost"
                tone="critical"
                icon={TrashIcon}
                text="Delete"
                fontSize={1}
                padding={3}
                onClick={() => { onClose(); onRequestDelete(student) }}
              />
            )}
            <Button
              mode="ghost"
              icon={student.status === "active" ? CloseCircleIcon : CheckmarkCircleIcon}
              tone={student.status === "active" ? "caution" : "positive"}
              text={student.status === "active" ? "Make Inactive" : "Make Active"}
              fontSize={1}
              padding={3}
              onClick={() => onToggleStatus(student)}
            />
            <Button
              mode="default"
              text="Close"
              fontSize={1}
              padding={3}
              onClick={onClose}
            />
          </Flex>
        </Box>
      }
    >
      <Box padding={4}>
        <Stack space={5}>
          {/* Profile header */}
          <Flex gap={4} align="center">
            <Avatar size={2} initials={student.initials} />
            <Stack space={2}>
              <Heading size={2}>{student.name}</Heading>
              <Flex gap={2} align="center">
                <Badge
                  tone={STATUS_TONE[student.status]}
                  fontSize={0}
                  padding={2}
                  radius={2}
                >
                  {cap(student.status)}
                </Badge>
              </Flex>
            </Stack>
          </Flex>

          {/* Info grid */}
          <Grid columns={2} gap={4}>
            <Stack space={2}>
              <Label size={0} muted>Phone</Label>
              <Text size={1} style={{ fontVariantNumeric: "tabular-nums" }}>
                {student.phone}
              </Text>
            </Stack>
            <Stack space={2}>
              <Label size={0} muted>Joined</Label>
              <Text size={1}>{formatDate(student.joinDate)}</Text>
            </Stack>
            <Stack space={2}>
              <Label size={0} muted>Total Enrollments</Label>
              <Text size={1}>{student.enrollments.length}</Text>
            </Stack>
          </Grid>

          <RowDivider />

          {/* Enrollments */}
          <Stack space={3}>
            <Heading size={0}>Enrollments</Heading>

            {student.enrollments.length === 0 ? (
              <Text size={1} muted>No enrollments yet.</Text>
            ) : (
              <Card radius={2} overflow="hidden" border>
                {/* Header */}
                <Box
                  padding={3}
                  style={{ background: "var(--card-muted-bg-color)" }}
                >
                  <Grid style={{ gridTemplateColumns: "2fr 1.2fr 1fr" }}>
                    <Label size={0} muted>Course</Label>
                    <Label size={0} muted>Enrolled</Label>
                    <Label size={0} muted>Status</Label>
                  </Grid>
                </Box>

                <RowDivider />

                {student.enrollments.map((enrollment, i) => (
                  <Box key={enrollment.course}>
                    <Box padding={3}>
                      <Grid
                        style={{
                          gridTemplateColumns: "2fr 1.2fr 1fr",
                          alignItems: "center",
                        }}
                      >
                        <Text size={1} weight="medium">
                          {enrollment.course}
                        </Text>
                        <Text size={1} muted>
                          {formatDate(enrollment.enrolledDate)}
                        </Text>
                        <Badge
                          tone={ENROLLMENT_TONE[enrollment.status]}
                          fontSize={0}
                          padding={2}
                          radius={2}
                          style={{ display: "inline-block" }}
                        >
                          {cap(enrollment.status)}
                        </Badge>
                      </Grid>
                    </Box>
                    {i < student.enrollments.length - 1 && <RowDivider />}
                  </Box>
                ))}
              </Card>
            )}
          </Stack>
        </Stack>
      </Box>
    </Dialog>
  )
}

// ── Delete confirmation dialog ─────────────────────────────────────────────

interface DeleteDialogProps {
  student: Student
  onClose: () => void
  onConfirm: () => void
}

function DeleteDialog({ student, onClose, onConfirm }: DeleteDialogProps) {
  return (
    <Dialog
      id="student-delete-dialog"
      header="Delete Student"
      onClose={onClose}
      onClickOutside={onClose}
      width={0}
      animate
      footer={
        <Box padding={3}>
          <Flex gap={2} justify="flex-end">
            <Button mode="ghost" text="Cancel" fontSize={1} padding={3} onClick={onClose} />
            <Button
              tone="critical"
              icon={TrashIcon}
              text="Delete"
              fontSize={1}
              padding={3}
              onClick={onConfirm}
            />
          </Flex>
        </Box>
      }
    >
      <Box padding={4}>
        <Stack space={3}>
          <Text size={1}>
            Are you sure you want to delete{" "}
            <strong>{student.name}</strong>? This action cannot be undone.
          </Text>
          <Text size={1} muted>
            Only inactive students can be deleted.
          </Text>
        </Stack>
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
          <Label size={0} muted>Phone</Label>
          <Label size={0} muted>Enrolled Courses</Label>
          <Label size={0} muted>Joined</Label>
          <Label size={0} muted>Status</Label>
          <Box />
        </Grid>
      </Box>
      <RowDivider />
    </>
  )
}

// ── Student row ────────────────────────────────────────────────────────────

interface StudentRowProps {
  student: Student
  index: number
  onView: (s: Student) => void
  onToggleStatus: (s: Student) => void
  onRequestDelete: (s: Student) => void
}

function StudentRow({ student, index, onView, onToggleStatus, onRequestDelete }: StudentRowProps) {
  return (
    <Box paddingY={3} paddingX={3}>
      <Grid style={{ gridTemplateColumns: COL_TEMPLATE, alignItems: "center", gap: "12px" }}>
        {/* # */}
        <Text size={1} muted>{index + 1}</Text>

        {/* Name */}
        <Flex align="center" gap={2}>
          <Avatar size={0} initials={student.initials} />
          <Text size={1} weight="medium">{student.name}</Text>
        </Flex>

        {/* Phone */}
        <Text size={1} muted style={{ fontVariantNumeric: "tabular-nums" }}>
          {student.phone}
        </Text>

        {/* Courses */}
        <CoursesBadges student={student} />

        {/* Joined */}
        <Text size={1} muted>{formatDate(student.joinDate)}</Text>

        {/* Status */}
        <Badge
          tone={STATUS_TONE[student.status]}
          fontSize={0}
          padding={2}
          radius={2}
          style={{ display: "inline-block" }}
        >
          {cap(student.status)}
        </Badge>

        {/* Actions */}
        <Flex justify="flex-end">
          <MenuButton
            id={`actions-${student.id}`}
            button={
              <Button
                mode="bleed"
                icon={EllipsisVerticalIcon}
                padding={2}
                fontSize={1}
              />
            }
            menu={
              <Menu>
                <MenuItem
                  icon={EyeOpenIcon}
                  text="View Details"
                  onClick={() => onView(student)}
                />
                <MenuDivider />
                {student.status === "active" ? (
                  <MenuItem
                    icon={CloseCircleIcon}
                    text="Make Inactive"
                    tone="caution"
                    onClick={() => onToggleStatus(student)}
                  />
                ) : (
                  <MenuItem
                    icon={CheckmarkCircleIcon}
                    text="Make Active"
                    tone="positive"
                    onClick={() => onToggleStatus(student)}
                  />
                )}
                {student.status === "inactive" && (
                  <>
                    <MenuDivider />
                    <MenuItem
                      icon={TrashIcon}
                      text="Delete Student"
                      tone="critical"
                      onClick={() => onRequestDelete(student)}
                    />
                  </>
                )}
              </Menu>
            }
          />
        </Flex>
      </Grid>
    </Box>
  )
}

// ── Empty state ────────────────────────────────────────────────────────────

function EmptyState() {
  return (
    <Flex direction="column" align="center" justify="center" paddingY={6} gap={3}>
      <Text size={4} style={{ opacity: 0.2 }}>
        <UsersIcon />
      </Text>
      <Stack space={2} style={{ textAlign: "center" }}>
        <Text weight="semibold">No students found</Text>
        <Text size={1} muted>Try adjusting your search or filters.</Text>
      </Stack>
    </Flex>
  )
}

// ── Pagination ─────────────────────────────────────────────────────────────

function Pagination({
  page,
  totalPages,
  totalItems,
  onPrev,
  onNext,
}: {
  page: number
  totalPages: number
  totalItems: number
  onPrev: () => void
  onNext: () => void
}) {
  const from = totalItems === 0 ? 0 : page * PAGE_SIZE + 1
  const to   = Math.min((page + 1) * PAGE_SIZE, totalItems)
  return (
    <Flex align="center" justify="space-between" wrap="wrap" gap={3}>
      <Text size={1} muted>
        {totalItems === 0
          ? "No results"
          : `Showing ${from}–${to} of ${totalItems} student${totalItems !== 1 ? "s" : ""}`}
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
  const toast = useToast()

  const [students, setStudents] = useState(STUDENTS)
  const [search, setSearch]               = useState("")
  const [statusFilter, setStatusFilter]   = useState("all")
  const [courseFilter, setCourseFilter]   = useState("all")
  const [page, setPage]                   = useState(0)
  const [detailsId, setDetailsId]         = useState<number | null>(null)
  const [deleteId, setDeleteId]           = useState<number | null>(null)

  // Derive dialog subjects from current students list (stays fresh after mutations)
  const detailsStudent = detailsId !== null ? students.find((s) => s.id === detailsId) ?? null : null
  const deleteStudent  = deleteId  !== null ? students.find((s) => s.id === deleteId)  ?? null : null

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim()
    return students.filter((s) => {
      if (q && !s.name.toLowerCase().includes(q) && !s.phone.includes(q)) return false
      if (statusFilter !== "all" && s.status !== statusFilter) return false
      if (courseFilter !== "all" && !s.enrollments.some((e) => e.course === courseFilter)) return false
      return true
    })
  }, [students, search, statusFilter, courseFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage   = Math.min(page, totalPages - 1)
  const paged      = filtered.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE)

  const hasActiveFilters = search !== "" || statusFilter !== "all" || courseFilter !== "all"

  function handleToggleStatus(student: Student) {
    const newStatus: StudentStatus = student.status === "active" ? "inactive" : "active"
    setStudents((prev) => prev.map((s) => (s.id === student.id ? { ...s, status: newStatus } : s)))
    toast.push({ title: `${student.name} marked as ${newStatus}`, status: "success", duration: 3000 })
  }

  function handleDelete() {
    if (!deleteStudent) return
    setStudents((prev) => prev.filter((s) => s.id !== deleteStudent.id))
    toast.push({ title: `${deleteStudent.name} has been deleted`, status: "success", duration: 3000 })
    setDeleteId(null)
    setDetailsId(null)
  }

  function handleSearch(e: React.ChangeEvent<HTMLInputElement>) {
    setSearch(e.currentTarget.value)
    setPage(0)
  }

  function handleStatus(e: React.ChangeEvent<HTMLSelectElement>) {
    setStatusFilter(e.currentTarget.value)
    setPage(0)
  }

  function handleCourse(e: React.ChangeEvent<HTMLSelectElement>) {
    setCourseFilter(e.currentTarget.value)
    setPage(0)
  }

  function clearFilters() {
    setSearch("")
    setStatusFilter("all")
    setCourseFilter("all")
    setPage(0)
  }

  return (
    <Box overflow="auto" height="fill">
      {/* ── Dialogs ────────────────────────────────────────────── */}
      {detailsStudent && (
        <DetailsDialog
          student={detailsStudent}
          onClose={() => setDetailsId(null)}
          onToggleStatus={handleToggleStatus}
          onRequestDelete={(s) => { setDetailsId(null); setDeleteId(s.id) }}
        />
      )}
      {deleteStudent && (
        <DeleteDialog
          student={deleteStudent}
          onClose={() => setDeleteId(null)}
          onConfirm={handleDelete}
        />
      )}

      {/* ── Page content ───────────────────────────────────────── */}
      <Container width={4} paddingX={4} paddingY={5}>
        <Stack space={5}>
          {/* Title */}
          <Stack space={2}>
            <Heading size={3}>Students</Heading>
            <Text size={1} muted>
              {students.length} registered student{students.length !== 1 ? "s" : ""}
            </Text>
          </Stack>

          {/* Search & Filters */}
          <Card padding={4} radius={2} shadow={1}>
            <Flex gap={3} align="flex-end" wrap="wrap">
              <Box flex={1} style={{ minWidth: "220px" }}>
                <Stack space={2}>
                  <Label size={0}>Search</Label>
                  <TextInput
                    icon={SearchIcon}
                    placeholder="Name or phone number…"
                    value={search}
                    onChange={handleSearch}
                    clearButton={search.length > 0}
                    onClear={() => { setSearch(""); setPage(0) }}
                  />
                </Stack>
              </Box>

              <Box style={{ minWidth: "150px" }}>
                <Stack space={2}>
                  <Label size={0}>Status</Label>
                  <Select value={statusFilter} onChange={handleStatus}>
                    <option value="all">All statuses</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </Select>
                </Stack>
              </Box>

              <Box style={{ minWidth: "180px" }}>
                <Stack space={2}>
                  <Label size={0}>Course</Label>
                  <Select value={courseFilter} onChange={handleCourse}>
                    <option value="all">All courses</option>
                    {COURSES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </Select>
                </Stack>
              </Box>

              {hasActiveFilters && (
                <Box>
                  <Button
                    mode="ghost"
                    tone="critical"
                    text="Clear"
                    onClick={clearFilters}
                    fontSize={1}
                    padding={3}
                  />
                </Box>
              )}
            </Flex>
          </Card>

          {/* Table */}
          <Card padding={0} radius={2} shadow={1} overflow="hidden">
            <Box padding={4} paddingBottom={3}>
              <TableHeader />
            </Box>

            {paged.length === 0 ? (
              <EmptyState />
            ) : (
              <Stack space={0}>
                {paged.map((student, i) => (
                  <Box key={student.id}>
                    <StudentRow
                      student={student}
                      index={safePage * PAGE_SIZE + i}
                      onView={(s) => setDetailsId(s.id)}
                      onToggleStatus={handleToggleStatus}
                      onRequestDelete={(s) => setDeleteId(s.id)}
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
