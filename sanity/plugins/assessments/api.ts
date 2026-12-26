/** Calls an admin route and throws an Error with a message fit to show */
export async function adminApi<T>(
  path: string,
  method = "GET",
  body?: unknown
): Promise<T> {
  let res: Response
  try {
    res = await fetch(`/api/admin/assessments${path}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new Error("No connection. Check your internet and try again.")
  }
  const data = await res.json().catch(() => null)
  if (res.status === 403)
    throw new Error(
      "Your teacher session has ended. Sign in again at /login in another tab, then retry."
    )
  if (!res.ok) throw new Error(data?.error ?? "Something went wrong.")
  return data as T
}
