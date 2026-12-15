const DEFAULT_REDIRECT = "/account"

// Only allow same-origin paths, and never bounce back into the auth pages
// (that would loop login → register → login).
export function safeRedirect(from: string | undefined | null): string {
  if (!from || !from.startsWith("/") || from.startsWith("//") || from.startsWith("/\\")) {
    return DEFAULT_REDIRECT
  }
  if (from.startsWith("/login") || from.startsWith("/register")) return DEFAULT_REDIRECT
  return from
}
