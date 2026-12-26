import { ThListIcon } from "@sanity/icons"
import { definePlugin } from "sanity"

import { withTeacherGate } from "../teacher-gate"
import { EnrollmentsTool } from "./EnrollmentsTool"

export const enrollmentsPlugin = definePlugin({
  name: "lms-enrollments",
  tools: [
    {
      name: "enrollments",
      title: "Enrollments",
      icon: ThListIcon,
      component: withTeacherGate(EnrollmentsTool),
    },
  ],
})
