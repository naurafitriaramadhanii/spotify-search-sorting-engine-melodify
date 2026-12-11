"use client";

import React, { useCallback, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useAudioPlayer } from "@/hooks/useAudioPlayer";
import { useFavorites } from "@/hooks/useFavorites";
import { PAGE_SIZE, useMusicEngine } from "@/hooks/useMusicEngine";
import type { AlbumSummary, Song, SortFieldKey } from "@/types/music";
import { AlbumDetailView } from "./AlbumDetailView";
import { AlbumsView } from "./AlbumsView";
import { DashboardView } from "./DashboardView";
import { FavoritesView } from "./FavoritesView";
import { HeroSection } from "./HeroSection";
import { Navbar, type ActiveTab } from "./Navbar";
import { PlaylistQueueDrawer } from "./PlaylistQueueDrawer";
import { RecommendedPlaylistsSection } from "./RecommendedPlaylistsSection";
import { SongCard } from "./SongCard";
import { SongDetailView } from "./SongDetailView";
import { SortPillBar } from "./SortPillBar";
import { StickyPlayer } from "./StickyPlayer";

export function MelodifyApp() {
  const engine = useMusicEngine();
  const player = useAudioPlayer();
  const favs = useFavorites();

  const [activeTab, setActiveTab] = useState<ActiveTab>("discover");
  const [selectedSong, setSelectedSong] = useState<Song | null>(null);
  const [queueDrawerOpen, setQueueDrawerOpen] = useState(false);

  const totalPages = Math.max(1, Math.ceil(engine.totalItems / PAGE_SIZE));

  const handleTabChange = useCallback(
    (tab: ActiveTab) => {
      setSelectedSong(null);
      engine.closeAlbumDetail();
      setActiveTab(tab);
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [engine]
  );

  const handleOpenSongDetail = useCallback((song: Song) => {
    setSelectedSong(song);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const handleOpenAlbumById = useCallback(
    (albumId: string) => {
      setSelectedSong(null);
      setActiveTab("albums");
      engine.openAlbumById(albumId);
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [engine]
  );

  const handleSelectAlbumCard = useCallback(
    (album: AlbumSummary) => {
      engine.openAlbumById(album.id);
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [engine]
  );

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

  const handlePlaySingleOrToggle = useCallback(
    (song: Song) => {
      if (player.currentSong?.idx === song.idx) {
        player.togglePlayPause();
      } else {
        player.playSong(song);
      }
    },
    [player]
  );

  const handleFeatureChange = useCallback(
    (feature: SortFieldKey) => {
      if (feature === engine.sortFeature) {
        engine.applySort({
          direction: engine.sortDirection === "desc" ? "asc" : "desc",
          algorithm: "merge",
        });
      } else {
        engine.applySort({ feature, direction: "desc", algorithm: "merge" });
      }
    },
    [engine]
  );

  const handleToggleDirection = useCallback(() => {
    engine.applySort({
      direction: engine.sortDirection === "desc" ? "asc" : "desc",
      algorithm: "merge",
    });
  }, [engine]);

  const handleToggleOnlyPreview = useCallback(() => {
    engine.applySort({
      onlyWithPreview: !engine.onlyWithPreview,
      algorithm: "merge",
    });
  }, [engine]);

  const handleChangeYearRange = useCallback(
    (minYear: number | null, maxYear: number | null) => {
      engine.applySort({ minYear, maxYear, algorithm: "merge" });
    },
    [engine]
  );

  const handleChangeGenre = useCallback(
    (genre: string | null) => {
      engine.applySort({ genre, algorithm: "merge" });
    },
    [engine]
  );

  const handleBuildPlaylistFromSong = useCallback(
    (seed: Song) => {
      engine.buildPersonalizedPlaylist(seed, {
        playlistId: "mix-favorites-radio",
        title: `${seed.name} Radio`,
        badge: "PLAYLIST SERUPA",
        playlistLength: 10,
        algorithm: "dijkstra",
        metric: "euclidean",
      });
      setSelectedSong(null);
      engine.closeAlbumDetail();
      setActiveTab("discover");
      setTimeout(() => {
        const el = document.getElementById("recommended-playlists");
        el?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    },
    [engine]
  );

  const scrollToSection = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const handleExploreGenre = useCallback(
    (genre: string) => {
      setSelectedSong(null);
      engine.closeAlbumDetail();
      setActiveTab("discover");
      engine.applySort({
        genre,
        feature: "popularity",
        direction: "desc",
        algorithm: "merge",
      });
      setTimeout(() => scrollToSection("discover-section"), 100);
    },
    [engine, scrollToSection]
  );

  const handleExploreSortedByPopularity = useCallback(() => {
    setSelectedSong(null);
    engine.closeAlbumDetail();
    setActiveTab("discover");
    engine.applySort({
      genre: null,
      feature: "popularity",
      direction: "desc",
      algorithm: "merge",
    });
    setTimeout(() => scrollToSection("discover-section"), 100);
  }, [engine, scrollToSection]);

  const genreStats = engine.genreInsights?.stats ?? [];

  return (
    <div className="relative min-h-screen pb-28">
      {/* Top Navbar: Vinyl Logo + Montserrat Brand + Discover / Albums / Dashboard / Favorites + Solid Search Bar */}
      <Navbar
        activeTab={activeTab}
        onTabChange={handleTabChange}
        searchQuery={engine.searchQuery}
        searchResult={engine.searchResult}
        isSearching={engine.isSearching}
        onSearchChange={(q) => engine.runSearch(q, "trie")}
        onPlaySong={handlePlaySingleOrToggle}
        onOpenSongDetail={handleOpenSongDetail}
        isFavorite={favs.isFavorite}
        onToggleFavorite={favs.toggleFavorite}
        favoriteCount={favs.favoriteCount}
      />

      {/* Main Content Container */}
      <main className="mx-auto max-w-[1440px] px-4 pt-6 sm:px-6 lg:px-8">
        {engine.error && (
          <div className="mb-6 rounded-2xl bg-[#430102] px-4 py-3 text-sm text-[#EBE0C2]">
            Pemberitahuan: {engine.error}
          </div>
        )}

        {/* SONG DETAIL VIEW */}
        {selectedSong ? (
          <SongDetailView
            song={selectedSong}
            isCurrentTrack={player.currentSong?.idx === selectedSong.idx}
            isPlaying={player.isPlaying}
            currentTime={player.currentTime}
            duration={player.duration}
            isFavorite={favs.isFavorite(selectedSong)}
            onBack={() => setSelectedSong(null)}
            onPlayToggle={handlePlaySingleOrToggle}
            onSeek={player.seekTo}
            onToggleFavorite={favs.toggleFavorite}
            onBuildPlaylistFromSong={handleBuildPlaylistFromSong}
            onOpenAlbum={handleOpenAlbumById}
            onSelectGenre={handleExploreGenre}
          />
        ) : activeTab === "albums" ? (
          /* TAB 2: ALBUMS COLLECTION + ALBUM DETAIL VIEW */
          engine.selectedAlbumDetail || engine.isLoadingAlbumDetail ? (
            <AlbumDetailView
              album={engine.selectedAlbumDetail}
              isLoading={engine.isLoadingAlbumDetail}
              currentSong={player.currentSong}
              isPlaying={player.isPlaying}
              isFavorite={favs.isFavorite}
              onBack={engine.closeAlbumDetail}
              onPlaySong={player.playSong}
              onToggleFavorite={favs.toggleFavorite}
              onOpenSongDetail={handleOpenSongDetail}
              onSelectGenre={handleExploreGenre}
            />
          ) : (
            <AlbumsView
              albums={engine.albums}
              totalAlbums={engine.totalAlbums}
              page={engine.albumPage}
              sortBy={engine.albumSortBy}
              onlyMultiTrack={engine.albumOnlyMultiTrack}
              searchQuery={engine.albumSearchQuery}
              selectedGenre={engine.albumGenre}
              genreStats={genreStats}
              isLoading={engine.isLoadingAlbums || !engine.isReady}
              meta={engine.meta}
              onQueryChange={engine.queryAlbums}
              onSelectAlbum={handleSelectAlbumCard}
            />
          )
        ) : activeTab === "dashboard" ? (
          /* TAB 3: GENRE PIE CHART & POPULARITY DASHBOARD */
          <DashboardView
            genreInsights={engine.genreInsights}
            popularityInsights={engine.popularityInsights}
            currentSong={player.currentSong}
            isPlaying={player.isPlaying}
            isFavorite={favs.isFavorite}
            onToggleFavorite={favs.toggleFavorite}
            onPlaySong={player.playSong}
            onOpenSongDetail={handleOpenSongDetail}
            onExploreGenre={handleExploreGenre}
            onExploreSortedByPopularity={handleExploreSortedByPopularity}
          />
        ) : activeTab === "favorites" ? (
          /* TAB 4: FAVORITES PAGE */
          <FavoritesView
            favorites={favs.favorites}
            activeFeature={engine.sortFeature}
            currentSong={player.currentSong}
            isPlaying={player.isPlaying}
            onPlaySong={player.playSong}
            onToggleFavorite={favs.toggleFavorite}
            onOpenDetail={handleOpenSongDetail}
            onClearFavorites={favs.clearFavorites}
            onGoDiscover={() => handleTabChange("discover")}
            onBuildMixFromFavorite={handleBuildPlaylistFromSong}
          />
        ) : (
          /* TAB 1: DISCOVER BERANDA */
          <div className="space-y-12">
            <HeroSection
              featuredSongs={engine.songs}
              featuredPlaylist={engine.activePlaylist}
              onExploreTracks={() => scrollToSection("discover-section")}
              onExplorePlaylists={() => scrollToSection("recommended-playlists")}
              onPlaySong={handlePlayFromGrid}
              onOpenSongDetail={handleOpenSongDetail}
            />

            <div className="space-y-6">
              <SortPillBar
                activeFeature={engine.sortFeature}
                direction={engine.sortDirection}
                onlyWithPreview={engine.onlyWithPreview}
                minYear={engine.minYear}
                maxYear={engine.maxYear}
                selectedGenre={engine.selectedGenre}
                genreStats={genreStats}
                availableYears={engine.availableYears}
                isSorting={engine.isSorting}
                meta={engine.meta}
                totalItems={engine.totalItems}
                onChangeFeature={handleFeatureChange}
                onToggleDirection={handleToggleDirection}
                onToggleOnlyPreview={handleToggleOnlyPreview}
                onChangeYearRange={handleChangeYearRange}
                onChangeGenre={handleChangeGenre}
              />

              {!engine.isReady ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#EBE0C2]">
                    <span className="h-2 w-2 rounded-full bg-[#EBE0C2] animate-ping" />
                    Memuat katalog musik Melodify...
                  </div>
                  <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                    {Array.from({ length: 18 }).map((_, i) => (
                      <div
                        key={i}
                        className="animate-pulse rounded-[24px] bg-[#220C12] p-3.5 shadow-popup"
                      >
                        <div className="aspect-square w-full rounded-2xl bg-[#000000]" />
                        <div className="mt-3.5 h-3.5 w-3/4 rounded-full bg-[#430102]" />
                        <div className="mt-2 h-3 w-1/2 rounded-full bg-[#000000]" />
                        <div className="mt-4 flex items-center justify-between px-1">
                          <div className="h-9 w-9 rounded-full bg-[#000000]" />
                          <div className="h-11 w-11 rounded-full bg-[#430102]" />
                          <div className="h-9 w-9 rounded-full bg-[#000000]" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : engine.songs.length === 0 ? (
                <div className="rounded-[2rem] bg-[#220C12] py-16 text-center shadow-panel">
                  <p className="text-base font-bold text-[#EBE0C2]">
                    Tidak ada lagu pada kombinasi filter saat ini.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      engine.applySort({
                        genre: null,
                        minYear: null,
                        maxYear: null,
                        onlyWithPreview: false,
                        algorithm: "merge",
                      });
                    }}
                    className="mt-4 rounded-full bg-[#EBE0C2] px-5 py-2 text-xs font-extrabold text-[#000000]"
                  >
                    Reset Filter
                  </button>
                </div>
              ) : (
                <>
                  {/* Spacious Pop-Up Card Grid */}
                  <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                    {engine.songs.map((song) => (
                      <SongCard
                        key={song.idx}
                        song={song}
                        activeFeature={engine.sortFeature}
                        isCurrentTrack={player.currentSong?.idx === song.idx}
                        isPlaying={player.isPlaying}
                        isFavorite={favs.isFavorite(song)}
                        onPlay={handlePlayFromGrid}
                        onToggleFavorite={favs.toggleFavorite}
                        onOpenDetail={handleOpenSongDetail}
                      />
                    ))}
                  </div>

                  {/* Flat Pagination Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#220C12] px-5 py-3.5 text-xs shadow-panel">
                    <span className="font-mono text-[#EBE0C2]/65">
                      Halaman{" "}
                      <strong className="text-[#EBE0C2]">{engine.page}</strong>{" "}
                      dari{" "}
                      <strong className="text-[#EBE0C2]">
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
                          scrollToSection("discover-section");
                        }}
                        className="inline-flex items-center gap-1 rounded-full bg-[#000000] px-4 py-2 font-bold text-[#EBE0C2] transition-colors hover:bg-[#430102] disabled:opacity-40"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                        Prev
                      </button>

                      <button
                        type="button"
                        disabled={engine.page >= totalPages}
                        onClick={() => {
                          engine.goToPage(engine.page + 1);
                          scrollToSection("discover-section");
                        }}
                        className="inline-flex items-center gap-1 rounded-full bg-[#EBE0C2] px-4 py-2 font-extrabold text-[#000000] transition-transform hover:scale-[1.03] disabled:opacity-40"
                      >
                        Next
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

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
                onOpenSongDetail={handleOpenSongDetail}
                onShuffleMixes={() => engine.shuffleRecommendedPlaylists(10)}
                onBuildFromFavorite={handleBuildPlaylistFromSong}
              />
            )}
          </div>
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
        onOpenDetail={handleOpenSongDetail}
      />

      {/* Sticky Bottom Audio Player */}
      <StickyPlayer
        currentSong={player.currentSong}
        isPlaying={player.isPlaying}
        isPreviewUnavailable={player.sourceMode === "unavailable"}
        currentTime={player.currentTime}
        duration={player.duration}
        volume={player.volume}
        isMuted={player.isMuted}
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
        onOpenCurrentDetail={() => {
          if (player.currentSong) handleOpenSongDetail(player.currentSong);
        }}
      />
    </div>
  );
}
