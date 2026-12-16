import { type SchemaTypeDefinition } from "sanity"

import { courseCategorySchemaType } from "./courseCategory"
import { courseSchemaType } from "./course"
import { classScheduleSchemaType } from "./classSchedule"

export const schema: { types: SchemaTypeDefinition[] } = {
  types: [courseSchemaType, courseCategorySchemaType, classScheduleSchemaType],
}
