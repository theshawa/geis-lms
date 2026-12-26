import { UsersIcon } from "@sanity/icons"
import { definePlugin } from "sanity"

import { withTeacherGate } from "../teacher-gate"
import { StudentsTool } from "./StudentsTool"

export const studentsPlugin = definePlugin({
  name: "lms-students",
  tools: [
    {
      name: "students",
      title: "Students",
      icon: UsersIcon,
      component: withTeacherGate(StudentsTool),
    },
  ],
})
