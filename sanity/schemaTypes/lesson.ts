import { defineArrayMember, defineField, defineType } from "sanity"

import { richTextField } from "../common/rich-text-field"

export const lessonSchemaType = defineType({
  name: "lesson",
  title: "Lesson",
  type: "document",
  preview: {
    select: {
      title: "title",
      moduleTitle: "module.title",
      order: "order",
    },
    prepare({ title, moduleTitle, order }: { title?: string; moduleTitle?: string; order?: number }) {
      return {
        title: title || "Untitled Lesson",
        subtitle: [order != null ? `#${order}` : null, moduleTitle].filter(Boolean).join(" · "),
      }
    },
  },
  fields: [
    defineField({
      name: "title",
      title: "Title",
      type: "string",
      description: "Lesson title shown to students.",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "module",
      title: "Module",
      type: "reference",
      to: [{ type: "module" }],
      description: "The module this lesson belongs to.",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "order",
      title: "Order",
      type: "number",
      description: "Position within the module. Lower numbers appear first.",
      validation: (Rule) => Rule.required().integer().min(1),
    }),
    {
      ...richTextField({ name: "description", title: "Description" }),
      description: "Lesson overview or introduction shown before the materials.",
    },
    defineField({
      name: "isPublished",
      title: "Published",
      type: "boolean",
      description: "When enabled, this lesson is visible to enrolled students.",
      initialValue: false,
    }),

    // ── Materials ─────────────────────────────────────────────
    defineField({
      name: "materials",
      title: "Learning Materials",
      type: "array",
      description: "Videos, PDFs, and worksheets that make up this lesson.",
      of: [
        // Video lesson
        defineArrayMember({
          type: "object",
          name: "video",
          title: "Video",
          preview: {
            select: { title: "title", duration: "duration" },
            prepare({ title, duration }: { title?: string; duration?: number }) {
              return {
                title: title || "Untitled video",
                subtitle: duration ? `Video · ${duration} min` : "Video",
              }
            },
          },
          fields: [
            defineField({
              name: "title",
              title: "Title",
              type: "string",
              description: "Video title shown to students.",
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: "url",
              title: "Video URL",
              type: "url",
              description: "YouTube, Vimeo, or direct video URL.",
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: "duration",
              title: "Duration (minutes)",
              type: "number",
              description: "Approximate video length in minutes.",
              validation: (Rule) => Rule.min(0).precision(1),
            }),
            defineField({
              name: "isHidden",
              title: "Hide",
              type: "boolean",
              description: "When enabled, this video is not visible to students.",
              initialValue: false,
            }),
          ],
        }),

        // PDF document
        defineArrayMember({
          type: "object",
          name: "pdf",
          title: "PDF Document",
          preview: {
            select: { title: "title" },
            prepare({ title }: { title?: string }) {
              return { title: title || "Untitled PDF", subtitle: "PDF Document" }
            },
          },
          fields: [
            defineField({
              name: "title",
              title: "Title",
              type: "string",
              description: "Document name shown to students.",
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: "file",
              title: "File",
              type: "file",
              options: { accept: ".pdf" },
              description: "Upload a PDF document.",
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: "isHidden",
              title: "Hide",
              type: "boolean",
              description: "When enabled, this document is not visible to students.",
              initialValue: false,
            }),
          ],
        }),

        // Worksheet
        defineArrayMember({
          type: "object",
          name: "worksheet",
          title: "Worksheet",
          preview: {
            select: { title: "title" },
            prepare({ title }: { title?: string }) {
              return { title: title || "Untitled Worksheet", subtitle: "Worksheet" }
            },
          },
          fields: [
            defineField({
              name: "title",
              title: "Title",
              type: "string",
              description: "Worksheet name shown to students.",
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: "file",
              title: "File",
              type: "file",
              description: "Upload a worksheet (PDF, Word, etc.).",
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: "isHidden",
              title: "Hide",
              type: "boolean",
              description: "When enabled, this worksheet is not visible to students.",
              initialValue: false,
            }),
          ],
        }),
      ],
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
