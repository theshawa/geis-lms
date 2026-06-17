import { SearchIcon, UsersIcon } from "@sanity/icons"
import {
  Avatar,
  Badge,
  Box,
  Button,
  Card,
  Container,
  Flex,
  Grid,
  Heading,
  Label,
  Select,
  Spinner,
  Stack,
  Text,
  TextInput,
} from "@sanity/ui"
import { useMemo, useState } from "react"

import { COURSES, STUDENTS, type Student } from "./data"

const PAGE_SIZE = 10

const STATUS_TONE: Record<Student["status"], "positive" | "default"> = {
  active: "positive",
  inactive: "default",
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

// ── Enrolled courses cell ──────────────────────────────────────────────────

function CoursesBadges({ courses }: { courses: string[] }) {
  const visible = courses.slice(0, 1)
  const extra = courses.length - 1
  return (
    <Flex gap={1} wrap="wrap" align="center">
      {visible.map((c) => (
        <Badge key={c} fontSize={0} padding={2} radius={2} tone="primary" mode="outline">
          {c}
        </Badge>
      ))}
      {extra > 0 && (
        <Text size={0} muted>
          +{extra} more
        </Text>
      )}
    </Flex>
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
        <Text size={1} muted>
          Try adjusting your search or filter.
        </Text>
      </Stack>
    </Flex>
  )
}

// ── Table header ───────────────────────────────────────────────────────────

const COL_TEMPLATE = "32px 2fr 1.4fr 2fr 1fr 0.8fr"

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
        </Grid>
      </Box>
      <RowDivider />
    </>
  )
}

// ── Table row ──────────────────────────────────────────────────────────────

function StudentRow({ student, index }: { student: Student; index: number }) {
  return (
    <Box paddingY={3} paddingX={3}>
      <Grid style={{ gridTemplateColumns: COL_TEMPLATE, alignItems: "center", gap: "12px" }}>
        <Text size={1} muted>
          {index + 1}
        </Text>

        <Flex align="center" gap={2}>
          <Avatar size={0} initials={student.initials} />
          <Text size={1} weight="medium">
            {student.name}
          </Text>
        </Flex>

        <Text size={1} muted style={{ fontVariantNumeric: "tabular-nums" }}>
          {student.phone}
        </Text>

        <CoursesBadges courses={student.enrolledCourses} />

        <Text size={1} muted>
          {formatDate(student.joinDate)}
        </Text>

        <Badge
          tone={STATUS_TONE[student.status]}
          fontSize={0}
          padding={2}
          radius={2}
          style={{ display: "inline-block" }}
        >
          {student.status.charAt(0).toUpperCase() + student.status.slice(1)}
        </Badge>
      </Grid>
    </Box>
  )
}

// ── Pagination ─────────────────────────────────────────────────────────────

interface PaginationProps {
  page: number
  totalPages: number
  totalItems: number
  onPrev: () => void
  onNext: () => void
}

function Pagination({ page, totalPages, totalItems, onPrev, onNext }: PaginationProps) {
  const from = totalItems === 0 ? 0 : page * PAGE_SIZE + 1
  const to = Math.min((page + 1) * PAGE_SIZE, totalItems)

  return (
    <Flex align="center" justify="space-between" wrap="wrap" gap={3}>
      <Text size={1} muted>
        {totalItems === 0
          ? "No results"
          : `Showing ${from}–${to} of ${totalItems} student${totalItems !== 1 ? "s" : ""}`}
      </Text>

      <Flex align="center" gap={2}>
        <Button
          mode="ghost"
          text="Previous"
          disabled={page === 0}
          onClick={onPrev}
          fontSize={1}
          padding={2}
        />
        <Text size={1} muted>
          Page {totalPages === 0 ? 0 : page + 1} of {totalPages}
        </Text>
        <Button
          mode="ghost"
          text="Next"
          disabled={page >= totalPages - 1}
          onClick={onNext}
          fontSize={1}
          padding={2}
        />
      </Flex>
    </Flex>
  )
}

// ── Main tool ──────────────────────────────────────────────────────────────

export function StudentsTool() {
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [courseFilter, setCourseFilter] = useState("all")
  const [page, setPage] = useState(0)

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim()
    return STUDENTS.filter((s) => {
      if (q && !s.name.toLowerCase().includes(q) && !s.phone.includes(q)) return false
      if (statusFilter !== "all" && s.status !== statusFilter) return false
      if (courseFilter !== "all" && !s.enrolledCourses.includes(courseFilter)) return false
      return true
    })
  }, [search, statusFilter, courseFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages - 1)
  const paged = filtered.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE)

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

  const hasActiveFilters = search !== "" || statusFilter !== "all" || courseFilter !== "all"

  return (
    <Box overflow="auto" height="fill">
      <Container width={4} paddingX={4} paddingY={5}>
        <Stack space={5}>
          {/* Page title */}
          <Flex align="flex-end" justify="space-between" wrap="wrap" gap={3}>
            <Stack space={2}>
              <Heading size={3}>Students</Heading>
              <Text size={1} muted>
                {STUDENTS.length} registered student{STUDENTS.length !== 1 ? "s" : ""}
              </Text>
            </Stack>
          </Flex>

          {/* Search & Filters */}
          <Card padding={4} radius={2} shadow={1}>
            <Flex gap={3} align="flex-end" wrap="wrap">
              {/* Search */}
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

              {/* Status filter */}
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

              {/* Course filter */}
              <Box style={{ minWidth: "180px" }}>
                <Stack space={2}>
                  <Label size={0}>Course</Label>
                  <Select value={courseFilter} onChange={handleCourse}>
                    <option value="all">All courses</option>
                    {COURSES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </Select>
                </Stack>
              </Box>

              {/* Clear */}
              {hasActiveFilters && (
                <Box>
                  <Button
                    mode="ghost"
                    tone="critical"
                    text="Clear"
                    onClick={clearFilters}
                    fontSize={1}
                    padding={3}
                    style={{ alignSelf: "flex-end" }}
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
                    <StudentRow student={student} index={safePage * PAGE_SIZE + i} />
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
