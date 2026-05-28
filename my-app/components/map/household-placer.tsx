"use client";

import { useState, useEffect } from "react";
import { Marker, Popup, useMap, useMapEvents } from "react-leaflet";
import { API_BASE, createHouseholdIcon } from "@/lib/constants";

interface HouseholdPlacerProps {
  active: boolean;
  onDisabled: () => void;
  onSave: (hh: any) => void;
  toast: any;
}

export default function HouseholdPlacer({ active, onDisabled, onSave, toast }: HouseholdPlacerProps) {
  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(null);
  const [formData, setFormData] = useState({
    head_name: "", family_count: 1, poverty_level: "Miskin", notes: "",
  });
  const [saving, setSaving] = useState(false);

  const map = useMap();

  useEffect(() => {
    if (active && (map as any).pm) (map as any).pm.disableDraw();
  }, [active, map]);

  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if (e.key === "Escape" && position) setPosition(null);
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [position]);

  useMapEvents({
    click(e) {
      if (!active) return;
      if ((map as any).pm?.globalDrawModeEnabled()) return;
      setPosition(e.latlng);
      setFormData({ head_name: "", family_count: 1, poverty_level: "Miskin", notes: "" });
      setSaving(false);
      onDisabled();
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!position || saving) return;
    setSaving(true);

    try {
      const res = await fetch(`${API_BASE}/api/save_poor_household.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          head_name: formData.head_name,
          family_count: Number(formData.family_count),
          poverty_level: formData.poverty_level,
          latitude: position.lat,
          longitude: position.lng,
          notes: formData.notes,
        }),
      });
      const data = await res.json();
      if (data.success) {
        onSave(data.household);
        setPosition(null);
        toast?.success("Rumah tangga miskin disimpan");
      } else {
        toast?.error(data.error || "Gagal menyimpan");
      }
    } catch {
      toast?.error("Network error — data tidak tersimpan");
    } finally {
      setSaving(false);
    }
  };

  if (!position) return null;

  const currentIcon = createHouseholdIcon(formData.poverty_level);

  return (
    <Marker position={position} icon={currentIcon}>
      <Popup closeButton={false}>
        <form onSubmit={handleSubmit} className="popup-card">
          <div className="popup-badge" style={{ background: "var(--ab-error)", color: "#fff" }}>
            Rumah Tangga Miskin
          </div>

          <div className="popup-field">
            <label>Tingkat Kemiskinan</label>
            <select
              value={formData.poverty_level}
              onChange={(e) => setFormData({ ...formData, poverty_level: e.target.value })}
            >
              <option value="Extreme">Extreme</option>
              <option value="Miskin">Miskin</option>
              <option value="Rentan">Rentan</option>
            </select>
          </div>

          <div className="popup-field">
            <label>Nama Kepala Keluarga</label>
            <input
              type="text"
              value={formData.head_name}
              onChange={(e) => setFormData({ ...formData, head_name: e.target.value })}
              placeholder="Nama KK"
              required
              autoFocus
            />
          </div>

          <div className="popup-field">
            <label>Jumlah Jiwa</label>
            <input
              type="number"
              min={1}
              value={formData.family_count}
              onChange={(e) => setFormData({ ...formData, family_count: parseInt(e.target.value) || 1 })}
            />
          </div>

          <div className="popup-field">
            <label>Catatan (opsional)</label>
            <input
              type="text"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Keterangan tambahan"
            />
          </div>

          <div style={{ fontSize: 12, color: "var(--ab-muted)", marginBottom: 8 }}>
            {position.lat.toFixed(6)}, {position.lng.toFixed(6)}
          </div>

          <div className="popup-actions" style={{ borderTop: "none", paddingTop: 0 }}>
            <button type="button" className="popup-btn popup-btn-secondary" onClick={() => setPosition(null)}>
              Batal
            </button>
            <button type="submit" className="popup-btn popup-btn-primary" disabled={saving} style={{ flex: 2 }}>
              {saving ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </form>
      </Popup>
    </Marker>
  );
}
