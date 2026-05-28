const FUZZY_API = import.meta.env.VITE_FUZZY_API_BASE || 'http://localhost:8002';

/**
 * Calls the Python fuzzy service for a batch of households.
 * Returns a Map<id, {score, label}> on success.
 * Throws on network error or non-2xx so callers can fall back to client-side engine.
 */
export async function fetchFuzzyBatch(households) {
  const payload = {
    households: households.map(hh => ({
      id:               hh.id,
      penghasilan:      hh.penghasilan      ?? 1_500_000,
      tanggungan:       hh.family_count,
      kondisi_rumah:    hh.kondisi_rumah    ?? 5,
      kepemilikan_aset: hh.kepemilikan_aset ?? 5,
    })),
  };

  const res = await fetch(`${FUZZY_API}/batch`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(8000),
  });

  if (!res.ok) throw new Error(`Fuzzy API ${res.status}`);
  const data = await res.json();
  return new Map(data.results.map(r => [r.id, { score: r.score, label: r.label }]));
}
