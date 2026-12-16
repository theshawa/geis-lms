
/**
 * GEIS Online School logo: the gold shield mark on a navy tile (so it stays
 * legible on light backgrounds) plus the wordmark as live text.
 */
export default function BrandLogo({
  size = "md",
  tone = "dark",
  subtitle,
}: {
  size?: "sm" | "md" | "lg"
  /** "dark" = navy text (for light surfaces), "light" = white text (for dark surfaces) */
  tone?: "dark" | "light"
  subtitle?: string
}) {
  const tile = { sm: "h-8 w-8 rounded-lg p-1", md: "h-9 w-9 rounded-lg p-1", lg: "h-11 w-11 rounded-xl p-1.5" }[size]
  const text = { sm: "text-sm", md: "text-base", lg: "text-xl" }[size]

  return (
    <span className="flex items-center gap-2.5">
      <span className={`flex shrink-0 items-center justify-center bg-slate-900 ${tile}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/logo-mark.png"
          alt=""
          width={364}
          height={533}
          className="h-full w-auto"
        />
      </span>
      <span className="leading-tight">
        <span
          className={`block font-bold tracking-tight ${text} ${tone === "dark" ? "text-slate-900" : "text-white"}`}
        >
          GEIS Online School
        </span>
        {subtitle && (
          <span className={`block text-xs ${tone === "dark" ? "text-slate-500" : "text-slate-300"}`}>
            {subtitle}
          </span>
        )}
      </span>
    </span>
  )
}
