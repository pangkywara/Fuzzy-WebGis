import React, { useRef, useState, useMemo, useEffect } from 'react';
import { Marker, Popup, Circle } from 'react-leaflet';
import { MapPin, Clock, Trash, ArrowsInCardinal, NotePencil, Check, X, CaretDown, Hash } from '@phosphor-icons/react';
import { API_BASE, getPinIcon, getCategoryEmoji, isReligiousPlace, MAX_RADIUS_METERS } from '../../config/constants';
import { Slider } from '../ui/slider';

function getCategoryFromLocation(loc) {
  const emoji = getCategoryEmoji(loc);
  if (emoji === '🕌') return 'Mosque';
  if (emoji === '⛪') return 'Church';
  if (emoji === '🛕') return 'Temple';
  return 'Gas Station';
}

function DraggableMarker({ location, onUpdate, onDelete, isDragMode, toast, onHighlight, coverageData }) {
  const markerRef = useRef(null);
  const circleRef = useRef(null);
  const [deleting, setDeleting] = useState(false);
  const [updatingRadius, setUpdatingRadius] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editData, setEditData] = useState(() => {
    const category = getCategoryFromLocation(location);
    return { name: location.name, category, open_hour: category === 'Gas Station' ? (location.status || '') : '' };
  });

  const [localRadius, setLocalRadius] = useState(location.radius || 0);

  // Keep refs to latest values so event handlers never go stale and eventHandlers stays stable
  const locationRef = useRef(location);
  const onUpdateRef = useRef(onUpdate);
  const toastRef = useRef(toast);
  const onHighlightRef = useRef(onHighlight);
  const isDraggingRef = useRef(false);

  useEffect(() => { locationRef.current = location; }, [location]);
  useEffect(() => { onUpdateRef.current = onUpdate; }, [onUpdate]);
  useEffect(() => { toastRef.current = toast; }, [toast]);
  useEffect(() => { onHighlightRef.current = onHighlight; }, [onHighlight]);

  useEffect(() => {
    setLocalRadius(location.radius || 0);
  }, [location.radius]);

  useEffect(() => {
    if (!editing) {
      const category = getCategoryFromLocation(location);
      setEditData({ name: location.name, category, open_hour: category === 'Gas Station' ? (location.status || '') : '' });
    }
  }, [location, editing]);

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (saving) return;
    setSaving(true);
    const finalStatus = editData.category === 'Gas Station' ? editData.open_hour : editData.category;
    try {
      const res = await fetch(`${API_BASE}/api/update_location.php`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: location.id, name: editData.name, open_hour: finalStatus }),
      });
      const data = await res.json();
      if (data.success) {
        onUpdate(location.id, { name: editData.name, status: finalStatus });
        setEditing(false);
        toast?.success('Location updated');
      } else {
        toast?.error(data.error || 'Failed to update');
      }
    } catch {
      toast?.error('Network error — update failed');
    } finally {
      setSaving(false);
    }
  };

  // Stable event handlers — empty deps so react-leaflet never rebinds during drag
  const eventHandlers = useMemo(() => ({
    popupopen() {
      // Guard: don't trigger state update while dragging (would cause setIcon mid-drag)
      if (!isDraggingRef.current) {
        onHighlightRef.current?.(locationRef.current.id);
      }
    },
    dragstart() {
      isDraggingRef.current = true;
      const m = markerRef.current;
      if (m?._icon) m._icon.classList.add('marker-dragging');
    },
    drag(e) {
      const { lat, lng } = e.target.getLatLng();
      if (circleRef.current) circleRef.current.setLatLng([lat, lng]);
    },
    async dragend() {
      isDraggingRef.current = false;
      const m = markerRef.current;
      if (!m) return;
      if (m._icon) m._icon.classList.remove('marker-dragging');

      const { lat, lng } = m.getLatLng();
      const loc = locationRef.current;

      try {
        const res = await fetch(`${API_BASE}/api/update_location.php`, {
          method: 'PUT', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: loc.id, latitude: lat, longitude: lng }),
        });
        const data = await res.json();
        if (data.success) {
          onUpdateRef.current(loc.id, { latitude: lat, longitude: lng });
          toastRef.current?.success('Location moved');
        } else {
          m.setLatLng([loc.latitude, loc.longitude]);
          if (circleRef.current) circleRef.current.setLatLng([loc.latitude, loc.longitude]);
          toastRef.current?.error(data.error || 'Failed to update location');
        }
      } catch {
        m.setLatLng([loc.latitude, loc.longitude]);
        if (circleRef.current) circleRef.current.setLatLng([loc.latitude, loc.longitude]);
        toastRef.current?.error('Network error — location not saved');
      }
    },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), []);

  const handleRadiusUpdate = async (newRadius) => {
    const radiusVal = parseInt(newRadius);
    if (isNaN(radiusVal)) return;

    setUpdatingRadius(true);
    try {
      const res = await fetch(`${API_BASE}/api/update_location.php`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: location.id,
          latitude: location.latitude,
          longitude: location.longitude,
          radius: radiusVal
        }),
      });
      const data = await res.json();
      if (data.success) {
        onUpdate(location.id, { radius: radiusVal });
      }
    } catch {
      console.error('Failed to update radius');
    } finally {
      setUpdatingRadius(false);
    }
  };

  const handleDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    try {
      const res = await fetch(`${API_BASE}/api/delete_location.php`, {
        method: 'DELETE', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: location.id }),
      });
      const data = await res.json();
      if (data.success) {
        onDelete(location.id);
        toast?.success('Location deleted');
      } else {
        toast?.error(data.error || 'Failed to delete');
      }
    } catch {
      toast?.error('Network error — delete failed');
    } finally { setDeleting(false); }
  };

  const isReligious = isReligiousPlace(location);

  // Memoize position and icon so react-leaflet only calls setLatLng/setIcon when values actually
  // change — not on every render. Without this, any re-render (e.g. from sidebar state updates)
  // causes setIcon to replace the icon's DOM element mid-drag, detaching Leaflet's drag handler.
  const markerPosition = useMemo(
    () => [location.latitude, location.longitude],
    [location.latitude, location.longitude],
  );
  const markerIcon = useMemo(
    () => getPinIcon(location),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [location.status, location.name],
  );
  const color = markerIcon.options.html.match(/fill="([^"]+)"/)?.[1] || '#00A699';

  return (
    <>
      {isReligious && localRadius > 0 && (
        <Circle
          ref={circleRef}
          center={markerPosition}
          radius={localRadius}
          interactive={false}
          pathOptions={{ color, fillColor: color, fillOpacity: 0.15, weight: 2, dashArray: '5, 10' }}
        />
      )}
      <Marker
        position={markerPosition}
        icon={markerIcon}
        draggable={!!isDragMode}
        ref={markerRef}
        eventHandlers={eventHandlers}
      >
        <Popup className="illustrative-popup small-variant" closeButton={false}>
          <div className="card-form">
            <div className="card-illustration mini">
              <div className="icon-circle small">
                <span style={{ fontSize: '20px' }}>{getCategoryEmoji(location)}</span>
              </div>
              {isDragMode && <span className="drag-label">Drag Mode Active</span>}
            </div>

            <div className="card-content small-padding">
              {editing ? (
                <form onSubmit={handleSaveEdit} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div className="form-field">
                    <label className="field-label"><Hash size={12} weight="bold" /><span>Kategori</span></label>
                    <div className="input-wrapper select-wrapper">
                      <select
                        value={editData.category}
                        onChange={e => setEditData(d => ({ ...d, category: e.target.value, open_hour: '' }))}
                        className="category-select"
                      >
                        <option value="Gas Station">Gas Station</option>
                        <option value="Mosque">Mosque</option>
                        <option value="Church">Church</option>
                        <option value="Temple">Temple</option>
                      </select>
                      <CaretDown size={12} weight="bold" className="select-arrow" />
                    </div>
                  </div>
                  <div className="form-field">
                    <label className="field-label"><MapPin size={12} weight="bold" /><span>Nama</span></label>
                    <div className="input-wrapper">
                      <input
                        type="text"
                        value={editData.name}
                        onChange={e => setEditData(d => ({ ...d, name: e.target.value }))}
                        required
                        autoFocus
                      />
                    </div>
                  </div>
                  {editData.category === 'Gas Station' && (
                    <div className="form-field">
                      <label className="field-label"><Clock size={12} weight="bold" /><span>Jam Buka</span></label>
                      <div className="input-wrapper">
                        <input
                          type="text"
                          value={editData.open_hour}
                          onChange={e => setEditData(d => ({ ...d, open_hour: e.target.value }))}
                          placeholder="e.g. 24 Hours"
                        />
                      </div>
                    </div>
                  )}
                  <div style={{ display: 'flex', gap: 6, marginTop: 2 }}>
                    <button type="button" className="cancel-btn" style={{ flex: 1 }} onClick={() => setEditing(false)}>
                      <X size={13} />
                    </button>
                    <button type="submit" className="card-action-btn" style={{ flex: 2, margin: 0 }} disabled={saving}>
                      <Check size={13} />
                      <span>{saving ? 'Saving...' : 'Simpan'}</span>
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="info-badge">LOCATION #{location.no}</div>
                  <h3>{location.name}</h3>

                  <div className="mini-details">
                    <div className="detail-item">
                      <MapPin size={14} weight="fill" />
                      <span>{Number(location.latitude).toFixed(6)}, {Number(location.longitude).toFixed(6)}</span>
                    </div>
                    {location.status && (
                      <div className="detail-item">
                        <Clock size={14} weight="fill" />
                        <span>{location.status}</span>
                      </div>
                    )}

                    {isReligious && (
                      <div className="radius-control-group">
                        <div className="detail-item">
                          <ArrowsInCardinal size={14} weight="fill" />
                          <span>Radius Coverage</span>
                        </div>
                        <div className="radius-interactive">
                          <Slider
                            value={[localRadius]}
                            max={MAX_RADIUS_METERS}
                            step={10}
                            onValueChange={(val) => setLocalRadius(val[0])}
                            onValueCommit={(val) => handleRadiusUpdate(val[0])}
                            className="radius-slider"
                          />
                          <div className="radius-input-wrapper">
                            <input
                              type="number"
                              value={localRadius}
                              onChange={(e) => setLocalRadius(parseInt(e.target.value) || 0)}
                              onBlur={(e) => handleRadiusUpdate(e.target.value)}
                              disabled={updatingRadius}
                            />
                            <span className="unit">m</span>
                          </div>
                        </div>

                        <div className="coverage-summary">
                          <div className="coverage-summary-label">Cakupan RTM</div>
                          {(coverageData?.coveredHouseholds > 0) ? (
                            <div className="coverage-summary-value">
                              {coverageData.coveredHouseholds} rumah · {coverageData.coveredPeople} jiwa
                            </div>
                          ) : (
                            <div className="coverage-summary-empty">
                              {localRadius > 0 ? 'Tidak ada RTM dalam radius' : '—'}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            {!editing && (
              <div style={{ display: 'flex' }}>
                <button
                  className="card-action-btn"
                  style={{ flex: 1, margin: 0, background: 'var(--lin-surface-2)', color: 'var(--lin-ink)', borderRight: '1px solid var(--lin-hairline)' }}
                  onClick={() => setEditing(true)}
                >
                  <NotePencil size={15} weight="bold" />
                  <span>Edit</span>
                </button>
                <button
                  className="card-action-btn delete-variant"
                  style={{ flex: 1, margin: 0 }}
                  onClick={handleDelete}
                  disabled={deleting}
                >
                  <Trash size={15} weight="bold" />
                  <span>{deleting ? '...' : 'Delete'}</span>
                </button>
              </div>
            )}
          </div>
        </Popup>
      </Marker>
    </>
  );
}

export default DraggableMarker;
