export const DAYS = [
  { value: "monday", title: "Monday" },
  { value: "tuesday", title: "Tuesday" },
  { value: "wednesday", title: "Wednesday" },
  { value: "thursday", title: "Thursday" },
  { value: "friday", title: "Friday" },
  { value: "saturday", title: "Saturday" },
  { value: "sunday", title: "Sunday" },
] as const

export type ScheduleClass = {
  _key: string
  day?: string
  startTime?: string // "HH:MM" 24h
  endTime?: string
  className?: string
  level?: string
  notes?: string
  joinLink?: string
}

export type ClassSchedule = {
  title?: string
  intro?: string
  footnote?: string
  classes?: ScheduleClass[]
}

export function formatTime(t?: string): string {
  const m = t?.match(/^(\d{1,2}):(\d{2})$/)
  if (!m) return t ?? ""
  const h = Number(m[1])
  return `${h % 12 || 12}:${m[2]} ${h >= 12 ? "PM" : "AM"}`
}

export function dayTitle(value?: string): string {
  return DAYS.find((d) => d.value === value)?.title ?? value ?? ""
}

/** Sorted by weekday, then start time. */
export function sortClasses(classes: ScheduleClass[] = []): ScheduleClass[] {
  const order = (d?: string) => {
    const i = DAYS.findIndex((x) => x.value === d)
    return i === -1 ? 99 : i
  }
  return [...classes].sort(
    (a, b) => order(a.day) - order(b.day) || (a.startTime ?? "").localeCompare(b.startTime ?? ""),
  )
}
