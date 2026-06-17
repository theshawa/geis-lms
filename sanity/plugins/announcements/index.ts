import { BellIcon } from "@sanity/icons"
import { definePlugin } from "sanity"

import { AnnouncementsTool } from "./AnnouncementsTool"

export const announcementsPlugin = definePlugin({
  name: "lms-announcements",
  tools: [
    {
      name: "announcements",
      title: "Announcements",
      icon: BellIcon,
      component: AnnouncementsTool,
    },
  ],
})
