"use client"

import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytes,
  type UploadMetadata,
} from "firebase/storage"

import { storage } from "./client"

export async function uploadFile(
  path: string,
  file: File | Blob,
  metadata?: UploadMetadata
): Promise<string> {
  const storageRef = ref(storage, path)
  const snapshot = await uploadBytes(storageRef, file, metadata)
  return getDownloadURL(snapshot.ref)
}

export async function getFileUrl(path: string): Promise<string> {
  return getDownloadURL(ref(storage, path))
}

export async function deleteFile(path: string): Promise<void> {
  await deleteObject(ref(storage, path))
}
