import { defineArrayMember, defineField, defineType } from "sanity"
import { DocumentIcon, EarthGlobeIcon, PlayIcon, UploadIcon } from "@sanity/icons"

import { imageField } from "../common/image-field"
import { richTextField } from "../common/rich-text-field"
import { BunnyVideoInput } from "../components/BunnyVideoInput"

// ── Shared material members (bunnyVideo, video, pdf, worksheet) ────────────

const materialMembers = [
  // ── Bunny Video ───────────────────────────────────────────
  defineArrayMember({
    type: "object",
    name: "bunnyVideo",
    title: "Video (Bunny Stream)",
    icon: UploadIcon,
    components: { input: BunnyVideoInput },
    preview: {
      select: { title: "title", duration: "duration", videoId: "videoId", processingStatus: "processingStatus" },
      prepare({ title, duration, videoId, processingStatus }: {
        title?: string; duration?: number; videoId?: string; processingStatus?: string
      }) {
        const statusLabel =
          !videoId               ? "No video uploaded" :
          processingStatus === "ready"      ? "Ready" :
          processingStatus === "error"      ? "Processing error" :
          processingStatus === "processing" ? "Processing…" : "Uploaded"
        return {
          title: title || "Untitled Video",
          subtitle: [statusLabel, duration ? `${duration} min` : null].filter(Boolean).join(" · "),
        }
      },
    },
    fields: [
      defineField({ name: "title",            title: "Title",             type: "string" }),
      defineField({ name: "videoId",          title: "Bunny Video ID",    type: "string", readOnly: true }),
      defineField({ name: "libraryId",        title: "Bunny Library ID",  type: "number", readOnly: true }),
      defineField({ name: "processingStatus", title: "Processing Status", type: "string", hidden: true }),
      defineField({ name: "duration", title: "Duration (minutes)", type: "number",
        validation: (Rule) => Rule.min(0).precision(1) }),
      { ...richTextField({ name: "notes", title: "Notes" }),
        description: "Optional notes shown alongside the video." },
      defineField({ name: "isHidden", title: "Hide", type: "boolean", initialValue: false }),
    ],
  }),

  // ── URL Video ─────────────────────────────────────────────
  defineArrayMember({
    type: "object",
    name: "video",
    title: "Video (URL)",
    icon: PlayIcon,
    preview: {
      select: { title: "title", duration: "duration" },
      prepare({ title, duration }: { title?: string; duration?: number }) {
        return { title: title || "Untitled Video", subtitle: duration ? `Video URL · ${duration} min` : "Video URL" }
      },
    },
    fields: [
      defineField({ name: "title",    title: "Title",    type: "string", validation: (Rule) => Rule.required() }),
      defineField({ name: "url",      title: "Video URL", type: "url",
        description: "YouTube or Vimeo URL.", validation: (Rule) => Rule.required() }),
      defineField({ name: "duration", title: "Duration (minutes)", type: "number",
        validation: (Rule) => Rule.min(0).precision(1) }),
      { ...richTextField({ name: "notes", title: "Notes" }),
        description: "Optional notes shown alongside the video." },
      defineField({ name: "isHidden", title: "Hide", type: "boolean", initialValue: false }),
    ],
  }),

  // ── File Document ─────────────────────────────────────────
  defineArrayMember({
    type: "object",
    name: "fileDocument",
    title: "File",
    icon: DocumentIcon,
    preview: {
      select: { title: "title" },
      prepare({ title }: { title?: string }) { return { title: title || "Untitled File", subtitle: "File" } },
    },
    fields: [
      defineField({ name: "title",       title: "Title",       type: "string", validation: (Rule) => Rule.required() }),
      defineField({ name: "file",        title: "File",        type: "file",   validation: (Rule) => Rule.required() }),
      defineField({ name: "description", title: "Description", type: "text",   description: "Optional notes about this file." }),
      defineField({ name: "isHidden",    title: "Hide",        type: "boolean", initialValue: false }),
    ],
  }),

  // ── External Link ─────────────────────────────────────────
  defineArrayMember({
    type: "object",
    name: "externalLink",
    title: "External Link",
    icon: EarthGlobeIcon,
    preview: {
      select: { title: "title", url: "url" },
      prepare({ title, url }: { title?: string; url?: string }) {
        return { title: title || "Untitled Link", subtitle: url ?? "External Link" }
      },
    },
    fields: [
      defineField({ name: "title",       title: "Title",       type: "string", validation: (Rule) => Rule.required() }),
      defineField({ name: "url",         title: "URL",         type: "url",    validation: (Rule) => Rule.required() }),
      defineField({ name: "description", title: "Description", type: "text",   description: "Optional description shown to students." }),
      defineField({ name: "isHidden",    title: "Hide",        type: "boolean", initialValue: false }),
    ],
  }),
]

// ── Course schema ──────────────────────────────────────────────────────────

export const courseSchemaType = defineType({
  name: "course",
  title: "Course",
  type: "document",
  groups: [
    { name: "overview",   title: "Overview",  default: true },
    { name: "modules",    title: "Modules"                  },
    { name: "enrollment", title: "Enrollment"               },
  ],
  preview: {
    select: {
      title: "title",
      media: "poster",
      courseTypeName: "courseCategory.title",
      isPublished: "isPublished",
    },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    prepare({ title, media, courseTypeName, isPublished }: { title?: string; media?: any; courseTypeName?: string; isPublished?: boolean }) {
      return {
        title: title || "Untitled Course",
        subtitle: [courseTypeName, isPublished ? "Published" : "Draft"].filter(Boolean).join(" · "),
        media,
      }
    },
  },
  fields: [
    // ── Overview ──────────────────────────────────────────────
    defineField({
      name: "title",
      title: "Title",
      type: "string",
      group: "overview",
      description: "The public-facing name of the course shown in listings and on the course page.",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "slug",
      title: "Slug",
      type: "slug",
      group: "overview",
      description: "URL-friendly identifier used in the course page link. Auto-generated from the title.",
      options: { source: "title" },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "courseCategory",
      title: "Course Category",
      type: "reference",
      to: [{ type: "courseCategory" }],
      group: "overview",
      description: "The category this course belongs to.",
      validation: (Rule) => Rule.required(),
    }),
    {
      ...richTextField({ name: "description", title: "Description" }),
      group: "overview",
      description: "Full course description shown on the course page.",
    },
    defineField({
      name: "introVideo",
      title: "Introduction Video URL",
      type: "url",
      group: "overview",
      description: "Optional YouTube or Vimeo URL for a preview video shown on the course page.",
    }),
    {
      ...imageField({ name: "poster", title: "Poster Image", required: true }),
      group: "overview",
      description: "Course cover image. Recommended: 1280×720 px (16:9).",
    },
    defineField({
      name: "isPublished",
      title: "Published",
      type: "boolean",
      group: "overview",
      description: "When enabled, this course is visible to students.",
      initialValue: false,
      validation: (Rule) =>
        Rule.custom(async (currentValue, context) => {
          if (currentValue !== false) return true

          const docId = context.document?._id as string | undefined
          if (!docId) return true

          const publishedId = docId.replace(/^drafts\./, "")
          const client = context.getClient({ apiVersion: "2024-01-01" })
          const published = await client.fetch<{ isPublished?: boolean } | null>(
            `*[_id == $id][0]{ isPublished }`,
            { id: publishedId }
          )

          if (!published || !published.isPublished) return true

          const res = await fetch(`/api/admin/courses/${publishedId}/enrollment-check`)
          if (!res.ok) return true

          const data = await res.json() as { activeCount: number }
          if (data.activeCount > 0) {
            return (
              `Cannot unpublish: this course has ${data.activeCount} active enrollment` +
              `${data.activeCount !== 1 ? "s" : ""}. Cancel all active enrollments before unpublishing.`
            )
          }
          return true
        }),
    }),

    // ── Modules (inline) ──────────────────────────────────────
    defineField({
      name: "modules",
      title: "Modules",
      type: "array",
      group: "modules",
      description: "Course modules in the order students will see them. Drag to reorder.",
      of: [
        defineArrayMember({
          type: "object",
          name: "module",
          title: "Module",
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

            // ── Lessons (inline) ──────────────────────────────
            defineField({
              name: "lessons",
              title: "Lessons",
              type: "array",
              description: "Lessons in this module in the order students will see them. Drag to reorder.",
              of: [
                defineArrayMember({
                  type: "object",
                  name: "lesson",
                  title: "Lesson",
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
                      description: "Lesson title shown to students.",
                      validation: (Rule) => Rule.required(),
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
                    defineField({
                      name: "materials",
                      title: "Materials",
                      type: "array",
                      description: "Videos, PDFs, and worksheets that make up this lesson. Drag to reorder.",
                      of: materialMembers,
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    }),

    // ── Enrollment ────────────────────────────────────────────
    defineField({
      name: "enrollmentPeriod",
      title: "Enrollment Period (months)",
      type: "number",
      group: "enrollment",
      description: "Number of months a student has access after enrolling. Must be a positive whole number.",
      validation: (Rule) =>
        Rule.required()
          .integer()
          .min(1)
          .error("Enrollment period must be a positive whole number of months."),
    }),
    defineField({
      name: "isFree",
      title: "Free for everyone",
      type: "boolean",
      group: "enrollment",
      description:
        "When enabled, any registered student can enroll immediately without admin approval. When disabled, students submit an enrollment request that you must approve before they gain access.",
      initialValue: false,
      validation: (Rule) => [
        Rule.custom(async (currentValue, context) => {
          const docId = context.document?._id as string | undefined
          if (!docId) return true

          const publishedId = docId.replace(/^drafts\./, "")
          const client = context.getClient({ apiVersion: "2024-01-01" })
          const published = await client.fetch<{ isFree?: boolean } | null>(
            `*[_id == $id][0]{ isFree }`,
            { id: publishedId }
          )

          if (!published) return true

          const publishedValue = published.isFree ?? false
          if (publishedValue === (currentValue ?? false)) return true

          const res = await fetch(`/api/admin/courses/${publishedId}/enrollment-check`)
          if (!res.ok) return true

          const data = await res.json() as { activeCount: number }
          if (data.activeCount > 0) {
            const direction = currentValue ? "paid to free" : "free to paid"
            return (
              `Cannot switch enrollment type (${direction}): ` +
              `this course has ${data.activeCount} active enrollment` +
              `${data.activeCount !== 1 ? "s" : ""}. ` +
              `Resolve all active enrollments before making this change.`
            )
          }
          return true
        }),
        Rule.custom(async (currentValue, context) => {
          if (currentValue !== true) return true

          const docId = context.document?._id as string | undefined
          if (!docId) return true

          const publishedId = docId.replace(/^drafts\./, "")
          const client = context.getClient({ apiVersion: "2024-01-01" })
          const published = await client.fetch<{ isFree?: boolean } | null>(
            `*[_id == $id][0]{ isFree }`,
            { id: publishedId }
          )

          if (!published || (published.isFree ?? false)) return true

          const res = await fetch(`/api/admin/courses/${publishedId}/enrollment-check`)
          if (!res.ok) return true

          const data = await res.json() as { pendingCount: number }
          if (data.pendingCount > 0) {
            return (
              `${data.pendingCount} pending enrollment request` +
              `${data.pendingCount !== 1 ? "s" : ""} will be automatically approved when you publish this change.`
            )
          }
          return true
        }).warning(),
      ],
    }),
  ],
})
