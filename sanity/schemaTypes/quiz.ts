import { defineArrayMember, defineField, defineType } from "sanity"

type FormatParent = { format?: "text" | "image" }
type OptionItem = { isCorrect?: boolean }

// ── Helpers ───────────────────────────────────────────────────────────────────

function questionField() {
  return defineField({
    name: "question",
    title: "Question",
    type: "object",
    validation: (Rule) => Rule.required(),
    fields: [
      defineField({
        name: "format",
        title: "Format",
        type: "string",
        description: "Display the question as written text or an image.",
        initialValue: "text",
        options: {
          list: [
            { title: "Text", value: "text" },
            { title: "Image", value: "image" },
          ],
          layout: "radio",
        },
        validation: (Rule) => Rule.required(),
      }),
      defineField({
        name: "text",
        title: "Question Text",
        type: "string",
        hidden: ({ parent }) => (parent as FormatParent)?.format !== "text",
        validation: (Rule) =>
          Rule.custom((val, ctx) => {
            if ((ctx.parent as FormatParent)?.format === "text" && !val)
              return "Question text is required."
            return true
          }),
      }),
      defineField({
        name: "image",
        title: "Question Image",
        type: "image",
        options: { hotspot: true },
        hidden: ({ parent }) => (parent as FormatParent)?.format !== "image",
        validation: (Rule) =>
          Rule.custom((val, ctx) => {
            if ((ctx.parent as FormatParent)?.format === "image" && !val)
              return "Question image is required."
            return true
          }),
      }),
    ],
  })
}

const optionMember = defineArrayMember({
  type: "object",
  name: "option",
  title: "Option",
  preview: {
    select: { title: "text", isCorrect: "isCorrect" },
    prepare({ title, isCorrect }: { title?: string; isCorrect?: boolean }) {
      return { title: title || "Untitled option", subtitle: isCorrect ? "✓ Correct" : "" }
    },
  },
  fields: [
    defineField({
      name: "text",
      title: "Option Text",
      type: "string",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "isCorrect",
      title: "Correct Answer",
      type: "boolean",
      description: "Mark this option as a correct answer.",
      initialValue: false,
    }),
  ],
})

// ── Schema ────────────────────────────────────────────────────────────────────

export const quizSchemaType = defineType({
  name: "quiz",
  title: "Quiz",
  type: "document",
  preview: {
    select: { title: "title", items: "items" },
    prepare({ title, items }: { title?: string; items?: unknown[] }) {
      const count = Array.isArray(items) ? items.length : 0
      return {
        title: title || "Untitled Quiz",
        subtitle: `${count} question${count !== 1 ? "s" : ""}`,
      }
    },
  },
  fields: [
    defineField({
      name: "title",
      title: "Title",
      type: "string",
      description: "Internal name for this quiz, used when referencing it in a course.",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "description",
      title: "Description",
      type: "array",
      description: "Optional introduction or instructions shown to students before the quiz starts.",
      of: [
        {
          type: "block",
          styles: [{ title: "Normal", value: "normal" }],
          lists: [
            { title: "Bullet", value: "bullet" },
            { title: "Numbered", value: "number" },
          ],
          marks: {
            decorators: [
              { title: "Bold", value: "strong" },
              { title: "Italic", value: "em" },
              { title: "Strike-through", value: "strike-through" },
            ],
          },
        },
      ],
    }),
    defineField({
      name: "image",
      title: "Cover Image",
      type: "image",
      options: { hotspot: true },
      description: "Optional image displayed at the top of the quiz.",
    }),
    defineField({
      name: "isTimed",
      title: "Timed quiz",
      type: "boolean",
      description: "When enabled, each question automatically advances after the time limit expires.",
      initialValue: false,
    }),
    defineField({
      name: "timeLimit",
      title: "Time limit per question (seconds)",
      type: "number",
      hidden: ({ document }) => !(document?.isTimed as boolean),
      validation: (Rule) =>
        Rule.custom((val, ctx) => {
          const isTimed = ctx.document?.isTimed
          if (isTimed && (!val || (val as number) <= 0))
            return "Time limit must be a positive number of seconds."
          return true
        }).integer(),
    }),

    // ── Questions ─────────────────────────────────────────────
    defineField({
      name: "items",
      title: "Questions",
      type: "array",
      description: "Questions in this quiz. Multiple question types are supported.",
      validation: (Rule) =>
        Rule.required().min(1).error("A quiz must have at least one question."),
      of: [
        // ── 1. Multiple Choice — Single Selection ─────────────
        defineArrayMember({
          type: "object",
          name: "multipleChoiceSingle",
          title: "Multiple Choice — Single Answer",
          preview: {
            select: { text: "question.text" },
            prepare({ text }: { text?: string }) {
              return {
                title: text || "(Image question)",
                subtitle: "Multiple choice · single selection",
              }
            },
          },
          fields: [
            questionField(),
            defineField({
              name: "options",
              title: "Answer Options",
              type: "array",
              description: "Add at least two options. Mark exactly one as correct.",
              validation: (Rule) =>
                Rule.required()
                  .min(2)
                  .custom((options: OptionItem[] | undefined) => {
                    if (!options) return true
                    const correct = options.filter((o) => o?.isCorrect).length
                    if (correct !== 1) return "Exactly one option must be marked as correct."
                    return true
                  }),
              of: [optionMember],
            }),
          ],
        }),

        // ── 2. Multiple Choice — Multiple Selection ───────────
        defineArrayMember({
          type: "object",
          name: "multipleChoiceMultiple",
          title: "Multiple Choice — Multiple Answers",
          preview: {
            select: { text: "question.text" },
            prepare({ text }: { text?: string }) {
              return {
                title: text || "(Image question)",
                subtitle: "Multiple choice · multiple selection",
              }
            },
          },
          fields: [
            questionField(),
            defineField({
              name: "options",
              title: "Answer Options",
              type: "array",
              description: "Add at least two options. Mark all correct answers.",
              validation: (Rule) =>
                Rule.required()
                  .min(2)
                  .custom((options: OptionItem[] | undefined) => {
                    if (!options) return true
                    const correct = options.filter((o) => o?.isCorrect).length
                    if (correct < 1) return "At least one option must be marked as correct."
                    return true
                  }),
              of: [optionMember],
            }),
          ],
        }),

        // ── 3. Short Answer ───────────────────────────────────
        defineArrayMember({
          type: "object",
          name: "shortAnswer",
          title: "Short Answer",
          preview: {
            select: { text: "question.text" },
            prepare({ text }: { text?: string }) {
              return { title: text || "(Image question)", subtitle: "Short answer · single line" }
            },
          },
          fields: [
            questionField(),
            defineField({
              name: "correctAnswer",
              title: "Expected Answer",
              type: "string",
              description: "Optional. Used for auto-grading when exact match is required.",
            }),
          ],
        }),

        // ── 4. Long Answer ────────────────────────────────────
        defineArrayMember({
          type: "object",
          name: "longAnswer",
          title: "Long Answer",
          preview: {
            select: { text: "question.text" },
            prepare({ text }: { text?: string }) {
              return { title: text || "(Image question)", subtitle: "Long answer · multiline" }
            },
          },
          fields: [
            questionField(),
            defineField({
              name: "sampleAnswer",
              title: "Sample Answer",
              type: "text",
              rows: 4,
              description: "Optional. A model answer shown to students after submission.",
            }),
          ],
        }),

        // ── 5. Drag to Order ──────────────────────────────────
        defineArrayMember({
          type: "object",
          name: "dragToOrder",
          title: "Drag to Order",
          preview: {
            select: { text: "question.text", items: "items" },
            prepare({ text, items }: { text?: string; items?: unknown[] }) {
              const count = Array.isArray(items) ? items.length : 0
              return {
                title: text || "(Image question)",
                subtitle: `Drag to order · ${count} item${count !== 1 ? "s" : ""}`,
              }
            },
          },
          fields: [
            questionField(),
            defineField({
              name: "items",
              title: "Items (Correct Order)",
              type: "array",
              description: "Enter items in the correct order. Students will be shown them shuffled.",
              validation: (Rule) =>
                Rule.required().min(2).error("Drag to order requires at least two items."),
              of: [defineArrayMember({ type: "string" })],
            }),
          ],
        }),

        // ── 6. True / False ───────────────────────────────────
        defineArrayMember({
          type: "object",
          name: "trueFalse",
          title: "True / False",
          preview: {
            select: { text: "question.text", answer: "correctAnswer" },
            prepare({ text, answer }: { text?: string; answer?: string }) {
              return {
                title: text || "(Image question)",
                subtitle: answer ? `True / False · Correct: ${answer}` : "True / False",
              }
            },
          },
          fields: [
            questionField(),
            defineField({
              name: "correctAnswer",
              title: "Correct Answer",
              type: "string",
              description: "Select the correct answer.",
              options: {
                list: [
                  { title: "True", value: "true" },
                  { title: "False", value: "false" },
                ],
                layout: "radio",
              },
              validation: (Rule) => Rule.required(),
            }),
          ],
        }),

        // ── 7. Fill in the Blank ──────────────────────────────
        defineArrayMember({
          type: "object",
          name: "fillInTheBlank",
          title: "Fill in the Blank",
          preview: {
            select: { text: "question.text" },
            prepare({ text }: { text?: string }) {
              return {
                title: text || "(Image question)",
                subtitle: "Fill in the blank · use ___ for blanks",
              }
            },
          },
          fields: [
            questionField(),
            defineField({
              name: "answers",
              title: "Correct Answers (in order)",
              type: "array",
              description: "Add one entry per blank (___) in the question text, from left to right.",
              validation: (Rule) =>
                Rule.required().min(1).error("At least one answer is required."),
              of: [defineArrayMember({ type: "string" })],
            }),
          ],
        }),

        // ── 8. Matching ───────────────────────────────────────
        defineArrayMember({
          type: "object",
          name: "matching",
          title: "Matching",
          preview: {
            select: { text: "question.text", pairs: "pairs" },
            prepare({ text, pairs }: { text?: string; pairs?: unknown[] }) {
              const count = Array.isArray(pairs) ? pairs.length : 0
              return {
                title: text || "(Image question)",
                subtitle: `Matching · ${count} pair${count !== 1 ? "s" : ""}`,
              }
            },
          },
          fields: [
            questionField(),
            defineField({
              name: "pairs",
              title: "Pairs",
              type: "array",
              description: "Add matching pairs. Students will connect left items to right items.",
              validation: (Rule) =>
                Rule.required().min(2).error("Matching requires at least two pairs."),
              of: [
                defineArrayMember({
                  type: "object",
                  name: "pair",
                  title: "Pair",
                  preview: {
                    select: { left: "left", right: "right" },
                    prepare({ left, right }: { left?: string; right?: string }) {
                      return { title: `${left || "?"} ↔ ${right || "?"}` }
                    },
                  },
                  fields: [
                    defineField({
                      name: "left",
                      title: "Left",
                      type: "string",
                      validation: (Rule) => Rule.required(),
                    }),
                    defineField({
                      name: "right",
                      title: "Right",
                      type: "string",
                      validation: (Rule) => Rule.required(),
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),

        // ── 9. Numeric Answer ─────────────────────────────────
        defineArrayMember({
          type: "object",
          name: "numericAnswer",
          title: "Numeric Answer",
          preview: {
            select: { text: "question.text" },
            prepare({ text }: { text?: string }) {
              return { title: text || "(Image question)", subtitle: "Numeric answer" }
            },
          },
          fields: [
            questionField(),
            defineField({
              name: "correctAnswer",
              title: "Correct Answer",
              type: "number",
              description: "Optional. The exact numeric answer for auto-grading.",
            }),
            defineField({
              name: "tolerance",
              title: "Tolerance (±)",
              type: "number",
              description:
                "Optional. Acceptable margin of error — e.g. 0.5 accepts answers within correct ± 0.5.",
              validation: (Rule) => Rule.min(0),
            }),
            defineField({
              name: "unit",
              title: "Unit",
              type: "string",
              description: 'Optional. Unit label shown next to the input field, e.g. "kg" or "m/s".',
            }),
          ],
        }),

        // ── 10. Rating Scale ──────────────────────────────────
        defineArrayMember({
          type: "object",
          name: "ratingScale",
          title: "Rating Scale",
          preview: {
            select: { text: "question.text", min: "minValue", max: "maxValue" },
            prepare({ text, min, max }: { text?: string; min?: number; max?: number }) {
              return {
                title: text || "(Image question)",
                subtitle: `Rating scale · ${min ?? 1}–${max ?? 5}`,
              }
            },
          },
          fields: [
            questionField(),
            defineField({
              name: "minValue",
              title: "Minimum Value",
              type: "number",
              description: "The lowest value on the scale.",
              initialValue: 1,
              validation: (Rule) => Rule.required().integer(),
            }),
            defineField({
              name: "maxValue",
              title: "Maximum Value",
              type: "number",
              description: "The highest value on the scale.",
              initialValue: 5,
              validation: (Rule) =>
                Rule.required()
                  .integer()
                  .custom((max, ctx) => {
                    const min = (ctx.parent as { minValue?: number })?.minValue
                    if (max != null && min != null && max <= min)
                      return "Maximum value must be greater than minimum value."
                    return true
                  }),
            }),
            defineField({
              name: "minLabel",
              title: "Min Label",
              type: "string",
              description: 'Optional label for the low end, e.g. "Poor" or "Strongly Disagree".',
            }),
            defineField({
              name: "maxLabel",
              title: "Max Label",
              type: "string",
              description: 'Optional label for the high end, e.g. "Excellent" or "Strongly Agree".',
            }),
          ],
        }),
      ],
    }),
  ],
})
