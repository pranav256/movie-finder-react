"use client";

import { useCallback, useEffect, useState } from "react";
import { Bookmark, Check, Info, Shuffle, Star } from "lucide-react";
import {
  CATEGORIES,
  fetchFromTmdb,
  getImageUrl,
  getMediaTitle,
  getMediaYear,
} from "@/lib/tmdb";
import type { MediaItem } from "@/types/tmdb";
import "./css/Banner.css";

interface BannerProps {
  onSelectMovie: (movie: MediaItem) => void;
  isInWatchlist: (id: number) => boolean;
  onToggleWatchlist: (movie: MediaItem) => void;
}

interface TmdbListResponse {
  results?: MediaItem[];
}

export default function Banner({
  onSelectMovie,
  isInWatchlist,
  onToggleWatchlist,
}: BannerProps) {
  const [pool, setPool] = useState<MediaItem[]>([]);
  const [movie, setMovie] = useState<MediaItem | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    async function loadFeatured() {
      try {
        setLoading(true);
        const featuredCategories = CATEGORIES.slice(0, 4);
        const chosen =
          featuredCategories[
            Math.floor(Math.random() * featuredCategories.length)
          ];
        const data = await fetchFromTmdb<TmdbListResponse>(
          chosen.endpoint,
          controller.signal
        );
        const valid = (data.results || []).filter((item) => item.backdrop_path);
        setPool(valid);
        if (valid.length > 0) {
          setMovie(valid[Math.floor(Math.random() * valid.length)]);
        }
      } catch (err) {
        if (err instanceof Error && err.name !== "AbortError") {
          setMovie(null);
        }
      } finally {
        setLoading(false);
      }
    }

    loadFeatured();
    return () => controller.abort();
  }, []);

  const handleShuffle = useCallback(() => {
    if (pool.length <= 1) return;
    setMovie((current) => {
      const candidates = pool.filter((item) => item.id !== current?.id);
      return (
        candidates[Math.floor(Math.random() * candidates.length)] || current
      );
    });
  }, [pool]);

  if (loading) {
    return (
      <section className="exhibitionHero" aria-busy="true">
        <div className="exhibitionCopy exhibitionCopy--skeleton">
          <div className="skeletonLine skeletonLine--sm" />
          <div className="skeletonLine skeletonLine--lg" />
          <div className="skeletonLine skeletonLine--md" />
        </div>
        <div className="exhibitionMedia exhibitionMedia--skeleton" />
      </section>
    );
  }

  if (!movie) {
    return (
      <section className="exhibitionHero exhibitionHero--compact">
        <div className="exhibitionCopy">
          <div className="exhibitionEdition">
            <span>EDITION 01</span>
            <span>EXHIBITION INDEX</span>
          </div>
          <h1 className="exhibitionTitle">Discover Films &amp; Series</h1>
          <p className="exhibitionDesc">
            Search the catalog, inspect ratings and cast, watch official
            trailers, and check where to stream legally in India.
          </p>
        </div>
        <div className="exhibitionStockPlate" aria-hidden="true">
          <div className="stockStripe stockStripe--top" />
          <div className="stockStripe stockStripe--bottom" />
          <span className="stockCode">35MM / DIGITAL INDEX</span>
        </div>
      </section>
    );
  }

  const backdropUrl = getImageUrl(movie.backdrop_path, "w1280");
  const title = getMediaTitle(movie);
  const year = getMediaYear(movie);
  const rating =
    typeof movie.vote_average === "number" && movie.vote_average > 0
      ? movie.vote_average.toFixed(1)
      : null;
  const saved = isInWatchlist(movie.id);

  return (
    <section className="exhibitionHero">
      <div className="exhibitionCopy">
        <div className="exhibitionEdition">
          <span>FEATURED SELECTION</span>
          {year && <span>{year}</span>}
          {rating && (
            <span className="exhibitionRating">
              <Star size={13} fill="currentColor" />
              {rating} / 10
            </span>
          )}
        </div>

        <h1 className="exhibitionTitle">{title}</h1>

        {movie.overview && (
          <p className="exhibitionDesc">
            {movie.overview.length > 200
              ? `${movie.overview.slice(0, 197).trimEnd()}...`
              : movie.overview}
          </p>
        )}

        <div className="exhibitionActions">
          <button
            type="button"
            className="exhibitionBtn exhibitionBtn--primary"
            onClick={() => onSelectMovie(movie)}
          >
            <Info size={16} />
            <span>Details &amp; Watch in India</span>
          </button>

          <button
            type="button"
            className={`exhibitionBtn exhibitionBtn--secondary ${
              saved ? "exhibitionBtn--saved" : ""
            }`}
            onClick={() => onToggleWatchlist(movie)}
          >
            {saved ? <Check size={16} /> : <Bookmark size={16} />}
            <span>{saved ? "Saved" : "Save"}</span>
          </button>

          {pool.length > 1 && (
            <button
              type="button"
              className="exhibitionBtn exhibitionBtn--icon"
              onClick={handleShuffle}
              aria-label="Next featured film"
              title="Next featured film"
            >
              <Shuffle size={15} />
            </button>
          )}
        </div>
      </div>

      <figure className="exhibitionMedia">
        {backdropUrl && (
          <img
            className="exhibitionStill"
            src={backdropUrl}
            alt={`${title} still frame`}
          />
        )}
      </figure>
    </section>
  );
}
