"use client";

import { useRef, useState, useEffect } from "react";
import { Polygon, Popup } from "react-leaflet";
import * as turf from "@turf/turf";
import { API_BASE, getLandColor } from "@/lib/constants";

interface EditableLandProps {
  land: any;
  onUpdate: (id: number, data: any) => void;
  onDelete: (id: number) => void;
  toast: any;
  onHighlight?: (id: number) => void;
}

export default function EditableLand({ land, onUpdate, onDelete, toast, onHighlight }: EditableLandProps) {
  const layerRef = useRef<any>(null);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({ name: land.name, status: land.status });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const ringCoords = Array.isArray(land.coordinates?.[0]) ? land.coordinates[0] : [];

  useEffect(() => {
    if (!ringCoords.length || !layerRef.current) return;
    const layer = layerRef.current;

    const handleGeometryChange = async () => {
      const geojson = layer.toGeoJSON();
      const area = turf.area(geojson);
      const coords = geojson.geometry.coordinates;

      try {
        const res = await fetch(`${API_BASE}/api/update_land.php`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: land.id, coordinates: coords, area }),
        });
        if (res.ok) onUpdate(land.id, { coordinates: coords, area });
        else toast?.error("Failed to save land geometry");
      } catch (err) {
        console.error("Save geom fail", err);
        toast?.error("Network error saving land geometry");
      }
    };

    layer.on("pm:update", handleGeometryChange);
    layer.on("pm:dragend", handleGeometryChange);
    return () => {
      layer.off("pm:update", handleGeometryChange);
      layer.off("pm:dragend", handleGeometryChange);
    };
  }, [land.id, onUpdate, toast, ringCoords.length]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const trimmedName = formData.name.trim();
    if (!trimmedName) { toast?.error("Land parcel name is required"); return; }
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/api/update_land.php`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: land.id, name: trimmedName, status: formData.status }),
      });
      if (res.ok) {
        onUpdate(land.id, { name: trimmedName, status: formData.status });
        setEditing(false);
        toast?.success("Land parcel saved");
      } else {
        toast?.error("Failed to save land parcel");
      }
    } catch {
      toast?.error("Network error — land parcel not saved");
    } finally { setSaving(false); }
  };

  const confirmDelete = async () => {
    setShowDeleteConfirm(false);
    setDeleting(true);
    try {
      const res = await fetch(`${API_BASE}/api/delete_land.php`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: land.id }),
      });
      if (res.ok) {
        onDelete(land.id);
        toast?.success("Land parcel deleted");
      } else {
        toast?.error("Failed to delete land parcel");
      }
    } catch {
      toast?.error("Network error — land parcel not deleted");
    } finally { setDeleting(false); }
  };

  if (!ringCoords.length) return null;

  const color = getLandColor(land.status);

  return (
    <Polygon
      ref={layerRef}
      positions={ringCoords.map((c: number[]) => [c[1], c[0]])}
      color={color}
      eventHandlers={{ popupopen: () => onHighlight?.(land.id) }}
    >
      <Popup closeButton={false}>
        {showDeleteConfirm ? (
          <div className="popup-card">
            <h3>Delete &ldquo;{land.name}&rdquo;?</h3>
            <p style={{ fontSize: 14, color: "var(--ab-body)", margin: "8px 0" }}>
              This will permanently remove the land parcel.
            </p>
            <div className="popup-actions" style={{ borderTop: "none", paddingTop: 0 }}>
              <button className="popup-btn popup-btn-secondary" onClick={() => setShowDeleteConfirm(false)}>Cancel</button>
              <button className="popup-btn popup-btn-danger" onClick={confirmDelete}>Delete</button>
            </div>
          </div>
        ) : !editing ? (
          <div className="popup-card">
            <div className="popup-badge" style={{ background: color, color: "#fff" }}>
              {land.status}
            </div>
            <h3>{land.name}</h3>
            <div className="popup-meta">
              <div className="popup-meta-item">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="3" width="18" height="18" rx="2"/></svg>
                <span>Area: {(land.area || 0).toFixed(2)} m²</span>
              </div>
            </div>
            <div className="popup-actions">
              <button className="popup-btn popup-btn-secondary" onClick={() => setEditing(true)}>Edit</button>
              <button className="popup-btn popup-btn-danger" onClick={() => setShowDeleteConfirm(true)} disabled={deleting}>
                {deleting ? "..." : "Delete"}
              </button>
            </div>
            <div style={{ fontSize: 12, color: "var(--ab-muted-soft)", marginTop: 8 }}>
              Use map toolbar to drag/edit points
            </div>
          </div>
        ) : (
          <form onSubmit={handleSave} className="popup-card">
            <div className="popup-badge">Editing Land</div>
            <div className="popup-field">
              <label>Name</label>
              <input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
            </div>
            <div className="popup-field">
              <label>Status</label>
              <select value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value })}>
                <option value="SHM">SHM</option>
                <option value="HGB">HGB</option>
                <option value="HGU">HGU</option>
                <option value="HP">HP</option>
              </select>
            </div>
            <div className="popup-actions" style={{ borderTop: "none", paddingTop: 0 }}>
              <button type="button" className="popup-btn popup-btn-secondary" onClick={() => setEditing(false)}>Cancel</button>
              <button type="submit" className="popup-btn popup-btn-primary" disabled={saving}>
                {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </form>
        )}
      </Popup>
    </Polygon>
  );
}
