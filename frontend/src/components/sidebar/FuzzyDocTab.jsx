import { Card, CardContent } from '../ui/card';

// ── Helpers ────────────────────────────────────────────────────────────────

function trimf(x, a, b, c) {
  if (x < a || x > c) return 0;
  if (x <= b) { const d = b - a; return d === 0 ? 1 : (x - a) / d; }
  const d = c - b; return d === 0 ? 1 : (c - x) / d;
}

const MF_COLORS = ['#1565C0', '#2E7D32', '#F9A825', '#C62828', '#6A1B9A'];

// ── Variable definitions (mirrors fuzzy.js) ────────────────────────────────

const VARIABLES = [
  {
    key: 'penghasilan',
    label: 'Penghasilan',
    type: 'Input',
    range: 'Rp 0 – 5.000.000',
    universe: [0, 5_000_000],
    terms: {
      'Sangat Rendah': [0, 0, 1_500_000],
      'Rendah':        [500_000, 1_500_000, 2_500_000],
      'Sedang':        [1_500_000, 2_500_000, 3_500_000],
      'Tinggi':        [2_500_000, 4_000_000, 5_000_000],
    },
    xFormat: v => v === 0 ? '0' : `${(v / 1_000_000).toFixed(1)}jt`,
  },
  {
    key: 'tanggungan',
    label: 'Tanggungan',
    type: 'Input',
    range: '0 – 10 orang',
    universe: [0, 10],
    terms: {
      'Sedikit': [0, 0, 3],
      'Sedang':  [2, 4, 6],
      'Banyak':  [5, 8, 10],
    },
    xFormat: v => String(v),
  },
  {
    key: 'kondisi_rumah',
    label: 'Kondisi Rumah',
    type: 'Input',
    range: '0 – 10',
    universe: [0, 10],
    terms: {
      'Buruk': [0, 0, 4],
      'Cukup': [3, 5, 7],
      'Layak': [6, 10, 10],
    },
    xFormat: v => String(v),
  },
  {
    key: 'kepemilikan_aset',
    label: 'Kepemilikan Aset',
    type: 'Input',
    range: '0 – 10',
    universe: [0, 10],
    terms: {
      'Tidak Punya': [0, 0, 3],
      'Sedikit':     [2, 4, 6],
      'Cukup':       [5, 8, 10],
    },
    xFormat: v => String(v),
  },
  {
    key: 'prioritas',
    label: 'Prioritas',
    type: 'Output',
    range: '0 – 100',
    universe: [0, 100],
    terms: {
      'Tidak Prioritas': [0, 0, 35],
      'Rendah':          [20, 40, 60],
      'Sedang':          [45, 60, 75],
      'Tinggi':          [65, 85, 100],
      'Sangat Tinggi':   [80, 100, 100],
    },
    xFormat: v => String(v),
  },
];

// ── Rule base ──────────────────────────────────────────────────────────────

const RULES = [
  { id:  1, if: ['Penghasilan=Sangat Rendah', 'Tanggungan=Banyak', 'Kondisi Rumah=Buruk'], then: 'Sangat Tinggi' },
  { id:  2, if: ['Penghasilan=Sangat Rendah', 'Tanggungan=Banyak'],                        then: 'Sangat Tinggi' },
  { id:  3, if: ['Penghasilan=Sangat Rendah', 'Kondisi Rumah=Buruk'],                      then: 'Tinggi' },
  { id:  4, if: ['Penghasilan=Sangat Rendah', 'Kepemilikan Aset=Tidak Punya'],             then: 'Tinggi' },
  { id:  5, if: ['Penghasilan=Sangat Rendah'],                                             then: 'Tinggi' },
  { id:  6, if: ['Penghasilan=Rendah', 'Tanggungan=Banyak', 'Kondisi Rumah=Buruk'],        then: 'Tinggi' },
  { id:  7, if: ['Penghasilan=Rendah', 'Tanggungan=Banyak'],                              then: 'Tinggi' },
  { id:  8, if: ['Penghasilan=Rendah', 'Kondisi Rumah=Buruk'],                            then: 'Sedang' },
  { id:  9, if: ['Penghasilan=Rendah', 'Kepemilikan Aset=Tidak Punya'],                   then: 'Sedang' },
  { id: 10, if: ['Penghasilan=Rendah'],                                                   then: 'Sedang' },
  { id: 11, if: ['Penghasilan=Sedang', 'Tanggungan=Banyak', 'Kondisi Rumah=Buruk'],        then: 'Sedang' },
  { id: 12, if: ['Penghasilan=Sedang', 'Tanggungan=Banyak'],                              then: 'Rendah' },
  { id: 13, if: ['Penghasilan=Sedang', 'Kondisi Rumah=Buruk'],                            then: 'Rendah' },
  { id: 14, if: ['Penghasilan=Sedang'],                                                   then: 'Rendah' },
  { id: 15, if: ['Penghasilan=Tinggi', 'Kondisi Rumah=Layak'],                            then: 'Tidak Prioritas' },
  { id: 16, if: ['Penghasilan=Tinggi'],                                                   then: 'Tidak Prioritas' },
  { id: 17, if: ['Penghasilan=Sedang', 'Kepemilikan Aset=Cukup', 'Kondisi Rumah=Layak'],  then: 'Tidak Prioritas' },
  { id: 18, if: ['Penghasilan=Rendah', 'Tanggungan=Sedikit', 'Kepemilikan Aset=Cukup'],   then: 'Rendah' },
];

const THEN_COLORS = {
  'Sangat Tinggi':   '#d32f2f',
  'Tinggi':          '#f57c00',
  'Sedang':          '#fbc02d',
  'Rendah':          '#388e3c',
  'Tidak Prioritas': '#1976d2',
};

// ── Flowchart steps ────────────────────────────────────────────────────────

const FLOW_STEPS = [
  {
    label: 'Input Variables (4)',
    sub: 'Penghasilan · Tanggungan\nKondisi Rumah · Kepemilikan Aset',
    color: '#1565C0',
  },
  {
    label: 'Fuzzifikasi',
    sub: 'Fungsi keanggotaan triangular (trimf)\nHitung derajat keanggotaan tiap variabel',
    color: '#6A1B9A',
  },
  {
    label: 'Mesin Inferensi',
    sub: '18 aturan IF-THEN\nOperator AND = MIN',
    color: '#E65100',
  },
  {
    label: 'Agregasi',
    sub: 'Gabungkan output tiap aturan\nOperator MAX (union)',
    color: '#2E7D32',
  },
  {
    label: 'Defuzzifikasi',
    sub: 'Metode Centroid\n(Center of Gravity)',
    color: '#C62828',
  },
  {
    label: 'Output Skor Prioritas',
    sub: 'Nilai numerik 0 – 100\nDipetakan ke label kategori',
    color: '#00695C',
  },
];

// ── Shared UI ──────────────────────────────────────────────────────────────

function SectionTitle({ children }) {
  return (
    <p style={{
      fontSize: 10, fontWeight: 700, letterSpacing: '0.5px',
      textTransform: 'uppercase', color: 'var(--muted-foreground)', marginBottom: 8,
    }}>
      {children}
    </p>
  );
}

// ── Section 1: Variable Analysis ──────────────────────────────────────────

function VariableTable() {
  return (
    <Card>
      <CardContent style={{ padding: 12 }}>
        <SectionTitle>1. Analisis Variabel</SectionTitle>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 10 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                {['Variabel', 'Tipe', 'Range', 'Kategori Linguistik'].map(h => (
                  <th key={h} style={{
                    textAlign: 'left', padding: '4px 6px',
                    color: 'var(--muted-foreground)', fontWeight: 600, whiteSpace: 'nowrap',
                  }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {VARIABLES.map((v, i) => (
                <tr key={v.key} style={{
                  borderBottom: i < VARIABLES.length - 1 ? '1px solid var(--border)' : 'none',
                }}>
                  <td style={{ padding: '5px 6px', fontWeight: 600, color: 'var(--foreground)', whiteSpace: 'nowrap' }}>
                    {v.label}
                  </td>
                  <td style={{ padding: '5px 6px' }}>
                    <span style={{
                      fontSize: 9, fontWeight: 700, padding: '1px 5px', borderRadius: 3,
                      background: v.type === 'Input' ? '#1976d222' : '#7b1fa222',
                      color: v.type === 'Input' ? '#1976d2' : '#7b1fa2',
                    }}>
                      {v.type}
                    </span>
                  </td>
                  <td style={{ padding: '5px 6px', color: 'var(--muted-foreground)', whiteSpace: 'nowrap' }}>
                    {v.range}
                  </td>
                  <td style={{ padding: '5px 6px', color: 'var(--muted-foreground)', lineHeight: 1.6 }}>
                    {Object.keys(v.terms).join(', ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Section 2: Membership Function Charts ─────────────────────────────────

function MfChart({ variable }) {
  const { universe, terms, xFormat } = variable;
  const [uMin, uMax] = universe;
  const W = 300, H = 90;
  const PAD = { top: 14, bottom: 22, left: 16, right: 4 };
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;

  const toX = v => PAD.left + ((v - uMin) / (uMax - uMin)) * plotW;
  const toY = mu => PAD.top + (1 - mu) * plotH;

  const termEntries = Object.entries(terms);
  const xTicks = [uMin, (uMin + uMax) / 2, uMax];

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: 'block', overflow: 'visible' }}>
        {/* Horizontal grid lines */}
        {[0.5, 1].map(mu => (
          <line key={mu}
            x1={PAD.left} y1={toY(mu)} x2={PAD.left + plotW} y2={toY(mu)}
            style={{ stroke: 'var(--border)', strokeWidth: 0.6, strokeDasharray: '3 3' }}
          />
        ))}
        {/* Y-axis */}
        <line
          x1={PAD.left} y1={PAD.top} x2={PAD.left} y2={PAD.top + plotH}
          style={{ stroke: 'var(--border)', strokeWidth: 0.8 }}
        />
        {/* X-axis */}
        <line
          x1={PAD.left} y1={toY(0)} x2={PAD.left + plotW} y2={toY(0)}
          style={{ stroke: 'var(--border)', strokeWidth: 0.8 }}
        />
        {/* Y-axis labels */}
        {[[1, '1'], [0.5, '.5'], [0, '0']].map(([mu, label]) => (
          <text key={label}
            x={PAD.left - 2} y={toY(mu) + 2}
            textAnchor="end" style={{ fontSize: 6, fill: 'var(--muted-foreground)' }}
          >
            {label}
          </text>
        ))}
        {/* X-axis ticks */}
        {xTicks.map((v, i) => (
          <text key={i} x={toX(v)} y={H - 5}
            textAnchor="middle" style={{ fontSize: 6.5, fill: 'var(--muted-foreground)' }}
          >
            {xFormat(v)}
          </text>
        ))}
        {/* Membership function polylines */}
        {termEntries.map(([term, [a, b, c]], i) => {
          const color = MF_COLORS[i % MF_COLORS.length];
          const xs = [...new Set([uMin, a, b, c, uMax])].sort((x1, x2) => x1 - x2);
          const pts = xs.map(x => `${toX(x).toFixed(1)},${toY(trimf(x, a, b, c)).toFixed(1)}`).join(' ');
          return (
            <polyline key={term} points={pts}
              fill="none" strokeLinejoin="round"
              style={{ stroke: color, strokeWidth: 1.8 }}
            />
          );
        })}
      </svg>
      {/* Legend */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '3px 10px', marginTop: 2, paddingLeft: PAD.left }}>
        {termEntries.map(([term], i) => (
          <span key={term} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 9, color: MF_COLORS[i % MF_COLORS.length] }}>
            <span style={{
              width: 14, height: 2, background: MF_COLORS[i % MF_COLORS.length],
              display: 'inline-block', borderRadius: 1, flexShrink: 0,
            }} />
            {term}
          </span>
        ))}
      </div>
    </div>
  );
}

function MembershipFunctions() {
  return (
    <Card>
      <CardContent style={{ padding: 12 }}>
        <SectionTitle>2. Fungsi Keanggotaan</SectionTitle>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {VARIABLES.map(v => (
            <div key={v.key}>
              <p style={{ fontSize: 10, fontWeight: 600, color: 'var(--foreground)', marginBottom: 4 }}>
                {v.label}
                <span style={{ marginLeft: 4, fontSize: 9, color: 'var(--muted-foreground)' }}>({v.range})</span>
              </p>
              <MfChart variable={v} />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// ── Section 3: Rule Base ───────────────────────────────────────────────────

function RuleBase() {
  return (
    <Card>
      <CardContent style={{ padding: 12 }}>
        <SectionTitle>3. Basis Aturan ({RULES.length} Rules)</SectionTitle>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {RULES.map(rule => (
            <div key={rule.id} style={{
              display: 'flex', gap: 6, alignItems: 'flex-start',
              padding: '5px 7px', borderRadius: 6,
              background: 'color-mix(in srgb, var(--muted) 20%, transparent)',
              border: '1px solid var(--border)',
              fontSize: 10, lineHeight: 1.5,
            }}>
              <span style={{
                color: 'var(--muted-foreground)', fontWeight: 700,
                minWidth: 18, flexShrink: 0, paddingTop: 1,
              }}>
                R{rule.id}
              </span>
              <div style={{ flex: 1 }}>
                <span style={{ color: 'var(--muted-foreground)' }}>JIKA </span>
                {rule.if.map((cond, i) => (
                  <span key={i}>
                    {i > 0 && <span style={{ color: 'var(--muted-foreground)' }}> DAN </span>}
                    <span style={{ fontWeight: 600, color: 'var(--foreground)' }}>{cond}</span>
                  </span>
                ))}
                <span style={{ color: 'var(--muted-foreground)' }}>, MAKA Prioritas = </span>
                <span style={{ fontWeight: 700, color: THEN_COLORS[rule.then] }}>
                  {rule.then}
                </span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// ── Section 4: System Flowchart ────────────────────────────────────────────

function FlowBox({ step }) {
  return (
    <div style={{
      padding: '8px 10px', borderRadius: 8,
      border: `1.5px solid ${step.color}44`,
      background: `${step.color}11`,
    }}>
      <p style={{ fontSize: 10, fontWeight: 700, color: step.color, marginBottom: 2, lineHeight: 1.3 }}>
        {step.label}
      </p>
      {step.sub.split('\n').map((line, i) => (
        <p key={i} style={{ fontSize: 9, color: 'var(--muted-foreground)', lineHeight: 1.4, margin: 0 }}>
          {line}
        </p>
      ))}
    </div>
  );
}

function DownArrow() {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 18 }}>
      <svg width="12" height="18" viewBox="0 0 12 18">
        <line x1="6" y1="0" x2="6" y2="11" style={{ stroke: 'var(--border)', strokeWidth: 1.5 }} />
        <polygon points="1,10 6,16 11,10" style={{ fill: 'var(--border)' }} />
      </svg>
    </div>
  );
}

function SystemFlowchart() {
  return (
    <Card>
      <CardContent style={{ padding: 12 }}>
        <SectionTitle>4. Alur Sistem Fuzzy Mamdani</SectionTitle>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {FLOW_STEPS.map((step, i) => (
            <div key={step.label}>
              <FlowBox step={step} />
              {i < FLOW_STEPS.length - 1 && <DownArrow />}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// ── Main export ────────────────────────────────────────────────────────────

export default function FuzzyDocTab() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <VariableTable />
      <MembershipFunctions />
      <RuleBase />
      <SystemFlowchart />
    </div>
  );
}
