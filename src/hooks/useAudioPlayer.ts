"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { VibeSynthEngine } from "@/lib/audioEngine";
import type { Song } from "@/types/music";

export type AudioSourceMode = "spotify_mp3" | "unavailable" | "idle";

function hasValidPreviewUrl(preview: string | null | undefined): boolean {
  if (!preview) return false;
  const trimmed = preview.trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  return lower !== "null" && lower !== "none" && lower !== "nan";
}

export function useAudioPlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const synthRef = useRef<VibeSynthEngine | null>(null);

  const [queue, setQueue] = useState<Song[]>([]);
  const [queueIndex, setQueueIndex] = useState<number>(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(30);
  const [volume, setVolumeState] = useState(0.75);
  const [isMuted, setIsMuted] = useState(false);
  const [sourceMode, setSourceMode] = useState<AudioSourceMode>("idle");

  const currentSong: Song | null =
    queueIndex >= 0 && queueIndex < queue.length ? queue[queueIndex] : null;

  const queueRef = useRef(queue);
  const queueIndexRef = useRef(queueIndex);
  const volumeRef = useRef(volume);
  const mutedRef = useRef(isMuted);

  useEffect(() => {
    queueRef.current = queue;
    queueIndexRef.current = queueIndex;
    volumeRef.current = volume;
    mutedRef.current = isMuted;
  }, [queue, queueIndex, volume, isMuted]);

  const startTrackInternal = useCallback((song: Song) => {
    const audio = audioRef.current;
    const synth = synthRef.current;
    if (!audio || !synth) return;

    // Stop any existing playback cleanly
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    synth.stop();
    setCurrentTime(0);
    setDuration(30);

    const effectiveVol = mutedRef.current ? 0 : volumeRef.current;
    audio.volume = effectiveVol;
    synth.setVolume(effectiveVol);

    const markUnavailable = () => {
      setSourceMode("unavailable");
      setCurrentTime(0);
      setDuration(0);
      setIsPlaying(false);
    };

    if (hasValidPreviewUrl(song.preview)) {
      setSourceMode("spotify_mp3");
      audio.src = song.preview;
      audio.currentTime = 0;

      const onError = () => {
        audio.removeEventListener("error", onError);
        markUnavailable();
      };
      audio.addEventListener("error", onError, { once: true });

      audio
        .play()
        .then(() => {
          setIsPlaying(true);
        })
        .catch(() => {
          audio.removeEventListener("error", onError);
          markUnavailable();
        });
    } else {
      markUnavailable();
    }
  }, []);

  const playNext = useCallback(() => {
    const q = queueRef.current;
    const idx = queueIndexRef.current;
    if (q.length === 0) return;
    const nextIdx = (idx + 1) % q.length;
    setQueueIndex(nextIdx);
    startTrackInternal(q[nextIdx]);
  }, [startTrackInternal]);

  const playPrev = useCallback(() => {
    const q = queueRef.current;
    const idx = queueIndexRef.current;
    if (q.length === 0) return;
    const prevIdx = (idx - 1 + q.length) % q.length;
    setQueueIndex(prevIdx);
    startTrackInternal(q[prevIdx]);
  }, [startTrackInternal]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const audio = new Audio();
    audio.preload = "auto";
    audio.crossOrigin = "anonymous";
    audioRef.current = audio;

    const synth = new VibeSynthEngine();
    synth.configure({
      onProgress: (cur, dur) => {
        setCurrentTime(cur);
        setDuration(dur);
      },
      onEnded: () => {
        playNext();
      },
    });
    synthRef.current = synth;

    const onTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };
    const onEnded = () => {
      playNext();
    };

    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("ended", onEnded);

    return () => {
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("ended", onEnded);
      audio.pause();
      synth.dispose();
    };
  }, [playNext]);

  const playSong = useCallback(
    (song: Song, newQueue?: Song[]) => {
      if (newQueue && newQueue.length > 0) {
        setQueue(newQueue);
        const foundIdx = newQueue.findIndex((s) => s.idx === song.idx);
        const targetIdx = foundIdx >= 0 ? foundIdx : 0;
        setQueueIndex(targetIdx);
        startTrackInternal(newQueue[targetIdx]);
        return;
      }

      const existingIdx = queueRef.current.findIndex((s) => s.idx === song.idx);
      if (existingIdx >= 0) {
        setQueueIndex(existingIdx);
        startTrackInternal(queueRef.current[existingIdx]);
      } else {
        const nextQueue = [song, ...queueRef.current.slice(0, 29)];
        setQueue(nextQueue);
        setQueueIndex(0);
        startTrackInternal(song);
      }
    },
    [startTrackInternal]
  );

  const togglePlayPause = useCallback(() => {
    if (!currentSong || !hasValidPreviewUrl(currentSong.preview)) {
      setSourceMode("unavailable");
      setIsPlaying(false);
      return;
    }

    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio
        .play()
        .then(() => {
          setSourceMode("spotify_mp3");
          setIsPlaying(true);
        })
        .catch(() => {
          setSourceMode("unavailable");
          setIsPlaying(false);
        });
    }
  }, [currentSong, isPlaying]);

  const seekTo = useCallback(
    (seconds: number) => {
      if (sourceMode !== "spotify_mp3") return;
      const clamped = Math.max(0, Math.min(duration, seconds));
      setCurrentTime(clamped);
      if (audioRef.current) {
        audioRef.current.currentTime = clamped;
      }
    },
    [duration, sourceMode]
  );

  const setVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    setVolumeState(clamped);
    setIsMuted(clamped === 0);
    if (audioRef.current) audioRef.current.volume = clamped;
    synthRef.current?.setVolume(clamped);
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      const effective = next ? 0 : volumeRef.current;
      if (audioRef.current) audioRef.current.volume = effective;
      synthRef.current?.setVolume(effective);
      return next;
    });
  }, []);

  return {
    queue,
    queueIndex,
    currentSong,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    sourceMode,
    playSong,
    togglePlayPause,
    playNext,
    playPrev,
    seekTo,
    setVolume,
    toggleMute,
    setQueue,
  };
}
