"use client";

import Image from "next/image";
import { Bookmark, Check, Film, Star } from "lucide-react";
import {
  getImageUrl,
  getMediaTitle,
  getMediaYear,
  getRatingTone,
} from "@/lib/tmdb";
import type { MediaItem } from "@/types/tmdb";
import "./css/Card.css";

interface CardProps {
  movie: MediaItem;
  onSelect: (movie: MediaItem) => void;
  isSaved: boolean;
  onToggleWatchlist: (movie: MediaItem) => void;
}

export default function Card({
  movie,
  onSelect,
  isSaved,
  onToggleWatchlist,
}: CardProps) {
  const title = getMediaTitle(movie);
  const year = getMediaYear(movie);
  const posterUrl = getImageUrl(movie.poster_path, "w342");
  const hasRating =
    typeof movie.vote_average === "number" && movie.vote_average > 0;
  const ratingText = hasRating ? movie.vote_average!.toFixed(1) : "NR";
  const tone = getRatingTone(movie.vote_average);

  return (
    <article className="printCard">
      <button
        type="button"
        className="printPosterBtn"
        onClick={() => onSelect(movie)}
        aria-label={`View details for ${title}`}
      >
        {posterUrl ? (
          <Image
            className="printPoster"
            src={posterUrl}
            alt={title}
            width={342}
            height={513}
            loading="lazy"
            unoptimized
          />
        ) : (
          <div className="printFallback" aria-hidden="true">
            <Film size={26} />
            <span>No Poster</span>
          </div>
        )}
      </button>

      <div className="printMeta">
        <div className="printMetaTop">
          <h3 className="printTitle" title={title}>
            {title}
          </h3>
          <button
            type="button"
            className={`printSaveBtn ${isSaved ? "printSaveBtn--saved" : ""}`}
            onClick={() => onToggleWatchlist(movie)}
            aria-label={
              isSaved
                ? `Remove ${title} from watchlist`
                : `Add ${title} to watchlist`
            }
            title={isSaved ? "Remove from watchlist" : "Add to watchlist"}
          >
            {isSaved ? <Check size={13} /> : <Bookmark size={13} />}
          </button>
        </div>

        <div className="printMetaBottom">
          <span className={`printRating printRating--${tone}`}>
            <Star size={11} fill="currentColor" />
            {ratingText}
          </span>
          {year && <span className="printYear">{year}</span>}
        </div>
      </div>
    </article>
  );
}
