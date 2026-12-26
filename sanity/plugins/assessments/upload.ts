import { adminApi } from "./api"

/** Sends an audio file straight to Firebase Storage; resolves to its path */
export async function uploadAudio(
  file: File,
  onProgress: (percent: number) => void
): Promise<string> {
  const { path, uploadUrl, contentType } = await adminApi<{
    path: string
    uploadUrl: string
    contentType: string
  }>("/audio", "POST", { name: file.name, size: file.size })

  // fetch() can't report upload progress
  await new Promise<void>((resolve, reject) => {
    const failed = () =>
      reject(new Error("The upload failed. Check your internet and try again."))
    const xhr = new XMLHttpRequest()
    xhr.open("PUT", uploadUrl)
    xhr.setRequestHeader("Content-Type", contentType)
    xhr.upload.onprogress = (e) =>
      onProgress(Math.round((e.loaded / e.total) * 100))
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300 ? resolve() : failed()
    xhr.onerror = failed
    xhr.send(file)
  })
  return path
}
