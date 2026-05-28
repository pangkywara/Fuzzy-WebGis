"use client";

import { useRef, useState, useEffect } from "react";
import { Polyline, Popup } from "react-leaflet";
import * as turf from "@turf/turf";
import { API_BASE, getRoadColor } from "@/lib/constants";

interface EditableRoadProps {
  road: any;
  onUpdate: (id: number, data: any) => void;
  onDelete: (id: number) => void;
  toast: any;
  onHighlight?: (id: number) => void;
}

export default function EditableRoad({ road, onUpdate, onDelete, toast, onHighlight }: EditableRoadProps) {
  const layerRef = useRef<any>(null);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({ name: road.name, status: road.status });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    if (!layerRef.current) return;
    const layer = layerRef.current;

    const handleGeometryChange = async () => {
      const geojson = layer.toGeoJSON();
      const length = turf.length(geojson, { units: "meters" });
      const coords = geojson.geometry.coordinates;

      try {
        const res = await fetch(`${API_BASE}/api/update_road.php`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: road.id, coordinates: coords, length }),
        });
        if (res.ok) onUpdate(road.id, { coordinates: coords, length });
        else toast?.error("Failed to save road geometry");
      } catch (err) {
        console.error("Save geom fail", err);
        toast?.error("Network error saving road geometry");
      }
    };

    layer.on("pm:update", handleGeometryChange);
    layer.on("pm:dragend", handleGeometryChange);
    return () => {
      layer.off("pm:update", handleGeometryChange);
      layer.off("pm:dragend", handleGeometryChange);
    };
  }, [road.id, onUpdate, toast]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const trimmedName = formData.name.trim();
    if (!trimmedName) { toast?.error("Road name is required"); return; }
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/api/update_road.php`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: road.id, name: trimmedName, status: formData.status }),
      });
      if (res.ok) {
        onUpdate(road.id, { name: trimmedName, status: formData.status });
        setEditing(false);
        toast?.success("Road saved");
      } else {
        toast?.error("Failed to save road");
      }
    } catch {
      toast?.error("Network error — road not saved");
    } finally { setSaving(false); }
  };

  const confirmDelete = async () => {
    setShowDeleteConfirm(false);
    setDeleting(true);
    try {
      const res = await fetch(`${API_BASE}/api/delete_road.php`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: road.id }),
      });
      if (res.ok) {
        onDelete(road.id);
        toast?.success("Road deleted");
      } else {
        toast?.error("Failed to delete road");
      }
    } catch {
      toast?.error("Network error — road not deleted");
    } finally { setDeleting(false); }
  };

  const color = getRoadColor(road.status);

  return (
    <Polyline
      ref={layerRef}
      positions={road.coordinates.map((c: number[]) => [c[1], c[0]])}
      color={color}
      weight={5}
      eventHandlers={{ popupopen: () => onHighlight?.(road.id) }}
    >
      <Popup closeButton={false}>
        {showDeleteConfirm ? (
          <div className="popup-card">
            <h3>Delete &ldquo;{road.name}&rdquo;?</h3>
            <p style={{ fontSize: 14, color: "var(--ab-body)", margin: "8px 0" }}>
              This will permanently remove the road.
            </p>
            <div className="popup-actions" style={{ borderTop: "none", paddingTop: 0 }}>
              <button className="popup-btn popup-btn-secondary" onClick={() => setShowDeleteConfirm(false)}>Cancel</button>
              <button className="popup-btn popup-btn-danger" onClick={confirmDelete}>Delete</button>
            </div>
          </div>
        ) : !editing ? (
          <div className="popup-card">
            <div className="popup-badge" style={{ background: color, color: "#fff" }}>
              {road.status}
            </div>
            <h3>{road.name}</h3>
            <div className="popup-meta">
              <div className="popup-meta-item">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 6L6 18"/><path d="M6 6l12 12"/></svg>
                <span>Length: {(road.length || 0).toFixed(2)} m</span>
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
            <div className="popup-badge">Editing Road</div>
            <div className="popup-field">
              <label>Name</label>
              <input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
            </div>
            <div className="popup-field">
              <label>Status</label>
              <select value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value })}>
                <option value="National Road">National Road</option>
                <option value="Provincial Road">Provincial Road</option>
                <option value="Regency Road">Regency Road</option>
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
    </Polyline>
  );
}
