import { type SchemaTypeDefinition } from "sanity"

import { courseCategorySchemaType } from "./courseCategory"
import { courseSchemaType } from "./course"
import { instructorSchemaType } from "./instructor"
import { lessonSchemaType } from "./lesson"
import { moduleSchemaType } from "./module"

export const schema: { types: SchemaTypeDefinition[] } = {
  types: [courseSchemaType, moduleSchemaType, lessonSchemaType, instructorSchemaType, courseCategorySchemaType],
}
