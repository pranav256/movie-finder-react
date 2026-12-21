"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import Card from "./Card";
import { fetchFromTmdb } from "@/lib/tmdb";
import type { MediaItem } from "@/types/tmdb";
import "./css/Row.css";

interface RowProps {
  id: string;
  title: string;
  fetchUrl?: string;
  items?: MediaItem[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  countLabel?: string;
  isGrid?: boolean;
  emptyMessage?: string;
  onSelectMovie: (movie: MediaItem) => void;
  isInWatchlist: (id: number) => boolean;
  onToggleWatchlist: (movie: MediaItem) => void;
  onLoadingChange?: (isLoading: boolean) => void;
  headerAction?: ReactNode;
}

interface TmdbRowResponse {
  results?: MediaItem[];
}

export default function Row({
  id,
  title,
  fetchUrl,
  items,
  loading: loadingProp = false,
  error: errorProp = null,
  onRetry,
  countLabel,
  isGrid = false,
  emptyMessage = "Nothing to show here yet.",
  onSelectMovie,
  isInWatchlist,
  onToggleWatchlist,
  onLoadingChange,
  headerAction,
}: RowProps) {
  const [movies, setMovies] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(Boolean(fetchUrl));
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!fetchUrl) return;
    const controller = new AbortController();

    async function loadRow() {
      try {
        setLoading(true);
        setError(null);
        onLoadingChange?.(true);
        const data = await fetchFromTmdb<TmdbRowResponse>(
          fetchUrl!,
          controller.signal
        );
        setMovies(data.results || []);
      } catch (err) {
        if (err instanceof Error && err.name !== "AbortError") {
          setError("Could not load titles. Check your connection and retry.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
        onLoadingChange?.(false);
      }
    }

    loadRow();
    return () => controller.abort();
  }, [fetchUrl, retryCount, onLoadingChange]);

  const scrollTrack = (direction: number) => {
    const el = trackRef.current;
    if (!el) return;
    const offset = Math.max(el.clientWidth * 0.8, 320);
    el.scrollBy({ left: direction * offset, behavior: "smooth" });
  };

  const displayMovies = items ?? movies;
  const isLoading = loadingProp || (Boolean(fetchUrl) && loading);
  const activeError = errorProp ?? error;

  return (
    <section id={id} className="rowSection">
      <div className="rowHeader">
        <div className="rowHeadingGroup">
          <h2 className="rowTitle">{title}</h2>
          {!isLoading && !activeError && (
            <span className="rowCount">
              {countLabel || `${displayMovies.length}`}
            </span>
          )}
        </div>

        <div className="rowHeaderActions">
          {headerAction}
          {!isGrid && !isLoading && !activeError && displayMovies.length > 0 && (
            <div className="rowNavButtons">
              <button
                type="button"
                className="rowNavBtn"
                onClick={() => scrollTrack(-1)}
                aria-label={`Scroll ${title} left`}
              >
                <ChevronLeft size={17} />
              </button>
              <button
                type="button"
                className="rowNavBtn"
                onClick={() => scrollTrack(1)}
                aria-label={`Scroll ${title} right`}
              >
                <ChevronRight size={17} />
              </button>
            </div>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className={isGrid ? "rowGrid" : "rowTrack"}>
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="cardSkeleton" aria-hidden="true" />
          ))}
        </div>
      ) : activeError ? (
        <div className="rowStateBox" role="alert">
          <p>{activeError}</p>
          <button
            type="button"
            className="rowRetryBtn"
            onClick={() =>
              onRetry ? onRetry() : setRetryCount((c) => c + 1)
            }
          >
            <RefreshCw size={14} />
            Retry
          </button>
        </div>
      ) : displayMovies.length === 0 ? (
        <div className="rowStateBox">
          <p>{emptyMessage}</p>
        </div>
      ) : (
        <div ref={trackRef} className={isGrid ? "rowGrid" : "rowTrack"}>
          {displayMovies.map((movie) => (
            <Card
              key={`${movie.media_type || "m"}-${movie.id}`}
              movie={movie}
              onSelect={onSelectMovie}
              isSaved={isInWatchlist(movie.id)}
              onToggleWatchlist={onToggleWatchlist}
            />
          ))}
        </div>
      )}
    </section>
  );
}
