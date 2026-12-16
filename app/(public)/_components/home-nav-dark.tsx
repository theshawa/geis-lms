"use client"

import { useSetNavDark } from "./nav-shell"

/** Switches the floating nav to its light-on-dark style while the dark hero is on screen. */
export default function HomeNavDark() {
  useSetNavDark(true)
  return null
}
