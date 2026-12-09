const imageUrlCache = new Map<string, string>();

export function buildFallbackSvgDataUrl(category?: string): string {
  const label = String(category || '¿Quién es?').replace(/[<>&"]/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#171F33"/>
        <stop offset="100%" stop-color="#0B1326"/>
      </linearGradient>
    </defs>
    <rect width="400" height="400" fill="url(#bg)"/>
    <circle cx="200" cy="145" r="58" fill="#31394D"/>
    <path d="M95 360 C100 265, 145 230, 200 230 C255 230, 300 265, 305 360 Z" fill="#31394D"/>
    <text x="200" y="165" text-anchor="middle" font-family="sans-serif" font-size="72" font-weight="bold" fill="#818CF8">?</text>
    <text x="200" y="380" text-anchor="middle" font-family="sans-serif" font-size="16" fill="#908FA0">${label}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Fetches the character portrait from Wikipedia REST summary API with caching
 * and an inline SVG fallback.
 */
export async function fetchCharacterImageUrl(
  id: string,
  wikiTitle: string,
  category?: string
): Promise<string> {
  const cached = imageUrlCache.get(id);
  if (cached) return cached;

  const endpoints = [
    `https://es.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(wikiTitle)}`,
    `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(wikiTitle)}`,
  ];

  for (const url of endpoints) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timer);
      if (!res.ok) continue;

      const data = await res.json();
      const rawUrl: string | undefined = data?.thumbnail?.source || data?.originalimage?.source;
      if (!rawUrl) continue;

      const resolvedUrl = rawUrl.includes('/330px-')
        ? rawUrl.replace('/330px-', '/640px-')
        : rawUrl;

      imageUrlCache.set(id, resolvedUrl);
      return resolvedUrl;
    } catch {
      // Try next endpoint
    }
  }

  const fallback = buildFallbackSvgDataUrl(category);
  imageUrlCache.set(id, fallback);
  return fallback;
}
