import {
  CreditCardIcon,
  EllipsisVerticalIcon,
  SearchIcon,
  TrashIcon,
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
  STUDENTS,
  type Enrollment,
  type EnrollmentStatus,
  type Student,
} from "../students/data"

// ── Flat record ────────────────────────────────────────────────────────────

interface FlatEnrollment {
  key: string
  student: Student
  enrollment: Enrollment
}

function flattenEnrollments(students: Student[]): FlatEnrollment[] {
  return students.flatMap((s) =>
    s.enrollments.map((e) => ({ key: `${s.id}:${e.course}`, student: s, enrollment: e })),
  )
}

// ── Constants ──────────────────────────────────────────────────────────────

const PAGE_SIZE    = 12
const COL_TEMPLATE = "28px 2fr 1.8fr 1fr 1fr 1fr 40px 40px"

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

const PAYMENT_METHOD_LABEL: Record<string, string> = {
  cash:          "Cash",
  bank_transfer: "Bank Transfer",
  online:        "Online",
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-LK", { day: "numeric", month: "short", year: "numeric" })
}

function RowDivider() {
  return <Box style={{ borderTop: "1px solid var(--card-border-color)" }} />
}

// ── Payment details dialog ─────────────────────────────────────────────────

function PaymentDetailsDialog({
  row,
  onClose,
}: {
  row: FlatEnrollment
  onClose: () => void
}) {
  const { enrollment, student } = row
  const { payment } = enrollment
  return (
    <Dialog
      id="enrollment-payment-dialog"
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
          <Flex gap={3} align="center">
            <Avatar size={1} initials={student.initials} />
            <Stack space={1}>
              <Text size={1} weight="semibold">{student.name}</Text>
              <Text size={0} muted>{student.phone}</Text>
            </Stack>
          </Flex>

          <RowDivider />

          <Grid columns={2} gap={4}>
            <Stack space={2}>
              <Label size={0} muted>Course</Label>
              <Text size={1}>{enrollment.course}</Text>
            </Stack>
            <Stack space={2}>
              <Label size={0} muted>Enrolled On</Label>
              <Text size={1}>{formatDate(enrollment.enrolledDate)}</Text>
            </Stack>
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
              <Text size={1}>{PAYMENT_METHOD_LABEL[payment.method] ?? payment.method}</Text>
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

// ── Delete confirm dialog ──────────────────────────────────────────────────

function DeleteDialog({
  row,
  onClose,
  onConfirm,
}: {
  row: FlatEnrollment
  onClose: () => void
  onConfirm: () => void
}) {
  return (
    <Dialog
      id="enrollment-delete-dialog"
      header="Remove Enrollment"
      onClose={onClose}
      width={0}
      animate
      footer={
        <Box padding={3}>
          <Flex gap={2} justify="flex-end">
            <Button mode="ghost" text="Cancel" fontSize={1} padding={3} onClick={onClose} />
            <Button tone="critical" icon={TrashIcon} text="Remove" fontSize={1} padding={3} onClick={onConfirm} />
          </Flex>
        </Box>
      }
    >
      <Box padding={4}>
        <Text size={1}>
          Remove <strong>{row.student.name}</strong>'s enrollment in{" "}
          <strong>{row.enrollment.course}</strong>? This cannot be undone.
        </Text>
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
          <Label size={0} muted>Enrolled</Label>
          <Label size={0} muted>Status</Label>
          <Label size={0} muted>Amount</Label>
          <Label size={0} muted>Payment</Label>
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
  onViewPayment,
  onRequestDelete,
}: {
  row: FlatEnrollment
  index: number
  onViewPayment: () => void
  onRequestDelete: () => void
}) {
  const { student, enrollment } = row
  return (
    <Box paddingY={3} paddingX={3}>
      <Grid style={{ gridTemplateColumns: COL_TEMPLATE, alignItems: "center", gap: "12px" }}>
        <Text size={1} muted>{index + 1}</Text>

        <Flex align="center" gap={2}>
          <Avatar size={0} initials={student.initials} />
          <Text size={1} weight="medium">{student.name}</Text>
        </Flex>

        <Text size={1} muted>{enrollment.course}</Text>

        <Text size={1} muted>{formatDate(enrollment.enrolledDate)}</Text>

        <Badge
          tone={ENROLLMENT_TONE[enrollment.status]}
          fontSize={0} padding={2} radius={2}
          style={BADGE_STYLE}
        >
          {cap(enrollment.status)}
        </Badge>

        <Text size={1} style={{ fontVariantNumeric: "tabular-nums" }}>
          LKR {enrollment.payment.amount.toLocaleString()}
        </Text>

        <Flex justify="center">
          <Button
            mode="bleed"
            icon={CreditCardIcon}
            padding={2}
            fontSize={1}
            title="Payment details"
            onClick={onViewPayment}
          />
        </Flex>

        <Flex justify="flex-end">
          <MenuButton
            id={`enrollment-actions-${row.key}`}
            button={<Button mode="bleed" icon={EllipsisVerticalIcon} padding={2} fontSize={1} />}
            menu={
              <Menu>
                <MenuItem icon={TrashIcon} text="Remove Enrollment" tone="critical" onClick={onRequestDelete} />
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
      <Stack space={2} style={{ textAlign: "center" }}>
        <Text weight="semibold">No enrollments found</Text>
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

function SummaryCards({ rows }: { rows: FlatEnrollment[] }) {
  const total    = rows.length
  const active   = rows.filter((r) => r.enrollment.status === "active").length
  const expired  = rows.filter((r) => r.enrollment.status === "expired").length
  const revenue  = rows.reduce((s, r) => s + r.enrollment.payment.amount, 0)

  const stats = [
    { label: "Total Enrollments", value: String(total) },
    { label: "Active",            value: String(active),   tone: "positive" as const },
    { label: "Expired",           value: String(expired),  tone: "caution"  as const },
    { label: "Revenue Collected", value: `LKR ${revenue.toLocaleString()}`, tone: "primary" as const },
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
  const toast = useToast()

  const [students, setStudents]   = useState(STUDENTS)
  const [search, setSearch]       = useState("")
  const [courseFilter, setCourse] = useState("all")
  const [statusFilter, setStatus] = useState("all")
  const [page, setPage]           = useState(0)
  const [paymentKey, setPaymentKey] = useState<string | null>(null)
  const [deleteKey, setDeleteKey]   = useState<string | null>(null)

  const allRows  = useMemo(() => flattenEnrollments(students), [students])

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim()
    return allRows.filter((r) => {
      if (q && !r.student.name.toLowerCase().includes(q) && !r.student.phone.includes(q)) return false
      if (courseFilter !== "all" && r.enrollment.course !== courseFilter) return false
      if (statusFilter !== "all" && r.enrollment.status !== statusFilter) return false
      return true
    })
  }, [allRows, search, courseFilter, statusFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage   = Math.min(page, totalPages - 1)
  const paged      = filtered.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE)

  const paymentRow = paymentKey ? allRows.find((r) => r.key === paymentKey) ?? null : null
  const deleteRow  = deleteKey  ? allRows.find((r) => r.key === deleteKey)  ?? null : null

  function handleDelete() {
    if (!deleteRow) return
    const { student, enrollment } = deleteRow
    setStudents((prev) =>
      prev.map((s) =>
        s.id !== student.id ? s : { ...s, enrollments: s.enrollments.filter((e) => e.course !== enrollment.course) },
      ),
    )
    toast.push({ title: "Enrollment removed", status: "success", duration: 3000 })
    setDeleteKey(null)
  }

  const hasFilters = search !== "" || courseFilter !== "all" || statusFilter !== "all"

  return (
    <Box overflow="auto" height="fill">
      {paymentRow && <PaymentDetailsDialog row={paymentRow} onClose={() => setPaymentKey(null)} />}
      {deleteRow  && <DeleteDialog row={deleteRow} onClose={() => setDeleteKey(null)} onConfirm={handleDelete} />}

      <Container width={4} paddingX={4} paddingY={5}>
        <Stack space={5}>
          <Stack space={2}>
            <Heading size={3}>Enrollments</Heading>
            <Text size={1} muted>
              {allRows.length} enrollment{allRows.length !== 1 ? "s" : ""} across {students.length} students
            </Text>
          </Stack>

          <SummaryCards rows={allRows} />

          {/* Filters */}
          <Card padding={4} radius={2} shadow={1}>
            <Flex gap={3} align="flex-end" wrap="wrap">
              <Box flex={1} style={{ minWidth: "200px" }}>
                <Stack space={2}>
                  <Label size={0}>Search student</Label>
                  <TextInput
                    icon={SearchIcon}
                    placeholder="Name or phone…"
                    value={search}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => { setSearch(e.currentTarget.value); setPage(0) }}
                    clearButton={search.length > 0}
                    onClear={() => { setSearch(""); setPage(0) }}
                  />
                </Stack>
              </Box>

              <Box style={{ minWidth: "180px" }}>
                <Stack space={2}>
                  <Label size={0}>Course</Label>
                  <Select value={courseFilter} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => { setCourse(e.currentTarget.value); setPage(0) }}>
                    <option value="all">All courses</option>
                    {COURSES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </Select>
                </Stack>
              </Box>

              <Box style={{ minWidth: "150px" }}>
                <Stack space={2}>
                  <Label size={0}>Status</Label>
                  <Select value={statusFilter} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => { setStatus(e.currentTarget.value); setPage(0) }}>
                    <option value="all">All statuses</option>
                    <option value="active">Active</option>
                    <option value="expired">Expired</option>
                  </Select>
                </Stack>
              </Box>

              {hasFilters && (
                <Button
                  mode="ghost" tone="critical" text="Clear"
                  onClick={() => { setSearch(""); setCourse("all"); setStatus("all"); setPage(0) }}
                  fontSize={1} padding={3}
                />
              )}
            </Flex>
          </Card>

          {/* Table */}
          <Card padding={0} radius={2} shadow={1} overflow="hidden">
            <Box padding={4} paddingBottom={3}><TableHeader /></Box>

            {paged.length === 0 ? <EmptyState /> : (
              <Stack space={0}>
                {paged.map((row, i) => (
                  <Box key={row.key}>
                    <EnrollmentRow
                      row={row}
                      index={safePage * PAGE_SIZE + i}
                      onViewPayment={() => setPaymentKey(row.key)}
                      onRequestDelete={() => setDeleteKey(row.key)}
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
