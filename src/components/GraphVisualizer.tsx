"use client";

import React, { useMemo, useState } from "react";
import {
  Activity,
  GitBranch,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  Shuffle,
  Sliders,
  Sparkles,
} from "lucide-react";
import type {
  GraphAlgorithmType,
  GraphNodeData,
  GraphPlaylistResult,
  SimilarityMetricType,
  Song,
} from "@/types/music";

interface GraphVisualizerProps {
  graphResult: GraphPlaylistResult | null;
  isBuilding: boolean;
  algorithm: GraphAlgorithmType;
  metric: SimilarityMetricType;
  playlistLength: number;
  currentSong: Song | null;
  isPlaying: boolean;
  sampleSongs: Song[];
  compact?: boolean;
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

const SVG_W = 920;
const SVG_H = 400;

export function GraphVisualizer({
  graphResult,
  isBuilding,
  algorithm,
  metric,
  playlistLength,
  currentSong,
  isPlaying,
  sampleSongs,
  compact = false,
  onRegenerate,
  onPlaySong,
}: GraphVisualizerProps) {
  const [selectedStep, setSelectedStep] = useState<number>(0);
  const [hoveredSongIdx, setHoveredSongIdx] = useState<number | null>(null);
  const [localLength, setLocalLength] = useState<number>(playlistLength);

  // Keep slider synced when parent updates length
  React.useEffect(() => {
    setLocalLength(playlistLength);
  }, [playlistLength]);

  const nodeBySongIdx = useMemo(() => {
    const map = new Map<number, GraphNodeData>();
    if (!graphResult) return map;
    for (const n of graphResult.nodes) {
      map.set(n.song.idx, n);
    }
    return map;
  }, [graphResult]);

  if (!graphResult) {
    return (
      <div className="flex flex-col items-center justify-center rounded-3xl border border-white/10 bg-[#241C40]/60 py-20 text-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#CDF27E]" />
        <p className="mt-3 text-sm text-[#85A3B2]">
          Constructing weighted acoustic Adjacency List graph...
        </p>
      </div>
    );
  }

  const activeNode =
    graphResult.nodes[selectedStep] ?? graphResult.nodes[0];

  const handleRandomSeed = () => {
    if (sampleSongs.length === 0) return;
    const candidate =
      sampleSongs[Math.floor(Math.random() * sampleSongs.length)];
    setSelectedStep(0);
    onRegenerate(candidate, {
      playlistLength: localLength,
      algorithm,
      metric,
    });
  };

  const handleGenerateClick = () => {
    setSelectedStep(0);
    onRegenerate(graphResult.seedSong, {
      playlistLength: localLength,
      algorithm,
      metric,
    });
  };

  return (
    <div className="space-y-5">
      {/* Control Header Card */}
      <div className="rounded-3xl border border-white/10 bg-[#241C40]/80 p-4 sm:p-5 shadow-card backdrop-blur-md">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Seed Song Identity */}
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border-2 border-[#CDF27E] shadow-lime-glow bg-[#1E3442]">
              {graphResult.seedSong.img && (
                <img
                  src={graphResult.seedSong.img}
                  alt={graphResult.seedSong.name}
                  className="h-full w-full object-cover"
                />
              )}
              <span className="absolute bottom-0 inset-x-0 bg-[#CDF27E] py-0.5 text-center text-[8px] font-extrabold uppercase tracking-wider text-[#142030]">
                Seed
              </span>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FF5C8D]/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FF5C8D]">
                  <GitBranch className="h-3 w-3" />
                  Smart Graph Playlist
                </span>
                <span className="font-mono text-[11px] text-[#CDF27E]">
                  {graphResult.smoothnessScore}% Vibe Smoothness
                </span>
              </div>
              <h2 className="mt-1 truncate text-base sm:text-lg font-extrabold text-white">
                {graphResult.seedSong.name}
              </h2>
              <p className="truncate text-xs text-[#85A3B2]">
                Seeded by {graphResult.seedSong.artist} • 5D Feature Vector
                [Dance, Energy, Valence, Acoustic, Loudness]
              </p>
            </div>
          </div>

          {/* Primary Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRandomSeed}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#142030] px-3.5 py-2 text-xs font-semibold text-[#E9D8C8] transition-all hover:border-[#A38DF2] hover:text-white"
            >
              <Shuffle className="h-3.5 w-3.5 text-[#A38DF2]" />
              Random Seed
            </button>

            <button
              type="button"
              onClick={() =>
                onPlaySong(graphResult.playlist[0], graphResult.playlist)
              }
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#6F4BF2] to-[#FF5C8D] px-4 py-2 text-xs font-bold text-white shadow-purple-glow transition-transform hover:scale-[1.03]"
            >
              <Play className="h-3.5 w-3.5 fill-white" />
              Play All ({graphResult.playlist.length})
            </button>

            <button
              type="button"
              onClick={handleGenerateClick}
              disabled={isBuilding}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#CDF27E] px-4 py-2 text-xs font-extrabold text-[#142030] shadow-lime-glow transition-transform hover:scale-[1.03] disabled:opacity-60"
            >
              {isBuilding ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              Generate Playlist
            </button>
          </div>
        </div>

        {/* Graph Parameters Bar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3.5">
          <div className="flex flex-wrap items-center gap-3">
            {/* Traversal Algorithm Toggle */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-medium text-[#85A3B2]">
                Traversal:
              </span>
              <div className="inline-flex rounded-full border border-white/10 bg-[#142030] p-0.5">
                <button
                  type="button"
                  onClick={() =>
                    onRegenerate(graphResult.seedSong, {
                      playlistLength: localLength,
                      algorithm: "dijkstra",
                      metric,
                    })
                  }
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-all ${
                    algorithm === "dijkstra"
                      ? "bg-[#CDF27E] text-[#142030]"
                      : "text-[#85A3B2] hover:text-white"
                  }`}
                >
                  Dijkstra + Greedy
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onRegenerate(graphResult.seedSong, {
                      playlistLength: localLength,
                      algorithm: "bfs",
                      metric,
                    })
                  }
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-all ${
                    algorithm === "bfs"
                      ? "bg-[#FF5C8D] text-white"
                      : "text-[#85A3B2] hover:text-white"
                  }`}
                >
                  BFS Wave
                </button>
              </div>
            </div>

            {/* Similarity Metric Toggle */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-medium text-[#85A3B2]">
                Edge Weight:
              </span>
              <div className="inline-flex rounded-full border border-white/10 bg-[#142030] p-0.5">
                <button
                  type="button"
                  onClick={() =>
                    onRegenerate(graphResult.seedSong, {
                      playlistLength: localLength,
                      algorithm,
                      metric: "euclidean",
                    })
                  }
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-all ${
                    metric === "euclidean"
                      ? "bg-[#6F4BF2] text-white"
                      : "text-[#85A3B2] hover:text-white"
                  }`}
                >
                  Euclidean
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onRegenerate(graphResult.seedSong, {
                      playlistLength: localLength,
                      algorithm,
                      metric: "cosine",
                    })
                  }
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-all ${
                    metric === "cosine"
                      ? "bg-[#6F4BF2] text-white"
                      : "text-[#85A3B2] hover:text-white"
                  }`}
                >
                  Cosine
                </button>
              </div>
            </div>

            {/* Playlist Size Slider */}
            <div className="flex items-center gap-2 rounded-full border border-white/10 bg-[#142030] px-3 py-1">
              <Sliders className="h-3 w-3 text-[#A38DF2]" />
              <span className="text-[11px] text-[#85A3B2]">Tracks:</span>
              <input
                type="range"
                min={5}
                max={16}
                value={localLength}
                onChange={(e) => setLocalLength(Number(e.target.value))}
                onMouseUp={() =>
                  onRegenerate(graphResult.seedSong, {
                    playlistLength: localLength,
                    algorithm,
                    metric,
                  })
                }
                onTouchEnd={() =>
                  onRegenerate(graphResult.seedSong, {
                    playlistLength: localLength,
                    algorithm,
                    metric,
                  })
                }
                className="melodify-range w-20 accent-[#CDF27E]"
                aria-label="Smart playlist song count"
              />
              <span className="w-5 text-right font-mono text-xs font-bold text-[#CDF27E]">
                {localLength}
              </span>
            </div>
          </div>

          {/* Graph Telemetry */}
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#85A3B2]">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#142030] px-2.5 py-1 text-[#A38DF2]">
              <Activity className="h-3 w-3 text-[#CDF27E]" />
              {graphResult.executionTimeMs.toFixed(2)} ms
            </span>
            <span className="rounded-full bg-[#142030] px-2.5 py-1">
              V={graphResult.verticesExamined} • E=
              {graphResult.edgesEvaluated.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* Interactive SVG Network Visualization + Node Inspector */}
      <div
        className={`grid gap-5 ${
          compact ? "grid-cols-1 lg:grid-cols-12" : "grid-cols-1 xl:grid-cols-12"
        }`}
      >
        {/* SVG Weighted Graph Canvas */}
        <div
          className={`${
            compact ? "lg:col-span-8" : "xl:col-span-8"
          } relative overflow-hidden rounded-3xl border border-white/10 bg-[#0E1724] p-3 sm:p-4 shadow-card`}
        >
          {/* Ambient radial glow behind SVG */}
          <div
            className="pointer-events-none absolute inset-0 opacity-60"
            style={{
              background:
                "radial-gradient(circle at 20% 35%, rgba(111,75,242,0.22), transparent 50%), radial-gradient(circle at 82% 70%, rgba(255,92,141,0.18), transparent 48%)",
            }}
          />

          {/* Legend Strip */}
          <div className="relative z-10 mb-2 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-[#85A3B2]">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#CDF27E] shadow-lime-glow" />
                Seed Node
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#FF5C8D]" />
                Playlist Node
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-[2px] w-4 rounded-full bg-gradient-to-r from-[#6F4BF2] to-[#FF5C8D]" />
                Optimal Vibe Path
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-[1px] w-4 border-t border-dashed border-[#A38DF2]/70" />
                Adjacency Cross-Edge
              </span>
            </div>
            <span className="font-mono text-[10px] text-[#A38DF2]">
              Click any node to inspect &amp; play
            </span>
          </div>

          <div className="relative z-10 w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${SVG_W} ${SVG_H}`}
              className="h-auto w-full min-w-[600px] select-none"
              role="img"
              aria-label="Interactive Smart Playlist Similarity Graph Visualization"
            >
              <defs>
                <linearGradient
                  id="edgePathGradient"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="0%"
                >
                  <stop offset="0%" stopColor="#CDF27E" />
                  <stop offset="45%" stopColor="#6F4BF2" />
                  <stop offset="100%" stopColor="#FF5C8D" />
                </linearGradient>

                <filter id="neonGlow" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="4" result="coloredBlur" />
                  <feMerge>
                    <feMergeNode in="coloredBlur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>

                {graphResult.nodes.map((n) => (
                  <clipPath key={`clip-${n.song.idx}`} id={`clip-${n.song.idx}`}>
                    <circle
                      cx={n.x * SVG_W}
                      cy={n.y * SVG_H}
                      r={n.step === 0 ? 25 : 20}
                    />
                  </clipPath>
                ))}
              </defs>

              {/* Subtle background coordinate grid dots */}
              <g opacity="0.14">
                {Array.from({ length: 12 }).map((_, gx) =>
                  Array.from({ length: 5 }).map((__, gy) => (
                    <circle
                      key={`g-${gx}-${gy}`}
                      cx={45 + gx * 76}
                      cy={45 + gy * 78}
                      r={1.3}
                      fill="#A38DF2"
                    />
                  ))
                )}
              </g>

              {/* 1. Secondary Adjacency List Cross-Edges */}
              {graphResult.edges
                .filter((e) => !e.inPlaylistPath)
                .map((edge, i) => {
                  const u = nodeBySongIdx.get(edge.fromIdx);
                  const v = nodeBySongIdx.get(edge.toIdx);
                  if (!u || !v) return null;
                  const x1 = u.x * SVG_W;
                  const y1 = u.y * SVG_H;
                  const x2 = v.x * SVG_W;
                  const y2 = v.y * SVG_H;
                  const cx = (x1 + x2) / 2;
                  const cy = (y1 + y2) / 2 - 28;
                  const isHighlighted =
                    hoveredSongIdx === edge.fromIdx ||
                    hoveredSongIdx === edge.toIdx;
                  return (
                    <path
                      key={`sec-${i}`}
                      d={`M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`}
                      fill="none"
                      stroke="#A38DF2"
                      strokeOpacity={isHighlighted ? 0.7 : 0.24}
                      strokeWidth={isHighlighted ? 2 : 1.2}
                      strokeDasharray="4 4"
                    />
                  );
                })}

              {/* 2. Primary Optimal Playlist Path Edges with Similarity Pills */}
              {graphResult.edges
                .filter((e) => e.inPlaylistPath)
                .map((edge, i) => {
                  const u = nodeBySongIdx.get(edge.fromIdx);
                  const v = nodeBySongIdx.get(edge.toIdx);
                  if (!u || !v) return null;
                  const x1 = u.x * SVG_W;
                  const y1 = u.y * SVG_H;
                  const x2 = v.x * SVG_W;
                  const y2 = v.y * SVG_H;
                  const midX = (x1 + x2) / 2;
                  const midY = (y1 + y2) / 2 + (i % 2 === 0 ? -18 : 18);

                  const isHighlighted =
                    hoveredSongIdx === edge.fromIdx ||
                    hoveredSongIdx === edge.toIdx ||
                    activeNode.song.idx === edge.fromIdx ||
                    activeNode.song.idx === edge.toIdx;

                  return (
                    <g key={`path-${i}`}>
                      <path
                        d={`M ${x1} ${y1} Q ${midX} ${midY} ${x2} ${y2}`}
                        fill="none"
                        stroke="url(#edgePathGradient)"
                        strokeWidth={isHighlighted ? 3.8 : 2.6}
                        strokeOpacity={isHighlighted ? 1 : 0.8}
                        filter={isHighlighted ? "url(#neonGlow)" : undefined}
                      />
                      {/* Edge Weight / Similarity Label */}
                      <g
                        transform={`translate(${(x1 + 2 * midX + x2) / 4}, ${
                          (y1 + 2 * midY + y2) / 4
                        })`}
                      >
                        <rect
                          x={-21}
                          y={-9}
                          width={42}
                          height={18}
                          rx={9}
                          fill="#142030"
                          stroke="#6F4BF2"
                          strokeOpacity={0.55}
                          strokeWidth={1}
                        />
                        <text
                          textAnchor="middle"
                          dy="3.5"
                          fill="#E9D8C8"
                          fontSize="9.5"
                          fontFamily='"JetBrains Mono", monospace'
                          fontWeight="600"
                        >
                          {edge.similarity.toFixed(0)}%
                        </text>
                      </g>
                    </g>
                  );
                })}

              {/* 3. Interactive Graph Nodes (Album Art inside Neon Rings) */}
              {graphResult.nodes.map((node) => {
                const cx = node.x * SVG_W;
                const cy = node.y * SVG_H;
                const isSeed = node.step === 0;
                const isSelected = activeNode.song.idx === node.song.idx;
                const isNowPlaying = currentSong?.idx === node.song.idx;
                const radius = isSeed ? 25 : 20;

                const ringColor = isNowPlaying
                  ? "#CDF27E"
                  : isSeed
                  ? "#CDF27E"
                  : isSelected
                  ? "#FF5C8D"
                  : "#A38DF2";

                return (
                  <g
                    key={node.song.idx}
                    className="cursor-pointer transition-transform"
                    onMouseEnter={() => setHoveredSongIdx(node.song.idx)}
                    onMouseLeave={() => setHoveredSongIdx(null)}
                    onClick={() => {
                      setSelectedStep(node.step);
                    }}
                    onDoubleClick={() =>
                      onPlaySong(node.song, graphResult.playlist)
                    }
                  >
                    {/* Outer ambient pulse ring for active / seed / playing node */}
                    {(isSeed || isSelected || isNowPlaying) && (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={radius + 8}
                        fill="none"
                        stroke={ringColor}
                        strokeOpacity={0.35}
                        strokeWidth={2}
                      />
                    )}

                    {/* Node border circle */}
                    <circle
                      cx={cx}
                      cy={cy}
                      r={radius + 2.5}
                      fill="#142030"
                      stroke={ringColor}
                      strokeWidth={isSelected || isSeed ? 3 : 2}
                      filter={isSeed || isSelected ? "url(#neonGlow)" : undefined}
                    />

                    {/* Album art image inside circular clip */}
                    {node.song.img ? (
                      <image
                        href={node.song.img}
                        x={cx - radius}
                        y={cy - radius}
                        width={radius * 2}
                        height={radius * 2}
                        clipPath={`url(#clip-${node.song.idx})`}
                        preserveAspectRatio="xMidYMid slice"
                      />
                    ) : (
                      <circle cx={cx} cy={cy} r={radius} fill="#241C40" />
                    )}

                    {/* Step badge */}
                    <circle
                      cx={cx + radius * 0.72}
                      cy={cy - radius * 0.72}
                      r={9.5}
                      fill={isSeed ? "#CDF27E" : "#FF5C8D"}
                      stroke="#142030"
                      strokeWidth={2}
                    />
                    <text
                      x={cx + radius * 0.72}
                      y={cy - radius * 0.72 + 3.2}
                      textAnchor="middle"
                      fill={isSeed ? "#142030" : "#FFFFFF"}
                      fontSize="9"
                      fontWeight="800"
                      fontFamily='"JetBrains Mono", monospace'
                    >
                      {node.step + 1}
                    </text>

                    {/* Truncated title under node */}
                    <text
                      x={cx}
                      y={cy + radius + 17}
                      textAnchor="middle"
                      fill={isSelected || isSeed ? "#FFFFFF" : "#E9D8C8"}
                      fontSize="10.5"
                      fontWeight={isSelected || isSeed ? "700" : "500"}
                    >
                      {node.song.name.length > 16
                        ? `${node.song.name.slice(0, 15)}…`
                        : node.song.name}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Right Column: Selected Node 5D Vector Inspector */}
        <div
          className={`${
            compact ? "lg:col-span-4" : "xl:col-span-4"
          } flex flex-col justify-between rounded-3xl border border-white/10 bg-[#241C40]/78 p-4 sm:p-5 shadow-card`}
        >
          <div>
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-[#142030] border border-white/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#CDF27E]">
                Node #{activeNode.step + 1}{" "}
                {activeNode.step === 0 ? "(Seed)" : "in Path"}
              </span>
              <span className="font-mono text-[11px] text-[#FF9BB8]">
                {activeNode.step === 0
                  ? "Origin (0.000)"
                  : `${activeNode.transitionSimilarity}% Match`}
              </span>
            </div>

            <div className="mt-3.5 flex items-center gap-3">
              <img
                src={activeNode.song.img}
                alt={activeNode.song.name}
                className="h-16 w-16 shrink-0 rounded-2xl border border-white/15 object-cover bg-[#1E3442]"
              />
              <div className="min-w-0">
                <h3 className="truncate text-base font-bold text-white">
                  {activeNode.song.name}
                </h3>
                <p className="truncate text-xs text-[#85A3B2]">
                  {activeNode.song.artist}
                </p>
                <p className="mt-1 font-mono text-[10px] text-[#A38DF2]">
                  Cum. Distance: {activeNode.cumulativeDistance.toFixed(3)}
                </p>
              </div>
            </div>

            {/* 5D Audio Vector Breakdown */}
            <div className="mt-5 space-y-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#85A3B2]">
                5D Graph Feature Vector
              </p>
              {[
                {
                  label: "Danceability",
                  val: activeNode.song.danceability,
                  display: activeNode.song.danceability.toFixed(2),
                  color: "bg-[#CDF27E]",
                },
                {
                  label: "Energy",
                  val: activeNode.song.energy,
                  display: activeNode.song.energy.toFixed(2),
                  color: "bg-[#FF5C8D]",
                },
                {
                  label: "Valence",
                  val: activeNode.song.valence,
                  display: activeNode.song.valence.toFixed(2),
                  color: "bg-[#A38DF2]",
                },
                {
                  label: "Acousticness",
                  val: activeNode.song.acousticness,
                  display: activeNode.song.acousticness.toFixed(2),
                  color: "bg-[#E9D8C8]",
                },
                {
                  label: "Loudness (Norm)",
                  val: Math.min(
                    1,
                    Math.max(0, (activeNode.song.loudness + 60) / 60)
                  ),
                  display: `${activeNode.song.loudness.toFixed(1)} dB`,
                  color: "bg-[#6F4BF2]",
                },
              ].map((bar) => (
                <div key={bar.label}>
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span className="text-[#E9D8C8]/90">{bar.label}</span>
                    <span className="font-mono text-[#85A3B2]">
                      {bar.display}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#142030]">
                    <div
                      className={`h-full rounded-full ${bar.color} transition-all duration-300`}
                      style={{ width: `${Math.round(bar.val * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Node Quick Actions */}
          <div className="mt-5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onPlaySong(activeNode.song, graphResult.playlist)}
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#CDF27E] px-3 py-2 text-xs font-bold text-[#142030] transition-transform hover:scale-[1.02]"
            >
              {currentSong?.idx === activeNode.song.idx && isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5 fill-[#142030]" /> Playing
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 fill-[#142030]" /> Play Track
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedStep(0);
                onRegenerate(activeNode.song, {
                  playlistLength: localLength,
                  algorithm,
                  metric,
                });
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#6F4BF2]/50 bg-[#142030] px-3 py-2 text-xs font-semibold text-[#E9D8C8] transition-colors hover:border-[#FF5C8D] hover:text-white"
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#FF5C8D]" />
              Re-seed Here
            </button>
          </div>
        </div>
      </div>

      {/* Generated Smart Playlist Track Sequence */}
      <div className="rounded-3xl border border-white/10 bg-[#1E3442]/45 p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">
            Generated Vibe Transition Queue ({graphResult.nodes.length} tracks)
          </h3>
          <span className="font-mono text-[11px] text-[#85A3B2]">
            {algorithm === "dijkstra"
              ? "Dijkstra Min-Heap O((V+E) log V)"
              : "BFS FIFO Queue O(V+E)"}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
          {graphResult.nodes.map((node) => {
            const isNowPlaying = currentSong?.idx === node.song.idx;
            const isSelected = activeNode.song.idx === node.song.idx;
            return (
              <div
                key={node.song.idx}
                onClick={() => setSelectedStep(node.step)}
                className={`group flex cursor-pointer items-center gap-3 rounded-2xl border p-2.5 transition-all ${
                  isNowPlaying
                    ? "border-[#CDF27E]/70 bg-[#241C40]"
                    : isSelected
                    ? "border-[#FF5C8D]/50 bg-[#241C40]/80"
                    : "border-white/5 bg-[#142030]/60 hover:border-[#6F4BF2]/40 hover:bg-[#241C40]/60"
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold ${
                    node.step === 0
                      ? "bg-[#CDF27E] text-[#142030]"
                      : "bg-[#241C40] text-[#A38DF2] border border-white/10"
                  }`}
                >
                  {node.step + 1}
                </span>

                <img
                  src={node.song.img}
                  alt={node.song.name}
                  className="h-10 w-10 shrink-0 rounded-xl object-cover bg-[#1E3442]"
                  loading="lazy"
                />

                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs sm:text-sm font-semibold text-[#E9D8C8]">
                    {node.song.name}
                  </p>
                  <p className="truncate text-[11px] text-[#85A3B2]">
                    {node.song.artist}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#6F4BF2]/20 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#CDF27E]">
                    {node.step === 0
                      ? "SEED"
                      : `${node.transitionSimilarity}%`}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onPlaySong(node.song, graphResult.playlist);
                    }}
                    aria-label={`Play ${node.song.name}`}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-[#CDF27E] text-[#142030] transition-transform hover:scale-105"
                  >
                    {isNowPlaying && isPlaying ? (
                      <Pause className="h-3.5 w-3.5 fill-[#142030]" />
                    ) : (
                      <Play className="h-3.5 w-3.5 translate-x-[0.5px] fill-[#142030]" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
