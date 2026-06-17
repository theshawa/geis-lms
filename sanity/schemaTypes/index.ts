import { type SchemaTypeDefinition } from "sanity"

import { courseSchemaType } from "./course"
import { lessonSchemaType } from "./lesson"
import { moduleSchemaType } from "./module"

export const schema: { types: SchemaTypeDefinition[] } = {
  types: [courseSchemaType, moduleSchemaType, lessonSchemaType],
}
