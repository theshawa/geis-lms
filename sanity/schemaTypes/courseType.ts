import { defineField, defineType } from "sanity"

import { richTextField } from "../common/rich-text-field"

export const courseTypeSchemaType = defineType({
  name: "courseType",
  title: "Course Type",
  type: "document",
  preview: {
    select: { title: "title" },
    prepare({ title }: { title?: string }) {
      return { title: title || "Untitled Course Type" }
    },
  },
  fields: [
    defineField({
      name: "title",
      title: "Title",
      type: "string",
      description: 'Category name shown to students, e.g. "Cambridge English" or "Grade 10 English".',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "slug",
      title: "Slug",
      type: "slug",
      description: "URL-friendly identifier. Auto-generated from the title.",
      options: { source: "title" },
      validation: (Rule) => Rule.required(),
    }),
    {
      ...richTextField({ name: "description", title: "Description" }),
      description: "Optional description of this course category.",
    },
  ],
})
