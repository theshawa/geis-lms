import { defineField } from "sanity"

export interface ImageFieldProps {
  name: string
  title: string
  required?: boolean
}

export const imageField = ({
  name,
  title,
  required = false,
}: ImageFieldProps) =>
  defineField({
    name,
    title,
    type: "image",
    options: {
      hotspot: true, // enables both crop and focus point selection
    },
    validation: (Rule) => {
      let r = Rule
      if (required) {
        r = r.required()
      }
      return r
    },
  })
