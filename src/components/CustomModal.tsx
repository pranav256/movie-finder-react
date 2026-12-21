"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import {
  Bookmark,
  Calendar,
  Check,
  Clock,
  ExternalLink,
  Film,
  Play,
  Star,
  Tv,
  X,
} from "lucide-react";
import {
  DEFAULT_WATCH_REGION,
  PRIORITY_WATCH_REGIONS,
  fetchMediaDetails,
  fetchWatchProviders,
  formatRegionName,
  getImageUrl,
  getMediaTitle,
  getMediaYear,
  getRatingTone,
  inferMediaType,
  isSafeHttpUrl,
} from "@/lib/tmdb";
import type {
  MediaDetails,
  MediaItem,
  WatchProvider,
  WatchProvidersRegion,
} from "@/types/tmdb";
import "./css/Modal.css";

interface ProviderGroupProps {
  label: string;
  list?: WatchProvider[];
}

function ProviderGroup({ label, list }: ProviderGroupProps) {
  if (!Array.isArray(list) || list.length === 0) return null;
  return (
    <div className="providerGroup">
      <span className="providerGroupLabel">{label}</span>
      <div className="providerChips">
        {list.map((p) => {
          const logo = getImageUrl(p.logo_path, "w92");
          return (
            <span key={p.provider_id} className="providerChip">
              {logo && (
                <Image
                  className="providerLogo"
                  src={logo}
                  alt=""
                  width={20}
                  height={20}
                  unoptimized
                />
              )}
              <span>{p.provider_name}</span>
            </span>
          );
        })}
      </div>
    </div>
  );
}

interface CustomModalProps {
  movie: MediaItem | null;
  onClose: () => void;
  onSelectMovie: (movie: MediaItem) => void;
  isSaved: boolean;
  onToggleWatchlist: (movie: MediaItem) => void;
}

interface ModalDialogProps {
  movie: MediaItem;
  onClose: () => void;
  onSelectMovie: (movie: MediaItem) => void;
  isSaved: boolean;
  onToggleWatchlist: (movie: MediaItem) => void;
  region: string;
  onRegionChange: (region: string) => void;
}

function ModalDialog({
  movie,
  onClose,
  onSelectMovie,
  isSaved,
  onToggleWatchlist,
  region,
  onRegionChange,
}: ModalDialogProps) {
  const [details, setDetails] = useState<MediaDetails | null>(null);
  const [providersByRegion, setProvidersByRegion] = useState<
    Record<string, WatchProvidersRegion>
  >({});
  const [providersLoading, setProvidersLoading] = useState(true);
  const [showTrailer, setShowTrailer] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const mediaType = inferMediaType(movie);

    fetchMediaDetails(movie.id, mediaType, controller.signal)
      .then((data) => setDetails(data))
      .catch((err) => {
        if (err instanceof Error && err.name !== "AbortError") {
          setDetails(null);
        }
      });

    fetchWatchProviders(movie.id, mediaType, controller.signal)
      .then((data) => setProvidersByRegion(data))
      .catch(() => setProvidersByRegion({}))
      .finally(() => {
        if (!controller.signal.aborted) {
          setProvidersLoading(false);
        }
      });

    return () => controller.abort();
  }, [movie]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  const regionOptions = useMemo(() => {
    const available = Object.keys(providersByRegion).filter((code) => {
      const entry = providersByRegion[code];
      return Boolean(
        entry?.flatrate?.length || entry?.rent?.length || entry?.buy?.length
      );
    });
    const combined = new Set<string>([
      region,
      ...PRIORITY_WATCH_REGIONS.filter((c) => available.includes(c)),
      ...available.sort(),
    ]);
    return Array.from(combined);
  }, [providersByRegion, region]);

  const active: MediaItem = details || movie;
  const title = getMediaTitle(active);
  const year = getMediaYear(active);
  const backdropUrl = getImageUrl(active.backdrop_path, "w1280");
  const posterUrl = getImageUrl(active.poster_path, "w500");
  const hasRating =
    typeof active.vote_average === "number" && active.vote_average > 0;
  const ratingText = hasRating ? active.vote_average!.toFixed(1) : "NR";
  const tone = getRatingTone(active.vote_average);

  const runtime =
    details?.runtime ||
    (Array.isArray(details?.episode_run_time)
      ? details.episode_run_time[0]
      : null);

  const genres = Array.isArray(details?.genres) ? details.genres : [];
  const cast = Array.isArray(details?.credits?.cast)
    ? details.credits.cast.slice(0, 6)
    : [];
  const recommendations = Array.isArray(details?.recommendations?.results)
    ? details.recommendations.results.slice(0, 6)
    : [];

  const trailer = Array.isArray(details?.videos?.results)
    ? details.videos.results.find(
        (v) =>
          v.site === "YouTube" &&
          (v.type === "Trailer" || v.type === "Teaser")
      )
    : null;

  const activeProviders = providersByRegion[region] || null;
  const hasAnyProvider =
    activeProviders &&
    (activeProviders.flatrate?.length ||
      activeProviders.rent?.length ||
      activeProviders.buy?.length);

  return (
    <div
      className="modalBackdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modalTitle"
    >
      <div className="modalPanel" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="modalCloseBtn"
          onClick={onClose}
          aria-label="Close modal"
        >
          <X size={18} />
        </button>

        {showTrailer && trailer ? (
          <div className="modalTrailerWrap">
            <iframe
              className="modalTrailerFrame"
              src={`https://www.youtube.com/embed/${trailer.key}?autoplay=1`}
              title={`${title} Trailer`}
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          backdropUrl && (
            <div
              className="modalHero"
              style={{ backgroundImage: `url("${backdropUrl}")` }}
            />
          )
        )}

        <div className="modalBody">
          <div className="modalPosterCol">
            {posterUrl ? (
              <Image
                className="modalPoster"
                src={posterUrl}
                alt={title}
                width={500}
                height={750}
                unoptimized
              />
            ) : (
              <div className="modalPosterFallback">
                <Film size={32} />
              </div>
            )}
          </div>

          <div className="modalInfoCol">
            <h2 id="modalTitle" className="modalTitle">
              {title}
            </h2>

            {details?.tagline && (
              <p className="modalTagline">{details.tagline}</p>
            )}

            <div className="modalStats">
              <span className={`modalRating modalRating--${tone}`}>
                <Star size={14} fill="currentColor" />
                {ratingText} / 10
              </span>

              {year && (
                <span className="modalStatItem">
                  <Calendar size={14} />
                  {year}
                </span>
              )}

              {runtime && runtime > 0 ? (
                <span className="modalStatItem">
                  <Clock size={14} />
                  {runtime} min
                </span>
              ) : null}
            </div>

            {genres.length > 0 && (
              <div className="modalGenres">
                {genres.map((g) => (
                  <span key={g.id} className="modalGenreChip">
                    {g.name}
                  </span>
                ))}
              </div>
            )}

            <p className="modalOverview">
              {active.overview || "No synopsis available for this title."}
            </p>

            <div className="modalActions">
              {trailer && (
                <button
                  type="button"
                  className="modalBtn modalBtn--primary"
                  onClick={() => setShowTrailer((prev) => !prev)}
                >
                  <Play size={15} fill="currentColor" />
                  <span>{showTrailer ? "Hide Trailer" : "Watch Trailer"}</span>
                </button>
              )}

              <button
                type="button"
                className={`modalBtn modalBtn--secondary ${
                  isSaved ? "modalBtn--saved" : ""
                }`}
                onClick={() => onToggleWatchlist(movie)}
              >
                {isSaved ? <Check size={15} /> : <Bookmark size={15} />}
                <span>{isSaved ? "Saved" : "Save to Watchlist"}</span>
              </button>
            </div>

            <div className="modalSectionBlock">
              <div className="modalSectionHeader">
                <h3 className="modalSectionHeading">
                  <Tv size={14} />
                  Where to Watch
                </h3>
                <div className="modalSectionHeaderRight">
                  <select
                    className="providerRegionSelect"
                    aria-label="Watch provider region"
                    value={region}
                    onChange={(e) => onRegionChange(e.target.value)}
                  >
                    {regionOptions.map((code) => (
                      <option key={code} value={code}>
                        {formatRegionName(code)} ({code})
                      </option>
                    ))}
                  </select>
                  {isSafeHttpUrl(activeProviders?.link) && (
                    <a
                      href={activeProviders!.link}
                      target="_blank"
                      rel="noreferrer"
                      className="providerExternalLink"
                    >
                      <span>Official Links</span>
                      <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              </div>

              {providersLoading ? (
                <p className="providerStatusText">Checking availability...</p>
              ) : hasAnyProvider ? (
                <div className="providerGroups">
                  <ProviderGroup
                    label="Stream"
                    list={activeProviders?.flatrate}
                  />
                  <ProviderGroup label="Rent" list={activeProviders?.rent} />
                  <ProviderGroup label="Buy" list={activeProviders?.buy} />
                </div>
              ) : (
                <p className="providerStatusText">
                  No streaming or rental providers listed on TMDB for{" "}
                  {formatRegionName(region)}.
                </p>
              )}
            </div>

            {cast.length > 0 && (
              <div className="modalSectionBlock">
                <h3 className="modalSectionHeading">Top Cast</h3>
                <div className="modalCastList">
                  {cast.map((person) => (
                    <span key={person.id} className="modalCastChip">
                      {person.name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {recommendations.length > 0 && (
              <div className="modalSectionBlock">
                <h3 className="modalSectionHeading">Similar Titles</h3>
                <div className="modalCastList">
                  {recommendations.map((rec) => (
                    <button
                      key={rec.id}
                      type="button"
                      className="modalRecBtn"
                      onClick={() => onSelectMovie(rec)}
                    >
                      {getMediaTitle(rec)}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CustomModal({
  movie,
  onClose,
  onSelectMovie,
  isSaved,
  onToggleWatchlist,
}: CustomModalProps) {
  const [region, setRegion] = useState(DEFAULT_WATCH_REGION);

  if (!movie) return null;

  return (
    <ModalDialog
      key={`${inferMediaType(movie)}-${movie.id}`}
      movie={movie}
      onClose={onClose}
      onSelectMovie={onSelectMovie}
      isSaved={isSaved}
      onToggleWatchlist={onToggleWatchlist}
      region={region}
      onRegionChange={setRegion}
    />
  );
}
