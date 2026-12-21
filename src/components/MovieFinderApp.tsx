"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";
import Navbar from "./Navbar";
import Banner from "./Banner";
import Row from "./Row";
import CustomModal from "./CustomModal";
import { CATEGORIES, searchMedia } from "@/lib/tmdb";
import { useWatchlist } from "@/hooks/useWatchlist";
import type { MediaFilter, MediaItem } from "@/types/tmdb";

const FILTER_OPTIONS: { id: MediaFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "movie", label: "Movies" },
  { id: "tv", label: "TV Series" },
];

export default function MovieFinderApp() {
  const [searchQuery, setSearchQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [searchResults, setSearchResults] = useState<MediaItem[]>([]);
  const [searchTotal, setSearchTotal] = useState(0);
  const [searchPage, setSearchPage] = useState(1);
  const [searchTotalPages, setSearchTotalPages] = useState(0);
  const [searching, setSearching] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchAttempt, setSearchAttempt] = useState(0);
  const [selectedMovie, setSelectedMovie] = useState<MediaItem | null>(null);
  const [showWatchlistOnly, setShowWatchlistOnly] = useState(false);
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>("all");
  const [pendingLoads, setPendingLoads] = useState(0);
  const [showTopBtn, setShowTopBtn] = useState(false);
  const immediateSearchRef = useRef(false);

  const { watchlist, isInWatchlist, toggleWatchlist, clearWatchlist } =
    useWatchlist();

  useEffect(() => {
    const onScroll = () => setShowTopBtn(window.scrollY > 480);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleLoadingChange = useCallback((isLoading: boolean) => {
    setPendingLoads((prev) => Math.max(0, prev + (isLoading ? 1 : -1)));
  }, []);

  const resetSearchState = useCallback(() => {
    setSubmittedQuery("");
    setSearchResults([]);
    setSearchTotal(0);
    setSearchPage(1);
    setSearchTotalPages(0);
    setSearchError(null);
    setSearching(false);
  }, []);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      immediateSearchRef.current = false;
      return;
    }

    const immediate = immediateSearchRef.current;
    immediateSearchRef.current = false;
    const delay = immediate ? 0 : 320;
    const controller = new AbortController();

    const timer = setTimeout(async () => {
      try {
        setSearching(true);
        setSearchError(null);
        setSubmittedQuery(trimmed);
        const data = await searchMedia(trimmed, 1, controller.signal);
        setSearchResults(data.results);
        setSearchTotal(data.totalResults);
        setSearchPage(1);
        setSearchTotalPages(data.totalPages);
      } catch (err) {
        if (err instanceof Error && err.name !== "AbortError") {
          setSearchError(
            "Search request failed. Check your connection and retry without losing your query."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setSearching(false);
        }
      }
    }, delay);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery, searchAttempt]);

  const handleLoadMoreSearch = useCallback(async () => {
    if (!submittedQuery || loadingMore || searchPage >= searchTotalPages) {
      return;
    }
    try {
      setLoadingMore(true);
      const nextPage = searchPage + 1;
      const data = await searchMedia(submittedQuery, nextPage);
      setSearchResults((prev) => {
        const seen = new Set(prev.map((m) => `${m.media_type}-${m.id}`));
        const unique = data.results.filter(
          (m) => !seen.has(`${m.media_type}-${m.id}`)
        );
        return [...prev, ...unique];
      });
      setSearchPage(nextPage);
    } catch {
      setSearchError("Could not load more results. Please try again.");
    } finally {
      setLoadingMore(false);
    }
  }, [submittedQuery, loadingMore, searchPage, searchTotalPages]);

  const handleSearchChange = useCallback(
    (val: string) => {
      setSearchQuery(val);
      if (showWatchlistOnly && val.trim()) {
        setShowWatchlistOnly(false);
      }
      if (!val.trim()) {
        resetSearchState();
      }
    },
    [showWatchlistOnly, resetSearchState]
  );

  const handleSearchSubmit = useCallback(
    (query: string) => {
      const trimmed = query.trim();
      if (!trimmed) return;
      setShowWatchlistOnly(false);
      if (submittedQuery === trimmed && !searchError && searchResults.length > 0) {
        return;
      }
      immediateSearchRef.current = true;
      setSearchAttempt((n) => n + 1);
    },
    [submittedQuery, searchError, searchResults.length]
  );

  const handleClearSearch = useCallback(() => {
    setSearchQuery("");
    resetSearchState();
  }, [resetSearchState]);

  const visibleCategories = useMemo(() => {
    if (mediaFilter === "all") return CATEGORIES;
    return CATEGORIES.filter(
      (cat) => cat.mediaType === "all" || cat.mediaType === mediaFilter
    );
  }, [mediaFilter]);

  const filteredSearchResults = useMemo(() => {
    if (mediaFilter === "all") return searchResults;
    return searchResults.filter((item) => item.media_type === mediaFilter);
  }, [searchResults, mediaFilter]);

  const isSearching = Boolean(submittedQuery);
  const progressScale = pendingLoads > 0 || searching ? 0.68 : 1;
  const progressOpacity = pendingLoads > 0 || searching ? 1 : 0;

  return (
    <div id="top" className="appShell">
      <div className="topProgressTrack" aria-hidden="true">
        <div
          className="topProgressBar"
          style={{
            transform: `scaleX(${progressScale})`,
            opacity: progressOpacity,
          }}
        />
      </div>

      <Navbar
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        onSearchSubmit={handleSearchSubmit}
        onClearSearch={handleClearSearch}
        watchlistCount={watchlist.length}
        showWatchlistOnly={showWatchlistOnly}
        onToggleWatchlistView={setShowWatchlistOnly}
      />

      <main className="mainContent">
        {!isSearching && !showWatchlistOnly && (
          <Banner
            onSelectMovie={setSelectedMovie}
            isInWatchlist={isInWatchlist}
            onToggleWatchlist={toggleWatchlist}
          />
        )}

        {!showWatchlistOnly && (
          <div className="filterBar" aria-label="Filter catalog">
            <div className="filterGroup" role="group" aria-label="Media type">
              {FILTER_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`filterPill ${
                    mediaFilter === opt.id ? "filterPill--active" : ""
                  }`}
                  aria-pressed={mediaFilter === opt.id}
                  onClick={() => setMediaFilter(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <span className="filterHint">
              Tip: press <kbd>/</kbd> to search
            </span>
          </div>
        )}

        {showWatchlistOnly ? (
          <Row
            id="watchlist"
            title="Saved Collection"
            items={watchlist}
            isGrid
            emptyMessage="Your saved list is empty. Select the bookmark icon on any film or series to collect it here."
            onSelectMovie={setSelectedMovie}
            isInWatchlist={isInWatchlist}
            onToggleWatchlist={toggleWatchlist}
            headerAction={
              watchlist.length > 0 ? (
                <button
                  type="button"
                  className="rowRetryBtn"
                  onClick={clearWatchlist}
                >
                  Clear All
                </button>
              ) : null
            }
          />
        ) : isSearching ? (
          <div>
            <Row
              id="search-results"
              title={`Results for "${submittedQuery}"`}
              items={filteredSearchResults}
              loading={searching}
              error={searchError}
              onRetry={() => setSearchAttempt((n) => n + 1)}
              countLabel={
                searchTotal > filteredSearchResults.length
                  ? `Showing ${filteredSearchResults.length} of ${searchTotal}`
                  : `${filteredSearchResults.length} found`
              }
              isGrid
              emptyMessage={`No matching titles found for "${submittedQuery}".`}
              onSelectMovie={setSelectedMovie}
              isInWatchlist={isInWatchlist}
              onToggleWatchlist={toggleWatchlist}
              headerAction={
                <button
                  type="button"
                  className="rowRetryBtn"
                  onClick={handleClearSearch}
                >
                  Clear Search
                </button>
              }
            />

            {!searching && !searchError && searchPage < searchTotalPages && (
              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  padding: "1.5rem 1rem 0",
                }}
              >
                <button
                  type="button"
                  className="rowRetryBtn"
                  onClick={handleLoadMoreSearch}
                  disabled={loadingMore}
                >
                  {loadingMore ? "Loading more..." : "Load More Results"}
                </button>
              </div>
            )}
          </div>
        ) : (
          visibleCategories.map((category) => (
            <Row
              key={category.id}
              id={category.id}
              title={category.title}
              fetchUrl={category.endpoint}
              onSelectMovie={setSelectedMovie}
              isInWatchlist={isInWatchlist}
              onToggleWatchlist={toggleWatchlist}
              onLoadingChange={handleLoadingChange}
            />
          ))
        )}
      </main>

      {showTopBtn && (
        <button
          type="button"
          className="backToTopBtn"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Scroll back to top"
          title="Back to top"
        >
          <ArrowUp size={17} />
        </button>
      )}

      <footer className="appFooter">
        <span>MovieFinder</span>
        <span>
          Powered by{" "}
          <a
            href="https://www.themoviedb.org/"
            target="_blank"
            rel="noreferrer"
          >
            TMDB
          </a>
        </span>
      </footer>

      <CustomModal
        movie={selectedMovie}
        onClose={() => setSelectedMovie(null)}
        onSelectMovie={setSelectedMovie}
        isSaved={selectedMovie ? isInWatchlist(selectedMovie.id) : false}
        onToggleWatchlist={toggleWatchlist}
      />
    </div>
  );
}
