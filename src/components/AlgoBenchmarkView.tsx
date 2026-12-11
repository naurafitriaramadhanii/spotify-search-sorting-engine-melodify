"use client";

import React, { useEffect, useState } from "react";
import {
  Activity,
  BarChart3,
  Cpu,
  GitBranch,
  Loader2,
  Play,
  Search,
  Zap,
} from "lucide-react";
import {
  AUDIO_FEATURE_META,
  SORT_FEATURES,
  type AudioFeatureKey,
  type BenchmarkReport,
  type Song,
} from "@/types/music";

interface AlgoBenchmarkViewProps {
  report: BenchmarkReport | null;
  isBenchmarking: boolean;
  datasetCount: number;
  defaultSeedSong?: Song;
  onRunBenchmark: (opts: {
    searchQuery: string;
    sortFeature: AudioFeatureKey;
    seedSong?: Song;
    playlistLength?: number;
  }) => void;
}

function MetricBar({
  label,
  bigO,
  valueText,
  subText,
  percent,
  barClass,
}: {
  label: string;
  bigO: string;
  valueText: string;
  subText: string;
  percent: number;
  barClass: string;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-bold text-white">{label}</span>
          <span className="rounded-full bg-[#142030] border border-white/10 px-2 py-0.5 font-mono text-[10px] text-[#A38DF2]">
            {bigO}
          </span>
        </div>
        <span className="font-mono font-bold text-[#CDF27E]">{valueText}</span>
      </div>
      <div className="h-3 w-full overflow-hidden rounded-full bg-[#142030] p-0.5 border border-white/5">
        <div
          className={`h-full rounded-full ${barClass} transition-all duration-500`}
          style={{ width: `${Math.max(4, Math.min(100, percent))}%` }}
        />
      </div>
      <p className="font-mono text-[11px] text-[#85A3B2]">{subText}</p>
    </div>
  );
}

export function AlgoBenchmarkView({
  report,
  isBenchmarking,
  datasetCount,
  defaultSeedSong,
  onRunBenchmark,
}: AlgoBenchmarkViewProps) {
  const [query, setQuery] = useState("love");
  const [sortFeature, setSortFeature] =
    useState<AudioFeatureKey>("danceability");

  useEffect(() => {
    if (!report && !isBenchmarking && datasetCount > 0) {
      onRunBenchmark({
        searchQuery: "love",
        sortFeature: "danceability",
        seedSong: defaultSeedSong,
        playlistLength: 10,
      });
    }
  }, [report, isBenchmarking, datasetCount, defaultSeedSong, onRunBenchmark]);

  const handleRun = (e: React.FormEvent) => {
    e.preventDefault();
    onRunBenchmark({
      searchQuery: query.trim() || "love",
      sortFeature,
      seedSong: defaultSeedSong,
      playlistLength: 10,
    });
  };

  const maxSearchMs = report
    ? Math.max(
        report.search.trieMs,
        report.search.binaryMs,
        report.search.linearMs,
        0.05
      )
    : 1;

  const maxSortMs = report
    ? Math.max(report.sort.mergeMs, report.sort.quickMs, 1)
    : 1;

  const maxGraphMs = report
    ? Math.max(report.graph.dijkstraMs, report.graph.bfsMs, 1)
    : 1;

  return (
    <div className="space-y-6">
      {/* Header + Interactive Benchmark Runner Form */}
      <div className="rounded-3xl border border-white/10 bg-[#241C40]/80 p-5 sm:p-6 shadow-card">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#CDF27E]/15 border border-[#CDF27E]/35 px-3 py-1 text-[11px] font-bold text-[#CDF27E]">
              <BarChart3 className="h-3.5 w-3.5" />
              Live Client-Side Web Worker Benchmark Lab
            </div>
            <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Algorithm Performance Benchmark
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-[#85A3B2]">
              Measure real millisecond latency, comparison counts, and graph
              smoothness across all{" "}
              <strong className="text-[#E9D8C8]">
                {datasetCount.toLocaleString()}
              </strong>{" "}
              Spotify tracks — every algorithm written manually in{" "}
              <code className="text-[#A38DF2]">src/algorithms/</code>.
            </p>
          </div>

          <form
            onSubmit={handleRun}
            className="flex flex-wrap items-center gap-2.5"
          >
            <div className="flex items-center rounded-full border border-white/15 bg-[#142030] px-3 py-1.5">
              <Search className="h-3.5 w-3.5 text-[#A38DF2]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Query (e.g. love)"
                className="ml-2 w-28 bg-transparent text-xs text-white focus:outline-none"
              />
            </div>

            <select
              value={sortFeature}
              onChange={(e) =>
                setSortFeature(e.target.value as AudioFeatureKey)
              }
              className="rounded-full border border-white/15 bg-[#142030] px-3 py-1.5 text-xs font-medium text-[#E9D8C8] focus:border-[#CDF27E] focus:outline-none"
            >
              {SORT_FEATURES.map((f) => (
                <option key={f} value={f} className="bg-[#142030]">
                  Sort: {AUDIO_FEATURE_META[f].label}
                </option>
              ))}
            </select>

            <button
              type="submit"
              disabled={isBenchmarking}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#CDF27E] px-4 py-2 text-xs font-extrabold text-[#142030] shadow-lime-glow transition-transform hover:scale-[1.03] disabled:opacity-60"
            >
              {isBenchmarking ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Play className="h-3.5 w-3.5 fill-[#142030]" />
              )}
              Run Benchmark
            </button>
          </form>
        </div>
      </div>

      {/* Benchmark Charts Grid */}
      {isBenchmarking && !report ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-white/10 bg-[#241C40]/60 py-20">
          <Loader2 className="h-8 w-8 animate-spin text-[#CDF27E]" />
          <p className="mt-3 text-sm text-[#85A3B2]">
            Benchmarking Trie, Binary, Merge Sort, Quick Sort, Dijkstra &amp; BFS...
          </p>
        </div>
      ) : report ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {/* 1. Search Benchmark Card */}
          <div className="rounded-3xl border border-white/10 bg-[#241C40]/75 p-5 shadow-card space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#CDF27E]/15 text-[#CDF27E]">
                  <Search className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-sm font-extrabold text-white">
                    Search Benchmark
                  </h2>
                  <p className="text-[11px] text-[#85A3B2]">
                    Query: &ldquo;{report.searchQuery}&rdquo; (5-run avg)
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-[#CDF27E]/20 px-2.5 py-1 font-mono text-[11px] font-bold text-[#CDF27E]">
                {(
                  report.search.linearMs / Math.max(report.search.trieMs, 0.005)
                ).toFixed(1)}
                x faster
              </span>
            </div>

            <div className="space-y-4">
              <MetricBar
                label="Trie (Prefix Tree)"
                bigO="O(P + K)"
                valueText={`${report.search.trieMs.toFixed(3)} ms`}
                subText={`${report.search.trieMatches} matches • ${report.search.trieNodesVisited.toLocaleString()} nodes visited`}
                percent={(report.search.trieMs / maxSearchMs) * 100}
                barClass="bg-[#CDF27E]"
              />
              <MetricBar
                label="Binary Search"
                bigO="O(log N + K)"
                valueText={`${report.search.binaryMs.toFixed(3)} ms`}
                subText={`${report.search.binaryMatches} prefix matches • ${report.search.binaryComparisons.toLocaleString()} comparisons`}
                percent={(report.search.binaryMs / maxSearchMs) * 100}
                barClass="bg-[#6F4BF2]"
              />
              <MetricBar
                label="Linear Scan Baseline"
                bigO="O(N · M)"
                valueText={`${report.search.linearMs.toFixed(3)} ms`}
                subText={`${report.search.linearMatches} matches • ${report.search.linearComparisons.toLocaleString()} string checks`}
                percent={(report.search.linearMs / maxSearchMs) * 100}
                barClass="bg-gradient-to-r from-[#FF5C8D] to-[#732553]"
              />
            </div>
          </div>

          {/* 2. Sort Benchmark Card */}
          <div className="rounded-3xl border border-white/10 bg-[#241C40]/75 p-5 shadow-card space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#6F4BF2]/20 text-[#A38DF2]">
                  <Cpu className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-sm font-extrabold text-white">
                    Sort Benchmark
                  </h2>
                  <p className="text-[11px] text-[#85A3B2]">
                    {report.datasetSize.toLocaleString()} songs by{" "}
                    {AUDIO_FEATURE_META[report.sort.feature].label}
                  </p>
                </div>
              </div>
              <Zap className="h-4 w-4 text-[#CDF27E]" />
            </div>

            <div className="space-y-4">
              <MetricBar
                label="Merge Sort (Stable)"
                bigO="O(N log N)"
                valueText={`${report.sort.mergeMs.toFixed(2)} ms`}
                subText={`${report.sort.mergeComparisons.toLocaleString()} comparisons • Guaranteed worst-case O(N log N)`}
                percent={(report.sort.mergeMs / maxSortMs) * 100}
                barClass="bg-gradient-to-r from-[#6F4BF2] to-[#A38DF2]"
              />
              <MetricBar
                label="3-Way Quick Sort"
                bigO="O(N log N)"
                valueText={`${report.sort.quickMs.toFixed(2)} ms`}
                subText={`${report.sort.quickComparisons.toLocaleString()} comparisons • Dutch National Flag in-place`}
                percent={(report.sort.quickMs / maxSortMs) * 100}
                barClass="bg-gradient-to-r from-[#FF5C8D] to-[#CDF27E]"
              />
            </div>

            <div className="rounded-2xl border border-white/8 bg-[#142030]/75 p-3 text-[11px] text-[#85A3B2]">
              <strong className="text-[#E9D8C8]">Why 3-Way Partitioning?</strong>{" "}
              Features like <code className="text-[#A38DF2]">instrumentalness</code>{" "}
              have thousands of identical <code className="text-[#CDF27E]">0.0</code>{" "}
              values. 3-way partitioning avoids O(N²) degradation completely.
            </div>
          </div>

          {/* 3. Graph Benchmark Card */}
          <div className="rounded-3xl border border-white/10 bg-[#241C40]/75 p-5 shadow-card space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FF5C8D]/20 text-[#FF5C8D]">
                  <GitBranch className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-sm font-extrabold text-white">
                    Graph Playlist Benchmark
                  </h2>
                  <p className="truncate max-w-[190px] text-[11px] text-[#85A3B2]">
                    Seed: {report.graph.seedName}
                  </p>
                </div>
              </div>
              <Activity className="h-4 w-4 text-[#FF5C8D]" />
            </div>

            <div className="space-y-4">
              <MetricBar
                label="Dijkstra + Greedy Walk"
                bigO="O((V+E) log V)"
                valueText={`${report.graph.dijkstraMs.toFixed(2)} ms`}
                subText={`Smoothness: ${report.graph.dijkstraSmoothness}% • Binary Min-Heap Priority Queue`}
                percent={(report.graph.dijkstraMs / maxGraphMs) * 100}
                barClass="bg-[#CDF27E]"
              />
              <MetricBar
                label="BFS Level Traversal"
                bigO="O(V + E)"
                valueText={`${report.graph.bfsMs.toFixed(2)} ms`}
                subText={`Smoothness: ${report.graph.bfsSmoothness}% • O(1) FIFO Queue Exploration`}
                percent={(report.graph.bfsMs / maxGraphMs) * 100}
                barClass="bg-gradient-to-r from-[#6F4BF2] to-[#FF5C8D]"
              />
            </div>

            <div className="rounded-2xl border border-white/8 bg-[#142030]/75 p-3 font-mono text-[11px] text-[#85A3B2]">
              Adjacency List Subgraph:{" "}
              <span className="text-white">{report.graph.verticesExamined}</span>{" "}
              vertices,{" "}
              <span className="text-[#CDF27E]">
                {report.graph.edgesEvaluated.toLocaleString()}
              </span>{" "}
              weighted edges evaluated across 5D audio vectors.
            </div>
          </div>
        </div>
      ) : null}

      {/* Big-O Complexity Reference Table */}
      <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#1E3442]/45 shadow-card">
        <div className="border-b border-white/10 bg-[#241C40]/70 px-5 py-3.5">
          <h3 className="text-sm font-extrabold text-white">
            Manual Algorithm &amp; Data Structure Complexity Summary (Big-O)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-[#85A3B2]">
                <th className="px-5 py-3">Module</th>
                <th className="px-5 py-3">Algorithm / Data Structure</th>
                <th className="px-5 py-3">Time Complexity</th>
                <th className="px-5 py-3">Space</th>
                <th className="px-5 py-3">Application in Melodify</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-[#E9D8C8]">
              <tr className="hover:bg-white/5">
                <td className="px-5 py-3 font-mono text-[#CDF27E]">
                  src/algorithms/search.ts
                </td>
                <td className="px-5 py-3 font-semibold text-white">
                  Trie (Prefix Tree) + Token Bitmap
                </td>
                <td className="px-5 py-3 font-mono text-[#A38DF2]">
                  O(P + K) query
                </td>
                <td className="px-5 py-3 font-mono">O(M + T)</td>
                <td className="px-5 py-3 text-[#85A3B2]">
                  Instant `/` search autocomplete across title &amp; artist tokens
                </td>
              </tr>
              <tr className="hover:bg-white/5">
                <td className="px-5 py-3 font-mono text-[#CDF27E]">
                  src/algorithms/search.ts
                </td>
                <td className="px-5 py-3 font-semibold text-white">
                  Lower/Upper-Bound Binary Search
                </td>
                <td className="px-5 py-3 font-mono text-[#A38DF2]">
                  O(log N + K)
                </td>
                <td className="px-5 py-3 font-mono">O(N)</td>
                <td className="px-5 py-3 text-[#85A3B2]">
                  Prefix range queries on Merge-Sorted track &amp; artist tables
                </td>
              </tr>
              <tr className="hover:bg-white/5">
                <td className="px-5 py-3 font-mono text-[#CDF27E]">
                  src/algorithms/sort.ts
                </td>
                <td className="px-5 py-3 font-semibold text-white">
                  Top-Down Merge Sort (Reusable Buffer)
                </td>
                <td className="px-5 py-3 font-mono text-[#A38DF2]">
                  O(N log N) worst
                </td>
                <td className="px-5 py-3 font-mono">O(N)</td>
                <td className="px-5 py-3 text-[#85A3B2]">
                  Stable sorting of 24,000 tracks across 8 audio features
                </td>
              </tr>
              <tr className="hover:bg-white/5">
                <td className="px-5 py-3 font-mono text-[#CDF27E]">
                  src/algorithms/sort.ts
                </td>
                <td className="px-5 py-3 font-semibold text-white">
                  Iterative 3-Way Quick Sort (Median-of-3)
                </td>
                <td className="px-5 py-3 font-mono text-[#A38DF2]">
                  O(N log N) avg / O(N) dup
                </td>
                <td className="px-5 py-3 font-mono">O(log N)</td>
                <td className="px-5 py-3 text-[#85A3B2]">
                  Fast in-place sorting resilient to repeated audio values
                </td>
              </tr>
              <tr className="hover:bg-white/5">
                <td className="px-5 py-3 font-mono text-[#CDF27E]">
                  src/algorithms/graph.ts
                </td>
                <td className="px-5 py-3 font-semibold text-white">
                  Weighted Adjacency List + Dijkstra (Min-Heap) &amp; BFS
                </td>
                <td className="px-5 py-3 font-mono text-[#A38DF2]">
                  O((V + E) log V) / O(V + E)
                </td>
                <td className="px-5 py-3 font-mono">O(V + E)</td>
                <td className="px-5 py-3 text-[#85A3B2]">
                  Smart Playlist Generator via 5D Euclidean / Cosine similarity
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
