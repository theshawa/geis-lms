import { UsersIcon } from "@sanity/icons"
import { definePlugin } from "sanity"

import { StudentsTool } from "./StudentsTool"

export const studentsPlugin = definePlugin({
  name: "lms-students",
  tools: [
    {
      name: "students",
      title: "Students",
      icon: UsersIcon,
      component: StudentsTool,
    },
  ],
})
