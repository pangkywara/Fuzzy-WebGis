// Triangular membership function
function trimf(x, a, b, c) {
  if (x < a || x > c) return 0;
  if (x <= b) {
    const d = b - a;
    return d === 0 ? 1 : (x - a) / d;
  }
  const d = c - b;
  return d === 0 ? 1 : (c - x) / d;
}

// Output universe sample points (0–100, step 0.1)
const OUT_X = Array.from({ length: 1001 }, (_, i) => i * 0.1);

// Output membership functions
const OUT_MF = {
  tidak_prioritas: (x) => trimf(x, 0,   0,  35),
  rendah:          (x) => trimf(x, 20,  40,  60),
  sedang:          (x) => trimf(x, 45,  60,  75),
  tinggi:          (x) => trimf(x, 65,  85, 100),
  sangat_tinggi:   (x) => trimf(x, 80, 100, 100),
};

/**
 * Mamdani fuzzy inference — returns a defuzzified priority score 0–100.
 * Inputs are clamped to their universe bounds so out-of-range values
 * hit the boundary MF value rather than silently returning 0.
 */
export function computeFuzzyPriority(penghasilan, tanggungan, kondisiRumah, kepemilikanAset) {
  const pv = Math.max(0, Math.min(5_000_000, +penghasilan     || 0));
  const tv = Math.max(0, Math.min(10,         +tanggungan     || 0));
  const kv = Math.max(0, Math.min(10,         +kondisiRumah   || 0));
  const av = Math.max(0, Math.min(10,         +kepemilikanAset || 0));

  // ── Input fuzzification ──────────────────────────────────────────────
  const p = {
    sangat_rendah: trimf(pv, 0,          0,         1_500_000),
    rendah:        trimf(pv, 500_000,    1_500_000, 2_500_000),
    sedang:        trimf(pv, 1_500_000,  2_500_000, 3_500_000),
    tinggi:        trimf(pv, 2_500_000,  4_000_000, 5_000_000),
  };
  const t = {
    sedikit: trimf(tv, 0, 0, 3),
    sedang:  trimf(tv, 2, 4, 6),
    banyak:  trimf(tv, 5, 8, 10),
  };
  const k = {
    buruk: trimf(kv, 0, 0, 4),
    cukup: trimf(kv, 3, 5, 7),
    layak: trimf(kv, 6, 10, 10),
  };
  const a = {
    tidak_punya: trimf(av, 0, 0, 3),
    sedikit:     trimf(av, 2, 4, 6),
    cukup:       trimf(av, 5, 8, 10),
  };

  // ── Rule evaluation (18 rules, MIN for AND, MAX for aggregation) ─────
  const act = { tidak_prioritas: 0, rendah: 0, sedang: 0, tinggi: 0, sangat_tinggi: 0 };
  const fire = (alpha, term) => { act[term] = Math.max(act[term], alpha); };

  fire(Math.min(p.sangat_rendah, t.banyak, k.buruk), 'sangat_tinggi'); // R1
  fire(Math.min(p.sangat_rendah, t.banyak),           'sangat_tinggi'); // R2
  fire(Math.min(p.sangat_rendah, k.buruk),            'tinggi');        // R3
  fire(Math.min(p.sangat_rendah, a.tidak_punya),      'tinggi');        // R4
  fire(p.sangat_rendah,                               'tinggi');        // R5
  fire(Math.min(p.rendah, t.banyak, k.buruk),         'tinggi');        // R6
  fire(Math.min(p.rendah, t.banyak),                  'tinggi');        // R7
  fire(Math.min(p.rendah, k.buruk),                   'sedang');        // R8
  fire(Math.min(p.rendah, a.tidak_punya),             'sedang');        // R9
  fire(p.rendah,                                      'sedang');        // R10
  fire(Math.min(p.sedang, t.banyak, k.buruk),         'sedang');        // R11
  fire(Math.min(p.sedang, t.banyak),                  'rendah');        // R12
  fire(Math.min(p.sedang, k.buruk),                   'rendah');        // R13
  fire(p.sedang,                                      'rendah');        // R14
  fire(Math.min(p.tinggi, k.layak),                   'tidak_prioritas'); // R15
  fire(p.tinggi,                                      'tidak_prioritas'); // R16
  fire(Math.min(p.sedang, a.cukup, k.layak),          'tidak_prioritas'); // R17
  fire(Math.min(p.rendah, t.sedikit, a.cukup),        'rendah');        // R18

  // ── Defuzzification (centroid) ───────────────────────────────────────
  let num = 0, den = 0;
  for (const x of OUT_X) {
    let agg = 0;
    for (const [term, alpha] of Object.entries(act)) {
      if (alpha > 0) agg = Math.max(agg, Math.min(alpha, OUT_MF[term](x)));
    }
    num += x * agg;
    den += agg;
  }
  return den === 0 ? 0 : num / den;
}
