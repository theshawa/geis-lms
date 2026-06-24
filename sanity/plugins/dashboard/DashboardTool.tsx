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
import { useEffect, useState } from "react"
import { useClient } from "sanity"

// ── Types ──────────────────────────────────────────────────────────────────

type EnrollmentStatus = "pending" | "active" | "rejected" | "expired" | "cancelled"

type RecentEnrollment = {
  id: string
  studentName: string
  courseTitle: string
  status: EnrollmentStatus
  requestedAt: string | null
}

type DashboardData = {
  totalStudents: number
  activeEnrollments: number
  pendingEnrollments: number
  recentEnrollments: RecentEnrollment[]
  enrollmentCountByCourseId: Record<string, number>
}

type SanityCourse = {
  _id: string
  title: string
  isPublished: boolean
  isFree: boolean
  moduleCount: number
  lessonCount: number
}

// ── Constants ──────────────────────────────────────────────────────────────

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

// ── Sub-components ─────────────────────────────────────────────────────────

function SectionHeading({ title }: { title: string }) {
  return (
    <Box paddingBottom={3}>
      <Heading size={1}>{title}</Heading>
    </Box>
  )
}

function StatCards({ data, courseCount, publishedCount }: {
  data: DashboardData | null
  courseCount: number
  publishedCount: number
}) {
  const stats = [
    { label: "Total Students",      value: data ? String(data.totalStudents) : "—",     note: "Registered accounts"         },
    { label: "Published Courses",   value: data ? String(publishedCount) : "—",          note: `${courseCount} total courses` },
    { label: "Active Enrollments",  value: data ? String(data.activeEnrollments) : "—", note: "Currently enrolled"          },
    { label: "Pending Approvals",   value: data ? String(data.pendingEnrollments) : "—", note: "Awaiting review"             },
  ]
  return (
    <Grid columns={[1, 2, 2, 4]} gap={3}>
      {stats.map((stat) => (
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

function RecentEnrollments({ enrollments }: { enrollments: RecentEnrollment[] }) {
  if (enrollments.length === 0) {
    return (
      <Card padding={4} radius={2} shadow={1}>
        <SectionHeading title="Recent Enrollments" />
        <Text size={1} muted>No enrollments yet.</Text>
      </Card>
    )
  }

  return (
    <Card padding={4} radius={2} shadow={1}>
      <SectionHeading title="Recent Enrollments" />

      <Box paddingBottom={2}>
        <Grid style={{ gridTemplateColumns: "2fr 2fr 110px 90px", gap: "12px" }}>
          <Label size={0} muted>Student</Label>
          <Label size={0} muted>Course</Label>
          <Label size={0} muted>Date</Label>
          <Label size={0} muted>Status</Label>
        </Grid>
      </Box>
      <RowDivider />

      <Stack space={0}>
        {enrollments.map((row, i) => (
          <Box key={row.id}>
            <Box paddingY={3}>
              <Grid style={{ gridTemplateColumns: "2fr 2fr 110px 90px", alignItems: "center", gap: "12px" }}>
                <Flex align="center" gap={2}>
                  <Avatar size={0} initials={initials(row.studentName)} />
                  <Text size={1} weight="medium">{row.studentName || "—"}</Text>
                </Flex>
                <Text size={1} muted>{row.courseTitle || "—"}</Text>
                <Text size={1} muted>{formatDate(row.requestedAt)}</Text>
                <Badge tone={ENROLLMENT_TONE[row.status]} fontSize={0} padding={2} radius={2} style={BADGE_STYLE}>
                  {cap(row.status)}
                </Badge>
              </Grid>
            </Box>
            {i < enrollments.length - 1 && <RowDivider />}
          </Box>
        ))}
      </Stack>
    </Card>
  )
}

function CourseStatistics({
  courses,
  enrollmentCountByCourseId,
}: {
  courses: SanityCourse[]
  enrollmentCountByCourseId: Record<string, number>
}) {
  if (courses.length === 0) {
    return (
      <Card padding={4} radius={2} shadow={1}>
        <SectionHeading title="Course Statistics" />
        <Text size={1} muted>No courses found.</Text>
      </Card>
    )
  }

  return (
    <Card padding={4} radius={2} shadow={1}>
      <SectionHeading title="Course Statistics" />

      <Box paddingBottom={2}>
        <Grid style={{ gridTemplateColumns: "2fr 80px 80px 80px 100px", gap: "12px" }}>
          <Label size={0} muted>Course</Label>
          <Label size={0} muted>Enrolled</Label>
          <Label size={0} muted>Modules</Label>
          <Label size={0} muted>Lessons</Label>
          <Label size={0} muted>Enrollment</Label>
        </Grid>
      </Box>
      <RowDivider />

      <Stack space={0}>
        {courses.map((course, i) => (
          <Box key={course._id}>
            <Box paddingY={3}>
              <Grid style={{ gridTemplateColumns: "2fr 80px 80px 80px 100px", alignItems: "center", gap: "12px" }}>
                <Text size={1} weight="medium">{course.title}</Text>
                <Text size={1} muted>{enrollmentCountByCourseId[course._id] ?? 0}</Text>
                <Text size={1} muted>{course.moduleCount ?? 0}</Text>
                <Text size={1} muted>{course.lessonCount ?? 0}</Text>
                <Badge
                  tone={course.isFree ? "positive" : "caution"}
                  fontSize={0} padding={2} radius={2}
                  style={BADGE_STYLE}
                >
                  {course.isFree ? "Free" : "Approval req."}
                </Badge>
              </Grid>
            </Box>
            {i < courses.length - 1 && <RowDivider />}
          </Box>
        ))}
      </Stack>
    </Card>
  )
}

// ── Main component ─────────────────────────────────────────────────────────

export function DashboardTool() {
  const client = useClient({ apiVersion: "2024-01-01" })
  const [data, setData]       = useState<DashboardData | null>(null)
  const [courses, setCourses] = useState<SanityCourse[]>([])

  useEffect(() => {
    fetch("/api/admin/dashboard")
      .then((r) => r.json())
      .then((d: DashboardData) => setData(d))
      .catch(() => {})
  }, [])

  useEffect(() => {
    client
      .fetch<SanityCourse[]>(
        `*[_type == "course"] | order(title asc) {
          _id, title, isPublished, isFree,
          "moduleCount": count(modules),
          "lessonCount": count(modules[].lessons[])
        }`
      )
      .then(setCourses)
      .catch(() => {})
  }, [client])

  const publishedCount = courses.filter((c) => c.isPublished).length

  return (
    <Box overflow="auto" height="fill">
      <Container width={4} paddingX={4} paddingY={5}>
        <Stack space={6}>
          <Stack space={2}>
            <Heading size={3}>Dashboard</Heading>
            <Text size={1} muted>Overview of your LMS.</Text>
          </Stack>

          <StatCards data={data} courseCount={courses.length} publishedCount={publishedCount} />
          <RecentEnrollments enrollments={data?.recentEnrollments ?? []} />
          <CourseStatistics courses={courses} enrollmentCountByCourseId={data?.enrollmentCountByCourseId ?? {}} />
        </Stack>
      </Container>
    </Box>
  )
}
