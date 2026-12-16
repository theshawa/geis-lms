"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { Maximize, Minimize, Pause, Play, Volume2, VolumeX } from "lucide-react"

// ── Minimal YouTube IFrame API typings ─────────────────────────────────────

type YTPlayer = {
  playVideo(): void
  pauseVideo(): void
  seekTo(seconds: number, allowSeekAhead: boolean): void
  getCurrentTime(): number
  getDuration(): number
  mute(): void
  unMute(): void
  isMuted(): boolean
  setPlaybackRate(rate: number): void
  destroy(): void
}

type YTNamespace = {
  Player: new (
    el: HTMLElement,
    opts: {
      videoId: string
      host?: string
      playerVars?: Record<string, string | number>
      events?: {
        onReady?: () => void
        onStateChange?: (e: { data: number }) => void
      }
    }
  ) => YTPlayer
  PlayerState: { ENDED: 0; PLAYING: 1; PAUSED: 2 }
}

declare global {
  interface Window {
    YT?: YTNamespace
    onYouTubeIframeAPIReady?: () => void
  }
}

let apiPromise: Promise<YTNamespace> | null = null

function loadYouTubeApi(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (apiPromise) return apiPromise
  apiPromise = new Promise((resolve) => {
    const prev = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      prev?.()
      resolve(window.YT as YTNamespace)
    }
    const s = document.createElement("script")
    s.src = "https://www.youtube.com/iframe_api"
    s.async = true
    document.head.appendChild(s)
  })
  return apiPromise
}

// ── Helpers ────────────────────────────────────────────────────────────────

const RATES = [0.75, 1, 1.25, 1.5, 2]

function fmt(sec: number) {
  if (!isFinite(sec) || sec < 0) sec = 0
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = Math.floor(sec % 60)
  const mm = h > 0 ? String(m).padStart(2, "0") : String(m)
  return `${h > 0 ? `${h}:` : ""}${mm}:${String(s).padStart(2, "0")}`
}

// ── Watermark ──────────────────────────────────────────────────────────────

function Watermark({ email }: { email: string }) {
  return (
    <>
      <style>{`
        @keyframes yt-wm-float {
          0%   { transform: translate(-50%, -50%) translate(0px, 0px); }
          20%  { transform: translate(-50%, -50%) translate(55px, -25px); }
          40%  { transform: translate(-50%, -50%) translate(-35px, 40px); }
          60%  { transform: translate(-50%, -50%) translate(45px, 30px); }
          80%  { transform: translate(-50%, -50%) translate(-50px, -15px); }
          100% { transform: translate(-50%, -50%) translate(0px, 0px); }
        }
      `}</style>
      <div
        className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
        aria-hidden
      >
        <span
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            animation: "yt-wm-float 22s ease-in-out infinite",
            opacity: 0.14,
            fontSize: 13,
            color: "#fff",
            fontFamily: "monospace",
            userSelect: "none",
            whiteSpace: "nowrap",
            letterSpacing: 1,
          }}
        >
          {email}
        </span>
      </div>
    </>
  )
}

// ── Player ─────────────────────────────────────────────────────────────────

export default function YouTubePlayer({
  courseId,
  materialKey,
  title,
  userEmail,
}: {
  courseId: string
  materialKey: string
  title?: string
  userEmail: string
}) {
  const [videoId, setVideoId] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  // The video ID is fetched on demand from an access-checked endpoint so it
  // never appears in the page source or in the course data payloads.
  useEffect(() => {
    let cancelled = false
    fetch(`/api/courses/${courseId}/videos/${materialKey}`, {
      cache: "no-store",
    })
      .then(async (r) => {
        if (!r.ok) throw new Error()
        return (await r.json()) as { videoId: string }
      })
      .then((d) => !cancelled && setVideoId(d.videoId))
      .catch(() => !cancelled && setFailed(true))
    return () => {
      cancelled = true
    }
  }, [courseId, materialKey])

  const containerRef = useRef<HTMLDivElement>(null)
  const mountRef = useRef<HTMLDivElement>(null)
  const playerRef = useRef<YTPlayer | null>(null)

  const [ready, setReady] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [ended, setEnded] = useState(false)
  const [current, setCurrent] = useState(0)
  const [duration, setDuration] = useState(0)
  const [muted, setMuted] = useState(false)
  const [rate, setRate] = useState(1)
  const [fullscreen, setFullscreen] = useState(false)

  // Create / destroy the player
  useEffect(() => {
    if (!videoId) return
    let cancelled = false
    let player: YTPlayer | null = null

    loadYouTubeApi().then((YT) => {
      if (cancelled || !mountRef.current) return
      // YT replaces the target element with an iframe, so give it a fresh node
      const target = document.createElement("div")
      mountRef.current.appendChild(target)
      player = new YT.Player(target, {
        videoId,
        host: "https://www.youtube-nocookie.com",
        playerVars: {
          controls: 0,
          disablekb: 1,
          fs: 0,
          rel: 0,
          modestbranding: 1,
          iv_load_policy: 3,
          playsinline: 1,
        },
        events: {
          onReady: () => {
            if (cancelled) return
            playerRef.current = player
            setDuration(player?.getDuration() ?? 0)
            setReady(true)
          },
          onStateChange: (e) => {
            if (cancelled) return
            setPlaying(e.data === YT.PlayerState.PLAYING)
            setEnded(e.data === YT.PlayerState.ENDED)
            const d = player?.getDuration() ?? 0
            if (d) setDuration(d)
          },
        },
      })
    })

    return () => {
      cancelled = true
      playerRef.current = null
      player?.destroy()
      setReady(false)
      setPlaying(false)
      setCurrent(0)
    }
  }, [videoId])

  // Progress polling
  useEffect(() => {
    if (!ready) return
    const id = setInterval(() => {
      const p = playerRef.current
      if (p) setCurrent(p.getCurrentTime())
    }, 500)
    return () => clearInterval(id)
  }, [ready])

  // Fullscreen state
  useEffect(() => {
    const onChange = () =>
      setFullscreen(document.fullscreenElement === containerRef.current)
    document.addEventListener("fullscreenchange", onChange)
    return () => document.removeEventListener("fullscreenchange", onChange)
  }, [])

  const togglePlay = useCallback(() => {
    const p = playerRef.current
    if (!p) return
    if (ended) p.seekTo(0, true)
    if (playing) p.pauseVideo()
    else p.playVideo()
  }, [playing, ended])

  function seek(e: React.ChangeEvent<HTMLInputElement>) {
    const t = Number(e.target.value)
    playerRef.current?.seekTo(t, true)
    setCurrent(t)
  }

  function toggleMute() {
    const p = playerRef.current
    if (!p) return
    if (p.isMuted()) {
      p.unMute()
      setMuted(false)
    } else {
      p.mute()
      setMuted(true)
    }
  }

  function cycleRate() {
    const next = RATES[(RATES.indexOf(rate) + 1) % RATES.length]
    playerRef.current?.setPlaybackRate(next)
    setRate(next)
  }

  function toggleFullscreen() {
    const el = containerRef.current
    if (!el) return
    if (document.fullscreenElement) void document.exitFullscreen()
    else void el.requestFullscreen()
  }

  if (failed) {
    return (
      <div className="flex aspect-video w-full items-center justify-center rounded-xl bg-slate-100">
        <p className="text-sm text-slate-400">Video is unavailable.</p>
      </div>
    )
  }

  return (
    <div
      ref={containerRef}
      className="group relative aspect-video w-full overflow-hidden rounded-xl bg-black select-none"
      onContextMenu={(e) => e.preventDefault()}
      role="region"
      aria-label={title ?? "Video player"}
    >
      {/* YouTube iframe (inert — all interaction goes through our own controls) */}
      <div
        ref={mountRef}
        className="absolute inset-0 [&_iframe]:h-full [&_iframe]:w-full [&_iframe]:border-0"
      />

      {(!ready || !videoId) && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-white/30 border-t-white" />
        </div>
      )}

      {/* Click shield: blocks YouTube's own links/overlays and toggles playback */}
      <button
        type="button"
        aria-label={playing ? "Pause" : "Play"}
        onClick={togglePlay}
        className="absolute inset-0 z-[5] cursor-pointer bg-transparent"
      />

      {/* Big play button when paused */}
      {ready && !playing && (
        <div className="pointer-events-none absolute inset-0 z-[6] flex items-center justify-center bg-black/30">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/90 text-slate-900">
            <Play className="ml-1 h-7 w-7" fill="currentColor" />
          </span>
        </div>
      )}

      <Watermark email={userEmail} />

      {/* Controls */}
      <div className="absolute inset-x-0 bottom-0 z-20 flex items-center gap-3 bg-gradient-to-t from-black/80 to-transparent px-3 pt-8 pb-2 text-white">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? "Pause" : "Play"}
          className="shrink-0"
        >
          {playing ? (
            <Pause className="h-5 w-5" fill="currentColor" />
          ) : (
            <Play className="h-5 w-5" fill="currentColor" />
          )}
        </button>

        <span className="shrink-0 font-mono text-xs tabular-nums">
          {fmt(current)} / {fmt(duration)}
        </span>

        <input
          type="range"
          min={0}
          max={duration || 0}
          step={1}
          value={Math.min(current, duration || 0)}
          onChange={seek}
          aria-label="Seek"
          className="h-1 min-w-0 flex-1 cursor-pointer accent-white"
        />

        <button
          type="button"
          onClick={cycleRate}
          aria-label="Playback speed"
          className="shrink-0 rounded px-1.5 py-0.5 text-xs font-semibold hover:bg-white/20"
        >
          {rate}x
        </button>

        <button
          type="button"
          onClick={toggleMute}
          aria-label={muted ? "Unmute" : "Mute"}
          className="shrink-0"
        >
          {muted ? (
            <VolumeX className="h-5 w-5" />
          ) : (
            <Volume2 className="h-5 w-5" />
          )}
        </button>

        <button
          type="button"
          onClick={toggleFullscreen}
          aria-label={fullscreen ? "Exit fullscreen" : "Fullscreen"}
          className="shrink-0"
        >
          {fullscreen ? (
            <Minimize className="h-5 w-5" />
          ) : (
            <Maximize className="h-5 w-5" />
          )}
        </button>
      </div>
    </div>
  )
}
