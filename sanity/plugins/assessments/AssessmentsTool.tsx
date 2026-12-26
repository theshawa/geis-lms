import { AddIcon, RefreshIcon } from "@sanity/icons"
import {
  Badge,
  Box,
  Button,
  Card,
  Container,
  Dialog,
  Flex,
  Heading,
  Stack,
  Text,
  useToast,
} from "@sanity/ui"
import { useCallback, useEffect, useState } from "react"

import { formatDateTime, plural } from "../../../lib/assessments/format"
import type {
  AssessmentListItem,
  AssessmentType,
} from "../../../lib/assessments/types"
import { adminApi } from "./api"
import { QuizEditor } from "./QuizEditor"
import { QuizResults } from "./QuizResults"

type View =
  | { name: "list" }
  | { name: "edit"; id: string | null; newType: AssessmentType }
  | { name: "results"; quiz: AssessmentListItem }

export function AssessmentsTool() {
  const [view, setView] = useState<View>({ name: "list" })
  const showList = () => setView({ name: "list" })

  return (
    <Box overflow="auto" height="fill">
      <Container width={3} paddingX={4} paddingY={5}>
        {view.name === "list" && (
          <QuizList
            onEdit={(id) => setView({ name: "edit", id, newType: "quiz" })}
            onNew={(newType) => setView({ name: "edit", id: null, newType })}
            onResults={(quiz) => setView({ name: "results", quiz })}
          />
        )}
        {view.name === "edit" && (
          <QuizEditor id={view.id} newType={view.newType} onDone={showList} />
        )}
        {view.name === "results" && (
          <QuizResults quiz={view.quiz} onBack={showList} />
        )}
      </Container>
    </Box>
  )
}

function QuizList({
  onEdit,
  onNew,
  onResults,
}: {
  onEdit: (id: string) => void
  onNew: (type: AssessmentType) => void
  onResults: (quiz: AssessmentListItem) => void
}) {
  const toast = useToast()
  const [quizzes, setQuizzes] = useState<AssessmentListItem[] | null>(null)
  const [error, setError] = useState("")
  const [deleting, setDeleting] = useState<AssessmentListItem | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(
    () =>
      adminApi<{ assessments: AssessmentListItem[] }>("")
        .then((d) => {
          setQuizzes(d.assessments)
          setError("")
        })
        .catch((err: Error) => setError(err.message)),
    []
  )

  useEffect(() => {
    void load()
  }, [load])

  async function confirmDelete(quiz: AssessmentListItem) {
    setBusy(true)
    try {
      await adminApi(`/${quiz.id}`, "DELETE")
      toast.push({ title: "Quiz deleted", status: "success" })
      await load()
    } catch (err) {
      toast.push({ title: (err as Error).message, status: "error" })
    } finally {
      setBusy(false)
      setDeleting(null)
    }
  }

  return (
    <Stack space={5}>
      {deleting && (
        <Dialog
          id="delete-quiz"
          header="Delete this quiz?"
          onClose={() => setDeleting(null)}
          width={0}
          footer={
            <Flex justify="flex-end" gap={2} padding={3}>
              <Button
                mode="ghost"
                text="Cancel"
                onClick={() => setDeleting(null)}
              />
              <Button
                tone="critical"
                text="Delete quiz"
                disabled={busy}
                onClick={() => void confirmDelete(deleting)}
              />
            </Flex>
          }
        >
          <Box padding={4}>
            <Text size={1}>
              “{deleting.title}” and its questions will be permanently deleted.
            </Text>
          </Box>
        </Dialog>
      )}

      <Flex align="center" justify="space-between" wrap="wrap" gap={3}>
        <Heading size={3}>Quizzes</Heading>
        <Flex gap={2}>
          <Button
            mode="ghost"
            icon={RefreshIcon}
            text="Refresh"
            fontSize={1}
            padding={3}
            onClick={() => void load()}
          />
          <Button
            tone="primary"
            icon={AddIcon}
            text="New quiz"
            fontSize={1}
            padding={3}
            onClick={() => onNew("quiz")}
          />
          <Button
            tone="primary"
            icon={AddIcon}
            text="New listening quiz"
            fontSize={1}
            padding={3}
            onClick={() => onNew("listening")}
          />
        </Flex>
      </Flex>

      {error && (
        <Card padding={4} radius={2} tone="critical">
          <Text size={1}>{error}</Text>
        </Card>
      )}

      {quizzes === null ? (
        !error && (
          <Text size={1} muted>
            Loading…
          </Text>
        )
      ) : quizzes.length === 0 ? (
        <Card padding={5} radius={2} shadow={1}>
          <Text size={1} muted>
            No quizzes yet. Create one and it will appear under the lesson you
            choose.
          </Text>
        </Card>
      ) : (
        <Card radius={2} shadow={1} overflow="hidden">
          {quizzes.map((quiz, i) => (
            <Card
              key={quiz.id}
              padding={4}
              borderTop={i > 0}
              data-testid="quiz-row"
            >
              <Flex align="center" gap={4} wrap="wrap">
                <Box flex={1} style={{ minWidth: 240 }}>
                  <Stack space={3}>
                    <Flex align="center" gap={2}>
                      <Text size={1} weight="semibold">
                        {quiz.title}
                      </Text>
                      <Badge
                        fontSize={0}
                        tone={
                          quiz.status === "published" ? "positive" : "default"
                        }
                      >
                        {quiz.status === "published" ? "Published" : "Draft"}
                      </Badge>
                      {quiz.type === "listening" && (
                        <Badge fontSize={0} tone="primary">
                          Listening
                        </Badge>
                      )}
                    </Flex>
                    <Text size={1} muted>
                      {quiz.courseTitle} · {quiz.lessonTitle}
                    </Text>
                    <Text size={1} muted>
                      {plural(quiz.questionCount, "question")} ·{" "}
                      {plural(quiz.attemptCount, "attempt")}
                      {quiz.dueAt && ` · Due ${formatDateTime(quiz.dueAt)}`}
                    </Text>
                  </Stack>
                </Box>
                <Flex gap={2}>
                  <Button
                    mode="ghost"
                    text="Results"
                    fontSize={1}
                    padding={3}
                    disabled={quiz.attemptCount === 0}
                    onClick={() => onResults(quiz)}
                  />
                  <Button
                    mode="ghost"
                    text="Edit"
                    fontSize={1}
                    padding={3}
                    onClick={() => onEdit(quiz.id)}
                  />
                  <Button
                    mode="bleed"
                    tone="critical"
                    text="Delete"
                    fontSize={1}
                    padding={3}
                    disabled={quiz.attemptCount > 0}
                    title={
                      quiz.attemptCount > 0
                        ? "Students have started this quiz. Unpublish it instead."
                        : undefined
                    }
                    onClick={() => setDeleting(quiz)}
                  />
                </Flex>
              </Flex>
            </Card>
          ))}
        </Card>
      )}
    </Stack>
  )
}
