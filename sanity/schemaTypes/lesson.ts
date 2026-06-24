import { defineArrayMember, defineField, defineType } from "sanity"

import { richTextField } from "../common/rich-text-field"
import { BunnyVideoInput } from "../components/BunnyVideoInput"

export const lessonSchemaType = defineType({
  name: "lesson",
  title: "Lesson",
  type: "document",
  groups: [
    { name: "details", title: "Details", default: true },
    { name: "materials", title: "Materials" },
  ],
  preview: {
    select: { title: "title", materials: "materials" },
    prepare({ title, materials }: { title?: string; materials?: unknown[] }) {
      const count = Array.isArray(materials) ? materials.length : 0
      return {
        title: title || "Untitled Lesson",
        subtitle: `${count} material${count !== 1 ? "s" : ""}`,
      }
    },
  },
  fields: [
    defineField({
      name: "title",
      title: "Title",
      type: "string",
      group: "details",
      description: "Lesson title shown to students.",
      validation: (Rule) => Rule.required(),
    }),
    {
      ...richTextField({ name: "description", title: "Description" }),
      group: "details",
      description: "Lesson overview or introduction shown before the materials.",
    },
    defineField({
      name: "isPublished",
      title: "Published",
      type: "boolean",
      group: "details",
      description: "When enabled, this lesson is visible to enrolled students.",
      initialValue: false,
    }),

    // ── Materials ─────────────────────────────────────────────
    defineField({
      name: "materials",
      group: "materials",
      title: "Learning Materials",
      type: "array",
      description: "Videos, PDFs, and worksheets that make up this lesson. Drag to reorder.",
      of: [
        // ── Bunny Video ───────────────────────────────────────
        defineArrayMember({
          type: "object",
          name: "bunnyVideo",
          title: "Video (Bunny Stream)",
          components: { input: BunnyVideoInput },
          preview: {
            select: { title: "title", duration: "duration", videoId: "videoId" },
            prepare({ title, duration, videoId }: { title?: string; duration?: number; videoId?: string }) {
              return {
                title: title || "Untitled Video",
                subtitle: [
                  videoId ? "Bunny Video" : "No video uploaded",
                  duration ? `${duration} min` : null,
                ]
                  .filter(Boolean)
                  .join(" · "),
              }
            },
          },
          fields: [
            defineField({
              name: "title",
              title: "Title",
              type: "string",
              description: "Video title shown to students.",
            }),
            defineField({
              name: "videoId",
              title: "Bunny Video ID",
              type: "string",
              readOnly: true,
              description: "Set automatically after uploading.",
            }),
            defineField({
              name: "libraryId",
              title: "Bunny Library ID",
              type: "number",
              readOnly: true,
              description: "Set automatically after uploading.",
            }),
            defineField({
              name: "duration",
              title: "Duration (minutes)",
              type: "number",
              description: "Approximate video length in minutes.",
              validation: (Rule) => Rule.min(0).precision(1),
            }),
            {
              ...richTextField({ name: "notes", title: "Notes" }),
              description: "Optional notes or context for students to read alongside the video.",
            },
            defineField({
              name: "isHidden",
              title: "Hide",
              type: "boolean",
              description: "When enabled, this video is not visible to students.",
              initialValue: false,
            }),
          ],
        }),

        // ── Legacy URL Video ──────────────────────────────────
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
            {
              ...richTextField({ name: "notes", title: "Notes" }),
              description: "Optional notes or context for students to read alongside the video.",
            },
            defineField({
              name: "isHidden",
              title: "Hide",
              type: "boolean",
              description: "When enabled, this video is not visible to students.",
              initialValue: false,
            }),
          ],
        }),

        // ── PDF Document ──────────────────────────────────────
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
            {
              ...richTextField({ name: "description", title: "Description" }),
              description: "Optional notes about what this document covers.",
            },
            defineField({
              name: "isHidden",
              title: "Hide",
              type: "boolean",
              description: "When enabled, this document is not visible to students.",
              initialValue: false,
            }),
          ],
        }),

        // ── Worksheet ─────────────────────────────────────────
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
            {
              ...richTextField({ name: "description", title: "Instructions" }),
              description: "Optional instructions or notes about this worksheet.",
            },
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
})
