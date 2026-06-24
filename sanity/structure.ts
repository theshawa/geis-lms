import type { StructureResolver } from "sanity/structure"

export const structure: StructureResolver = (S) =>
  S.list()
    .title("Studio")
    .items([
      S.documentTypeListItem("course").title("Courses"),
      S.divider(),
      S.documentTypeListItem("courseCategory").title("Course Categories"),
    ])
