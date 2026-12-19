import { NextRequest, NextResponse } from "next/server";

const TMDB_BASE_URL = "https://api.themoviedb.org/3";
const API_KEY =
  process.env.TMDB_API_KEY || "3fd2be6f0c70a2a598f084ddfb75487c";

const ALLOWED_PREFIXES = [
  "/trending/",
  "/discover/",
  "/movie/",
  "/tv/",
  "/search/multi",
];

export async function GET(request: NextRequest) {
  const path = request.nextUrl.searchParams.get("path");

  if (
    !path ||
    !path.startsWith("/") ||
    !ALLOWED_PREFIXES.some((prefix) => path.startsWith(prefix))
  ) {
    return NextResponse.json(
      { error: "Invalid TMDB endpoint path" },
      { status: 400 }
    );
  }

  const separator = path.includes("?") ? "&" : "?";
  const targetUrl = `${TMDB_BASE_URL}${path}${separator}api_key=${API_KEY}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 7000);

  try {
    const upstream = await fetch(targetUrl, {
      signal: controller.signal,
      next: { revalidate: 1800 },
    });

    if (!upstream.ok) {
      return NextResponse.json(
        { error: `TMDB upstream returned ${upstream.status}` },
        { status: upstream.status }
      );
    }

    const data: unknown = await upstream.json();
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600",
      },
    });
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === "AbortError";
    return NextResponse.json(
      {
        error: isTimeout
          ? "TMDB request timed out"
          : "Failed to reach TMDB upstream",
      },
      { status: isTimeout ? 504 : 502 }
    );
  } finally {
    clearTimeout(timeoutId);
  }
}
