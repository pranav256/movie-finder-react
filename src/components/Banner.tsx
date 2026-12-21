"use client";

import Image from "next/image";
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
      <section className="heroStage" aria-busy="true">
        <div className="heroGrid">
          <div className="heroPanel heroPanel--skeleton">
            <div className="skeletonLine skeletonLine--lg" />
            <div className="skeletonLine skeletonLine--md" />
          </div>
          <div className="heroMedia heroMedia--skeleton" />
        </div>
      </section>
    );
  }

  if (!movie) {
    return (
      <section className="heroMinimal">
        <h1 className="heroMinimalTitle">Browse</h1>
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
    <section className="heroStage">
      <div className="heroGrid">
        <div className="heroPanel">
          <div className="heroEdition">
            <span>Featured</span>
            {year && <span>{year}</span>}
            {rating && (
              <span className="heroRating">
                <Star size={12} fill="currentColor" />
                {rating}
              </span>
            )}
          </div>

          <h1 className="heroHeadline">{title}</h1>

          {movie.overview && (
            <p className="heroSubcopy">
              {movie.overview.length > 180
                ? `${movie.overview.slice(0, 177).trimEnd()}...`
                : movie.overview}
            </p>
          )}

          <div className="heroActions">
            <button
              type="button"
              className="heroBtn heroBtn--primary"
              onClick={() => onSelectMovie(movie)}
            >
              <Info size={16} />
              <span>Details</span>
            </button>

            <button
              type="button"
              className={`heroBtn heroBtn--secondary ${
                saved ? "heroBtn--saved" : ""
              }`}
              onClick={() => onToggleWatchlist(movie)}
            >
              {saved ? <Check size={16} /> : <Bookmark size={16} />}
              <span>{saved ? "Saved" : "Watchlist"}</span>
            </button>

            {pool.length > 1 && (
              <button
                type="button"
                className="heroBtn heroBtn--icon"
                onClick={handleShuffle}
                aria-label="Next featured title"
                title="Next featured title"
              >
                <Shuffle size={15} />
              </button>
            )}
          </div>
        </div>

        <figure className="heroMedia">
          {backdropUrl && (
            <Image
              className="heroStill"
              src={backdropUrl}
              alt={`${title} still frame`}
              width={1280}
              height={720}
              priority
              unoptimized
            />
          )}
        </figure>
      </div>
    </section>
  );
}
