"use client";

import React, { useCallback, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useAudioPlayer } from "@/hooks/useAudioPlayer";
import { useFavorites } from "@/hooks/useFavorites";
import { PAGE_SIZE, useMusicEngine } from "@/hooks/useMusicEngine";
import type {
  AudioFeatureKey,
  Song,
  SortAlgorithmType,
} from "@/types/music";
import { FavoritesView } from "./FavoritesView";
import { Navbar, type ActiveTab } from "./Navbar";
import { PlaylistQueueDrawer } from "./PlaylistQueueDrawer";
import { RecommendedPlaylistsSection } from "./RecommendedPlaylistsSection";
import { SongCard } from "./SongCard";
import { SortPillBar } from "./SortPillBar";
import { StickyPlayer } from "./StickyPlayer";

export function MelodifyApp() {
  const engine = useMusicEngine();
  const player = useAudioPlayer();
  const favs = useFavorites();

  const [activeTab, setActiveTab] = useState<ActiveTab>("discover");
  const [queueDrawerOpen, setQueueDrawerOpen] = useState(false);

  const totalPages = Math.max(1, Math.ceil(engine.totalItems / PAGE_SIZE));

  const handlePlayFromGrid = useCallback(
    (song: Song) => {
      if (player.currentSong?.spotify_id === song.spotify_id) {
        player.togglePlayPause();
      } else {
        player.playSong(song, engine.songs);
      }
    },
    [player, engine.songs]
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

  const handleBuildMixFromFavorite = useCallback(
    (seed: Song) => {
      engine.buildPersonalizedPlaylist(seed, {
        playlistId: "mix-favorites-radio",
        title: `${seed.name} Radio`,
        badge: "FAVORITE MIX",
        playlistLength: 10,
        algorithm: "dijkstra",
        metric: "euclidean",
      });
      setActiveTab("discover");
      setTimeout(() => {
        const el = document.getElementById("recommended-playlists");
        el?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
    },
    [engine]
  );

  return (
    <div className="relative min-h-screen pb-28">
      {/* Top Navbar (Discover & Favorites + High-Contrast Siesta Tan Search Bar) */}
      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        searchQuery={engine.searchQuery}
        searchAlgorithm={engine.searchAlgorithm}
        searchResult={engine.searchResult}
        isSearching={engine.isSearching}
        onSearchChange={engine.runSearch}
        onPlaySong={(song) => player.playSong(song)}
        isFavorite={favs.isFavorite}
        onToggleFavorite={favs.toggleFavorite}
        favoriteCount={favs.favoriteCount}
        trieNodeCount={engine.trieNodeCount}
      />

      {/* Main Content Container */}
      <main className="mx-auto max-w-[1440px] px-4 pt-6 sm:px-6 lg:px-8">
        {engine.error && (
          <div className="mb-6 rounded-2xl border border-[#FF5C8D]/50 bg-[#732553]/40 px-4 py-3 text-sm text-[#E9D8C8]">
            Engine notice: {engine.error}
          </div>
        )}

        {/* TAB 1: DISCOVER BERANDA (Sort Pills + Song Grid + Spotify-style Auto Graph Playlists) */}
        {activeTab === "discover" && (
          <div className="space-y-10">
            <div className="space-y-6">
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
                  <div className="flex items-center gap-2 font-mono text-xs text-[#E9D8C8]">
                    <span className="h-2 w-2 rounded-full bg-[#FF5C8D] animate-ping" />
                    Memuat dataset Spotify &amp; menyusun rekomendasi Graph otomatis...
                  </div>
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                    {Array.from({ length: 18 }).map((_, i) => (
                      <div
                        key={i}
                        className="animate-pulse rounded-2xl border border-[#85A3B2]/12 bg-[#1E3442]/70 p-2.5"
                      >
                        <div className="aspect-square w-full rounded-2xl bg-[#142030]" />
                        <div className="mt-3 h-3.5 w-3/4 rounded-full bg-[#E9D8C8]/15" />
                        <div className="mt-1.5 h-3 w-1/2 rounded-full bg-[#85A3B2]/15" />
                        <div className="mt-3 flex justify-between">
                          <div className="h-5 w-16 rounded-full bg-[#732553]/40" />
                          <div className="h-5 w-10 rounded-full bg-[#142030]" />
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
                        isCurrentTrack={
                          player.currentSong?.spotify_id === song.spotify_id
                        }
                        isPlaying={player.isPlaying}
                        isFavorite={favs.isFavorite(song)}
                        onPlay={handlePlayFromGrid}
                        onToggleFavorite={favs.toggleFavorite}
                      />
                    ))}
                  </div>

                  {/* Pagination Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#85A3B2]/20 bg-[#1E3442]/75 px-4 py-3 text-xs">
                    <span className="font-mono text-[#85A3B2]">
                      Halaman{" "}
                      <strong className="text-[#E9D8C8]">{engine.page}</strong>{" "}
                      dari{" "}
                      <strong className="text-[#E9D8C8]">
                        {totalPages.toLocaleString()}
                      </strong>{" "}
                      • Menampilkan {(engine.page - 1) * PAGE_SIZE + 1}–
                      {Math.min(engine.page * PAGE_SIZE, engine.totalItems)} dari{" "}
                      {engine.totalItems.toLocaleString()} lagu
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={engine.page <= 1}
                        onClick={() => {
                          engine.goToPage(engine.page - 1);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className="inline-flex items-center gap-1 rounded-full border border-[#85A3B2]/25 bg-[#142030] px-3.5 py-1.5 font-bold text-[#E9D8C8] transition-colors hover:border-[#FF5C8D] hover:bg-[#732553] disabled:opacity-40"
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
                        className="inline-flex items-center gap-1 rounded-full bg-[#FF5C8D] px-3.5 py-1.5 font-extrabold text-[#142030] shadow-strawberry-glow transition-transform hover:scale-[1.03] disabled:opacity-40"
                      >
                        Next
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Spotify-Style Auto Recommended Playlists powered by Weighted Graph Algorithm */}
            {engine.isReady && (
              <RecommendedPlaylistsSection
                playlists={engine.recommendedPlaylists}
                activePlaylist={engine.activePlaylist}
                isUpdating={engine.isUpdatingPlaylists}
                currentSong={player.currentSong}
                isPlaying={player.isPlaying}
                favorites={favs.favorites}
                isFavorite={favs.isFavorite}
                onToggleFavorite={favs.toggleFavorite}
                onSelectPlaylist={engine.selectPlaylist}
                onPlayPlaylist={player.playSong}
                onShuffleMixes={() => engine.shuffleRecommendedPlaylists(10)}
                onBuildFromFavorite={handleBuildMixFromFavorite}
              />
            )}
          </div>
        )}

        {/* TAB 2: FAVORITES PAGE */}
        {activeTab === "favorites" && (
          <FavoritesView
            favorites={favs.favorites}
            activeFeature={engine.sortFeature}
            currentSong={player.currentSong}
            isPlaying={player.isPlaying}
            onPlaySong={player.playSong}
            onToggleFavorite={favs.toggleFavorite}
            onClearFavorites={favs.clearFavorites}
            onGoDiscover={() => setActiveTab("discover")}
            onBuildMixFromFavorite={handleBuildMixFromFavorite}
          />
        )}
      </main>

      {/* Slide-Up Playlist Queue Drawer */}
      <PlaylistQueueDrawer
        isOpen={queueDrawerOpen}
        onClose={() => setQueueDrawerOpen(false)}
        activePlaylist={engine.activePlaylist}
        queue={player.queue}
        currentSong={player.currentSong}
        isPlaying={player.isPlaying}
        isFavorite={favs.isFavorite}
        onToggleFavorite={favs.toggleFavorite}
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
        queueCount={
          player.queue.length ||
          engine.activePlaylist?.graph.playlist.length ||
          0
        }
        isCurrentFavorite={
          player.currentSong ? favs.isFavorite(player.currentSong) : false
        }
        onToggleFavoriteCurrent={() => {
          if (player.currentSong) favs.toggleFavorite(player.currentSong);
        }}
        onTogglePlay={player.togglePlayPause}
        onPrev={player.playPrev}
        onNext={player.playNext}
        onSeek={player.seekTo}
        onVolumeChange={player.setVolume}
        onToggleMute={player.toggleMute}
        onOpenQueueDrawer={() => setQueueDrawerOpen(true)}
      />
    </div>
  );
}
