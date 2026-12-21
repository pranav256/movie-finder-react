import { NextRequest, NextResponse } from "next/server";

const TMDB_BASE_URL = "https://api.themoviedb.org/3";

const ALLOWED_PATH_PATTERNS = [
  /^\/trending\/(all|movie|tv)\/(day|week)$/,
  /^\/discover\/(movie|tv)$/,
  /^\/movie\/(top_rated|[1-9]\d*(?:\/watch\/providers)?)$/,
  /^\/tv\/(top_rated|[1-9]\d*(?:\/watch\/providers)?)$/,
  /^\/search\/multi$/,
];

function buildTmdbTargetUrl(rawPath: string | null, apiKey: string): string | null {
  if (
    !rawPath ||
    !rawPath.startsWith("/") ||
    rawPath.startsWith("//") ||
    /[\\@\r\n\0]/.test(rawPath)
  ) {
    return null;
  }

  const [rawPathname] = rawPath.split(/[?#]/, 1);
  let decodedPathname: string;
  try {
    decodedPathname = decodeURIComponent(rawPathname);
  } catch {
    return null;
  }

  if (
    decodedPathname.includes("\\") ||
    decodedPathname
      .split("/")
      .some((segment) => segment === "." || segment === "..")
  ) {
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(rawPath, "https://api.themoviedb.org");
  } catch {
    return null;
  }

  if (
    parsed.origin !== "https://api.themoviedb.org" ||
    parsed.hash !== "" ||
    !ALLOWED_PATH_PATTERNS.some((pattern) => pattern.test(parsed.pathname))
  ) {
    return null;
  }

  const query = new URLSearchParams();
  parsed.searchParams.forEach((value, key) => {
    if (key.toLowerCase() !== "api_key") {
      query.append(key, value);
    }
  });
  query.set("api_key", apiKey);

  return `${TMDB_BASE_URL}${parsed.pathname}?${query.toString()}`;
}

export async function GET(request: NextRequest) {
  const apiKey = process.env.TMDB_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      { error: "Server configuration error: TMDB_API_KEY is not configured" },
      { status: 500 }
    );
  }

  const targetUrl = buildTmdbTargetUrl(
    request.nextUrl.searchParams.get("path"),
    apiKey
  );

  if (!targetUrl) {
    return NextResponse.json(
      { error: "Invalid TMDB endpoint path" },
      { status: 400 }
    );
  }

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
