import { ArrowLeftIcon } from "@sanity/icons"
import {
  Badge,
  Box,
  Button,
  Card,
  Flex,
  Heading,
  Stack,
  Text,
} from "@sanity/ui"
import { useEffect, useState } from "react"

import { formatDateTime, plural } from "../../../lib/assessments/format"
import type {
  AssessmentListItem,
  TeacherSubmission,
} from "../../../lib/assessments/types"
import { adminApi } from "./api"

export function QuizResults({
  quiz,
  onBack,
}: {
  quiz: AssessmentListItem
  onBack: () => void
}) {
  const [rows, setRows] = useState<TeacherSubmission[] | null>(null)
  const [error, setError] = useState("")
  const [openId, setOpenId] = useState<string | null>(null)

  useEffect(() => {
    adminApi<{ submissions: TeacherSubmission[] }>(`/${quiz.id}/submissions`)
      .then((d) => setRows(d.submissions))
      .catch((err: Error) => setError(err.message))
  }, [quiz.id])

  return (
    <Stack space={5}>
      <Flex>
        <Button
          mode="bleed"
          icon={ArrowLeftIcon}
          text="All quizzes"
          fontSize={1}
          padding={3}
          onClick={onBack}
        />
      </Flex>
      <Stack space={3}>
        <Heading size={3}>{quiz.title}</Heading>
        <Text size={1} muted>
          {quiz.courseTitle} · {quiz.lessonTitle}
        </Text>
      </Stack>

      {error && (
        <Card padding={4} radius={2} tone="critical">
          <Text size={1}>{error}</Text>
        </Card>
      )}
      {!rows && !error && (
        <Text size={1} muted>
          Loading…
        </Text>
      )}
      {rows?.length === 0 && (
        <Text size={1} muted>
          No attempts yet.
        </Text>
      )}

      {rows && rows.length > 0 && (
        <Card radius={2} shadow={1} overflow="hidden">
          {rows.map((row, i) => (
            <Card key={row.id} padding={4} borderTop={i > 0}>
              <Stack space={4}>
                <Flex align="center" gap={4}>
                  <Box flex={1}>
                    <Stack space={3}>
                      <Text size={1} weight="semibold">
                        {row.studentName}
                      </Text>
                      <Text size={1} muted>
                        Attempt {row.attempt} ·{" "}
                        {row.submittedAt
                          ? `Submitted ${formatDateTime(row.submittedAt)}`
                          : `Started ${formatDateTime(row.startedAt)}`}
                      </Text>
                    </Stack>
                  </Box>
                  {row.status === "submitted" ? (
                    <>
                      <Text size={2} weight="semibold">
                        {row.score} / {row.total}
                      </Text>
                      <Button
                        mode="ghost"
                        text={openId === row.id ? "Hide" : "Answers"}
                        aria-expanded={openId === row.id}
                        fontSize={1}
                        padding={3}
                        onClick={() =>
                          setOpenId(openId === row.id ? null : row.id)
                        }
                      />
                    </>
                  ) : (
                    <Badge tone="caution" fontSize={0}>
                      In progress
                    </Badge>
                  )}
                </Flex>

                {openId === row.id && (
                  <Stack space={3}>
                    {row.review.map((item, n) => (
                      <Card
                        key={item.id}
                        padding={3}
                        radius={2}
                        tone={item.correct ? "positive" : "critical"}
                      >
                        <Stack space={3}>
                          <Text size={1} weight="medium">
                            {n + 1}. {item.prompt}
                          </Text>
                          <Text size={1}>
                            Answer: {item.answer ?? "Not answered"} (
                            {item.score} of {plural(item.points, "point")})
                          </Text>
                          {!item.correct && (
                            <Text size={1}>Correct: {item.correctAnswer}</Text>
                          )}
                        </Stack>
                      </Card>
                    ))}
                  </Stack>
                )}
              </Stack>
            </Card>
          ))}
        </Card>
      )}
    </Stack>
  )
}
