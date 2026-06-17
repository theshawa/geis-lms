import { type SchemaTypeDefinition } from "sanity"

import { courseSchemaType } from "./course"
import { courseTypeSchemaType } from "./courseType"
import { instructorSchemaType } from "./instructor"
import { lessonSchemaType } from "./lesson"
import { moduleSchemaType } from "./module"

export const schema: { types: SchemaTypeDefinition[] } = {
  types: [courseSchemaType, moduleSchemaType, lessonSchemaType, instructorSchemaType, courseTypeSchemaType],
}
