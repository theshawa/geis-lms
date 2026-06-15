"use client"

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  type QueryConstraint,
  updateDoc,
  type WithFieldValue,
  type DocumentData,
} from "firebase/firestore"

import { db } from "./client"

export function userDoc(uid: string) {
  return doc(db, "users", uid)
}

export async function getDocument<T>(path: string): Promise<T | null> {
  const snap = await getDoc(doc(db, path))
  return snap.exists() ? (snap.data() as T) : null
}

export async function setDocument<T extends WithFieldValue<DocumentData>>(
  path: string,
  data: T
): Promise<void> {
  await setDoc(doc(db, path), data)
}

export async function updateDocument(
  path: string,
  data: Partial<DocumentData>
): Promise<void> {
  await updateDoc(doc(db, path), data)
}

export async function deleteDocument(path: string): Promise<void> {
  await deleteDoc(doc(db, path))
}

export async function queryCollection<T>(
  collectionPath: string,
  ...constraints: QueryConstraint[]
): Promise<T[]> {
  const q = query(collection(db, collectionPath), ...constraints)
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as T)
}
