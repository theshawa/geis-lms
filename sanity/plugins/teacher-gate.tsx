import { useEffect, useState, type ComponentType } from "react"
import { Box, Button, Card, Container, Flex, Spinner, Stack, Text } from "@sanity/ui"

type Access = "checking" | "teacher" | "denied" | "error"

/**
 * Studio users sign in to Sanity, but the /api/admin routes need a teacher
 * session on the site itself. This explains that instead of showing empty data.
 * It is only a message: the real check is getTeacher() in each route.
 */
export function withTeacherGate(Tool: ComponentType) {
  return function TeacherGate() {
    const [access, setAccess] = useState<Access>("checking")

    useEffect(() => {
      let cancelled = false
      fetch("/api/auth/session", { cache: "no-store" })
        .then((r) => {
          if (!r.ok) throw new Error()
          return r.json()
        })
        .then((d: { teacher?: boolean }) => {
          if (!cancelled) setAccess(d.teacher ? "teacher" : "denied")
        })
        .catch(() => {
          if (!cancelled) setAccess("error")
        })
      return () => { cancelled = true }
    }, [])

    if (access === "teacher") return <Tool />

    if (access === "checking") {
      return (
        <Flex align="center" justify="center" height="fill">
          <Spinner muted />
        </Flex>
      )
    }

    return (
      <Box overflow="auto" height="fill">
        <Container width={1} paddingX={4} paddingY={6}>
          <Card padding={5} radius={2} shadow={1}>
            <Stack space={4}>
              <Text weight="semibold">
                {access === "denied" ? "Please sign in as a teacher" : "Could not check your access"}
              </Text>
              <Text size={1} muted>
                {access === "denied"
                  ? "Student data needs a teacher account on the school website, as well as your Studio login. Sign in with your teacher Google account. If you already have, ask an administrator for teacher access."
                  : "Check your connection and reload the page."}
              </Text>
              {access === "denied" && (
                <Flex>
                  <Button as="a" href="/login?from=/admin" text="Sign in" tone="primary" />
                </Flex>
              )}
            </Stack>
          </Card>
        </Container>
      </Box>
    )
  }
}
