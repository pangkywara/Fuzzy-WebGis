import pandas as pd
from tabulate import tabulate
from fuzzy.engine import build_fuzzy_system, run_batch, plot_all_mf, plot_results, plot_surface

SAVE_DIR = 'report_figures'
CSV_PATH = 'data_warga.csv'

HEADER = """
============================================================
SISTEM FUZZY PRIORITAS BANTUAN SOSIAL - WEST KALIMANTAN
============================================================"""


def format_penghasilan(val: float) -> str:
    return f"Rp {int(val):>10,}"


def print_table(df: pd.DataFrame) -> None:
    ranked = df.sort_values('skor', ascending=False).reset_index(drop=True)
    rows = []
    for i, row in ranked.iterrows():
        rows.append([
            i + 1,
            row['nama'],
            format_penghasilan(row['penghasilan']),
            int(row['tanggungan']),
            int(row['kondisi_rumah']),
            int(row['kepemilikan_aset']),
            f"{row['skor']:.2f}",
            row['prioritas'],
        ])
    headers = ['No', 'Nama', 'Penghasilan', 'Tang', 'Rumah', 'Aset', 'Skor', 'Prioritas']
    print(tabulate(rows, headers=headers, tablefmt='simple'))


def print_distribution(df: pd.DataFrame) -> None:
    order = ['SANGAT TINGGI', 'TINGGI', 'SEDANG', 'RENDAH', 'TIDAK PRIORITAS']
    parts = [f"{cat}={(df['prioritas'] == cat).sum()}" for cat in order]
    print("Distribusi: " + " | ".join(parts))


if __name__ == '__main__':
    print(HEADER)

    print("\n[1/4] Memuat dataset...")
    df = pd.read_csv(CSV_PATH)

    print("[2/4] Membangun sistem fuzzy Mamdani...")
    sim = build_fuzzy_system()

    print("[3/4] Menghitung prioritas untuk semua warga...")
    result = run_batch(sim, df)

    print_table(result)
    print("=" * 60)
    print_distribution(result)
    print("=" * 60)

    print("\n[4/4] Mengekspor visualisasi ke report_figures/...")
    plot_all_mf(SAVE_DIR)
    plot_results(result, SAVE_DIR)
    plot_surface(sim, SAVE_DIR)

    print("\nSelesai. Semua gambar tersimpan di report_figures/")
