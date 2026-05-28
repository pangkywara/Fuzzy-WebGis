"use client";

import { useState, useEffect } from "react";
import { Marker, Popup, useMap, useMapEvents } from "react-leaflet";
import { API_BASE, PIN_NEW, MAX_RADIUS_METERS } from "@/lib/constants";

interface LocationMarkerProps {
  onSave: (loc: any) => void;
  nextNo: number;
  active: boolean;
  onDisabled: () => void;
  toast: any;
}

export default function LocationMarker({ onSave, nextNo, active, onDisabled, toast }: LocationMarkerProps) {
  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(null);
  const [formData, setFormData] = useState({ name: "", open_hour: "", category: "Gas Station", radius: 500 });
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
      setFormData({ name: "", open_hour: "", category: "Gas Station", radius: 500 });
      setSaving(false);
      onDisabled();
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!position || saving) return;
    setSaving(true);

    const finalStatus = formData.category === "Gas Station" ? formData.open_hour : formData.category;

    try {
      const res = await fetch(`${API_BASE}/api/save_location.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name,
          latitude: position.lat,
          longitude: position.lng,
          open_hour: finalStatus,
          radius: formData.category === "Gas Station" ? 0 : Number(formData.radius),
        }),
      });
      const data = await res.json();
      if (data.success) {
        onSave(data.location);
        setPosition(null);
        toast?.success("Location saved");
      } else {
        toast?.error(data.error || "Failed to save location");
      }
    } catch {
      toast?.error("Network error — location not saved");
    } finally {
      setSaving(false);
    }
  };

  if (!position) return null;

  const categories = [
    { label: "Gas Station" },
    { label: "Mosque" },
    { label: "Church" },
    { label: "Temple" },
  ];

  return (
    <Marker position={position} icon={PIN_NEW}>
      <Popup closeButton={false}>
        <form onSubmit={handleSubmit} className="popup-card">
          <div className="popup-badge">New Location</div>

          <div className="popup-field">
            <label>Category</label>
            <select
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            >
              {categories.map((cat) => (
                  <option key={cat.label} value={cat.label}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div className="popup-field">
            <label>Name</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Location name"
              required
              autoFocus
            />
          </div>

          {formData.category === "Gas Station" ? (
            <div className="popup-field">
              <label>Hours</label>
              <input
                type="text"
                value={formData.open_hour}
                onChange={(e) => setFormData({ ...formData, open_hour: e.target.value })}
                placeholder="e.g. 24 Hours"
              />
            </div>
          ) : (
            <div className="popup-field">
              <label>Radius (m)</label>
              <div className="radius-row">
                <input
                  type="range"
                  min={0}
                  max={MAX_RADIUS_METERS}
                  step={10}
                  value={formData.radius}
                  onChange={(e) => setFormData({ ...formData, radius: parseInt(e.target.value) })}
                  style={{ flex: 1, accentColor: "var(--ab-primary)" }}
                />
                <input
                  type="number"
                  value={formData.radius}
                  onChange={(e) => setFormData({ ...formData, radius: parseInt(e.target.value) || 0 })}
                  style={{ width: 72 }}
                />
                <span className="radius-unit">m</span>
              </div>
            </div>
          )}

          <div style={{ display: "flex", gap: 4, fontSize: 12, color: "var(--ab-muted)", marginBottom: 8 }}>
            <span>#{nextNo}</span>
            <span>·</span>
            <span>{position.lat.toFixed(6)}, {position.lng.toFixed(6)}</span>
          </div>

          <div className="popup-actions" style={{ borderTop: "none", paddingTop: 0 }}>
            <button
              type="button"
              className="popup-btn popup-btn-secondary"
              onClick={() => setPosition(null)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="popup-btn popup-btn-primary"
              disabled={saving}
              style={{ flex: 2 }}
            >
              {saving ? "Saving..." : "Save Location"}
            </button>
          </div>
        </form>
      </Popup>
    </Marker>
  );
}
