import { type SchemaTypeDefinition } from "sanity"
import { courseSchemaType } from "./course"
import { quizSchemaType } from "./quiz"

export const schema: { types: SchemaTypeDefinition[] } = {
  types: [courseSchemaType, quizSchemaType],
}
