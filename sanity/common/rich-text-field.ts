import { defineField } from "sanity"

export interface RichTextFieldProps {
  name: string
  title: string
}

export const richTextField = ({ name, title }: RichTextFieldProps) =>
  defineField({
    name,
    title,
    type: "array",
    of: [
      {
        type: "block",
        styles: [{ title: "Normal", value: "normal" }],
        lists: [
          { title: "Bullet", value: "bullet" },
          { title: "Numbered", value: "number" },
        ],
        marks: {
          decorators: [
            { title: "Bold", value: "strong" },
            { title: "Italic", value: "em" },
            { title: "Strike-through", value: "strike-through" },
          ],
          annotations: [],
        },
      },
    ],
  })
