import {
  Avatar,
  Badge,
  Box,
  Card,
  Container,
  Flex,
  Grid,
  Heading,
  Label,
  Stack,
  Text,
} from "@sanity/ui"

import {
  ANNOUNCEMENTS,
  COURSE_STATS,
  RECENT_ENROLLMENTS,
  STATS,
} from "./data"

// ── Helpers ────────────────────────────────────────────────────────────────

const STATUS_TONE: Record<string, "positive" | "caution" | "critical"> = {
  approved: "positive",
  pending: "caution",
  rejected: "critical",
}

const ANNOUNCEMENT_TONE: Record<string, "critical" | "positive" | "primary"> = {
  cancellation: "critical",
  "new-content": "positive",
  event: "primary",
}

const ANNOUNCEMENT_LABEL: Record<string, string> = {
  cancellation: "Cancellation",
  "new-content": "New Content",
  event: "Event",
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-LK", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

function RowDivider() {
  return (
    <Box
      style={{
        borderTop: "1px solid var(--card-border-color)",
        marginLeft: 0,
      }}
    />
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
            <Label size={0} muted>
              {stat.label}
            </Label>
            <Heading size={3}>{stat.value}</Heading>
            <Text size={1} muted>
              {stat.note}
            </Text>
          </Stack>
        </Card>
      ))}
    </Grid>
  )
}

function RecentEnrollments() {
  return (
    <Card padding={4} radius={2} shadow={1}>
      <SectionHeading title="Recent Enrollments" />

      {/* Header row */}
      <Box paddingBottom={2}>
        <Grid style={{ gridTemplateColumns: "2fr 2fr 1fr 1fr" }}>
          <Label size={0} muted>Student</Label>
          <Label size={0} muted>Course</Label>
          <Label size={0} muted>Date</Label>
          <Label size={0} muted>Status</Label>
        </Grid>
      </Box>

      <RowDivider />

      <Stack space={0}>
        {RECENT_ENROLLMENTS.map((row, i) => (
          <Box key={row.id}>
            <Box paddingY={3}>
              <Grid
                style={{
                  gridTemplateColumns: "2fr 2fr 1fr 1fr",
                  alignItems: "center",
                }}
              >
                <Flex align="center" gap={2}>
                  <Avatar size={0} initials={row.initials} />
                  <Text size={1} weight="medium">
                    {row.student}
                  </Text>
                </Flex>
                <Text size={1} muted>
                  {row.course}
                </Text>
                <Text size={1} muted>
                  {formatDate(row.date)}
                </Text>
                <Badge
                  tone={STATUS_TONE[row.status]}
                  fontSize={0}
                  padding={2}
                  radius={2}
                  style={{ display: "inline-block" }}
                >
                  {row.status.charAt(0).toUpperCase() + row.status.slice(1)}
                </Badge>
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

      {/* Header row */}
      <Box paddingBottom={2}>
        <Grid style={{ gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr" }}>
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
              <Grid
                style={{
                  gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr",
                  alignItems: "center",
                }}
              >
                <Text size={1} weight="medium">
                  {course.name}
                </Text>
                <Text size={1} muted>
                  {course.students}
                </Text>
                <Text size={1} muted>
                  {course.modules}
                </Text>
                <Text size={1} muted>
                  {course.lessons}
                </Text>
                <Badge
                  tone={course.published ? "positive" : "default"}
                  fontSize={0}
                  padding={2}
                  radius={2}
                  style={{ display: "inline-block" }}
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
                <Flex align="center" gap={2} wrap="wrap">
                  <Text size={1} weight="semibold">
                    {item.title}
                  </Text>
                  <Badge
                    tone={ANNOUNCEMENT_TONE[item.type]}
                    fontSize={0}
                    padding={2}
                    radius={2}
                  >
                    {ANNOUNCEMENT_LABEL[item.type]}
                  </Badge>
                </Flex>
                <Text size={1} muted>
                  {item.body}
                </Text>
                <Text size={0} muted>
                  {formatDate(item.date)}
                </Text>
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
  return (
    <Box overflow="auto" height="fill">
      <Container width={4} paddingX={4} paddingY={5}>
        <Stack space={6}>
          {/* Page title */}
          <Stack space={2}>
            <Heading size={3}>Dashboard</Heading>
            <Text size={1} muted>
              Welcome back — here is an overview of your LMS.
            </Text>
          </Stack>

          {/* Stat cards */}
          <StatCards />

          {/* Recent enrollments */}
          <RecentEnrollments />

          {/* Recent announcements */}
          <RecentAnnouncements />

          {/* Course statistics */}
          <CourseStatistics />
        </Stack>
      </Container>
    </Box>
  )
}
