"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Bookmark, ChevronDown, Search, X } from "lucide-react";
import { CATEGORIES } from "@/lib/tmdb";
import BrandLogo from "./BrandLogo";
import "./css/Navbar.css";

interface NavbarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit: (query: string) => void;
  onClearSearch: () => void;
  watchlistCount: number;
  showWatchlistOnly: boolean;
  onToggleWatchlistView: (next: boolean) => void;
}

export default function Navbar({
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onClearSearch,
  watchlistCount,
  showWatchlistOnly,
  onToggleWatchlistView,
}: NavbarProps) {
  const [genresOpen, setGenresOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    document.addEventListener("keydown", handleGlobalKey);
    return () => document.removeEventListener("keydown", handleGlobalKey);
  }, []);

  useEffect(() => {
    if (!genresOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setGenresOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setGenresOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [genresOpen]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onSearchSubmit(searchQuery);
  };

  const handleGenreSelect = (id: string) => {
    setGenresOpen(false);
    if (showWatchlistOnly) {
      onToggleWatchlistView(false);
    }
    requestAnimationFrame(() => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  };

  return (
    <header className="navbar">
      <div className="navbarInner">
        <a
          href="#top"
          className="brand"
          onClick={(e) => {
            e.preventDefault();
            onClearSearch();
            if (showWatchlistOnly) onToggleWatchlistView(false);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        >
          <BrandLogo />
        </a>

        <form className="searchForm" onSubmit={handleSubmit} role="search">
          <Search className="searchIcon" size={16} aria-hidden="true" />
          <input
            ref={searchInputRef}
            type="search"
            className="searchInput"
            placeholder="Search films & series..."
            aria-label="Search movies and TV shows"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          {searchQuery ? (
            <button
              type="button"
              className="searchClearBtn"
              onClick={onClearSearch}
              aria-label="Clear search"
            >
              <X size={15} />
            </button>
          ) : (
            <kbd className="searchKbd" aria-hidden="true">
              /
            </kbd>
          )}
        </form>

        <div className="navActions">
          <div className="genreDropdown" ref={dropdownRef}>
            <button
              type="button"
              className="navBtn"
              aria-expanded={genresOpen}
              aria-haspopup="true"
              onClick={() => setGenresOpen((prev) => !prev)}
            >
              <span>Index</span>
              <ChevronDown
                size={15}
                className={`chevron ${genresOpen ? "chevron--open" : ""}`}
              />
            </button>

            {genresOpen && (
              <div className="genreMenu" role="menu">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    role="menuitem"
                    className="genreMenuItem"
                    onClick={() => handleGenreSelect(cat.id)}
                  >
                    {cat.title}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            className={`navBtn ${showWatchlistOnly ? "navBtn--active" : ""}`}
            onClick={() => onToggleWatchlistView(!showWatchlistOnly)}
            aria-pressed={showWatchlistOnly}
          >
            <Bookmark size={15} />
            <span className="watchlistLabel">Saved</span>
            {watchlistCount > 0 && (
              <span className="watchlistBadge">{watchlistCount}</span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
