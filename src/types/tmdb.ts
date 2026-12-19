export type MediaType = "movie" | "tv";

export type MediaFilter = "all" | MediaType;

export interface MediaItem {
  id: number;
  title?: string;
  name?: string;
  original_name?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  overview?: string;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
  media_type?: MediaType | string;
}

export interface Genre {
  id: number;
  name: string;
}

export interface VideoItem {
  id: string;
  key: string;
  name: string;
  site: string;
  type: string;
}

export interface CastMember {
  id: number;
  name: string;
  character?: string;
  profile_path?: string | null;
}

export interface MediaDetails extends MediaItem {
  tagline?: string;
  runtime?: number | null;
  episode_run_time?: number[];
  genres?: Genre[];
  videos?: {
    results?: VideoItem[];
  };
  credits?: {
    cast?: CastMember[];
  };
  recommendations?: {
    results?: MediaItem[];
  };
}

export interface WatchProvider {
  provider_id: number;
  provider_name: string;
  logo_path?: string | null;
}

export interface WatchProvidersRegion {
  link?: string;
  flatrate?: WatchProvider[];
  rent?: WatchProvider[];
  buy?: WatchProvider[];
}

export interface GenreCategory {
  id: string;
  title: string;
  endpoint: string;
  mediaType: MediaFilter;
}

export interface SearchResult {
  results: MediaItem[];
  totalResults: number;
  totalPages: number;
}
