"use client"

import { useEffect, type ReactNode } from "react"

/**
 * Deterrents for enrolled-only course content: blocks the context menu and
 * common "inspect / view source / save" shortcuts while the content is shown.
 *
 * NOTE: this is a client-side deterrent only. Opening devtools from the
 * browser menu cannot be reliably detected or prevented; real protection
 * comes from the server-side access checks.
 */
export default function ContentProtection({ children }: { children: ReactNode }) {
  useEffect(() => {
    const onContextMenu = (e: MouseEvent) => e.preventDefault()

    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase()
      const mod = e.ctrlKey || e.metaKey
      const blocked =
        e.key === "F12" ||
        (mod && e.shiftKey && ["i", "j", "c", "k"].includes(k)) || // Chrome/Firefox/Edge devtools
        (e.metaKey && e.altKey && ["i", "j", "c"].includes(k)) || // macOS
        (mod && ["u", "s"].includes(k)) // view source / save page
      if (blocked) {
        e.preventDefault()
        e.stopPropagation()
      }
    }

    const onDragStart = (e: DragEvent) => e.preventDefault()

    document.addEventListener("contextmenu", onContextMenu)
    document.addEventListener("keydown", onKeyDown, true)
    document.addEventListener("dragstart", onDragStart)
    return () => {
      document.removeEventListener("contextmenu", onContextMenu)
      document.removeEventListener("keydown", onKeyDown, true)
      document.removeEventListener("dragstart", onDragStart)
    }
  }, [])

  return <>{children}</>
}
