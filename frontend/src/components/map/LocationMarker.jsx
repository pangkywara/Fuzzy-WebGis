import React, { useState, useEffect } from 'react';
import { Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import { MapPin, Clock, TextAa, Hash, Mosque, Church, HandsPraying, GasPump, CaretDown } from '@phosphor-icons/react';
import { AnimatedPlus } from '../AnimatedIcons';
import { API_BASE, PIN_NEW, MAX_RADIUS_METERS } from '../../config/constants';
import { Slider } from '../ui/slider';

function LocationMarker({ onSave, nextNo, active, onDisabled, toast }) {
  const [position, setPosition] = useState(null);
  const [formData, setFormData] = useState({ name: '', open_hour: '', category: 'Gas Station', radius: 500 });
  const [saving, setSaving] = useState(false);

  const map = useMap();

  useEffect(() => {
    if (active && map.pm) {
      map.pm.disableDraw();
    }
  }, [active, map]);

  // Clear placement on Escape
  useEffect(() => {
    const fn = (e) => {
      if (e.key === 'Escape' && position) setPosition(null);
    };
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [position]);

  useMapEvents({
    click(e) {
      if (!active) return;
      if (map.pm && map.pm.globalDrawModeEnabled()) return;
      setPosition(e.latlng);
      setFormData({ name: '', open_hour: '', category: 'Gas Station', radius: 500 });
      setSaving(false);
      onDisabled();
    },
  });

  const handleSubmit = async (e) => {
    e.preventDefault(); e.stopPropagation();
    if (!position || saving) return;
    setSaving(true);

    const finalStatus = formData.category === 'Gas Station' ? formData.open_hour : formData.category;

    try {
      const res = await fetch(`${API_BASE}/api/save_location.php`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          latitude: position.lat,
          longitude: position.lng,
          open_hour: finalStatus,
          radius: formData.category === 'Gas Station' ? 0 : Number(formData.radius)
        }),
      });
      const data = await res.json();
      if (data.success) {
        onSave(data.location);
        setPosition(null);
        toast?.success('Location saved');
      } else {
        toast?.error(data.error || 'Failed to save location');
      }
    } catch {
      toast?.error('Network error — location not saved');
    } finally { setSaving(false); }
  };

  if (!position) return null;

  const categories = [
    { label: 'Gas Station', icon: GasPump, color: '#f59e0b' },
    { label: 'Mosque', icon: Mosque, color: '#059669' },
    { label: 'Church', icon: Church, color: '#7c3aed' },
    { label: 'Temple', icon: HandsPraying, color: '#ea580c' },
  ];

  return (
    <Marker position={position} icon={PIN_NEW}>
      <Popup className="illustrative-popup" closeButton={false}>
        <form onSubmit={handleSubmit} className="card-form">
          <div className="card-illustration mini">
            <div className="icon-circle small">
              <AnimatedPlus size={20} color="#00A699" />
            </div>
            <span className="drag-label">New Location</span>
          </div>

          <div className="card-content small-padding">
            <div className="input-group-modern">
              <div className="form-field">
                <label htmlFor="loc-category" className="field-label"><Hash size={14} weight="bold" /><span>Category</span></label>
                <div className="input-wrapper select-wrapper">
                  <select
                    id="loc-category"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="category-select"
                  >
                    {categories.map(cat => (
                      <option key={cat.label} value={cat.label}>{cat.label}</option>
                    ))}
                  </select>
                  <CaretDown size={14} weight="bold" className="select-arrow" />
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="loc-name" className="field-label"><TextAa size={14} weight="bold" /><span>Name</span></label>
                <div className="input-wrapper">
                  <input id="loc-name" type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="Location name" required autoFocus />
                </div>
              </div>

              <div className="form-row">
                {formData.category === 'Gas Station' ? (
                  <div className="form-field">
                    <label htmlFor="loc-hours" className="field-label"><Clock size={14} weight="bold" /><span>Hours</span></label>
                    <div className="input-wrapper">
                      <input id="loc-hours" type="text" value={formData.open_hour} onChange={(e) => setFormData({ ...formData, open_hour: e.target.value })} placeholder="e.g. 24 Hours" />
                    </div>
                  </div>
                ) : (
                  <div className="form-field">
                    <label htmlFor="loc-type" className="field-label"><Hash size={14} weight="bold" /><span>Type</span></label>
                    <div className="input-wrapper">
                      <input id="loc-type" type="text" value={formData.category} readOnly className="readonly" />
                    </div>
                  </div>
                )}
                {formData.category !== 'Gas Station' && (
                  <div className="form-field">
                    <label htmlFor="loc-radius" className="field-label"><Hash size={14} weight="bold" /><span>Radius (m)</span></label>
                    <div className="radius-interactive">
                      <Slider
                        value={[formData.radius]}
                        max={MAX_RADIUS_METERS}
                        step={10}
                        onValueChange={(val) => setFormData({ ...formData, radius: val[0] })}
                        className="radius-slider"
                      />
                      <div className="radius-input-wrapper">
                        <input
                          id="loc-radius"
                          type="number"
                          value={formData.radius}
                          onChange={(e) => setFormData({ ...formData, radius: parseInt(e.target.value) || 0 })}
                          placeholder="500"
                        />
                        <span className="unit">m</span>
                      </div>
                    </div>
                  </div>
                )}
                <div className="form-field">
                  <div className="field-label"><Hash size={14} weight="bold" /><span>No</span></div>
                  <div className="input-wrapper">
                    <input type="text" value={nextNo} readOnly className="readonly" />
                  </div>
                </div>
              </div>

              <div className="form-row">
                <div className="form-field">
                  <div className="field-label"><MapPin size={14} weight="bold" /><span>Lat</span></div>
                  <div className="input-wrapper">
                    <input type="text" value={position.lat.toFixed(6)} readOnly className="readonly" />
                  </div>
                </div>
                <div className="form-field">
                  <div className="field-label"><MapPin size={14} weight="bold" /><span>Lng</span></div>
                  <div className="input-wrapper">
                    <input type="text" value={position.lng.toFixed(6)} readOnly className="readonly" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="popup-actions" style={{ padding: '0 20px 20px 20px' }}>
            <button type="button" className="cancel-btn" style={{ flex: 1 }} onClick={() => setPosition(null)}>Cancel</button>
            <button type="submit" className="card-action-btn" style={{ flex: 2, margin: 0 }} disabled={saving}>
              {saving ? 'Saving...' : 'Save Location'}
            </button>
          </div>
        </form>
      </Popup>
    </Marker>
  );
}

export default LocationMarker;
