import { defineField, defineType } from "sanity"

import { imageField } from "../common/image-field"
import { richTextField } from "../common/rich-text-field"

export const instructorSchemaType = defineType({
  name: "instructor",
  title: "Instructor",
  type: "document",
  preview: {
    select: { title: "name", media: "photo" },
    prepare({ title, media }: { title?: string; media?: any }) {
      return { title: title || "Untitled Instructor", media }
    },
  },
  fields: [
    defineField({
      name: "name",
      title: "Name",
      type: "string",
      description: "Instructor's full name shown on course pages.",
      validation: (Rule) => Rule.required(),
    }),
    {
      ...richTextField({ name: "description", title: "Description" }),
      description: "Instructor biography and qualifications shown to students.",
    },
    {
      ...imageField({ name: "photo", title: "Photo" }),
      description: "Profile photo. Recommended: square, at least 400×400 px.",
    },
  ],
})
