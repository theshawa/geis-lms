/**
 * Grants or removes teacher access (the `teacher` custom claim) for one account.
 *
 * Usage:
 *   npm run set-teacher -- teacher@example.com          # grant
 *   npm run set-teacher -- teacher@example.com remove   # remove
 *
 * The person must have signed in to the site with Google at least once.
 * They are signed out everywhere, because claims are fixed when a session starts.
 */

import { cert, initializeApp } from "firebase-admin/app"
import { getAuth } from "firebase-admin/auth"

const [email, action] = process.argv.slice(2)

if (!email || (action !== undefined && action !== "remove")) {
  console.error("Usage: npm run set-teacher -- <email> [remove]")
  process.exit(1)
}

initializeApp({
  credential: cert({
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
  }),
})

const auth = getAuth()

try {
  const user = await auth.getUserByEmail(email)

  // setCustomUserClaims replaces every claim, so keep the existing ones
  const claims: Record<string, unknown> = { ...user.customClaims }
  if (action === "remove") delete claims.teacher
  else claims.teacher = true

  await auth.setCustomUserClaims(user.uid, claims)
  await auth.revokeRefreshTokens(user.uid)

  console.log(
    `${action === "remove" ? "Removed teacher access from" : "Granted teacher access to"} ${email} ` +
      `(project: ${process.env.FIREBASE_PROJECT_ID}). They must sign in again.`
  )
} catch (err) {
  if ((err as { code?: string }).code === "auth/user-not-found") {
    console.error(`No account for ${email}. Ask them to sign in to the site with Google once, then retry.`)
  } else {
    console.error(err)
  }
  process.exitCode = 1
}
