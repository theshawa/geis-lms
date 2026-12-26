// Fixed time zone so the server, students and teachers all see the same times
const TIME_ZONE = "Asia/Colombo"
const COLOMBO_OFFSET_MS = 5.5 * 60 * 60 * 1000

export function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    timeZone: TIME_ZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

/** ISO time → value for <input type="datetime-local">, in Sri Lanka time */
export function toLocalInput(iso: string | null) {
  if (!iso) return ""
  return new Date(Date.parse(iso) + COLOMBO_OFFSET_MS)
    .toISOString()
    .slice(0, 16)
}

/** The reverse of toLocalInput. Sri Lanka has no daylight saving time. */
export function fromLocalInput(value: string) {
  const time = Date.parse(`${value}:00+05:30`)
  return Number.isNaN(time) ? null : new Date(time).toISOString()
}

export function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`
}
