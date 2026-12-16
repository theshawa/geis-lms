import { defineArrayMember, defineField, defineType } from "sanity"
import { CalendarIcon } from "@sanity/icons"

import { DAYS } from "../../lib/schedule"

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/
/** Singleton — edit via Studio → Class Schedule. */
export const classScheduleSchemaType = defineType({
  name: "classSchedule",
  title: "Class Schedule",
  type: "document",
  icon: CalendarIcon,
  fields: [
    defineField({
      name: "title",
      title: "Page title",
      type: "string",
      initialValue: "Class Schedule",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "intro",
      title: "Intro text",
      type: "text",
      rows: 3,
      description: "Short paragraph shown above the table.",
    }),
    defineField({
      name: "classes",
      title: "Classes",
      type: "array",
      description: "One row per class session. Rows are sorted automatically by day and start time.",
      of: [
        defineArrayMember({
          type: "object",
          name: "scheduleClass",
          title: "Class",
          preview: {
            select: { title: "className", day: "day", start: "startTime", end: "endTime" },
            prepare({ title, day, start, end }: { title?: string; day?: string; start?: string; end?: string }) {
              const d = DAYS.find((x) => x.value === day)?.title ?? "No day"
              return { title: title || "Untitled class", subtitle: `${d} · ${start ?? "--:--"}–${end ?? "--:--"}` }
            },
          },
          fields: [
            defineField({
              name: "day",
              title: "Day",
              type: "string",
              options: { list: DAYS.map((d) => ({ title: d.title, value: d.value })), layout: "dropdown" },
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: "startTime",
              title: "Start time (24h)",
              type: "string",
              description: "HH:MM, e.g. 16:30",
              validation: (Rule) => Rule.required().custom((v) => !v || TIME_RE.test(v) || "Use 24-hour HH:MM, e.g. 16:30"),
            }),
            defineField({
              name: "endTime",
              title: "End time (24h)",
              type: "string",
              description: "HH:MM, e.g. 18:00",
              validation: (Rule) => Rule.required().custom((v) => !v || TIME_RE.test(v) || "Use 24-hour HH:MM, e.g. 18:00"),
            }),
            defineField({
              name: "className",
              title: "Class",
              type: "string",
              description: 'e.g. "Grade 10 English — Theory"',
              validation: (Rule) => Rule.required(),
            }),
            defineField({ name: "level", title: "Grade / level", type: "string", description: 'e.g. "Grade 10", "A/L", "Adults"' }),
            defineField({ name: "notes", title: "Notes", type: "string", description: 'e.g. "Live on Zoom"' }),
            defineField({
              name: "joinLink",
              title: "Join link (optional)",
              type: "url",
              validation: (Rule) => Rule.uri({ scheme: ["https"] }),
            }),
          ],
        }),
      ],
    }),
    defineField({
      name: "footnote",
      title: "Footnote",
      type: "text",
      rows: 2,
      description: 'Optional, shown below the table, e.g. "Times are Sri Lanka Standard Time."',
    }),
  ],
  preview: { prepare: () => ({ title: "Class Schedule" }) },
})
