import { type SchemaTypeDefinition } from "sanity"
import { courseSchemaType } from "./course"

export const schema: { types: SchemaTypeDefinition[] } = {
  types: [courseSchemaType],
}
