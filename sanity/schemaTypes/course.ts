import { defineArrayMember, defineField, defineType } from "sanity"

import { imageField } from "../common/image-field"
import { richTextField } from "../common/rich-text-field"

export const courseSchemaType = defineType({
  name: "course",
  title: "Course",
  type: "document",
  groups: [
    { name: "overview", title: "Overview", default: true },
    { name: "content", title: "Content" },
    { name: "pricing", title: "Pricing" },
    { name: "syllabus", title: "Syllabus" },
    { name: "meta", title: "SEO & Meta" },
  ],
  preview: {
    select: {
      title: "title",
      media: "poster",
      price: "price.amount",
    },
    prepare({ title, media, price }) {
      return {
        title: title || "Untitled Course",
        subtitle:
          price != null
            ? `LKR ${Number(price).toLocaleString()}`
            : "No price set",
        media,
      }
    },
  },
  fields: [
    // ── Content ──────────────────────────────────────────────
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
    {
      ...richTextField({ name: "description", title: "Description" }),
      group: "overview",
      description: "Full course description shown on the course page. The first paragraph is also used as the meta description by default.",
    },
    {
      ...imageField({ name: "poster", title: "Poster Image", required: true }),
      group: "overview",
      description: "Recommended size: 1280×720 px (16:9). Used as the course cover image.",
    },

    // ── Pricing ───────────────────────────────────────────────
    defineField({
      name: "price",
      title: "Price",
      type: "object",
      group: "pricing",
      validation: (Rule) => Rule.required(),
      preview: {
        select: { amount: "amount", discountedAmount: "discountedAmount" },
        prepare({ amount, discountedAmount }) {
          const base = `LKR ${Number(amount).toLocaleString()}`
          return {
            title: discountedAmount
              ? `${base} → LKR ${Number(discountedAmount).toLocaleString()}`
              : base,
          }
        },
      },
      fields: [
        defineField({
          name: "isFree",
          title: "Free Course",
          type: "boolean",
          description: "Check this to make the course available for free.",
          initialValue: false,
        }),
        defineField({
          name: "amount",
          title: "Amount (LKR)",
          type: "number",
          description: "Original price before any discounts.",
          hidden: ({ parent }) => !!(parent as { isFree?: boolean })?.isFree,
          validation: (Rule) =>
            Rule.custom((amount, context) => {
              const isFree = (context.parent as { isFree?: boolean })?.isFree
              if (!isFree && (amount == null || amount < 0)) {
                return "Amount is required for paid courses."
              }
              return true
            }).precision(2),
        }),
        defineField({
          name: "discountedAmount",
          title: "Discounted Amount (LKR)",
          type: "number",
          description: "Price after discounts — must be less than the original price.",
          hidden: ({ parent }) => !!(parent as { isFree?: boolean })?.isFree,
          validation: (Rule) =>
            Rule.min(0)
              .precision(2)
              .custom((discountedAmount, context) => {
                const amount = (context.parent as { amount?: number })?.amount
                if (
                  discountedAmount != null &&
                  amount != null &&
                  discountedAmount >= amount
                ) {
                  return "Discounted amount must be less than the original price."
                }
                return true
              }),
        }),
      ],
    }),

    // ── Content ───────────────────────────────────────────────
    defineField({
      name: "sections",
      title: "Sections",
      type: "array",
      group: "content",
      description: "Course content organised into sections. Each section can contain tutorials, videos, links, and quizzes.",
      of: [
        defineArrayMember({
          type: "object",
          name: "section",
          title: "Section",
          preview: {
            select: { title: "title", materials: "materials", isHidden: "isHidden" },
            prepare({ title, materials, isHidden }: { title?: string; materials?: unknown[]; isHidden?: boolean }) {
              const count = Array.isArray(materials) ? materials.length : 0
              return {
                title: title || "Untitled section",
                subtitle: [
                  `${count} material${count !== 1 ? "s" : ""}`,
                  isHidden ? "Hidden" : null,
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
              description: "Section heading visible to students.",
              validation: (Rule) => Rule.required(),
            }),
            {
              ...richTextField({ name: "description", title: "Description" }),
              description: "Optional overview shown at the top of the section.",
            },
            {
              ...imageField({ name: "image", title: "Section Image" }),
              description: "Optional image displayed alongside the section description.",
            },
            defineField({
              name: "isHidden",
              title: "Hide this section",
              type: "boolean",
              description: "When enabled, this section is not visible to students.",
              initialValue: false,
            }),
            defineField({
              name: "materials",
              title: "Materials",
              type: "array",
              description: "Course materials in this section.",
              of: [
                // ── Attachment ────────────────────────────────
                defineArrayMember({
                  type: "object",
                  name: "attachment",
                  title: "Attachment",
                  preview: {
                    select: { title: "title", isHidden: "isHidden" },
                    prepare({ title, isHidden }: { title?: string; isHidden?: boolean }) {
                      return {
                        title: title || "Untitled attachment",
                        subtitle: ["Attachment", isHidden ? "Hidden" : null].filter(Boolean).join(" · "),
                      }
                    },
                  },
                  fields: [
                    defineField({
                      name: "title",
                      title: "Title",
                      type: "string",
                      description: "Display name shown to students.",
                      validation: (Rule) => Rule.required(),
                    }),
                    defineField({
                      name: "file",
                      title: "File",
                      type: "file",
                      description: "Upload a document (PDF, Word, PowerPoint, etc.).",
                      validation: (Rule) => Rule.required(),
                    }),
                    defineField({
                      name: "isHidden",
                      title: "Hide this material",
                      type: "boolean",
                      description: "When enabled, this material is not visible to students.",
                      initialValue: false,
                    }),
                  ],
                }),

                // ── Video Recording ───────────────────────────
                defineArrayMember({
                  type: "object",
                  name: "videoRecording",
                  title: "Video Recording",
                  preview: {
                    select: { title: "title", isHidden: "isHidden" },
                    prepare({ title, isHidden }: { title?: string; isHidden?: boolean }) {
                      return {
                        title: title || "Untitled video",
                        subtitle: ["Video", isHidden ? "Hidden" : null].filter(Boolean).join(" · "),
                      }
                    },
                  },
                  fields: [
                    defineField({
                      name: "title",
                      title: "Title",
                      type: "string",
                      validation: (Rule) => Rule.required(),
                    }),
                    defineField({
                      name: "url",
                      title: "Video URL",
                      type: "url",
                      description: "Link to the video (YouTube, Vimeo, or any direct video URL).",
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
                      title: "Hide this material",
                      type: "boolean",
                      description: "When enabled, this material is not visible to students.",
                      initialValue: false,
                    }),
                  ],
                }),

                // ── External Link ─────────────────────────────
                defineArrayMember({
                  type: "object",
                  name: "externalLink",
                  title: "Link",
                  preview: {
                    select: { title: "title", isHidden: "isHidden" },
                    prepare({ title, isHidden }: { title?: string; isHidden?: boolean }) {
                      return {
                        title: title || "Untitled link",
                        subtitle: ["Link", isHidden ? "Hidden" : null].filter(Boolean).join(" · "),
                      }
                    },
                  },
                  fields: [
                    defineField({
                      name: "title",
                      title: "Title",
                      type: "string",
                      validation: (Rule) => Rule.required(),
                    }),
                    defineField({
                      name: "url",
                      title: "URL",
                      type: "url",
                      description: "The external URL students will be directed to.",
                      validation: (Rule) => Rule.required(),
                    }),
                    defineField({
                      name: "description",
                      title: "Description",
                      type: "string",
                      description: "Brief note on what this link contains.",
                    }),
                    defineField({
                      name: "isHidden",
                      title: "Hide this material",
                      type: "boolean",
                      description: "When enabled, this material is not visible to students.",
                      initialValue: false,
                    }),
                  ],
                }),

                // ── Quiz ──────────────────────────────────────
                defineArrayMember({
                  type: "object",
                  name: "quizMaterial",
                  title: "Quiz",
                  preview: {
                    select: { title: "quiz.title", isHidden: "isHidden" },
                    prepare({ title, isHidden }: { title?: string; isHidden?: boolean }) {
                      return {
                        title: title || "Untitled quiz",
                        subtitle: ["Quiz", isHidden ? "Hidden" : null].filter(Boolean).join(" · "),
                      }
                    },
                  },
                  fields: [
                    defineField({
                      name: "quiz",
                      title: "Quiz",
                      type: "reference",
                      to: [{ type: "quiz" }],
                      description: "Select an existing quiz to include as a course material.",
                      validation: (Rule) => Rule.required(),
                    }),
                    defineField({
                      name: "isHidden",
                      title: "Hide this material",
                      type: "boolean",
                      description: "When enabled, this material is not visible to students.",
                      initialValue: false,
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    }),

    // ── Syllabus ──────────────────────────────────────────────
    defineField({
      name: "syllabus",
      title: "Syllabus",
      type: "array",
      group: "syllabus",
      description: "Course sections, each containing a list of topics.",
      validation: (Rule) => Rule.required().min(1),
      of: [
        defineArrayMember({
          type: "object",
          name: "syllabusSection",
          title: "Section",
          preview: {
            select: { title: "title", topics: "topics" },
            prepare({ title, topics }) {
              const count: number = Array.isArray(topics) ? topics.length : 0
              return {
                title: title || "Untitled section",
                subtitle: `${count} topic${count !== 1 ? "s" : ""}`,
              }
            },
          },
          fields: [
            defineField({
              name: "title",
              title: "Section Title",
              type: "string",
              description: 'A short heading for this section, e.g. "Introduction" or "Advanced Techniques".',
            }),
            defineField({
              name: "topics",
              title: "Topics",
              type: "array",
              description: "List of topics or lessons covered in this section.",
              validation: (Rule) =>
                Rule.required()
                  .min(1)
                  .error("Each section must have at least one topic."),
              of: [defineArrayMember({ type: "string" })],
            }),
          ],
        }),
      ],
    }),

    // ── SEO & Meta ────────────────────────────────────────────
    defineField({
      name: "meta",
      title: "SEO & Meta",
      type: "object",
      group: "meta",
      fields: [
        defineField({
          name: "title",
          title: "Meta Title",
          type: "object",
          fields: [
            defineField({
              name: "useCustom",
              title: "Use custom title",
              type: "boolean",
              description: "By default the course title is used. Enable this to set a custom meta title.",
              initialValue: false,
            }),
            defineField({
              name: "value",
              title: "Custom Title",
              type: "string",
              hidden: ({ parent }) => !(parent as { useCustom?: boolean })?.useCustom,
              validation: (Rule) =>
                Rule.custom((value, context) => {
                  const useCustom = (context.parent as { useCustom?: boolean })?.useCustom
                  if (useCustom && !value) return "Custom title is required when enabled."
                  if (value && value.length > 60) return { message: "Meta title should be 60 characters or fewer.", level: "warning" }
                  return true
                }),
            }),
          ],
        }),
        defineField({
          name: "description",
          title: "Meta Description",
          type: "object",
          fields: [
            defineField({
              name: "useCustom",
              title: "Use custom description",
              type: "boolean",
              description:
                "By default the first paragraph of the course description is used. Enable this to set a custom meta description.",
              initialValue: false,
            }),
            defineField({
              name: "value",
              title: "Custom Description",
              type: "text",
              rows: 3,
              hidden: ({ parent }) => !(parent as { useCustom?: boolean })?.useCustom,
              validation: (Rule) =>
                Rule.custom((value, context) => {
                  const useCustom = (context.parent as { useCustom?: boolean })?.useCustom
                  if (useCustom && !value) return "Custom description is required when enabled."
                  if (value && value.length > 160) return { message: "Meta description should be 160 characters or fewer.", level: "warning" }
                  return true
                }),
            }),
          ],
        }),
        defineField({
          name: "ogImage",
          title: "OG Image",
          type: "object",
          fields: [
            defineField({
              name: "useCustom",
              title: "Use custom OG image",
              type: "boolean",
              description: "By default the course poster is used. Enable this to set a custom social sharing image.",
              initialValue: false,
            }),
            {
              ...imageField({ name: "value", title: "Custom OG Image" }),
              description: "Recommended size: 1200×630 px.",
              hidden: ({ parent }: { parent?: { useCustom?: boolean } }) => !parent?.useCustom,
              validation: (Rule) =>
                Rule.custom((value, context) => {
                  const useCustom = (context.parent as { useCustom?: boolean })?.useCustom
                  if (useCustom && !value) return "Custom OG image is required when enabled."
                  return true
                }),
            },
          ],
        }),
      ],
    }),
  ],
})
