"use client";

import { useRef, useState, useMemo, useEffect } from "react";
import { Marker, Popup } from "react-leaflet";
import { API_BASE, createHouseholdIcon, POVERTY_COLORS } from "@/lib/constants";

interface PoorHouseholdMarkerProps {
  household: any;
  isDragMode: boolean;
  onUpdate: (id: number, data: any) => void;
  onDelete: (id: number) => void;
  toast: any;
  coverageOwner: any;
}

export default function PoorHouseholdMarker({
  household, isDragMode, onUpdate, onDelete, toast, coverageOwner,
}: PoorHouseholdMarkerProps) {
  const markerRef = useRef<any>(null);
  const [deleting, setDeleting] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editData, setEditData] = useState({
    head_name: household.head_name,
    family_count: household.family_count,
    poverty_level: household.poverty_level,
    notes: household.notes || "",
  });

  const householdRef = useRef(household);
  const onUpdateRef = useRef(onUpdate);
  const toastRef = useRef(toast);
  const isDraggingRef = useRef(false);

  useEffect(() => { householdRef.current = household; }, [household]);
  useEffect(() => { onUpdateRef.current = onUpdate; }, [onUpdate]);
  useEffect(() => { toastRef.current = toast; }, [toast]);
  useEffect(() => {
    if (!editing) {
      setEditData({
        head_name: household.head_name,
        family_count: household.family_count,
        poverty_level: household.poverty_level,
        notes: household.notes || "",
      });
    }
  }, [household, editing]);

  const eventHandlers = useMemo(() => ({
    dragstart() {
      isDraggingRef.current = true;
      const m = markerRef.current;
      if (m?._icon) m._icon.classList.add("marker-dragging");
    },
    async dragend() {
      isDraggingRef.current = false;
      const m = markerRef.current;
      if (!m) return;
      if (m._icon) m._icon.classList.remove("marker-dragging");

      const { lat, lng } = m.getLatLng();
      const hh = householdRef.current;

      try {
        const res = await fetch(`${API_BASE}/api/update_poor_household.php`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: hh.id, latitude: lat, longitude: lng }),
        });
        const data = await res.json();
        if (data.success) {
          onUpdateRef.current(hh.id, { latitude: lat, longitude: lng });
          toastRef.current?.success("Household moved");
        } else {
          m.setLatLng([hh.latitude, hh.longitude]);
          toastRef.current?.error(data.error || "Failed to update position");
        }
      } catch {
        m.setLatLng([hh.latitude, hh.longitude]);
        toastRef.current?.error("Network error — position not saved");
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), []);

  const handleDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    try {
      const res = await fetch(`${API_BASE}/api/delete_poor_household.php`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: household.id }),
      });
      const data = await res.json();
      if (data.success) {
        onDelete(household.id);
        toast?.success("Household deleted");
      } else {
        toast?.error(data.error || "Failed to delete");
      }
    } catch {
      toast?.error("Network error — delete failed");
    } finally {
      setDeleting(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (saving) return;
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/api/update_poor_household.php`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: household.id, ...editData }),
      });
      const data = await res.json();
      if (data.success) {
        onUpdate(household.id, editData);
        setEditing(false);
        toast?.success("Household updated");
      } else {
        toast?.error(data.error || "Failed to update");
      }
    } catch {
      toast?.error("Network error — update failed");
    } finally {
      setSaving(false);
    }
  };

  const markerPosition = useMemo(
    () => [household.latitude, household.longitude] as [number, number],
    [household.latitude, household.longitude]
  );
  const markerIcon = useMemo(
    () => createHouseholdIcon(household.poverty_level),
    [household.poverty_level]
  );
  const badgeBg = POVERTY_COLORS[household.poverty_level] || POVERTY_COLORS.Miskin;

  return (
    <Marker
      position={markerPosition}
      icon={markerIcon}
      draggable={!!isDragMode}
      ref={markerRef}
      eventHandlers={eventHandlers}
    >
      <Popup closeButton={false}>
        <div className="popup-card">
          <div className="popup-badge" style={{ background: badgeBg, color: "#fff" }}>
            RTM · {household.poverty_level}
          </div>

          {editing ? (
            <form onSubmit={handleSaveEdit} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div className="popup-field">
                <label>Nama KK</label>
                <input
                  type="text"
                  value={editData.head_name}
                  onChange={(e) => setEditData((d) => ({ ...d, head_name: e.target.value }))}
                  required
                  autoFocus
                />
              </div>
              <div className="popup-field">
                <label>Jumlah Jiwa</label>
                <input
                  type="number"
                  min={1}
                  value={editData.family_count}
                  onChange={(e) => setEditData((d) => ({ ...d, family_count: parseInt(e.target.value) || 1 }))}
                />
              </div>
              <div className="popup-field">
                <label>Tingkat</label>
                <select
                  value={editData.poverty_level}
                  onChange={(e) => setEditData((d) => ({ ...d, poverty_level: e.target.value }))}
                >
                  <option value="Extreme">Extreme</option>
                  <option value="Miskin">Miskin</option>
                  <option value="Rentan">Rentan</option>
                </select>
              </div>
              <div className="popup-field">
                <label>Catatan</label>
                <input
                  type="text"
                  value={editData.notes}
                  onChange={(e) => setEditData((d) => ({ ...d, notes: e.target.value }))}
                  placeholder="Opsional"
                />
              </div>
              <div className="popup-actions" style={{ borderTop: "none", paddingTop: 0 }}>
                <button type="button" className="popup-btn popup-btn-secondary" onClick={() => setEditing(false)}>
                  ✕
                </button>
                <button type="submit" className="popup-btn popup-btn-primary" disabled={saving} style={{ flex: 2 }}>
                  {saving ? "Saving..." : "Simpan"}
                </button>
              </div>
            </form>
          ) : (
            <>
              <h3>{household.head_name}</h3>
              <div className="popup-meta">
                <div className="popup-meta-item">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                  <span>{household.family_count} jiwa</span>
                </div>
                {household.notes && (
                  <div className="popup-meta-item">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                    <span style={{ fontStyle: "italic", opacity: 0.8 }}>{household.notes}</span>
                  </div>
                )}
                <div
                  className={`coverage-indicator ${coverageOwner ? "covered" : "uncovered"}`}
                >
                  {coverageOwner ? `Terjangkau: ${coverageOwner.name}` : "Belum terjangkau"}
                </div>
              </div>
              <div className="popup-actions">
                <button className="popup-btn popup-btn-secondary" onClick={() => setEditing(true)}>
                  Edit
                </button>
                <button className="popup-btn popup-btn-danger" onClick={handleDelete} disabled={deleting}>
                  {deleting ? "..." : "Hapus"}
                </button>
              </div>
            </>
          )}
        </div>
      </Popup>
    </Marker>
  );
}
