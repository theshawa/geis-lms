import { DashboardIcon } from "@sanity/icons"
import { definePlugin } from "sanity"

import { withTeacherGate } from "../teacher-gate"
import { DashboardTool } from "./DashboardTool"

export const dashboardPlugin = definePlugin({
  name: "lms-dashboard",
  tools: [
    {
      name: "dashboard",
      title: "Dashboard",
      icon: DashboardIcon,
      component: withTeacherGate(DashboardTool),
    },
  ],
})
