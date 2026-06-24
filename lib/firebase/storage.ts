import "server-only"

import { adminStorage } from "./admin"

export async function uploadFile(
  path: string,
  file: Buffer | Uint8Array,
  contentType?: string
): Promise<string> {
  const bucket = adminStorage.bucket()
  const fileRef = bucket.file(path)
  await fileRef.save(file, { contentType })
  await fileRef.makePublic()
  return fileRef.publicUrl()
}

export async function getFileUrl(path: string): Promise<string> {
  const [url] = await adminStorage.bucket().file(path).getSignedUrl({
    action: "read",
    expires: Date.now() + 60 * 60 * 1000, // 1 hour
  })
  return url
}

export async function deleteFile(path: string): Promise<void> {
  await adminStorage.bucket().file(path).delete()
}
