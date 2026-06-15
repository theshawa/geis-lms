function assertValue<T>(v: T | undefined, errorMessage: string): T {
  if (v === undefined) {
    throw new Error(errorMessage)
  }
  return v
}

export const firebaseConfig = {
  apiKey: assertValue(
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    "Missing environment variable: NEXT_PUBLIC_FIREBASE_API_KEY"
  ),
  authDomain: assertValue(
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    "Missing environment variable: NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN"
  ),
  projectId: assertValue(
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    "Missing environment variable: NEXT_PUBLIC_FIREBASE_PROJECT_ID"
  ),
  storageBucket: assertValue(
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    "Missing environment variable: NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET"
  ),
  messagingSenderId: assertValue(
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    "Missing environment variable: NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID"
  ),
  appId: assertValue(
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    "Missing environment variable: NEXT_PUBLIC_FIREBASE_APP_ID"
  ),
}
