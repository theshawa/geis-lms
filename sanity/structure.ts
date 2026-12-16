import type { StructureResolver } from "sanity/structure"

export const structure: StructureResolver = (S) =>
  S.list()
    .title("Studio")
    .items([
      S.documentTypeListItem("course").title("Courses"),
      S.divider(),
      S.documentTypeListItem("courseCategory").title("Course Categories"),
      S.divider(),
      S.listItem()
        .title("Class Schedule")
        .id("classSchedule")
        .child(S.document().schemaType("classSchedule").documentId("classSchedule").title("Class Schedule")),
    ])
