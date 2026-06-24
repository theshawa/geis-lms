import "server-only"

import { FieldValue, Timestamp, type DocumentData, type WithFieldValue } from "firebase-admin/firestore"
import { adminDb } from "./admin"

export { FieldValue }

// Recursively converts Firestore Timestamps to ISO strings so data is
// safe to pass from Server Components to Client Components.
function serialize<T>(value: unknown): T {
  if (value instanceof Timestamp) return value.toDate().toISOString() as T
  if (Array.isArray(value)) return value.map((v) => serialize(v)) as T
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, serialize(v)])
    ) as T
  }
  return value as T
}

export async function getDocument<T>(path: string): Promise<T | null> {
  const parts = path.split("/")
  const ref = buildRef(parts)
  const snap = await ref.get()
  if (!snap.exists) return null
  return serialize<T>({ id: snap.id, ...snap.data() })
}

export async function setDocument<T extends WithFieldValue<DocumentData>>(
  path: string,
  data: T
): Promise<void> {
  const parts = path.split("/")
  const ref = buildRef(parts)
  await ref.set(data as DocumentData)
}

export async function updateDocument(
  path: string,
  data: Partial<DocumentData>
): Promise<void> {
  const parts = path.split("/")
  const ref = buildRef(parts)
  await ref.update(data)
}

export async function deleteDocument(path: string): Promise<void> {
  const parts = path.split("/")
  const ref = buildRef(parts)
  await ref.delete()
}

export async function queryCollection<T>(
  collectionPath: string,
  ...constraints: Array<(ref: FirebaseFirestore.CollectionReference) => FirebaseFirestore.Query>
): Promise<T[]> {
  let q: FirebaseFirestore.Query = adminDb.collection(collectionPath)
  for (const c of constraints) q = c(adminDb.collection(collectionPath))
  const snap = await q.get()
  return snap.docs.map((d) => serialize<T>({ id: d.id, ...d.data() }))
}

// Builds a doc or collection ref from a split path array.
// Even segment count → document ref; odd → collection ref (shouldn't happen for doc ops).
function buildRef(parts: string[]) {
  if (parts.length % 2 === 0) {
    // e.g. ["users", "uid123"] → doc ref
    let ref: FirebaseFirestore.DocumentReference = adminDb
      .collection(parts[0])
      .doc(parts[1])
    for (let i = 2; i < parts.length; i += 2) {
      ref = ref.collection(parts[i]).doc(parts[i + 1])
    }
    return ref
  }
  throw new Error(`Invalid Firestore path (must point to a document): ${parts.join("/")}`)
}
