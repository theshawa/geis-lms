import { type SchemaTypeDefinition } from "sanity"

import { courseCategorySchemaType } from "./courseCategory"
import { courseSchemaType } from "./course"

export const schema: { types: SchemaTypeDefinition[] } = {
  types: [courseSchemaType, courseCategorySchemaType],
}
