import { defineArrayMember, defineField, defineType } from "sanity"

import { imageField } from "../common/image-field"
import { richTextField } from "../common/rich-text-field"

const CATEGORIES = [
  { title: "Cambridge English", value: "cambridge-english" },
  { title: "Spoken English", value: "spoken-english" },
  { title: "Grade 6 English", value: "grade-6" },
  { title: "Grade 7 English", value: "grade-7" },
  { title: "Grade 8 English", value: "grade-8" },
  { title: "Grade 9 English", value: "grade-9" },
  { title: "Grade 10 English", value: "grade-10" },
  { title: "Grade 11 English", value: "grade-11" },
]

export const courseSchemaType = defineType({
  name: "course",
  title: "Course",
  type: "document",
  groups: [
    { name: "overview", title: "Overview", default: true },
    { name: "instructor", title: "Instructor" },
    { name: "modules", title: "Modules" },
    { name: "pricing", title: "Pricing" },
    { name: "syllabus", title: "Syllabus" },
    { name: "meta", title: "SEO & Meta" },
  ],
  preview: {
    select: {
      title: "title",
      media: "poster",
      category: "category",
      isPublished: "isPublished",
    },
    prepare({ title, media, category, isPublished }: {
      title?: string
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      media?: any
      category?: string
      isPublished?: boolean
    }) {
      const cat = CATEGORIES.find((c) => c.value === category)?.title
      return {
        title: title || "Untitled Course",
        subtitle: [cat, isPublished ? "Published" : "Draft"].filter(Boolean).join(" · "),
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
      name: "category",
      title: "Category",
      type: "string",
      group: "overview",
      description: "The subject category this course belongs to.",
      options: { list: CATEGORIES },
      validation: (Rule) => Rule.required(),
    }),
    {
      ...richTextField({ name: "description", title: "Description" }),
      group: "overview",
      description: "Full course description shown on the course page.",
    },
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
    }),
    defineField({
      name: "enrollmentOpen",
      title: "Enrollment Open",
      type: "boolean",
      group: "overview",
      description: "When enabled, students can enroll in this course.",
      initialValue: true,
    }),

    // ── Instructor ────────────────────────────────────────────
    defineField({
      name: "instructor",
      title: "Instructor",
      type: "object",
      group: "instructor",
      fields: [
        defineField({
          name: "name",
          title: "Name",
          type: "string",
          description: "Instructor's display name shown on the course page.",
          validation: (Rule) => Rule.required(),
        }),
        {
          ...richTextField({ name: "bio", title: "Bio" }),
          description: "Short biography shown alongside the instructor name.",
        },
        {
          ...imageField({ name: "photo", title: "Photo" }),
          description: "Profile photo. Recommended: square, at least 200×200 px.",
        },
      ],
    }),

    // ── Modules ───────────────────────────────────────────────
    defineField({
      name: "modules",
      title: "Modules",
      type: "array",
      group: "modules",
      description: "Course modules in the order students will see them. Drag to reorder.",
      of: [defineArrayMember({ type: "reference", to: [{ type: "module" }] })],
    }),

    // ── Pricing ───────────────────────────────────────────────
    defineField({
      name: "price",
      title: "Price",
      type: "object",
      group: "pricing",
      validation: (Rule) => Rule.required(),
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
                if (discountedAmount != null && amount != null && discountedAmount >= amount) {
                  return "Discounted amount must be less than the original price."
                }
                return true
              }),
        }),
      ],
    }),

    // ── Syllabus ──────────────────────────────────────────────
    defineField({
      name: "syllabus",
      title: "Syllabus",
      type: "array",
      group: "syllabus",
      description: "High-level topic outline shown to prospective students before they enroll.",
      validation: (Rule) => Rule.required().min(1),
      of: [
        defineArrayMember({
          type: "object",
          name: "syllabusSection",
          title: "Section",
          preview: {
            select: { title: "title", topics: "topics" },
            prepare({ title, topics }: { title?: string; topics?: unknown[] }) {
              const count = Array.isArray(topics) ? topics.length : 0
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
              description: 'A short heading, e.g. "Grammar" or "Advanced Techniques".',
            }),
            defineField({
              name: "topics",
              title: "Topics",
              type: "array",
              description: "List of topics or lessons covered in this section.",
              validation: (Rule) =>
                Rule.required().min(1).error("Each section must have at least one topic."),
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
              description: "By default the course title is used. Enable to set a custom meta title.",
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
                  if (value && value.length > 60)
                    return { message: "Meta title should be 60 characters or fewer.", level: "warning" }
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
                "By default the first paragraph of the description is used. Enable to set a custom meta description.",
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
                  if (value && value.length > 160)
                    return { message: "Meta description should be 160 characters or fewer.", level: "warning" }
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
              description: "By default the course poster is used. Enable to set a custom social sharing image.",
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
