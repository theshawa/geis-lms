import { AddIcon, ArrowDownIcon, ArrowUpIcon, TrashIcon } from "@sanity/icons"
import {
  Box,
  Button,
  Card,
  Flex,
  Radio,
  Stack,
  Text,
  TextArea,
  TextInput,
} from "@sanity/ui"

import type { Question } from "../../../lib/assessments/types"
import { Field } from "./Field"
import { newId } from "./id"

export function QuestionCard({
  question: q,
  number,
  isFirst,
  isLast,
  locked,
  answer,
  onAnswer,
  onChange,
  onMove,
  onRemove,
}: {
  question: Question
  number: number
  isFirst: boolean
  isLast: boolean
  locked: boolean
  answer: string
  onAnswer: (value: string) => void
  onChange: (changes: Partial<Question>) => void
  onMove: (by: 1 | -1) => void
  onRemove: () => void
}) {
  return (
    <Card padding={4} radius={2} shadow={1}>
      <Stack space={4}>
        <Flex align="center" gap={2}>
          <Box flex={1}>
            <Text size={1} weight="semibold">
              {number}.{" "}
              {q.kind === "mcq" ? "Multiple choice" : "Fill in the gap"}
            </Text>
          </Box>
          <Button
            mode="bleed"
            icon={ArrowUpIcon}
            aria-label={`Move question ${number} up`}
            disabled={isFirst}
            onClick={() => onMove(-1)}
          />
          <Button
            mode="bleed"
            icon={ArrowDownIcon}
            aria-label={`Move question ${number} down`}
            disabled={isLast}
            onClick={() => onMove(1)}
          />
          <Button
            mode="bleed"
            tone="critical"
            icon={TrashIcon}
            aria-label={`Remove question ${number}`}
            onClick={onRemove}
          />
        </Flex>

        <Field
          label={
            q.kind === "mcq" ? "Question" : "Question (type ____ for the gap)"
          }
        >
          {(id) => (
            <TextArea
              id={id}
              rows={2}
              value={q.prompt}
              onChange={(e) => onChange({ prompt: e.currentTarget.value })}
            />
          )}
        </Field>

        {q.kind === "mcq" ? (
          <Stack space={3}>
            <Text size={1} weight="medium">
              Options (select the correct one)
            </Text>
            {q.options.map((o, i) => (
              <Flex key={o.id} align="center" gap={3}>
                <Radio
                  name={`correct-${q.id}`}
                  aria-label={`Option ${i + 1} is correct`}
                  checked={answer === o.id}
                  onChange={() => onAnswer(o.id)}
                />
                <Box flex={1}>
                  <TextInput
                    aria-label={`Option ${i + 1}`}
                    value={o.text}
                    onChange={(e) => {
                      const text = e.currentTarget.value
                      onChange({
                        options: q.options.map((x) =>
                          x.id === o.id ? { ...x, text } : x
                        ),
                      })
                    }}
                  />
                </Box>
                <Button
                  mode="bleed"
                  icon={TrashIcon}
                  aria-label={`Remove option ${i + 1}`}
                  disabled={locked || q.options.length <= 2}
                  onClick={() => {
                    onChange({
                      options: q.options.filter((x) => x.id !== o.id),
                    })
                    if (answer === o.id) onAnswer("")
                  }}
                />
              </Flex>
            ))}
            {q.options.length < 8 && (
              <Flex>
                <Button
                  mode="bleed"
                  icon={AddIcon}
                  text="Add option"
                  fontSize={1}
                  padding={2}
                  onClick={() =>
                    onChange({
                      options: [...q.options, { id: newId(), text: "" }],
                    })
                  }
                />
              </Flex>
            )}
          </Stack>
        ) : (
          <Field label="Correct answers (one per line, capitals don’t matter)">
            {(id) => (
              <TextArea
                id={id}
                rows={2}
                value={answer}
                onChange={(e) => onAnswer(e.currentTarget.value)}
              />
            )}
          </Field>
        )}

        <Box style={{ maxWidth: 120 }}>
          <Field label="Points">
            {(id) => (
              <TextInput
                id={id}
                type="number"
                min={1}
                max={100}
                value={q.points || ""}
                onChange={(e) =>
                  onChange({ points: Number(e.currentTarget.value) })
                }
              />
            )}
          </Field>
        </Box>
      </Stack>
    </Card>
  )
}
