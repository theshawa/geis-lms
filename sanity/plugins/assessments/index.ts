import { CheckmarkCircleIcon } from "@sanity/icons"
import { definePlugin } from "sanity"

import { withTeacherGate } from "../teacher-gate"
import { AssessmentsTool } from "./AssessmentsTool"

export const assessmentsPlugin = definePlugin({
  name: "lms-assessments",
  tools: [
    {
      name: "quizzes",
      title: "Quizzes",
      icon: CheckmarkCircleIcon,
      component: withTeacherGate(AssessmentsTool),
    },
  ],
})
