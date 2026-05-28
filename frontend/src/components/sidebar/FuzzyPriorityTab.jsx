import { useMemo, useState, useEffect, useRef } from 'react';
import { House, CircleNotch, WarningCircle } from '@phosphor-icons/react';
import { Card, CardContent } from '../ui/card';
import {
  computeFuzzyPriority, scoreToLabel, scoreToColor,
  PRIORITY_COLORS, fetchFuzzyBatch,
} from '../../lib/fuzzy';

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-12 px-6 text-center select-none">
      <House size={28} className="text-muted-foreground/30 mb-1" weight="duotone" />
      <p className="text-[13px] font-medium text-muted-foreground">Belum ada data RTM</p>
      <p className="text-[11px] text-muted-foreground/55 leading-relaxed max-w-[200px]">
        Tambahkan titik RTM di peta untuk melihat peringkat prioritas fuzzy
      </p>
    </div>
  );
}

function PriorityBadge({ label }) {
  const color = PRIORITY_COLORS[label];
  const isDark = label !== 'SEDANG';
  return (
    <span
      className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold whitespace-nowrap leading-none"
      style={{ background: color, color: isDark ? '#fff' : '#000' }}
    >
      {label.replace('TIDAK PRIORITAS', 'TIDAK PRIOR.')}
    </span>
  );
}

function ScoreBar({ score }) {
  const color = scoreToColor(score);
  return (
    <div className="h-1 w-full rounded-full bg-muted overflow-hidden mt-1.5">
      <div
        className="h-full rounded-full transition-all duration-300"
        style={{ width: `${score}%`, background: color }}
      />
    </div>
  );
}

function RankRow({ rank, household, score, label, isTop3, onFlyTo }) {
  const color = scoreToColor(score);

  return (
    <button
      onClick={() => onFlyTo?.(household.latitude, household.longitude)}
      className="w-full flex items-start gap-2.5 px-3.5 py-2.5 text-left border-l-2 border-transparent hover:bg-accent transition-colors duration-100 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
      style={{ borderLeftColor: isTop3 ? color : 'transparent' }}
    >
      <span
        className="shrink-0 inline-flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-bold tabular-nums mt-0.5"
        style={{
          background: isTop3 ? color : 'transparent',
          color: isTop3 ? (label === 'SEDANG' ? '#000' : '#fff') : 'var(--muted-foreground)',
          border: isTop3 ? 'none' : '1px solid var(--border)',
        }}
      >
        {rank}
      </span>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 mb-0.5">
          <p className="text-[13px] font-semibold text-foreground truncate tracking-[-0.2px] leading-snug flex-1">
            {household.head_name}
          </p>
          <PriorityBadge label={label} />
        </div>

        <div className="flex items-center gap-3 text-[10px] text-muted-foreground tabular-nums">
          <span>Rp {(household.penghasilan ?? 1500000).toLocaleString('id-ID')}</span>
          <span>{household.family_count} jiwa</span>
          <span>Rmh {household.kondisi_rumah ?? 5}/10</span>
          <span>Aset {household.kepemilikan_aset ?? 5}/10</span>
        </div>

        <div className="flex items-center gap-2 mt-1">
          <ScoreBar score={score} />
          <span
            className="text-[10px] font-bold tabular-nums shrink-0"
            style={{ color }}
          >
            {score.toFixed(1)}
          </span>
        </div>
      </div>
    </button>
  );
}

const CATEGORY_ORDER = ['SANGAT TINGGI', 'TINGGI', 'SEDANG', 'RENDAH', 'TIDAK PRIORITAS'];

function DistributionRow({ scored }) {
  const counts = useMemo(() => {
    const c = {};
    for (const cat of CATEGORY_ORDER) c[cat] = 0;
    for (const { label } of scored) c[label] = (c[label] || 0) + 1;
    return c;
  }, [scored]);

  return (
    <Card className="mx-3 mb-2 shrink-0">
      <CardContent className="p-3">
        <p className="text-[10px] font-semibold tracking-[0.5px] uppercase text-muted-foreground mb-2">
          Distribusi Prioritas
        </p>
        <div className="flex gap-1.5 flex-wrap">
          {CATEGORY_ORDER.map(cat => {
            const n = counts[cat];
            if (!n) return null;
            const color = PRIORITY_COLORS[cat];
            return (
              <div
                key={cat}
                className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold"
                style={{ background: color + '22', border: `1px solid ${color}55`, color }}
              >
                <span
                  className="inline-block w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ background: color }}
                />
                {cat.replace('TIDAK PRIORITAS', 'TIDAK')} · {n}
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

// Compute client-side fallback scores for all households
function computeLocalScores(households) {
  const map = new Map();
  for (const hh of households) {
    const score = computeFuzzyPriority(
      hh.penghasilan ?? 1_500_000,
      hh.family_count,
      hh.kondisi_rumah ?? 5,
      hh.kepemilikan_aset ?? 5,
    );
    map.set(hh.id, { score, label: scoreToLabel(score) });
  }
  return map;
}

function FuzzyPriorityTab({ poorHouseholds = [], onFlyTo }) {
  const [scoreMap, setScoreMap] = useState(() => computeLocalScores(poorHouseholds));
  const [source, setSource] = useState('local'); // 'loading' | 'api' | 'local'
  const abortRef = useRef(null);

  useEffect(() => {
    // Cancel any pending request
    abortRef.current?.abort();

    if (poorHouseholds.length === 0) {
      setScoreMap(new Map());
      setSource('local');
      return;
    }

    // Immediately compute local scores so the UI is never blank
    setScoreMap(computeLocalScores(poorHouseholds));
    setSource('loading');

    const controller = new AbortController();
    abortRef.current = controller;

    fetchFuzzyBatch(poorHouseholds)
      .then(map => {
        if (!controller.signal.aborted) {
          setScoreMap(map);
          setSource('api');
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setSource('local');
        }
      });

    return () => controller.abort();
  }, [poorHouseholds]);

  const scored = useMemo(() =>
    poorHouseholds
      .map(hh => {
        const entry = scoreMap.get(hh.id) ?? { score: 0, label: 'TIDAK PRIORITAS' };
        return { ...hh, _score: entry.score, label: entry.label };
      })
      .sort((a, b) => b._score - a._score),
    [poorHouseholds, scoreMap]
  );

  if (poorHouseholds.length === 0) return <EmptyState />;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
      {/* Source indicator */}
      <div className="px-3.5 pt-2 pb-0 shrink-0">
        {source === 'loading' && (
          <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
            <CircleNotch size={11} className="animate-spin" />
            Menghitung via Python fuzzy service…
          </div>
        )}
        {source === 'api' && (
          <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
            ✓ Skor dari Python scikit-fuzzy
          </div>
        )}
        {source === 'local' && poorHouseholds.length > 0 && (
          <div className="flex items-center gap-1 text-[10px] text-amber-600 dark:text-amber-400">
            <WarningCircle size={11} />
            Menggunakan kalkulasi lokal (fuzzy service offline)
          </div>
        )}
      </div>

      <DistributionRow scored={scored} />

      <div style={{ flex: 1, overflowY: 'auto' }}>
        <div className="divide-y divide-border">
          {scored.map((hh, i) => (
            <RankRow
              key={hh.id}
              rank={i + 1}
              household={hh}
              score={hh._score}
              label={hh.label}
              isTop3={i < 3}
              onFlyTo={onFlyTo}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export default FuzzyPriorityTab;
