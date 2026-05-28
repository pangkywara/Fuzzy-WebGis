import numpy as np
import skfuzzy as fuzz
import skfuzzy.control as ctrl
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import pandas as pd
from tabulate import tabulate
import os


def build_fuzzy_system() -> ctrl.ControlSystemSimulation:
    """Build and return the Mamdani fuzzy control system."""
    penghasilan = ctrl.Antecedent(np.arange(0, 5_000_001, 10_000), 'penghasilan')
    tanggungan  = ctrl.Antecedent(np.arange(0, 10.1, 0.1),         'tanggungan')
    kondisi_rumah    = ctrl.Antecedent(np.arange(0, 10.1, 0.1),    'kondisi_rumah')
    kepemilikan_aset = ctrl.Antecedent(np.arange(0, 10.1, 0.1),    'kepemilikan_aset')

    prioritas = ctrl.Consequent(np.arange(0, 100.1, 0.1), 'prioritas')
    prioritas.defuzzify_method = 'centroid'

    penghasilan['sangat_rendah'] = fuzz.trimf(penghasilan.universe, [0, 0, 1_500_000])
    penghasilan['rendah']        = fuzz.trimf(penghasilan.universe, [500_000, 1_500_000, 2_500_000])
    penghasilan['sedang']        = fuzz.trimf(penghasilan.universe, [1_500_000, 2_500_000, 3_500_000])
    penghasilan['tinggi']        = fuzz.trimf(penghasilan.universe, [2_500_000, 4_000_000, 5_000_000])

    tanggungan['sedikit'] = fuzz.trimf(tanggungan.universe, [0, 0, 3])
    tanggungan['sedang']  = fuzz.trimf(tanggungan.universe, [2, 4, 6])
    tanggungan['banyak']  = fuzz.trimf(tanggungan.universe, [5, 8, 10])

    kondisi_rumah['buruk'] = fuzz.trimf(kondisi_rumah.universe, [0, 0, 4])
    kondisi_rumah['cukup'] = fuzz.trimf(kondisi_rumah.universe, [3, 5, 7])
    kondisi_rumah['layak'] = fuzz.trimf(kondisi_rumah.universe, [6, 10, 10])

    kepemilikan_aset['tidak_punya'] = fuzz.trimf(kepemilikan_aset.universe, [0, 0, 3])
    kepemilikan_aset['sedikit']     = fuzz.trimf(kepemilikan_aset.universe, [2, 4, 6])
    kepemilikan_aset['cukup']       = fuzz.trimf(kepemilikan_aset.universe, [5, 8, 10])

    prioritas['tidak_prioritas'] = fuzz.trimf(prioritas.universe, [0,   0,  35])
    prioritas['rendah']          = fuzz.trimf(prioritas.universe, [20, 40,  60])
    prioritas['sedang']          = fuzz.trimf(prioritas.universe, [45, 60,  75])
    prioritas['tinggi']          = fuzz.trimf(prioritas.universe, [65, 85, 100])
    prioritas['sangat_tinggi']   = fuzz.trimf(prioritas.universe, [80, 100, 100])

    rules = [
        ctrl.Rule(penghasilan['sangat_rendah'] & tanggungan['banyak'] & kondisi_rumah['buruk'],
                  prioritas['sangat_tinggi']),
        ctrl.Rule(penghasilan['sangat_rendah'] & tanggungan['banyak'],
                  prioritas['sangat_tinggi']),
        ctrl.Rule(penghasilan['sangat_rendah'] & kondisi_rumah['buruk'],
                  prioritas['tinggi']),
        ctrl.Rule(penghasilan['sangat_rendah'] & kepemilikan_aset['tidak_punya'],
                  prioritas['tinggi']),
        ctrl.Rule(penghasilan['sangat_rendah'],
                  prioritas['tinggi']),
        ctrl.Rule(penghasilan['rendah'] & tanggungan['banyak'] & kondisi_rumah['buruk'],
                  prioritas['tinggi']),
        ctrl.Rule(penghasilan['rendah'] & tanggungan['banyak'],
                  prioritas['tinggi']),
        ctrl.Rule(penghasilan['rendah'] & kondisi_rumah['buruk'],
                  prioritas['sedang']),
        ctrl.Rule(penghasilan['rendah'] & kepemilikan_aset['tidak_punya'],
                  prioritas['sedang']),
        ctrl.Rule(penghasilan['rendah'],
                  prioritas['sedang']),
        ctrl.Rule(penghasilan['sedang'] & tanggungan['banyak'] & kondisi_rumah['buruk'],
                  prioritas['sedang']),
        ctrl.Rule(penghasilan['sedang'] & tanggungan['banyak'],
                  prioritas['rendah']),
        ctrl.Rule(penghasilan['sedang'] & kondisi_rumah['buruk'],
                  prioritas['rendah']),
        ctrl.Rule(penghasilan['sedang'],
                  prioritas['rendah']),
        ctrl.Rule(penghasilan['tinggi'] & kondisi_rumah['layak'],
                  prioritas['tidak_prioritas']),
        ctrl.Rule(penghasilan['tinggi'],
                  prioritas['tidak_prioritas']),
        ctrl.Rule(penghasilan['sedang'] & kepemilikan_aset['cukup'] & kondisi_rumah['layak'],
                  prioritas['tidak_prioritas']),
        ctrl.Rule(penghasilan['rendah'] & tanggungan['sedikit'] & kepemilikan_aset['cukup'],
                  prioritas['rendah']),
    ]

    system = ctrl.ControlSystem(rules)
    sim = ctrl.ControlSystemSimulation(system)
    return sim


def compute_priority(sim: ctrl.ControlSystemSimulation,
                     penghasilan: float,
                     tanggungan: float,
                     kondisi_rumah: float,
                     kepemilikan_aset: float) -> float:
    """Run simulation for one warga, return priority score 0-100."""
    try:
        # Clamp inputs to universe boundaries — values outside the range
        # cause all MF activations to be 0, producing a misleading score of 0.
        sim.input['penghasilan']      = max(0.0, min(5_000_000.0, float(penghasilan)))
        sim.input['tanggungan']       = max(0.0, min(10.0,        float(tanggungan)))
        sim.input['kondisi_rumah']    = max(0.0, min(10.0,        float(kondisi_rumah)))
        sim.input['kepemilikan_aset'] = max(0.0, min(10.0,        float(kepemilikan_aset)))
        sim.compute()
        return float(sim.output['prioritas'])
    except Exception:
        return 0.0


def score_to_label(score: float) -> str:
    """Convert numeric score to Indonesian priority category label."""
    if score >= 75:
        return "SANGAT TINGGI"
    elif score >= 60:
        return "TINGGI"
    elif score >= 45:
        return "SEDANG"
    elif score >= 25:
        return "RENDAH"
    else:
        return "TIDAK PRIORITAS"


def run_batch(sim: ctrl.ControlSystemSimulation,
              df: pd.DataFrame) -> pd.DataFrame:
    """Run all rows in dataframe, return df with skor and prioritas columns added."""
    result = df.copy()
    scores = [
        compute_priority(sim, row['penghasilan'], row['tanggungan'],
                         row['kondisi_rumah'], row['kepemilikan_aset'])
        for _, row in result.iterrows()
    ]
    result['skor'] = scores
    result['prioritas'] = [score_to_label(s) for s in scores]
    return result


_MF_COLORS = ['#1565C0', '#2E7D32', '#F9A825', '#C62828', '#6A1B9A']


def _plot_mf(ax, universe, terms_mfs: dict, title: str, xlabel: str,
             x_formatter=None) -> None:
    for i, (term, mf) in enumerate(terms_mfs.items()):
        ax.plot(universe, mf, label=term, color=_MF_COLORS[i % len(_MF_COLORS)], linewidth=2)
    ax.set_title(title, fontsize=13, fontweight='bold')
    ax.set_xlabel(xlabel, fontsize=11)
    ax.set_ylabel('Derajat Keanggotaan', fontsize=11)
    ax.legend(loc='upper right', fontsize=9)
    ax.set_ylim(-0.05, 1.1)
    ax.grid(alpha=0.3)
    if x_formatter:
        ax.xaxis.set_major_formatter(x_formatter)


def plot_all_mf(save_dir: str) -> None:
    """Export all membership function plots to save_dir as PNG (150 DPI)."""
    import matplotlib.ticker as ticker
    os.makedirs(save_dir, exist_ok=True)

    universe = np.arange(0, 5_000_001, 10_000)
    terms = {
        'sangat_rendah': fuzz.trimf(universe, [0, 0, 1_500_000]),
        'rendah':        fuzz.trimf(universe, [500_000, 1_500_000, 2_500_000]),
        'sedang':        fuzz.trimf(universe, [1_500_000, 2_500_000, 3_500_000]),
        'tinggi':        fuzz.trimf(universe, [2_500_000, 4_000_000, 5_000_000]),
    }
    fig, ax = plt.subplots(figsize=(8, 4))
    fmt = ticker.FuncFormatter(lambda x, _: f'Rp {int(x/1e6)}jt' if x > 0 else '0')
    _plot_mf(ax, universe, terms, 'Fungsi Keanggotaan: Penghasilan', 'Penghasilan (Rp/bulan)', fmt)
    fig.tight_layout()
    fig.savefig(os.path.join(save_dir, 'mf_penghasilan.png'), dpi=150)
    plt.close(fig)

    universe = np.arange(0, 10.1, 0.1)
    terms = {
        'sedikit': fuzz.trimf(universe, [0, 0, 3]),
        'sedang':  fuzz.trimf(universe, [2, 4, 6]),
        'banyak':  fuzz.trimf(universe, [5, 8, 10]),
    }
    fig, ax = plt.subplots(figsize=(8, 4))
    _plot_mf(ax, universe, terms, 'Fungsi Keanggotaan: Jumlah Tanggungan', 'Jumlah Tanggungan (orang)')
    fig.tight_layout()
    fig.savefig(os.path.join(save_dir, 'mf_tanggungan.png'), dpi=150)
    plt.close(fig)

    terms = {
        'buruk': fuzz.trimf(universe, [0, 0, 4]),
        'cukup': fuzz.trimf(universe, [3, 5, 7]),
        'layak': fuzz.trimf(universe, [6, 10, 10]),
    }
    fig, ax = plt.subplots(figsize=(8, 4))
    _plot_mf(ax, universe, terms, 'Fungsi Keanggotaan: Kondisi Rumah', 'Skor Kondisi Rumah (1=buruk, 10=layak)')
    fig.tight_layout()
    fig.savefig(os.path.join(save_dir, 'mf_kondisi_rumah.png'), dpi=150)
    plt.close(fig)

    terms = {
        'tidak_punya': fuzz.trimf(universe, [0, 0, 3]),
        'sedikit':     fuzz.trimf(universe, [2, 4, 6]),
        'cukup':       fuzz.trimf(universe, [5, 8, 10]),
    }
    fig, ax = plt.subplots(figsize=(8, 4))
    _plot_mf(ax, universe, terms, 'Fungsi Keanggotaan: Kepemilikan Aset', 'Skor Kepemilikan Aset (1=tidak punya, 10=banyak)')
    fig.tight_layout()
    fig.savefig(os.path.join(save_dir, 'mf_kepemilikan_aset.png'), dpi=150)
    plt.close(fig)

    universe = np.arange(0, 100.1, 0.1)
    terms = {
        'tidak_prioritas': fuzz.trimf(universe, [0,   0,  35]),
        'rendah':          fuzz.trimf(universe, [20, 40,  60]),
        'sedang':          fuzz.trimf(universe, [45, 60,  75]),
        'tinggi':          fuzz.trimf(universe, [65, 85, 100]),
        'sangat_tinggi':   fuzz.trimf(universe, [80, 100, 100]),
    }
    fig, ax = plt.subplots(figsize=(8, 4))
    _plot_mf(ax, universe, terms, 'Fungsi Keanggotaan: Output Prioritas', 'Skor Prioritas (0–100)')
    fig.tight_layout()
    fig.savefig(os.path.join(save_dir, 'mf_prioritas.png'), dpi=150)
    plt.close(fig)

    print(f"[OK] 5 MF plots saved to {save_dir}/")


_CATEGORY_COLORS = {
    'SANGAT TINGGI':   '#d32f2f',
    'TINGGI':          '#f57c00',
    'SEDANG':          '#fbc02d',
    'RENDAH':          '#388e3c',
    'TIDAK PRIORITAS': '#1976d2',
}

_CATEGORY_ORDER = ['SANGAT TINGGI', 'TINGGI', 'SEDANG', 'RENDAH', 'TIDAK PRIORITAS']


def plot_results(df: pd.DataFrame, save_dir: str) -> None:
    """Export bar chart (ranked by score) and pie chart (distribution) to save_dir."""
    os.makedirs(save_dir, exist_ok=True)
    sorted_df = df.sort_values('skor', ascending=False).reset_index(drop=True)

    fig, ax = plt.subplots(figsize=(10, 8))
    colors = [_CATEGORY_COLORS[p] for p in sorted_df['prioritas']]
    bars = ax.barh(sorted_df['nama'], sorted_df['skor'], color=colors)

    for bar, score in zip(bars, sorted_df['skor']):
        ax.text(bar.get_width() + 0.5, bar.get_y() + bar.get_height() / 2,
                f'{score:.1f}', va='center', fontsize=8)

    ax.set_xlabel('Skor Prioritas (0–100)', fontsize=11)
    ax.set_title('Ranking Prioritas Bantuan Sosial - Kalimantan Barat', fontsize=13, fontweight='bold')
    ax.set_xlim(0, 110)
    ax.invert_yaxis()
    ax.grid(axis='x', alpha=0.3)

    from matplotlib.patches import Patch
    legend_handles = [Patch(color=c, label=k) for k, c in _CATEGORY_COLORS.items()]
    ax.legend(handles=legend_handles, loc='lower right', fontsize=9)

    fig.tight_layout()
    fig.savefig(os.path.join(save_dir, 'bar_hasil.png'), dpi=150)
    plt.close(fig)

    counts = {cat: (df['prioritas'] == cat).sum() for cat in _CATEGORY_ORDER}
    labels = [k for k, v in counts.items() if v > 0]
    sizes  = [v for v in counts.values() if v > 0]
    colors = [_CATEGORY_COLORS[k] for k in labels]

    fig, ax = plt.subplots(figsize=(7, 7))
    wedges, texts, autotexts = ax.pie(
        sizes, labels=labels, colors=colors,
        autopct='%1.0f%%', startangle=140,
        textprops={'fontsize': 10},
    )
    for at in autotexts:
        at.set_fontsize(9)
    ax.set_title('Distribusi Kategori Prioritas Bantuan Sosial', fontsize=13, fontweight='bold')
    fig.tight_layout()
    fig.savefig(os.path.join(save_dir, 'pie_distribusi.png'), dpi=150)
    plt.close(fig)

    print(f"[OK] bar_hasil.png and pie_distribusi.png saved to {save_dir}/")


def plot_surface(sim: ctrl.ControlSystemSimulation, save_dir: str) -> None:
    """Export 3D surface: penghasilan × tanggungan → prioritas (kondisi_rumah=5, aset=4)."""
    os.makedirs(save_dir, exist_ok=True)

    penghasilan_range = np.linspace(0, 5_000_000, 40)
    tanggungan_range  = np.linspace(0, 10, 40)
    X, Y = np.meshgrid(penghasilan_range, tanggungan_range)
    Z = np.zeros_like(X)

    for i in range(X.shape[0]):
        for j in range(X.shape[1]):
            Z[i, j] = compute_priority(sim, X[i, j], Y[i, j], 5, 4)

    fig = plt.figure(figsize=(10, 7))
    ax = fig.add_subplot(111, projection='3d')
    surf = ax.plot_surface(X / 1_000_000, Y, Z, cmap='RdYlGn_r', alpha=0.85, edgecolor='none')
    fig.colorbar(surf, ax=ax, shrink=0.5, label='Skor Prioritas')

    ax.set_xlabel('Penghasilan (juta Rp)', fontsize=10, labelpad=8)
    ax.set_ylabel('Jumlah Tanggungan', fontsize=10, labelpad=8)
    ax.set_zlabel('Skor Prioritas', fontsize=10, labelpad=8)
    ax.set_title('Surface Plot: Penghasilan × Tanggungan → Prioritas\n(kondisi_rumah=5, kepemilikan_aset=4)',
                 fontsize=11, fontweight='bold')

    fig.tight_layout()
    fig.savefig(os.path.join(save_dir, 'surface_penghasilan_tanggungan.png'), dpi=150)
    plt.close(fig)
    print(f"[OK] surface_penghasilan_tanggungan.png saved to {save_dir}/")
