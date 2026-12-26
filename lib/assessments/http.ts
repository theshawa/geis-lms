import "server-only"

import { NextResponse } from "next/server"

import { getCurrentUser, getTeacher } from "@/lib/firebase/session"
import { AssessmentError } from "./server"

type User = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>

const json = (body: unknown, status = 200) =>
  NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store, private" },
  })

async function respond(run: () => Promise<unknown>) {
  try {
    return json(await run())
  } catch (err) {
    if (err instanceof AssessmentError)
      return json({ error: err.message }, err.status)
    console.error("[assessments]", err)
    return json({ error: "Something went wrong. Please try again." }, 500)
  }
}

export async function asStudent(run: (user: User) => Promise<unknown>) {
  const user = await getCurrentUser()
  if (!user) return json({ error: "Unauthorized" }, 401)
  return respond(() => run(user))
}

export async function asTeacher(run: () => Promise<unknown>) {
  if (!(await getTeacher())) return json({ error: "Forbidden" }, 403)
  return respond(run)
}
