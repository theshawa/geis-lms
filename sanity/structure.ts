import type { StructureResolver } from "sanity/structure"

export const structure: StructureResolver = (S) =>
  S.list()
    .title("Studio")
    .items([
      // ── Courses ───────────────────────────────────────────────
      S.listItem()
        .title("Courses")
        .schemaType("course")
        .child(
          S.documentTypeList("course")
            .title("Courses")
            .child((courseId) =>
              S.list()
                .title("Course")
                .items([
                  // Course Details
                  S.listItem()
                    .title("Course Details")
                    .schemaType("course")
                    .child(
                      S.document()
                        .schemaType("course")
                        .documentId(courseId)
                        .title("Course Details"),
                    ),

                  S.divider(),

                  // Modules under this course
                  S.listItem()
                    .title("Modules")
                    .schemaType("module")
                    .child(
                      S.documentList()
                        .title("Modules")
                        .schemaType("module")
                        .filter(
                          '_type == "module" && _id in *[_type == "course" && _id == $courseId][0].modules[]._ref',
                        )
                        .params({ courseId })
                        .child((moduleId) =>
                          S.list()
                            .title("Module")
                            .items([
                              // Module Details
                              S.listItem()
                                .title("Module Details")
                                .schemaType("module")
                                .child(
                                  S.document()
                                    .schemaType("module")
                                    .documentId(moduleId)
                                    .title("Module Details"),
                                ),

                              S.divider(),

                              // Lessons under this module
                              S.listItem()
                                .title("Lessons")
                                .schemaType("lesson")
                                .child(
                                  S.documentList()
                                    .title("Lessons")
                                    .schemaType("lesson")
                                    .filter(
                                      '_type == "lesson" && _id in *[_type == "module" && _id == $moduleId][0].lessons[]._ref',
                                    )
                                    .params({ moduleId })
                                    .child((lessonId) =>
                                      S.list()
                                        .title("Lesson")
                                        .items([
                                          // Lesson Details (Details tab)
                                          S.listItem()
                                            .title("Lesson Details")
                                            .schemaType("lesson")
                                            .child(
                                              S.document()
                                                .schemaType("lesson")
                                                .documentId(lessonId)
                                                .title("Lesson Details"),
                                            ),

                                          // Materials (Materials tab — same document, different tab)
                                          S.listItem()
                                            .title("Materials")
                                            .schemaType("lesson")
                                            .child(
                                              S.document()
                                                .schemaType("lesson")
                                                .documentId(lessonId)
                                                .title("Materials"),
                                            ),
                                        ]),
                                    ),
                                ),
                            ]),
                        ),
                    ),
                ]),
            ),
        ),

      S.divider(),

      // ── Instructors ───────────────────────────────────────────
      S.documentTypeListItem("instructor").title("Instructors"),

      S.divider(),

      // ── Course Categories ─────────────────────────────────────
      S.documentTypeListItem("courseCategory").title("Course Categories"),
    ])
