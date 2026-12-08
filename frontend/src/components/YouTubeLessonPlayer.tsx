'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Gauge,
  Maximize,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatDuration } from '@/lib/api';

declare global {
  interface Window {
    YT?: any;
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface Props {
  videoId: string | null;
  playlistId?: string | null;
  fallbackUrl?: string | null;
  title: string;
  initialPositionSeconds?: number;
  initialCompletionPercent?: number;
  isCompleted?: boolean;
  thresholdPct?: number;
  onProgressReport?: (positionSeconds: number, durationSeconds: number) => void;
}

export default function YouTubeLessonPlayer({
  videoId,
  playlistId,
  fallbackUrl,
  title,
  initialPositionSeconds = 0,
  initialCompletionPercent = 0,
  isCompleted = false,
  thresholdPct = 90,
  onProgressReport,
}: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<any>(null);

  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(100);
  const [rate, setRate] = useState(1);
  const [currentTime, setCurrentTime] = useState(initialPositionSeconds || 0);
  const [duration, setDuration] = useState(0);
  const [embedError, setEmbedError] = useState<string | null>(null);

  const flushProgress = useCallback(() => {
    const p = playerRef.current;
    if (!p || typeof p.getCurrentTime !== 'function') return;
    const pos = Number(p.getCurrentTime() || 0);
    const dur = Number(p.getDuration() || duration || 0);
    if (dur > 0 && onProgressReport) {
      onProgressReport(pos, dur);
    }
  }, [duration, onProgressReport]);

  useEffect(() => {
    if (!videoId && !playlistId) return;

    let mounted = true;
    const initPlayer = () => {
      if (!mounted || !containerRef.current || !window.YT?.Player) return;
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // ignore
        }
      }
      setEmbedError(null);
      setReady(false);

      playerRef.current = new window.YT.Player(containerRef.current, {
        videoId: videoId || undefined,
        playerVars: {
          autoplay: 0,
          controls: 1,
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
          start: Math.floor(initialPositionSeconds || 0),
          ...(playlistId ? { listType: 'playlist', list: playlistId } : {}),
        },
        events: {
          onReady: (ev: any) => {
            if (!mounted) return;
            setReady(true);
            const dur = Number(ev.target.getDuration() || 0);
            if (dur > 0) setDuration(dur);
            if (initialPositionSeconds > 2) {
              ev.target.seekTo(initialPositionSeconds, true);
            }
          },
          onStateChange: (ev: any) => {
            if (!mounted) return;
            const YTState = window.YT?.PlayerState;
            if (ev.data === YTState?.PLAYING) {
              setPlaying(true);
              const dur = Number(ev.target.getDuration() || 0);
              if (dur > 0) setDuration(dur);
            } else if (ev.data === YTState?.PAUSED || ev.data === YTState?.ENDED) {
              setPlaying(false);
              flushProgress();
            }
          },
          onError: (ev: any) => {
            if (!mounted) return;
            const code = ev?.data;
            if (code === 101 || code === 150) {
              setEmbedError('The video owner has disabled embedded playback outside YouTube.');
            } else {
              setEmbedError('Unable to load embedded YouTube stream in this browser environment.');
            }
          },
        },
      });
    };

    if (window.YT && window.YT.Player) {
      initPlayer();
    } else {
      const existingScript = document.getElementById('yt-iframe-api');
      if (!existingScript) {
        const tag = document.createElement('script');
        tag.id = 'yt-iframe-api';
        tag.src = 'https://www.youtube.com/iframe_api';
        document.head.appendChild(tag);
      }
      const prevCallback = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prevCallback?.();
        initPlayer();
      };
    }

    return () => {
      mounted = false;
      flushProgress();
      if (playerRef.current?.destroy) {
        try {
          playerRef.current.destroy();
        } catch {
          // ignore
        }
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoId, playlistId]);

  // Poll UI playback position every 1s and report progress every 8s while playing
  useEffect(() => {
    if (!playing) return;
    let tick = 0;
    const id = setInterval(() => {
      const p = playerRef.current;
      if (!p || typeof p.getCurrentTime !== 'function') return;
      const cur = Number(p.getCurrentTime() || 0);
      const dur = Number(p.getDuration() || duration || 0);
      setCurrentTime(cur);
      if (dur > 0) setDuration(dur);
      tick += 1;
      if (tick % 8 === 0 && dur > 0 && onProgressReport) {
        onProgressReport(cur, dur);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [playing, duration, onProgressReport]);

  const togglePlay = () => {
    const p = playerRef.current;
    if (!p || !ready) return;
    if (playing) p.pauseVideo();
    else p.playVideo();
  };

  const handleSeek = (nextSec: number) => {
    const p = playerRef.current;
    setCurrentTime(nextSec);
    if (p && ready) {
      p.seekTo(nextSec, true);
    }
  };

  const toggleMute = () => {
    const p = playerRef.current;
    if (!p || !ready) return;
    if (muted) {
      p.unMute();
      setMuted(false);
    } else {
      p.mute();
      setMuted(true);
    }
  };

  const handleVolume = (val: number) => {
    setVolume(val);
    const p = playerRef.current;
    if (p && ready) {
      p.setVolume(val);
      if (val > 0 && muted) {
        p.unMute();
        setMuted(false);
      }
    }
  };

  const cycleRate = () => {
    const rates = [0.75, 1, 1.25, 1.5, 2];
    const next = rates[(rates.indexOf(rate) + 1) % rates.length];
    setRate(next);
    if (playerRef.current?.setPlaybackRate) {
      playerRef.current.setPlaybackRate(next);
    }
  };

  const externalWatchHref =
    fallbackUrl || (videoId ? `https://www.youtube.com/watch?v=${videoId}` : '#');

  return (
    <div
      ref={wrapperRef}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === ' ') {
          e.preventDefault();
          togglePlay();
        } else if (e.key === 'ArrowRight') {
          handleSeek(Math.min(duration, currentTime + 5));
        } else if (e.key === 'ArrowLeft') {
          handleSeek(Math.max(0, currentTime - 5));
        }
      }}
      className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-950 overflow-hidden focus:outline-none focus:ring-1 focus:ring-emerald-500"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-zinc-800 bg-zinc-900/90 text-xs">
        <div className="flex items-center gap-2 text-zinc-200 font-medium truncate">
          <span>{title}</span>
          {initialPositionSeconds > 5 && !isCompleted && (
            <span className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 font-mono text-[11px]">
              Resume @ {formatDuration(initialPositionSeconds)}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <span
            className={`inline-flex items-center gap-1 font-mono text-[11px] ${
              isCompleted ? 'text-emerald-400' : 'text-zinc-400'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {Math.round(
              Math.max(initialCompletionPercent, duration > 0 ? (currentTime / duration) * 100 : 0)
            )}
            % (Req {thresholdPct}%)
          </span>
          <a
            href={externalWatchHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-zinc-400 hover:text-zinc-200"
          >
            YouTube <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {/* Video Surface */}
      <div className="relative aspect-video w-full bg-black">
        {embedError ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center gap-3">
            <p className="text-sm text-zinc-300 max-w-md">{embedError}</p>
            <a
              href={externalWatchHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-emerald-600 text-white text-xs font-semibold"
            >
              Open Lesson Directly on YouTube <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        ) : (
          <div ref={containerRef} className="w-full h-full" />
        )}
      </div>

      {/* Custom Synchronized Control Deck */}
      <div className="px-4 py-2.5 bg-zinc-900 border-t border-zinc-800 flex flex-wrap items-center gap-3 text-zinc-200 text-xs">
        <button
          type="button"
          onClick={togglePlay}
          disabled={!ready}
          className="p-1.5 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white"
          title={playing ? 'Pause (Space)' : 'Play (Space)'}
        >
          {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
        </button>

        <button
          type="button"
          onClick={() => handleSeek(0)}
          disabled={!ready}
          className="p-1.5 rounded hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100"
          title="Restart lesson"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>

        <span className="font-mono text-[11px] text-zinc-400 min-w-[84px]">
          {formatDuration(currentTime)} / {formatDuration(duration)}
        </span>

        <input
          type="range"
          min={0}
          max={Math.max(duration, 1)}
          value={Math.min(currentTime, Math.max(duration, 1))}
          onChange={(e) => handleSeek(Number(e.target.value))}
          className="flex-1 min-w-[120px] accent-emerald-500 cursor-pointer"
        />

        <div className="flex items-center gap-1.5">
          <button type="button" onClick={toggleMute} className="p-1 text-zinc-400 hover:text-white">
            {muted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <input
            type="range"
            min={0}
            max={100}
            value={muted ? 0 : volume}
            onChange={(e) => handleVolume(Number(e.target.value))}
            className="w-16 accent-emerald-500 cursor-pointer"
          />
        </div>

        <button
          type="button"
          onClick={cycleRate}
          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 font-mono text-[11px]"
          title="Playback speed"
        >
          <Gauge className="w-3 h-3 text-emerald-400" /> {rate}x
        </button>

        <button
          type="button"
          onClick={() => {
            if (wrapperRef.current?.requestFullscreen) {
              wrapperRef.current.requestFullscreen();
            }
          }}
          className="p-1 text-zinc-400 hover:text-white"
          title="Fullscreen"
        >
          <Maximize className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
