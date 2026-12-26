// Shared by the server and the Studio tool.

// Only formats that every phone and browser can play (iPhones can't play Ogg)
export const AUDIO_TYPES: Record<string, string> = {
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  wav: "audio/wav",
}

export const MAX_AUDIO_MB = 50

export const AUDIO_PATH_RE = /^assessments\/audio\/[\w-]+\.(mp3|m4a|wav)$/
