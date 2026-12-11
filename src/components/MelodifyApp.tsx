"use client";

import React, { useCallback, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  GitBranch,
  Play,
  Sparkles,
} from "lucide-react";
import { useAudioPlayer } from "@/hooks/useAudioPlayer";
import { PAGE_SIZE, useMusicEngine } from "@/hooks/useMusicEngine";
import type {
  AudioFeatureKey,
  GraphAlgorithmType,
  SimilarityMetricType,
  Song,
  SortAlgorithmType,
} from "@/types/music";
import { AlgoBenchmarkView } from "./AlgoBenchmarkView";
import { GraphDrawer } from "./GraphDrawer";
import { GraphVisualizer } from "./GraphVisualizer";
import { Navbar, type ActiveTab } from "./Navbar";
import { SongCard } from "./SongCard";
import { SortPillBar } from "./SortPillBar";
import { StickyPlayer } from "./StickyPlayer";

export function MelodifyApp() {
  const engine = useMusicEngine();
  const player = useAudioPlayer();

  const [activeTab, setActiveTab] = useState<ActiveTab>("discover");
  const [graphDrawerOpen, setGraphDrawerOpen] = useState(false);

  const totalPages = Math.max(1, Math.ceil(engine.totalItems / PAGE_SIZE));

  const handlePlayFromGrid = useCallback(
    (song: Song) => {
      if (player.currentSong?.idx === song.idx) {
        player.togglePlayPause();
      } else {
        player.playSong(song, engine.songs);
      }
    },
    [player, engine.songs]
  );

  const handleBuildGraphFromSong = useCallback(
    (song: Song) => {
      engine.buildGraphPlaylist(song);
      if (activeTab !== "graph") {
        setGraphDrawerOpen(true);
      }
    },
    [engine, activeTab]
  );

  const handleRegenerateGraph = useCallback(
    (
      seed: Song,
      opts?: {
        playlistLength?: number;
        algorithm?: GraphAlgorithmType;
        metric?: SimilarityMetricType;
      }
    ) => {
      engine.buildGraphPlaylist(seed, opts);
    },
    [engine]
  );

  const handleFeatureChange = useCallback(
    (feature: AudioFeatureKey) => {
      if (feature === engine.sortFeature) {
        engine.applySort({
          direction: engine.sortDirection === "desc" ? "asc" : "desc",
        });
      } else {
        engine.applySort({ feature, direction: "desc" });
      }
    },
    [engine]
  );

  const handleAlgorithmChange = useCallback(
    (algo: SortAlgorithmType) => {
      engine.applySort({ algorithm: algo });
    },
    [engine]
  );

  const handleToggleDirection = useCallback(() => {
    engine.applySort({
      direction: engine.sortDirection === "desc" ? "asc" : "desc",
    });
  }, [engine]);

  const handleToggleOnlyPreview = useCallback(() => {
    engine.applySort({ onlyWithPreview: !engine.onlyWithPreview });
  }, [engine]);

  return (
    <div className="relative min-h-screen pb-28">
      {/* Sticky Top Navbar (NCS structure + Dark Neon Pill Search) */}
      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        searchQuery={engine.searchQuery}
        searchAlgorithm={engine.searchAlgorithm}
        searchResult={engine.searchResult}
        isSearching={engine.isSearching}
        onSearchChange={engine.runSearch}
        onPlaySong={(song) => player.playSong(song)}
        onBuildGraph={handleBuildGraphFromSong}
        onOpenGraphDrawer={() => setGraphDrawerOpen(true)}
        graphCount={engine.graphResult?.playlist.length ?? 0}
        trieNodeCount={engine.trieNodeCount}
      />

      {/* Main Content Container */}
      <main className="mx-auto max-w-[1440px] px-4 pt-6 sm:px-6 lg:px-8">
        {engine.error && (
          <div className="mb-6 rounded-2xl border border-[#FF5C8D]/50 bg-[#732553]/30 px-4 py-3 text-sm text-[#FF9BB8]">
            Engine notice: {engine.error}
          </div>
        )}

        {/* TAB 1: DISCOVER MUSIC (NCS Layout) */}
        {activeTab === "discover" && (
          <div className="space-y-7">
            <SortPillBar
              activeFeature={engine.sortFeature}
              direction={engine.sortDirection}
              algorithm={engine.sortAlgorithm}
              onlyWithPreview={engine.onlyWithPreview}
              isSorting={engine.isSorting}
              metrics={engine.sortMetrics}
              meta={engine.meta}
              totalItems={engine.totalItems}
              onChangeFeature={handleFeatureChange}
              onToggleDirection={handleToggleDirection}
              onChangeAlgorithm={handleAlgorithmChange}
              onToggleOnlyPreview={handleToggleOnlyPreview}
            />

            {/* Responsive 5-6 Column Song Card Grid */}
            {!engine.isReady ? (
              <div className="space-y-4">
                <div className="flex items-center gap-2 font-mono text-xs text-[#A38DF2]">
                  <span className="h-2 w-2 rounded-full bg-[#CDF27E] animate-ping" />
                  Loading compressed Spotify dataset &amp; indexing Trie + Binary Search in Web Worker...
                </div>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                  {Array.from({ length: 18 }).map((_, i) => (
                    <div
                      key={i}
                      className="animate-pulse rounded-2xl border border-white/5 bg-[#241C40]/60 p-2.5"
                    >
                      <div className="aspect-square w-full rounded-2xl bg-[#1E3442]" />
                      <div className="mt-3 h-3.5 w-3/4 rounded-full bg-white/10" />
                      <div className="mt-1.5 h-3 w-1/2 rounded-full bg-white/5" />
                      <div className="mt-3 flex justify-between">
                        <div className="h-5 w-16 rounded-full bg-[#6F4BF2]/20" />
                        <div className="h-5 w-12 rounded-full bg-white/10" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                  {engine.songs.map((song) => (
                    <SongCard
                      key={song.idx}
                      song={song}
                      activeFeature={engine.sortFeature}
                      isCurrentTrack={player.currentSong?.idx === song.idx}
                      isPlaying={player.isPlaying}
                      isSeedTrack={
                        engine.graphResult?.seedSong.idx === song.idx
                      }
                      onPlay={handlePlayFromGrid}
                      onBuildGraph={handleBuildGraphFromSong}
                    />
                  ))}
                </div>

                {/* Clean Pagination Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#241C40]/60 px-4 py-3 text-xs">
                  <span className="font-mono text-[#85A3B2]">
                    Page{" "}
                    <strong className="text-white">{engine.page}</strong> of{" "}
                    <strong className="text-white">
                      {totalPages.toLocaleString()}
                    </strong>{" "}
                    • Showing {(engine.page - 1) * PAGE_SIZE + 1}–
                    {Math.min(engine.page * PAGE_SIZE, engine.totalItems)} of{" "}
                    {engine.totalItems.toLocaleString()} sorted tracks
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={engine.page <= 1}
                      onClick={() => {
                        engine.goToPage(engine.page - 1);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-[#142030] px-3.5 py-1.5 font-semibold text-[#E9D8C8] transition-colors hover:border-[#CDF27E] hover:text-[#CDF27E] disabled:opacity-40"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      Prev
                    </button>

                    <button
                      type="button"
                      disabled={engine.page >= totalPages}
                      onClick={() => {
                        engine.goToPage(engine.page + 1);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-[#CDF27E] px-3.5 py-1.5 font-bold text-[#142030] transition-transform hover:scale-[1.03] disabled:opacity-40"
                    >
                      Next
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* Bottom Section matching NCS "NCS playlists" -> Active Smart Graph Playlist Strip */}
            {engine.graphResult && (
              <section className="pt-2">
                <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-xl font-extrabold tracking-tight text-white">
                      Smart Graph Playlist
                    </h2>
                    <span className="rounded-full bg-gradient-to-r from-[#6F4BF2] to-[#FF5C8D] px-2.5 py-0.5 font-mono text-[10px] font-bold text-white">
                      {engine.graphResult.smoothnessScore}% Match Smoothness
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("graph")}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#CDF27E] hover:underline"
                  >
                    <GitBranch className="h-3.5 w-3.5" />
                    Open Full Graph Visualizer →
                  </button>
                </div>

                <div className="rounded-3xl border border-white/10 bg-gradient-to-r from-[#241C40]/90 via-[#1E3442]/75 to-[#732553]/45 p-4 sm:p-5 shadow-card">
                  <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <img
                        src={engine.graphResult.seedSong.img}
                        alt={engine.graphResult.seedSong.name}
                        className="h-14 w-14 shrink-0 rounded-2xl border-2 border-[#CDF27E] object-cover"
                      />
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#CDF27E]">
                          Active Seed Graph • {engine.graphResult.algorithm.toUpperCase()} ({engine.graphResult.metric})
                        </p>
                        <h3 className="truncate text-base font-extrabold text-white">
                          {engine.graphResult.seedSong.name}{" "}
                          <span className="font-normal text-[#85A3B2]">
                            by {engine.graphResult.seedSong.artist}
                          </span>
                        </h3>
                        <p className="font-mono text-[11px] text-[#A38DF2]">
                          {engine.graphResult.playlist.length} seamless tracks generated in{" "}
                          {engine.graphResult.executionTimeMs.toFixed(2)} ms
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          player.playSong(
                            engine.graphResult!.playlist[0],
                            engine.graphResult!.playlist
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#CDF27E] px-4 py-2 text-xs font-extrabold text-[#142030] shadow-lime-glow transition-transform hover:scale-[1.03]"
                      >
                        <Play className="h-3.5 w-3.5 fill-[#142030]" />
                        Play Graph Queue
                      </button>
                      <button
                        type="button"
                        onClick={() => setGraphDrawerOpen(true)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#142030]/80 px-4 py-2 text-xs font-bold text-white transition-colors hover:border-[#FF5C8D]"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-[#FF5C8D]" />
                        Inspect SVG Nodes
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            )}
          </div>
        )}

        {/* TAB 2: FULL-PAGE GRAPH VISUALIZER */}
        {activeTab === "graph" && (
          <GraphVisualizer
            graphResult={engine.graphResult}
            isBuilding={engine.isBuildingGraph}
            algorithm={engine.graphAlgorithm}
            metric={engine.similarityMetric}
            playlistLength={engine.playlistLength}
            currentSong={player.currentSong}
            isPlaying={player.isPlaying}
            sampleSongs={engine.songs}
            onRegenerate={handleRegenerateGraph}
            onPlaySong={player.playSong}
          />
        )}

        {/* TAB 3: LIVE ALGO BENCHMARK */}
        {activeTab === "benchmark" && (
          <AlgoBenchmarkView
            report={engine.benchmarkReport}
            isBenchmarking={engine.isBenchmarking}
            datasetCount={engine.meta?.exportedCount ?? 0}
            defaultSeedSong={engine.graphResult?.seedSong ?? engine.songs[0]}
            onRunBenchmark={engine.runBenchmark}
          />
        )}
      </main>

      {/* Slide-Up Interactive Graph Playlist Drawer */}
      <GraphDrawer
        isOpen={graphDrawerOpen}
        onClose={() => setGraphDrawerOpen(false)}
        graphResult={engine.graphResult}
        isBuilding={engine.isBuildingGraph}
        algorithm={engine.graphAlgorithm}
        metric={engine.similarityMetric}
        playlistLength={engine.playlistLength}
        currentSong={player.currentSong}
        isPlaying={player.isPlaying}
        sampleSongs={engine.songs}
        onRegenerate={handleRegenerateGraph}
        onPlaySong={player.playSong}
      />

      {/* Sticky Bottom Glassmorphic Audio Player */}
      <StickyPlayer
        currentSong={player.currentSong}
        isPlaying={player.isPlaying}
        currentTime={player.currentTime}
        duration={player.duration}
        volume={player.volume}
        isMuted={player.isMuted}
        sourceMode={player.sourceMode}
        graphPlaylistCount={engine.graphResult?.playlist.length ?? 0}
        onTogglePlay={player.togglePlayPause}
        onPrev={player.playPrev}
        onNext={player.playNext}
        onSeek={player.seekTo}
        onVolumeChange={player.setVolume}
        onToggleMute={player.toggleMute}
        onOpenGraphDrawer={() => setGraphDrawerOpen(true)}
      />
    </div>
  );
}
