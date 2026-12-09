/**
 * Normalizes text for resilient name matching:
 * lowercase, removes diacritics/accents, strips punctuation, collapses whitespace.
 */
export function normalizeText(input: string): string {
  return String(input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
      }
    }
  }
  return dp[m][n];
}

function maxAllowedDistance(len: number): number {
  if (len >= 8) return 2;
  if (len >= 5) return 1;
  return 0;
}

/**
 * Checks whether a user's guess matches any accepted name/alias of a character,
 * handling lowercase, missing accents, missing spaces, and minor typos.
 */
export function isGuessMatch(guessRaw: string, acceptedNames: string[]): boolean {
  const guessNorm = normalizeText(guessRaw);
  if (!guessNorm || guessNorm.length < 2) return false;

  const guessCompact = guessNorm.replace(/\s+/g, '');

  for (const variant of acceptedNames) {
    const targetNorm = normalizeText(variant);
    if (!targetNorm) continue;

    // 1. Exact normalized match
    if (guessNorm === targetNorm) return true;

    // 2. Space-insensitive exact match (e.g. "sanmartin", "davinci")
    const targetCompact = targetNorm.replace(/\s+/g, '');
    if (guessCompact === targetCompact) return true;

    // 3. Fuzzy match against full variant and compact variant
    const maxDist = maxAllowedDistance(targetNorm.length);
    if (maxDist > 0) {
      if (levenshtein(guessNorm, targetNorm) <= maxDist) return true;
      if (levenshtein(guessCompact, targetCompact) <= maxDist) return true;
    }
  }

  return false;
}
