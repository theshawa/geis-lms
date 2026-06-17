import {
  AddIcon,
  CheckmarkCircleIcon,
  CloseCircleIcon,
  CreditCardIcon,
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

import {
  COURSES,
  COURSE_FEE,
  STUDENTS,
  type Enrollment,
  type EnrollmentStatus,
  type PaymentMethod,
  type Student,
  type StudentStatus,
} from "./data"

// ── Constants ──────────────────────────────────────────────────────────────

const PAGE_SIZE         = 10
const ENROLL_PAGE_SIZE  = 4
const COL_TEMPLATE      = "28px 2fr 1.4fr 2fr 1fr 0.8fr 40px"

const STATUS_TONE: Record<StudentStatus, "positive" | "default"> = {
  active:   "positive",
  inactive: "default",
}

const ENROLLMENT_TONE: Record<EnrollmentStatus, "positive" | "caution"> = {
  active:  "positive",
  expired: "caution",
}

const BADGE_STYLE: React.CSSProperties = {
  display:      "inline-block",
  width:        "max-content",
  maxWidth:     "100%",
  overflow:     "hidden",
  textOverflow: "ellipsis",
  whiteSpace:   "nowrap",
}

const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  cash:          "Cash",
  bank_transfer: "Bank Transfer",
  online:        "Online",
}

const PAYMENT_METHOD_OPTIONS: { value: PaymentMethod; label: string }[] = [
  { value: "cash",          label: "Cash" },
  { value: "bank_transfer", label: "Bank Transfer" },
  { value: "online",        label: "Online" },
]

// ── Helpers ────────────────────────────────────────────────────────────────

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-LK", { day: "numeric", month: "short", year: "numeric" })
}

function todayISO() {
  return new Date().toISOString().split("T")[0]
}

function RowDivider() {
  return <Box style={{ borderTop: "1px solid var(--card-border-color)" }} />
}

// ── Payment details dialog ─────────────────────────────────────────────────
// Opened as a sibling dialog at the top level — never nested inside another dialog.

function PaymentDetailsDialog({
  enrollment,
  onClose,
}: {
  enrollment: Enrollment
  onClose: () => void
}) {
  const { payment } = enrollment
  return (
    <Dialog
      id="payment-details-dialog"
      header="Payment Details"
      onClose={onClose}
      width={0}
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
            <Label size={0} muted>Course</Label>
            <Text size={1} weight="semibold">{enrollment.course}</Text>
          </Stack>
          <Grid columns={2} gap={4}>
            <Stack space={2}>
              <Label size={0} muted>Amount</Label>
              <Text size={2} weight="semibold">LKR {payment.amount.toLocaleString()}</Text>
            </Stack>
            <Stack space={2}>
              <Label size={0} muted>Status</Label>
              <Badge tone="positive" fontSize={0} padding={2} radius={2} style={BADGE_STYLE}>Paid</Badge>
            </Stack>
            <Stack space={2}>
              <Label size={0} muted>Method</Label>
              <Text size={1}>{PAYMENT_METHOD_LABEL[payment.method]}</Text>
            </Stack>
            <Stack space={2}>
              <Label size={0} muted>Date Paid</Label>
              <Text size={1}>{formatDate(payment.paidDate)}</Text>
            </Stack>
          </Grid>
        </Stack>
      </Box>
    </Dialog>
  )
}

// ── Student details dialog (with inline enrollment table) ──────────────────

function DetailsDialog({
  student,
  onClose,
  onToggleStatus,
  onRequestDelete,
  onViewPayment,
  onCreateEnrollment,
}: {
  student: Student
  onClose: () => void
  onToggleStatus: (student: Student) => void
  onRequestDelete: (student: Student) => void
  onViewPayment: (enrollment: Enrollment) => void
  onCreateEnrollment: () => void
}) {
  const [enrollPage, setEnrollPage] = useState(0)
  const totalEnrollPages = Math.max(1, Math.ceil(student.enrollments.length / ENROLL_PAGE_SIZE))
  const safeEnrollPage   = Math.min(enrollPage, totalEnrollPages - 1)
  const pagedEnrollments = student.enrollments.slice(
    safeEnrollPage * ENROLL_PAGE_SIZE,
    (safeEnrollPage + 1) * ENROLL_PAGE_SIZE,
  )

  return (
    <Dialog
      id="student-details-dialog"
      header="Student Details"
      onClose={onClose}
      width={2}
      animate
      footer={
        <Box padding={3}>
          <Flex gap={2} justify="flex-end" align="center">
            {student.status === "inactive" && (
              <Button
                mode="ghost" tone="critical" icon={TrashIcon} text="Delete Student"
                fontSize={1} padding={3}
                onClick={() => { onClose(); onRequestDelete(student) }}
              />
            )}
            <Button
              mode="ghost"
              icon={student.status === "active" ? CloseCircleIcon : CheckmarkCircleIcon}
              tone={student.status === "active" ? "caution" : "positive"}
              text={student.status === "active" ? "Make Inactive" : "Make Active"}
              fontSize={1} padding={3}
              onClick={() => onToggleStatus(student)}
            />
            <Button mode="default" text="Close" fontSize={1} padding={3} onClick={onClose} />
          </Flex>
        </Box>
      }
    >
      <Box padding={4}>
        <Stack space={5}>
          {/* Profile */}
          <Flex gap={4} align="center">
            <Avatar size={2} initials={student.initials} />
            <Stack space={2}>
              <Heading size={2}>{student.name}</Heading>
              <Badge tone={STATUS_TONE[student.status]} fontSize={0} padding={2} radius={2} style={BADGE_STYLE}>
                {cap(student.status)}
              </Badge>
            </Stack>
          </Flex>

          {/* Info */}
          <Grid columns={2} gap={4}>
            <Stack space={2}>
              <Label size={0} muted>Phone</Label>
              <Text size={1} style={{ fontVariantNumeric: "tabular-nums" }}>{student.phone}</Text>
            </Stack>
            <Stack space={2}>
              <Label size={0} muted>Joined</Label>
              <Text size={1}>{formatDate(student.joinDate)}</Text>
            </Stack>
          </Grid>

          <RowDivider />

          {/* Enrollments section */}
          <Flex align="center" justify="space-between">
            <Heading size={0}>
              Enrollments ({student.enrollments.length})
            </Heading>
            <Button
              mode="ghost" icon={AddIcon} tone="primary"
              text="Add Enrollment" fontSize={1} padding={2}
              onClick={onCreateEnrollment}
            />
          </Flex>

          {student.enrollments.length === 0 ? (
            <Text size={1} muted>No enrollments yet.</Text>
          ) : (
            <Stack space={3}>
              <Card radius={2} overflow="hidden" border>
                {/* Table header */}
                <Box padding={3} style={{ background: "var(--card-muted-bg-color)" }}>
                  <Grid style={{ gridTemplateColumns: "1fr 110px 80px 120px 40px", gap: "12px" }}>
                    <Label size={0} muted>Course</Label>
                    <Label size={0} muted>Enrolled</Label>
                    <Label size={0} muted>Status</Label>
                    <Label size={0} muted>Amount</Label>
                    <Box />
                  </Grid>
                </Box>
                <RowDivider />

                {pagedEnrollments.map((e, i) => (
                  <Box key={e.course}>
                    <Box padding={3}>
                      <Grid style={{ gridTemplateColumns: "1fr 110px 80px 120px 40px", alignItems: "center", gap: "12px" }}>
                        <Text size={1} weight="medium">{e.course}</Text>
                        <Text size={1} muted>{formatDate(e.enrolledDate)}</Text>
                        <Badge
                          tone={ENROLLMENT_TONE[e.status]}
                          fontSize={0} padding={2} radius={2}
                          style={BADGE_STYLE}
                        >
                          {cap(e.status)}
                        </Badge>
                        <Text size={1}>LKR {e.payment.amount.toLocaleString()}</Text>
                        <Flex justify="flex-end">
                          <Button
                            mode="bleed" icon={CreditCardIcon} padding={2} fontSize={1}
                            title="Payment details"
                            onClick={() => onViewPayment(e)}
                          />
                        </Flex>
                      </Grid>
                    </Box>
                    {i < pagedEnrollments.length - 1 && <RowDivider />}
                  </Box>
                ))}
              </Card>

              {/* Enrollment pagination */}
              {student.enrollments.length > ENROLL_PAGE_SIZE && (
                <Flex align="center" justify="space-between">
                  <Text size={0} muted>
                    {safeEnrollPage * ENROLL_PAGE_SIZE + 1}–{Math.min((safeEnrollPage + 1) * ENROLL_PAGE_SIZE, student.enrollments.length)} of {student.enrollments.length}
                  </Text>
                  <Flex gap={2}>
                    <Button
                      mode="ghost" text="Prev" fontSize={1} padding={2}
                      disabled={safeEnrollPage === 0}
                      onClick={() => setEnrollPage((p) => Math.max(0, p - 1))}
                    />
                    <Button
                      mode="ghost" text="Next" fontSize={1} padding={2}
                      disabled={safeEnrollPage >= totalEnrollPages - 1}
                      onClick={() => setEnrollPage((p) => Math.min(totalEnrollPages - 1, p + 1))}
                    />
                  </Flex>
                </Flex>
              )}
            </Stack>
          )}
        </Stack>
      </Box>
    </Dialog>
  )
}

// ── Create enrollment dialog ───────────────────────────────────────────────

function CreateEnrollmentDialog({
  student,
  onClose,
  onSubmit,
}: {
  student: Student
  onClose: () => void
  onSubmit: (enrollment: Enrollment) => void
}) {
  const enrolledCourses  = new Set(student.enrollments.map((e) => e.course))
  const availableCourses = COURSES.filter((c) => COURSE_FEE[c] > 0 && !enrolledCourses.has(c))

  const [course, setCourse]     = useState(availableCourses[0] ?? "")
  const [amount, setAmount]     = useState(String(COURSE_FEE[availableCourses[0] ?? ""] ?? 0))
  const [method, setMethod]     = useState<PaymentMethod>("cash")
  const [paidDate, setPaidDate] = useState(todayISO())
  const [errors, setErrors]     = useState<Record<string, string>>({})

  function handleCourseChange(c: string) {
    setCourse(c)
    setAmount(String(COURSE_FEE[c] ?? 0))
    setErrors((p) => ({ ...p, course: "" }))
  }

  function handleSubmit() {
    const e: Record<string, string> = {}
    if (!course) e.course = "Please select a course."
    const amt = Number(amount)
    if (!amount || isNaN(amt) || amt <= 0) e.amount = "Enter a valid amount greater than zero."
    if (!paidDate) e.paidDate = "Enter the payment date."
    if (Object.keys(e).length > 0) { setErrors(e); return }
    onSubmit({
      course,
      enrolledDate: todayISO(),
      status: "active",
      payment: { amount: amt, method, paidDate },
    })
  }

  if (availableCourses.length === 0) {
    return (
      <Dialog
        id="create-enrollment-dialog"
        header="New Enrollment"
        onClose={onClose}
        width={0}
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
          <Text size={1} muted>{student.name} is already enrolled in all available courses.</Text>
        </Box>
      </Dialog>
    )
  }

  return (
    <Dialog
      id="create-enrollment-dialog"
      header="New Enrollment"
      onClose={onClose}
      width={1}
      animate
      footer={
        <Box padding={3}>
          <Flex gap={2} justify="flex-end">
            <Button mode="ghost" text="Cancel" fontSize={1} padding={3} onClick={onClose} />
            <Button icon={AddIcon} tone="primary" text="Create Enrollment" fontSize={1} padding={3} onClick={handleSubmit} />
          </Flex>
        </Box>
      }
    >
      <Box padding={4}>
        <Stack space={4}>
          <Stack space={1}>
            <Text size={1} weight="semibold">{student.name}</Text>
            <Text size={0} muted>{student.phone}</Text>
          </Stack>

          <RowDivider />

          <Stack space={2}>
            <Label size={0}>Course</Label>
            <Select
              value={course}
              onChange={(e: React.ChangeEvent<HTMLSelectElement>) => handleCourseChange(e.currentTarget.value)}
            >
              {availableCourses.map((c) => (
                <option key={c} value={c}>{c} — LKR {COURSE_FEE[c].toLocaleString()}</option>
              ))}
            </Select>
            {errors.course && <Text size={0} style={{ color: "var(--card-critical-fg-color)" }}>{errors.course}</Text>}
          </Stack>

          <Stack space={2}>
            <Label size={0}>Amount (LKR)</Label>
            <TextInput
              type="number"
              value={amount}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => { setAmount(e.currentTarget.value); setErrors((p) => ({ ...p, amount: "" })) }}
            />
            {errors.amount && <Text size={0} style={{ color: "var(--card-critical-fg-color)" }}>{errors.amount}</Text>}
          </Stack>

          <Stack space={2}>
            <Label size={0}>Payment Method</Label>
            <Select
              value={method}
              onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setMethod(e.currentTarget.value as PaymentMethod)}
            >
              {PAYMENT_METHOD_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </Select>
          </Stack>

          <Stack space={2}>
            <Label size={0}>Date Paid</Label>
            <TextInput
              type="date"
              value={paidDate}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => { setPaidDate(e.currentTarget.value); setErrors((p) => ({ ...p, paidDate: "" })) }}
            />
            {errors.paidDate && <Text size={0} style={{ color: "var(--card-critical-fg-color)" }}>{errors.paidDate}</Text>}
          </Stack>
        </Stack>
      </Box>
    </Dialog>
  )
}

// ── Delete confirmation dialog ─────────────────────────────────────────────

function DeleteDialog({
  student,
  onClose,
  onConfirm,
}: {
  student: Student
  onClose: () => void
  onConfirm: () => void
}) {
  return (
    <Dialog
      id="student-delete-dialog"
      header="Delete Student"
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
        <Stack space={3}>
          <Text size={1}>Are you sure you want to delete <strong>{student.name}</strong>? This action cannot be undone.</Text>
          <Text size={1} muted>Only inactive students can be deleted.</Text>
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

// ── Course badges ──────────────────────────────────────────────────────────

function CoursesBadges({ student }: { student: Student }) {
  const [first, ...rest] = student.enrollments.map((e) => e.course)
  if (!first) return <Text size={1} muted>—</Text>
  return (
    <Flex gap={1} wrap="nowrap" align="center">
      <Badge fontSize={0} padding={2} radius={2} tone="primary" mode="outline">{first}</Badge>
      {rest.length > 0 && <Text size={0} muted>+{rest.length}</Text>}
    </Flex>
  )
}

// ── Student row ────────────────────────────────────────────────────────────

function StudentRow({
  student, index, onView, onToggleStatus, onRequestDelete, onCreateEnrollment,
}: {
  student: Student
  index: number
  onView: (s: Student) => void
  onToggleStatus: (s: Student) => void
  onRequestDelete: (s: Student) => void
  onCreateEnrollment: (s: Student) => void
}) {
  return (
    <Box paddingY={3} paddingX={3}>
      <Grid style={{ gridTemplateColumns: COL_TEMPLATE, alignItems: "center", gap: "12px" }}>
        <Text size={1} muted>{index + 1}</Text>

        <Flex align="center" gap={2}>
          <Avatar size={0} initials={student.initials} />
          <Text size={1} weight="medium">{student.name}</Text>
        </Flex>

        <Text size={1} muted style={{ fontVariantNumeric: "tabular-nums" }}>{student.phone}</Text>

        <CoursesBadges student={student} />

        <Text size={1} muted>{formatDate(student.joinDate)}</Text>

        <Badge tone={STATUS_TONE[student.status]} fontSize={0} padding={2} radius={2} style={BADGE_STYLE}>
          {cap(student.status)}
        </Badge>

        <Flex justify="flex-end">
          <MenuButton
            id={`actions-${student.id}`}
            button={<Button mode="bleed" icon={EllipsisVerticalIcon} padding={2} fontSize={1} />}
            menu={
              <Menu>
                <MenuItem icon={EyeOpenIcon}  text="View Details"       onClick={() => onView(student)} />
                <MenuItem icon={AddIcon}       text="Add Enrollment"     tone="primary"  onClick={() => onCreateEnrollment(student)} />
                <MenuDivider />
                {student.status === "active" ? (
                  <MenuItem icon={CloseCircleIcon}    text="Make Inactive" tone="caution"  onClick={() => onToggleStatus(student)} />
                ) : (
                  <MenuItem icon={CheckmarkCircleIcon} text="Make Active"  tone="positive" onClick={() => onToggleStatus(student)} />
                )}
                {student.status === "inactive" && (
                  <>
                    <MenuDivider />
                    <MenuItem icon={TrashIcon} text="Delete Student" tone="critical" onClick={() => onRequestDelete(student)} />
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
      <Text size={4} style={{ opacity: 0.2 }}><UsersIcon /></Text>
      <Stack space={2} style={{ textAlign: "center" }}>
        <Text weight="semibold">No students found</Text>
        <Text size={1} muted>Try adjusting your search or filters.</Text>
      </Stack>
    </Flex>
  )
}

// ── Pagination ─────────────────────────────────────────────────────────────

function Pagination({
  page, totalPages, totalItems, onPrev, onNext,
}: {
  page: number; totalPages: number; totalItems: number; onPrev: () => void; onNext: () => void
}) {
  const from = totalItems === 0 ? 0 : page * PAGE_SIZE + 1
  const to   = Math.min((page + 1) * PAGE_SIZE, totalItems)
  return (
    <Flex align="center" justify="space-between" wrap="wrap" gap={3}>
      <Text size={1} muted>
        {totalItems === 0 ? "No results" : `Showing ${from}–${to} of ${totalItems} student${totalItems !== 1 ? "s" : ""}`}
      </Text>
      <Flex align="center" gap={2}>
        <Button mode="ghost" text="Previous" disabled={page === 0}               onClick={onPrev} fontSize={1} padding={2} />
        <Text size={1} muted>Page {totalPages === 0 ? 0 : page + 1} of {totalPages}</Text>
        <Button mode="ghost" text="Next"     disabled={page >= totalPages - 1}   onClick={onNext} fontSize={1} padding={2} />
      </Flex>
    </Flex>
  )
}

// ── Main tool ──────────────────────────────────────────────────────────────

export function StudentsTool() {
  const toast = useToast()

  const [students, setStudents]               = useState(STUDENTS)
  const [search, setSearch]                   = useState("")
  const [statusFilter, setStatusFilter]       = useState("all")
  const [courseFilter, setCourseFilter]       = useState("all")
  const [page, setPage]                       = useState(0)

  // All dialogs are siblings — never nested — so closing one never closes another.
  const [detailsId, setDetailsId]             = useState<number | null>(null)
  const [paymentEnrollment, setPaymentEnrollment] = useState<Enrollment | null>(null)
  const [createEnrollmentId, setCreateEnrollmentId] = useState<number | null>(null)
  const [deleteId, setDeleteId]               = useState<number | null>(null)

  const detailsStudent          = detailsId             !== null ? students.find((s) => s.id === detailsId)             ?? null : null
  const createEnrollmentStudent = createEnrollmentId    !== null ? students.find((s) => s.id === createEnrollmentId)    ?? null : null
  const deleteStudent           = deleteId              !== null ? students.find((s) => s.id === deleteId)              ?? null : null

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
    setStudents((prev) => prev.map((s) => s.id === student.id ? { ...s, status: newStatus } : s))
    toast.push({ title: `${student.name} marked as ${newStatus}`, status: "success", duration: 3000 })
  }

  function handleDelete() {
    if (!deleteStudent) return
    setStudents((prev) => prev.filter((s) => s.id !== deleteStudent.id))
    toast.push({ title: `${deleteStudent.name} has been deleted`, status: "success", duration: 3000 })
    setDeleteId(null)
    setDetailsId(null)
  }

  function handleCreateEnrollment(enrollment: Enrollment) {
    if (!createEnrollmentStudent) return
    setStudents((prev) =>
      prev.map((s) =>
        s.id === createEnrollmentStudent.id
          ? { ...s, enrollments: [...s.enrollments, enrollment] }
          : s,
      ),
    )
    toast.push({ title: `Enrolled in ${enrollment.course}`, status: "success", duration: 3000 })
    setCreateEnrollmentId(null)
  }

  return (
    <Box overflow="auto" height="fill">
      {/* ── All dialogs at the top level as siblings ─────────────── */}

      {detailsStudent && (
        <DetailsDialog
          student={detailsStudent}
          onClose={() => setDetailsId(null)}
          onToggleStatus={handleToggleStatus}
          onRequestDelete={(s) => { setDetailsId(null); setDeleteId(s.id) }}
          onViewPayment={(e) => setPaymentEnrollment(e)}
          onCreateEnrollment={() => setCreateEnrollmentId(detailsStudent.id)}
        />
      )}

      {paymentEnrollment && (
        <PaymentDetailsDialog
          enrollment={paymentEnrollment}
          onClose={() => setPaymentEnrollment(null)}
        />
      )}

      {createEnrollmentStudent && (
        <CreateEnrollmentDialog
          student={createEnrollmentStudent}
          onClose={() => setCreateEnrollmentId(null)}
          onSubmit={handleCreateEnrollment}
        />
      )}

      {deleteStudent && (
        <DeleteDialog
          student={deleteStudent}
          onClose={() => setDeleteId(null)}
          onConfirm={handleDelete}
        />
      )}

      {/* ── Page ─────────────────────────────────────────────────── */}
      <Container width={4} paddingX={4} paddingY={5}>
        <Stack space={5}>
          <Stack space={2}>
            <Heading size={3}>Students</Heading>
            <Text size={1} muted>{students.length} registered student{students.length !== 1 ? "s" : ""}</Text>
          </Stack>

          <Card padding={4} radius={2} shadow={1}>
            <Flex gap={3} align="flex-end" wrap="wrap">
              <Box flex={1} style={{ minWidth: "220px" }}>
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
              </Box>

              <Box style={{ minWidth: "150px" }}>
                <Stack space={2}>
                  <Label size={0}>Status</Label>
                  <Select value={statusFilter} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => { setStatusFilter(e.currentTarget.value); setPage(0) }}>
                    <option value="all">All statuses</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </Select>
                </Stack>
              </Box>

              <Box style={{ minWidth: "180px" }}>
                <Stack space={2}>
                  <Label size={0}>Course</Label>
                  <Select value={courseFilter} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => { setCourseFilter(e.currentTarget.value); setPage(0) }}>
                    <option value="all">All courses</option>
                    {COURSES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </Select>
                </Stack>
              </Box>

              {hasActiveFilters && (
                <Button
                  mode="ghost" tone="critical" text="Clear"
                  onClick={() => { setSearch(""); setStatusFilter("all"); setCourseFilter("all"); setPage(0) }}
                  fontSize={1} padding={3}
                />
              )}
            </Flex>
          </Card>

          <Card padding={0} radius={2} shadow={1} overflow="hidden">
            <Box padding={4} paddingBottom={3}><TableHeader /></Box>

            {paged.length === 0 ? <EmptyState /> : (
              <Stack space={0}>
                {paged.map((student, i) => (
                  <Box key={student.id}>
                    <StudentRow
                      student={student}
                      index={safePage * PAGE_SIZE + i}
                      onView={(s) => setDetailsId(s.id)}
                      onToggleStatus={handleToggleStatus}
                      onRequestDelete={(s) => setDeleteId(s.id)}
                      onCreateEnrollment={(s) => setCreateEnrollmentId(s.id)}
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
