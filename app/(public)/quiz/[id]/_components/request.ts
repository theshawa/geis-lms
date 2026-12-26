/** Calls a student API route and throws an Error with a message fit to show */
export async function request<T>(url: string, method: string, body?: unknown) {
  let res: Response
  try {
    res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new Error("No connection. Check your internet and try again.")
  }
  const data = await res.json().catch(() => null)
  if (res.status === 401)
    throw new Error("You have been signed out. Please sign in again.")
  if (!res.ok)
    throw new Error(data?.error ?? "Something went wrong. Please try again.")
  return data as T
}
