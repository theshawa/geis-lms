import { CreditCardIcon } from "@sanity/icons"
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
} from "@sanity/ui"
import { useState } from "react"

import {
  ANNOUNCEMENTS,
  COURSE_STATS,
  RECENT_ENROLLMENTS,
  STATS,
  type DashboardEnrollment,
} from "./data"

// ── Badge style ────────────────────────────────────────────────────────────

const BADGE_STYLE: React.CSSProperties = {
  display:      "inline-block",
  width:        "max-content",
  maxWidth:     "100%",
  overflow:     "hidden",
  textOverflow: "ellipsis",
  whiteSpace:   "nowrap",
}

// ── Helpers ────────────────────────────────────────────────────────────────

const ENROLLMENT_TONE: Record<"active" | "expired", "positive" | "caution"> = {
  active:  "positive",
  expired: "caution",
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
  row: DashboardEnrollment
  onClose: () => void
}) {
  const { payment } = row
  return (
    <Dialog
      id="dashboard-payment-dialog"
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
            <Avatar size={1} initials={row.initials} />
            <Stack space={1}>
              <Text size={1} weight="semibold">{row.student}</Text>
              <Text size={0} muted>{row.course}</Text>
            </Stack>
          </Flex>

          <RowDivider />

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

// ── Sub-components ─────────────────────────────────────────────────────────

function SectionHeading({ title }: { title: string }) {
  return (
    <Box paddingBottom={3}>
      <Heading size={1}>{title}</Heading>
    </Box>
  )
}

function StatCards() {
  return (
    <Grid columns={[1, 2, 2, 4]} gap={3}>
      {STATS.map((stat) => (
        <Card key={stat.label} padding={4} radius={2} shadow={1}>
          <Stack space={3}>
            <Label size={0} muted>{stat.label}</Label>
            <Heading size={3}>{stat.value}</Heading>
            <Text size={1} muted>{stat.note}</Text>
          </Stack>
        </Card>
      ))}
    </Grid>
  )
}

function RecentEnrollments({ onViewPayment }: { onViewPayment: (row: DashboardEnrollment) => void }) {
  return (
    <Card padding={4} radius={2} shadow={1}>
      <SectionHeading title="Recent Enrollments" />

      <Box paddingBottom={2}>
        <Grid style={{ gridTemplateColumns: "2fr 2fr 110px 80px 40px", gap: "12px" }}>
          <Label size={0} muted>Student</Label>
          <Label size={0} muted>Course</Label>
          <Label size={0} muted>Date</Label>
          <Label size={0} muted>Status</Label>
          <Box />
        </Grid>
      </Box>

      <RowDivider />

      <Stack space={0}>
        {RECENT_ENROLLMENTS.map((row, i) => (
          <Box key={row.id}>
            <Box paddingY={3}>
              <Grid style={{ gridTemplateColumns: "2fr 2fr 110px 80px 40px", alignItems: "center", gap: "12px" }}>
                <Flex align="center" gap={2}>
                  <Avatar size={0} initials={row.initials} />
                  <Text size={1} weight="medium">{row.student}</Text>
                </Flex>
                <Text size={1} muted>{row.course}</Text>
                <Text size={1} muted>{formatDate(row.enrolledDate)}</Text>
                <Badge tone={ENROLLMENT_TONE[row.status]} fontSize={0} padding={2} radius={2} style={BADGE_STYLE}>
                  {cap(row.status)}
                </Badge>
                <Flex justify="flex-end">
                  <Button
                    mode="bleed" icon={CreditCardIcon} padding={2} fontSize={1}
                    title="Payment details"
                    onClick={() => onViewPayment(row)}
                  />
                </Flex>
              </Grid>
            </Box>
            {i < RECENT_ENROLLMENTS.length - 1 && <RowDivider />}
          </Box>
        ))}
      </Stack>
    </Card>
  )
}

function CourseStatistics() {
  return (
    <Card padding={4} radius={2} shadow={1}>
      <SectionHeading title="Course Statistics" />

      <Box paddingBottom={2}>
        <Grid style={{ gridTemplateColumns: "2fr 80px 80px 80px 90px", gap: "12px" }}>
          <Label size={0} muted>Course</Label>
          <Label size={0} muted>Students</Label>
          <Label size={0} muted>Modules</Label>
          <Label size={0} muted>Lessons</Label>
          <Label size={0} muted>Status</Label>
        </Grid>
      </Box>

      <RowDivider />

      <Stack space={0}>
        {COURSE_STATS.map((course, i) => (
          <Box key={course.name}>
            <Box paddingY={3}>
              <Grid style={{ gridTemplateColumns: "2fr 80px 80px 80px 90px", alignItems: "center", gap: "12px" }}>
                <Text size={1} weight="medium">{course.name}</Text>
                <Text size={1} muted>{course.students}</Text>
                <Text size={1} muted>{course.modules}</Text>
                <Text size={1} muted>{course.lessons}</Text>
                <Badge
                  tone={course.published ? "positive" : "default"}
                  fontSize={0} padding={2} radius={2}
                  style={BADGE_STYLE}
                >
                  {course.published ? "Published" : "Draft"}
                </Badge>
              </Grid>
            </Box>
            {i < COURSE_STATS.length - 1 && <RowDivider />}
          </Box>
        ))}
      </Stack>
    </Card>
  )
}

function RecentAnnouncements() {
  return (
    <Card padding={4} radius={2} shadow={1}>
      <SectionHeading title="Recent Announcements" />

      <Stack space={0}>
        {ANNOUNCEMENTS.map((item, i) => (
          <Box key={item.id}>
            <Box paddingY={3}>
              <Stack space={2}>
                <Flex align="center" justify="space-between" gap={3}>
                  <Text size={1} weight="semibold">{item.title}</Text>
                  <Text size={0} muted style={{ whiteSpace: "nowrap" }}>{formatDate(item.createdAt)}</Text>
                </Flex>
                <Text size={1} muted>{item.description}</Text>
              </Stack>
            </Box>
            {i < ANNOUNCEMENTS.length - 1 && <RowDivider />}
          </Box>
        ))}
      </Stack>
    </Card>
  )
}

// ── Main component ─────────────────────────────────────────────────────────

export function DashboardTool() {
  const [paymentRow, setPaymentRow] = useState<DashboardEnrollment | null>(null)

  return (
    <Box overflow="auto" height="fill">
      {paymentRow && <PaymentDetailsDialog row={paymentRow} onClose={() => setPaymentRow(null)} />}

      <Container width={4} paddingX={4} paddingY={5}>
        <Stack space={6}>
          <Stack space={2}>
            <Heading size={3}>Dashboard</Heading>
            <Text size={1} muted>Welcome back — here is an overview of your LMS.</Text>
          </Stack>

          <StatCards />
          <RecentEnrollments onViewPayment={(row) => setPaymentRow(row)} />
          <RecentAnnouncements />
          <CourseStatistics />
        </Stack>
      </Container>
    </Box>
  )
}
