import type {
  GenreCategory,
  MediaDetails,
  MediaItem,
  MediaType,
  SearchResult,
  WatchProvidersRegion,
} from "@/types/tmdb";

const IMAGE_BASE_URL = "https://image.tmdb.org/t/p";

export const CATEGORIES: GenreCategory[] = [
  {
    id: "trending",
    title: "Trending Now",
    endpoint: "/trending/all/week?language=en-US",
    mediaType: "all",
  },
  {
    id: "netflix-originals",
    title: "Netflix Originals",
    endpoint: "/discover/tv?with_networks=213",
    mediaType: "tv",
  },
  {
    id: "top-rated",
    title: "Top Rated",
    endpoint: "/movie/top_rated?language=en-US",
    mediaType: "movie",
  },
  {
    id: "action",
    title: "Action",
    endpoint: "/discover/movie?with_genres=28",
    mediaType: "movie",
  },
  {
    id: "sci-fi",
    title: "Sci-Fi",
    endpoint: "/discover/movie?with_genres=878",
    mediaType: "movie",
  },
  {
    id: "thriller",
    title: "Thriller",
    endpoint: "/discover/movie?with_genres=53",
    mediaType: "movie",
  },
  {
    id: "comedy",
    title: "Comedy",
    endpoint: "/discover/movie?with_genres=35",
    mediaType: "movie",
  },
  {
    id: "horror",
    title: "Horror",
    endpoint: "/discover/movie?with_genres=27",
    mediaType: "movie",
  },
  {
    id: "mystery",
    title: "Mystery",
    endpoint: "/discover/movie?with_genres=9648",
    mediaType: "movie",
  },
  {
    id: "animation",
    title: "Animation",
    endpoint: "/discover/movie?with_genres=16",
    mediaType: "movie",
  },
  {
    id: "crime",
    title: "Crime",
    endpoint: "/discover/movie?with_genres=80",
    mediaType: "movie",
  },
  {
    id: "drama",
    title: "Drama",
    endpoint: "/discover/movie?with_genres=18",
    mediaType: "movie",
  },
  {
    id: "adventure",
    title: "Adventure",
    endpoint: "/discover/movie?with_genres=12",
    mediaType: "movie",
  },
  {
    id: "fantasy",
    title: "Fantasy",
    endpoint: "/discover/movie?with_genres=14",
    mediaType: "movie",
  },
  {
    id: "romance",
    title: "Romance",
    endpoint: "/discover/movie?with_genres=10749",
    mediaType: "movie",
  },
  {
    id: "family",
    title: "Family",
    endpoint: "/discover/movie?with_genres=10751",
    mediaType: "movie",
  },
  {
    id: "history",
    title: "History",
    endpoint: "/discover/movie?with_genres=36",
    mediaType: "movie",
  },
  {
    id: "war",
    title: "War",
    endpoint: "/discover/movie?with_genres=10752",
    mediaType: "movie",
  },
];

export function getImageUrl(
  path?: string | null,
  size: "w92" | "w342" | "w500" | "w1280" = "w500"
): string | null {
  if (!path) return null;
  return `${IMAGE_BASE_URL}/${size}${path}`;
}

export function getMediaTitle(item?: MediaItem | null): string {
  return item?.title || item?.name || item?.original_name || "Untitled";
}

export function getMediaYear(item?: MediaItem | null): string {
  const date = item?.release_date || item?.first_air_date;
  if (!date || typeof date !== "string") return "";
  return date.slice(0, 4);
}

export function inferMediaType(item?: MediaItem | null): MediaType {
  if (item?.media_type === "tv") return "tv";
  if (item?.media_type === "movie") return "movie";
  return item?.first_air_date && !item?.release_date ? "tv" : "movie";
}

export function getRatingTone(
  vote?: number
): "high" | "mid" | "low" | "neutral" {
  if (typeof vote !== "number" || vote <= 0) return "neutral";
  if (vote >= 7.5) return "high";
  if (vote >= 5.5) return "mid";
  return "low";
}

export async function fetchFromTmdb<T>(
  endpoint: string,
  signal?: AbortSignal
): Promise<T> {
  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => timeoutController.abort(), 8500);
  const onParentAbort = () => timeoutController.abort();

  if (signal) {
    if (signal.aborted) {
      clearTimeout(timeoutId);
      throw new DOMException("Aborted", "AbortError");
    }
    signal.addEventListener("abort", onParentAbort, { once: true });
  }

  try {
    const response = await fetch(
      `/api/tmdb?path=${encodeURIComponent(endpoint)}`,
      { signal: timeoutController.signal }
    );
    if (!response.ok) {
      throw new Error(`TMDB request failed (${response.status})`);
    }
    return (await response.json()) as T;
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError" && !signal?.aborted) {
      throw new Error("TMDB request timed out");
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener("abort", onParentAbort);
  }
}

interface RawSearchResponse {
  results?: MediaItem[];
  total_results?: number;
  total_pages?: number;
}

export async function searchMedia(
  query: string,
  page = 1,
  signal?: AbortSignal
): Promise<SearchResult> {
  const trimmed = query.trim();
  if (!trimmed) return { results: [], totalResults: 0, totalPages: 0 };
  const endpoint = `/search/multi?language=en-US&query=${encodeURIComponent(
    trimmed
  )}&page=${page}&include_adult=false`;
  const data = await fetchFromTmdb<RawSearchResponse>(endpoint, signal);
  const results = (data.results || []).filter(
    (item) => item.media_type === "movie" || item.media_type === "tv"
  );
  return {
    results,
    totalResults: data.total_results || results.length,
    totalPages: data.total_pages || 1,
  };
}

export async function fetchMediaDetails(
  id: number,
  mediaType: MediaType = "movie",
  signal?: AbortSignal
): Promise<MediaDetails> {
  const endpoint = `/${mediaType}/${id}?language=en-US&append_to_response=videos,credits,recommendations`;
  try {
    return await fetchFromTmdb<MediaDetails>(endpoint, signal);
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") throw err;
    const fallbackType: MediaType = mediaType === "movie" ? "tv" : "movie";
    return fetchFromTmdb<MediaDetails>(
      `/${fallbackType}/${id}?language=en-US&append_to_response=videos,credits,recommendations`,
      signal
    );
  }
}

interface RawProvidersResponse {
  results?: Record<string, WatchProvidersRegion>;
}

export const DEFAULT_WATCH_REGION = "IN";
export const PRIORITY_WATCH_REGIONS = [
  "IN",
  "US",
  "GB",
  "CA",
  "AU",
  "DE",
  "FR",
  "JP",
];

let regionDisplayNames: Intl.DisplayNames | null = null;

export function formatRegionName(code: string): string {
  try {
    if (!regionDisplayNames) {
      regionDisplayNames = new Intl.DisplayNames(["en"], { type: "region" });
    }
    return regionDisplayNames.of(code) || code;
  } catch {
    return code;
  }
}

export function isSafeHttpUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export async function fetchWatchProviders(
  id: number,
  mediaType: MediaType = "movie",
  signal?: AbortSignal
): Promise<Record<string, WatchProvidersRegion>> {
  try {
    const data = await fetchFromTmdb<RawProvidersResponse>(
      `/${mediaType}/${id}/watch/providers`,
      signal
    );
    return data.results || {};
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") throw err;
    const fallbackType: MediaType = mediaType === "movie" ? "tv" : "movie";
    try {
      const data = await fetchFromTmdb<RawProvidersResponse>(
        `/${fallbackType}/${id}/watch/providers`,
        signal
      );
      return data.results || {};
    } catch {
      return {};
    }
  }
}
