/** Maps a numeric score to its Indonesian priority label. */
export function scoreToLabel(score) {
  if (score >= 75) return 'SANGAT TINGGI';
  if (score >= 60) return 'TINGGI';
  if (score >= 45) return 'SEDANG';
  if (score >= 25) return 'RENDAH';
  return 'TIDAK PRIORITAS';
}

/** Color for each priority label (used across UI components). */
export const PRIORITY_COLORS = {
  'SANGAT TINGGI':   '#d32f2f',
  'TINGGI':          '#f57c00',
  'SEDANG':          '#fbc02d',
  'RENDAH':          '#388e3c',
  'TIDAK PRIORITAS': '#1976d2',
};

/** Returns the hex color for a given score. */
export function scoreToColor(score) {
  return PRIORITY_COLORS[scoreToLabel(score)];
}

/**
 * Maps a fuzzy score to the poverty_level stored in the database.
 *   ≥ 60  (TINGGI / SANGAT TINGGI) → Extreme
 *   ≥ 25  (SEDANG / RENDAH)        → Miskin
 *   < 25  (TIDAK PRIORITAS)        → Rentan
 */
export function derivePovertyLevel(score) {
  if (score >= 60) return 'Extreme';
  if (score >= 25) return 'Miskin';
  return 'Rentan';
}
