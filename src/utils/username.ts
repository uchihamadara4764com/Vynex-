export function normalizeUsername(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/[^a-z0-9._]/g, '')
    .slice(0, 24);
}

export type UsernameStatus =
  | { state: 'empty' }
  | { state: 'too_short' }
  | { state: 'taken'; normalized: string; suggestions: string[] }
  | { state: 'available'; normalized: string };

export function checkUsernameAvailability(
  rawInput: string,
  takenHandles: string[],
  currentOwnHandle?: string
): UsernameStatus {
  const normalized = normalizeUsername(rawInput);
  if (!normalized) return { state: 'empty' };
  if (normalized.length < 3) return { state: 'too_short' };

  const ownNorm = currentOwnHandle ? normalizeUsername(currentOwnHandle) : '';
  const takenSet = new Set(
    takenHandles
      .map((h) => normalizeUsername(h))
      .filter((h) => h && h !== ownNorm)
  );

  if (!takenSet.has(normalized)) {
    return { state: 'available', normalized };
  }

  // Generate 3 unique available suggestions
  const candidates = [
    `${normalized}_26`,
    `${normalized}.official`,
    `${normalized}01`,
    `${normalized}_hq`,
    `${normalized}.tv`,
    `real_${normalized}`,
    `${normalized}99`,
  ];

  const suggestions: string[] = [];
  for (const cand of candidates) {
    const clean = cand.slice(0, 24);
    if (!takenSet.has(clean) && clean !== normalized && !suggestions.includes(clean)) {
      suggestions.push(clean);
    }
    if (suggestions.length >= 3) break;
  }

  return { state: 'taken', normalized, suggestions };
}
