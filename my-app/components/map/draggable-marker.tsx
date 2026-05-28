"use client";

import { useRef, useState, useMemo, useEffect } from "react";
import { Marker, Popup, Circle } from "react-leaflet";
import {
  API_BASE,
  getPinIcon,
  getCategoryLabel,
  isReligiousPlace,
  MAX_RADIUS_METERS,
} from "@/lib/constants";

interface DraggableMarkerProps {
  location: any;
  onUpdate: (id: number, data: any) => void;
  onDelete: (id: number) => void;
  isDragMode: boolean;
  toast: any;
  onHighlight?: (id: number) => void;
  coverageData?: { coveredHouseholds: number; coveredPeople: number } | null;
}

export default function DraggableMarker({
  location,
  onUpdate,
  onDelete,
  isDragMode,
  toast,
  onHighlight,
  coverageData,
}: DraggableMarkerProps) {
  const markerRef = useRef<any>(null);
  const circleRef = useRef<any>(null);
  const [deleting, setDeleting] = useState(false);
  const [updatingRadius, setUpdatingRadius] = useState(false);
  const [localRadius, setLocalRadius] = useState(location.radius || 0);

  const locationRef = useRef(location);
  const onUpdateRef = useRef(onUpdate);
  const toastRef = useRef(toast);
  const onHighlightRef = useRef(onHighlight);
  const isDraggingRef = useRef(false);

  useEffect(() => { locationRef.current = location; }, [location]);
  useEffect(() => { onUpdateRef.current = onUpdate; }, [onUpdate]);
  useEffect(() => { toastRef.current = toast; }, [toast]);
  useEffect(() => { onHighlightRef.current = onHighlight; }, [onHighlight]);
  useEffect(() => { setLocalRadius(location.radius || 0); }, [location.radius]);

  const eventHandlers = useMemo(
    () => ({
      popupopen() {
        if (!isDraggingRef.current) {
          onHighlightRef.current?.(locationRef.current.id);
        }
      },
      dragstart() {
        isDraggingRef.current = true;
        const m = markerRef.current;
        if (m?._icon) m._icon.classList.add("marker-dragging");
      },
      drag(e: any) {
        const { lat, lng } = e.target.getLatLng();
        if (circleRef.current) circleRef.current.setLatLng([lat, lng]);
      },
      async dragend() {
        isDraggingRef.current = false;
        const m = markerRef.current;
        if (!m) return;
        if (m._icon) m._icon.classList.remove("marker-dragging");

        const { lat, lng } = m.getLatLng();
        const loc = locationRef.current;

        try {
          const res = await fetch(`${API_BASE}/api/update_location.php`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: loc.id, latitude: lat, longitude: lng }),
          });
          const data = await res.json();
          if (data.success) {
            onUpdateRef.current(loc.id, { latitude: lat, longitude: lng });
            toastRef.current?.success("Location moved");
          } else {
            m.setLatLng([loc.latitude, loc.longitude]);
            if (circleRef.current)
              circleRef.current.setLatLng([loc.latitude, loc.longitude]);
            toastRef.current?.error(data.error || "Failed to update location");
          }
        } catch {
          m.setLatLng([loc.latitude, loc.longitude]);
          if (circleRef.current)
            circleRef.current.setLatLng([loc.latitude, loc.longitude]);
          toastRef.current?.error("Network error — location not saved");
        }
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const handleRadiusUpdate = async (newRadius: number) => {
    const radiusVal = Math.round(newRadius);
    if (isNaN(radiusVal)) return;
    setUpdatingRadius(true);
    try {
      const res = await fetch(`${API_BASE}/api/update_location.php`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: location.id,
          latitude: location.latitude,
          longitude: location.longitude,
          radius: radiusVal,
        }),
      });
      const data = await res.json();
      if (data.success) {
        onUpdate(location.id, { radius: radiusVal });
      }
    } catch {
      console.error("Failed to update radius");
    } finally {
      setUpdatingRadius(false);
    }
  };

  const handleDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    try {
      const res = await fetch(`${API_BASE}/api/delete_location.php`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: location.id }),
      });
      const data = await res.json();
      if (data.success) {
        onDelete(location.id);
        toast?.success("Location deleted");
      } else {
        toast?.error(data.error || "Failed to delete");
      }
    } catch {
      toast?.error("Network error — delete failed");
    } finally {
      setDeleting(false);
    }
  };

  const isReligious = isReligiousPlace(location);

  const markerPosition = useMemo(
    () => [location.latitude, location.longitude] as [number, number],
    [location.latitude, location.longitude]
  );
  const markerIcon = useMemo(
    () => getPinIcon(location),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [location.status, location.name]
  );
  const color =
    String(markerIcon.options.html || "").match(/fill="([^"]+)"/)?.[1] || "#ff385c";

  return (
    <>
      {isReligious && localRadius > 0 && (
        <Circle
          ref={circleRef}
          center={markerPosition}
          radius={localRadius}
          interactive={false}
          pathOptions={{
            color,
            fillColor: color,
            fillOpacity: 0.15,
            weight: 2,
            dashArray: "5, 10",
          }}
        />
      )}
      <Marker
        position={markerPosition}
        icon={markerIcon}
        draggable={!!isDragMode}
        ref={markerRef}
        eventHandlers={eventHandlers}
      >
        <Popup closeButton={false}>
          <div className="popup-card">
            <div className="popup-badge">
              {getCategoryLabel(location)} · #{location.no}
            </div>
            <h3>{location.name}</h3>

            <div className="popup-meta">
              <div className="popup-meta-item">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                <span>
                  {Number(location.latitude).toFixed(6)},{" "}
                  {Number(location.longitude).toFixed(6)}
                </span>
              </div>
              {location.status && (
                <div className="popup-meta-item">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                  <span>{location.status}</span>
                </div>
              )}
            </div>

            {isReligious && (
              <div className="radius-control">
                <div className="popup-meta-item" style={{ marginBottom: 8 }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="2" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="22"/><line x1="2" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="22" y2="12"/></svg>
                  <span style={{ fontSize: 11, fontWeight: 500 }}>Radius Coverage</span>
                </div>
                <div className="radius-row">
                  <input
                    type="range"
                    min={0}
                    max={MAX_RADIUS_METERS}
                    step={10}
                    value={localRadius}
                    onChange={(e) => setLocalRadius(parseInt(e.target.value))}
                    onMouseUp={(e) => handleRadiusUpdate(parseInt((e.target as HTMLInputElement).value))}
                    onTouchEnd={(e) => handleRadiusUpdate(parseInt((e.target as HTMLInputElement).value))}
                    style={{ flex: 1, accentColor: "var(--ab-primary)" }}
                  />
                  <input
                    type="number"
                    value={localRadius}
                    onChange={(e) => setLocalRadius(parseInt(e.target.value) || 0)}
                    onBlur={(e) => handleRadiusUpdate(parseInt(e.target.value))}
                    disabled={updatingRadius}
                  />
                  <span className="radius-unit">m</span>
                </div>
                <div
                  className={`coverage-indicator ${coverageData?.coveredHouseholds ? "covered" : "uncovered"}`}
                >
                  {coverageData?.coveredHouseholds
                    ? `${coverageData.coveredHouseholds} rumah · ${coverageData.coveredPeople} jiwa`
                    : localRadius > 0
                    ? "Tidak ada RTM dalam radius"
                    : "—"}
                </div>
              </div>
            )}

            <div className="popup-actions">
              <button
                className="popup-btn popup-btn-danger"
                onClick={handleDelete}
                disabled={deleting}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                {deleting ? "Removing..." : "Delete"}
              </button>
            </div>
          </div>
        </Popup>
      </Marker>
    </>
  );
}
