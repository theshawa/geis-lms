import { defineArrayMember, defineField, defineType } from "sanity"

import { richTextField } from "../common/rich-text-field"

export const moduleSchemaType = defineType({
  name: "module",
  title: "Module",
  type: "document",
  preview: {
    select: { title: "title", lessons: "lessons" },
    prepare({ title, lessons }: { title?: string; lessons?: unknown[] }) {
      const count = Array.isArray(lessons) ? lessons.length : 0
      return {
        title: title || "Untitled Module",
        subtitle: `${count} lesson${count !== 1 ? "s" : ""}`,
      }
    },
  },
  fields: [
    defineField({
      name: "title",
      title: "Title",
      type: "string",
      description: 'Module title shown to students, e.g. "Grammar" or "Vocabulary".',
      validation: (Rule) => Rule.required(),
    }),
    {
      ...richTextField({ name: "description", title: "Description" }),
      description: "Optional overview of this module shown to students.",
    },
    defineField({
      name: "isPublished",
      title: "Published",
      type: "boolean",
      description: "When enabled, this module is visible to enrolled students.",
      initialValue: false,
    }),

    // ── Lessons ───────────────────────────────────────────────
    defineField({
      name: "lessons",
      title: "Lessons",
      type: "array",
      description: "Lessons in this module in the order students will see them. Drag to reorder.",
      of: [defineArrayMember({ type: "reference", to: [{ type: "lesson" }] })],
    }),
  ],
})
