"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { MediaItem } from "@/types/tmdb";

const STORAGE_KEY = "moviefinder_watchlist_v1";
const EMPTY_WATCHLIST: MediaItem[] = [];
const listeners = new Set<() => void>();

let cachedRaw: string | null | undefined;
let cachedList: MediaItem[] = EMPTY_WATCHLIST;

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

function getSnapshot(): MediaItem[] {
  if (typeof window === "undefined") return EMPTY_WATCHLIST;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedList;
    cachedRaw = raw;
    if (!raw) {
      cachedList = EMPTY_WATCHLIST;
      return cachedList;
    }
    const parsed: unknown = JSON.parse(raw);
    cachedList = Array.isArray(parsed)
      ? (parsed as MediaItem[])
      : EMPTY_WATCHLIST;
    return cachedList;
  } catch {
    return EMPTY_WATCHLIST;
  }
}

function getServerSnapshot(): MediaItem[] {
  return EMPTY_WATCHLIST;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (typeof window === "undefined") {
    return () => listeners.delete(listener);
  }
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === STORAGE_KEY) {
      cachedRaw = undefined;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function writeWatchlist(next: MediaItem[]) {
  if (typeof window === "undefined") return;
  try {
    const raw = JSON.stringify(next);
    cachedRaw = raw;
    cachedList = next;
    window.localStorage.setItem(STORAGE_KEY, raw);
    notifyListeners();
  } catch {
    // Ignore storage quota errors
  }
}

export function useWatchlist() {
  const watchlist = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  const isInWatchlist = useCallback(
    (id: number) => watchlist.some((item) => item.id === id),
    [watchlist]
  );

  const toggleWatchlist = useCallback((movie: MediaItem) => {
    if (!movie?.id) return;
    const prev = getSnapshot();
    const exists = prev.some((item) => item.id === movie.id);
    if (exists) {
      writeWatchlist(prev.filter((item) => item.id !== movie.id));
      return;
    }
    writeWatchlist([
      {
        id: movie.id,
        title: movie.title,
        name: movie.name,
        original_name: movie.original_name,
        poster_path: movie.poster_path,
        backdrop_path: movie.backdrop_path,
        overview: movie.overview,
        release_date: movie.release_date,
        first_air_date: movie.first_air_date,
        vote_average: movie.vote_average,
        media_type:
          movie.media_type || (movie.first_air_date ? "tv" : "movie"),
      },
      ...prev,
    ]);
  }, []);

  const clearWatchlist = useCallback(() => {
    writeWatchlist([]);
  }, []);

  return { watchlist, isInWatchlist, toggleWatchlist, clearWatchlist };
}
