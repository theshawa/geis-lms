import { defineField, defineType } from "sanity"

import { richTextField } from "../common/rich-text-field"

export const moduleSchemaType = defineType({
  name: "module",
  title: "Module",
  type: "document",
  preview: {
    select: {
      title: "title",
      courseTitle: "course.title",
      order: "order",
    },
    prepare({ title, courseTitle, order }: { title?: string; courseTitle?: string; order?: number }) {
      return {
        title: title || "Untitled Module",
        subtitle: [order != null ? `#${order}` : null, courseTitle].filter(Boolean).join(" · "),
      }
    },
  },
  fields: [
    defineField({
      name: "title",
      title: "Title",
      type: "string",
      description: "Module title shown to students, e.g. \"Module 1: Grammar\".",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "course",
      title: "Course",
      type: "reference",
      to: [{ type: "course" }],
      description: "The course this module belongs to.",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "order",
      title: "Order",
      type: "number",
      description: "Position within the course. Lower numbers appear first.",
      validation: (Rule) => Rule.required().integer().min(1),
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
  ],
  orderings: [
    {
      title: "Order",
      name: "orderAsc",
      by: [{ field: "order", direction: "asc" }],
    },
  ],
})
