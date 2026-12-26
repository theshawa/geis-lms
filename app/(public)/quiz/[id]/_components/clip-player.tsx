"use client"

import { useRef, useState } from "react"
import { Loader2, Pause, Play } from "lucide-react"

import { plural } from "@/lib/assessments/format"
import type { SessionClip } from "@/lib/assessments/types"
import { request } from "./request"

// idle: the next press starts a new play. paused: it continues this one.
type Phase = "idle" | "loading" | "playing" | "paused"

function clock(seconds: number) {
  const s = Math.floor(seconds)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`
}

export default function ClipPlayer({
  submissionId,
  clip,
  disabled,
}: {
  submissionId: string
  clip: SessionClip
  disabled: boolean
}) {
  const audio = useRef<HTMLAudioElement>(null)
  // Where to continue after the connection dropped in the middle of a play
  const resumeAt = useRef<number | null>(null)
  const [phase, setPhase] = useState<Phase>("idle")
  const [playsUsed, setPlaysUsed] = useState(clip.playsUsed)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [error, setError] = useState("")

  const limited = clip.maxPlays !== null
  const playsLeft = limited ? Math.max(0, clip.maxPlays! - playsUsed) : Infinity
  const usedUp = phase === "idle" && playsLeft === 0

  async function toggle() {
    const el = audio.current!
    if (phase === "playing") return el.pause()

    setError("")
    setPhase("loading")
    try {
      if (phase === "idle" && (limited || !el.src)) {
        const play = await request<{ url: string; playsUsed: number }>(
          `/api/submissions/${submissionId}/play`,
          "POST",
          { clipId: clip.id }
        )
        setPlaysUsed(play.playsUsed)
        el.src = play.url
      } else if (resumeAt.current !== null) {
        el.load()
      }
      if (resumeAt.current !== null) el.currentTime = resumeAt.current
      resumeAt.current = null
    } catch (err) {
      setPhase("idle")
      setError((err as Error).message)
      return
    }

    // Two clips at once would be impossible to follow
    document.querySelectorAll("audio").forEach((a) => a !== el && a.pause())
    try {
      await el.play()
    } catch (err) {
      // Some phones want a second tap after loading. The play stays available.
      // Loading problems are reported by handleError.
      if ((err as Error).name === "NotAllowedError") {
        setPhase("paused")
        setError("The audio is ready. Press Play again.")
      }
    }
  }

  function handleError() {
    const el = audio.current!
    resumeAt.current = el.currentTime
    setError("The audio stopped loading. Check your internet, then press Play.")
    if (limited) {
      setPhase("paused")
    } else {
      // The link may have expired, so get a new one next time
      el.removeAttribute("src")
      setPhase("idle")
    }
  }

  return (
    <div>
      <audio
        ref={audio}
        preload="auto"
        onPlaying={() => setPhase("playing")}
        onPause={() => setPhase((p) => (p === "playing" ? "paused" : p))}
        onEnded={() => setPhase("idle")}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onDurationChange={(e) => {
          const d = e.currentTarget.duration
          setDuration(Number.isFinite(d) ? d : 0)
        }}
        onError={handleError}
      />
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => void toggle()}
          disabled={disabled || usedUp || phase === "loading"}
          aria-label={`${phase === "playing" ? "Pause" : "Play"} ${clip.title}`}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-slate-800 text-white transition-colors hover:bg-slate-700 disabled:opacity-40"
        >
          {phase === "loading" ? (
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
          ) : phase === "playing" ? (
            <Pause className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Play className="ml-0.5 h-5 w-5" aria-hidden="true" />
          )}
        </button>
        <div className="min-w-0 flex-1">
          {limited ? (
            <progress
              aria-label={`${clip.title} progress`}
              value={time}
              max={duration || 1}
              className="block h-1.5 w-full appearance-none overflow-hidden rounded-full bg-slate-200 [&::-moz-progress-bar]:bg-slate-800 [&::-webkit-progress-bar]:bg-slate-200 [&::-webkit-progress-value]:bg-slate-800"
            />
          ) : (
            <input
              type="range"
              aria-label={`Position in ${clip.title}`}
              min={0}
              max={duration || 1}
              step={0.1}
              value={time}
              disabled={!duration}
              onChange={(e) => {
                audio.current!.currentTime = Number(e.target.value)
                setTime(Number(e.target.value))
                // Moving back after the end continues from there
                if (phase === "idle") setPhase("paused")
              }}
              className="block w-full accent-slate-800"
            />
          )}
          <p className="mt-2 flex justify-between gap-4 text-xs text-slate-500">
            <span className="tabular-nums">
              {clock(time)}
              {duration > 0 && ` / ${clock(duration)}`}
            </span>
            {limited && (
              <span aria-live="polite">
                {playsLeft === 0
                  ? phase === "idle"
                    ? "No plays left"
                    : "Last play"
                  : `${plural(playsLeft, "play")} left`}
              </span>
            )}
          </p>
        </div>
      </div>
      {limited && !usedUp && (
        <p className="mt-3 text-xs text-slate-500">
          You can pause, but you can&apos;t go back. If you leave or reload the
          page, the play you started is used up.
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  )
}
