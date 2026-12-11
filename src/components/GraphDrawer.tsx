"use client";

import React, { useEffect } from "react";
import { GitBranch, X } from "lucide-react";
import type {
  GraphAlgorithmType,
  GraphPlaylistResult,
  SimilarityMetricType,
  Song,
} from "@/types/music";
import { GraphVisualizer } from "./GraphVisualizer";

interface GraphDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  graphResult: GraphPlaylistResult | null;
  isBuilding: boolean;
  algorithm: GraphAlgorithmType;
  metric: SimilarityMetricType;
  playlistLength: number;
  currentSong: Song | null;
  isPlaying: boolean;
  sampleSongs: Song[];
  onRegenerate: (
    seed: Song,
    opts?: {
      playlistLength?: number;
      algorithm?: GraphAlgorithmType;
      metric?: SimilarityMetricType;
    }
  ) => void;
  onPlaySong: (song: Song, queue?: Song[]) => void;
}

export function GraphDrawer({
  isOpen,
  onClose,
  graphResult,
  isBuilding,
  algorithm,
  metric,
  playlistLength,
  currentSong,
  isPlaying,
  sampleSongs,
  onRegenerate,
  onPlaySong,
}: GraphDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#090E18]/78 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Graph Playlist Visualizer Drawer"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-[1380px] flex-col overflow-hidden rounded-t-[2rem] border border-white/15 bg-[#142030] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Drawer Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#241C40]/85 px-5 py-3.5 sm:px-7">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#6F4BF2] to-[#FF5C8D] text-white">
              <GitBranch className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-white">
                Graph Playlist Visualizer
              </h2>
              <p className="text-[11px] text-[#85A3B2]">
                Weighted Adjacency List traversal forming your active Smart Playlist queue
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Graph Playlist Drawer"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-[#142030] text-[#E9D8C8] transition-colors hover:border-[#CDF27E] hover:text-[#CDF27E]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Graph Content */}
        <div className="overflow-y-auto p-4 sm:p-6 pb-24">
          <GraphVisualizer
            graphResult={graphResult}
            isBuilding={isBuilding}
            algorithm={algorithm}
            metric={metric}
            playlistLength={playlistLength}
            currentSong={currentSong}
            isPlaying={isPlaying}
            sampleSongs={sampleSongs}
            compact
            onRegenerate={onRegenerate}
            onPlaySong={onPlaySong}
          />
        </div>
      </div>
    </div>
  );
}
