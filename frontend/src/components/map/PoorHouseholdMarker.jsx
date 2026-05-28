import React, { useRef, useState, useMemo, useEffect } from 'react';
import { Marker, Popup } from 'react-leaflet';
import { House, Trash, Users, NotePencil, Check, X, CurrencyCircleDollar, Buildings, Wallet } from '@phosphor-icons/react';
import { API_BASE, createHouseholdIcon } from '../../config/constants';
import { computeFuzzyPriority, scoreToLabel, scoreToColor, derivePovertyLevel } from '../../lib/fuzzy';

function SliderField({ label, icon: Icon, value, min, max, onChange, leftLabel, rightLabel }) {
  return (
    <div className="form-field">
      <label className="field-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {Icon && <Icon size={12} weight="bold" />}
          <span>{label}</span>
        </span>
        <span style={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{value}/10</span>
      </label>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={e => onChange(parseInt(e.target.value))}
        style={{ width: '100%', accentColor: '#5e6ad2', margin: '3px 0 1px' }}
      />
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9, color: '#999', marginTop: -2 }}>
        <span>{leftLabel}</span>
        <span>{rightLabel}</span>
      </div>
    </div>
  );
}

function FuzzyScoreBadge({ score }) {
  const label = scoreToLabel(score);
  const color = scoreToColor(score);
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      marginTop: 6, padding: '5px 8px', background: 'rgba(0,0,0,0.04)',
      borderRadius: 8, gap: 6,
    }}>
      <span style={{ fontSize: 10, fontWeight: 600, color: '#666' }}>Prioritas Fuzzy</span>
      <span style={{
        background: color, color: label === 'SEDANG' ? '#000' : '#fff',
        padding: '2px 8px', borderRadius: 12, fontSize: 10, fontWeight: 700,
        fontVariantNumeric: 'tabular-nums',
      }}>
        {score.toFixed(1)} — {label}
      </span>
    </div>
  );
}

function PoorHouseholdMarker({ household, isDragMode, onUpdate, onDelete, toast, coverageOwner }) {
  const markerRef = useRef(null);
  const [deleting, setDeleting] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editData, setEditData] = useState({
    head_name:        household.head_name,
    family_count:     household.family_count,
    notes:            household.notes || '',
    penghasilan:      household.penghasilan ?? 1500000,
    kondisi_rumah:    household.kondisi_rumah ?? 5,
    kepemilikan_aset: household.kepemilikan_aset ?? 5,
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
        head_name:        household.head_name,
        family_count:     household.family_count,
        notes:            household.notes || '',
        penghasilan:      household.penghasilan ?? 1500000,
        kondisi_rumah:    household.kondisi_rumah ?? 5,
        kepemilikan_aset: household.kepemilikan_aset ?? 5,
      });
    }
  }, [household, editing]);

  const viewScore = useMemo(() =>
    computeFuzzyPriority(
      household.penghasilan ?? 1500000,
      household.family_count,
      household.kondisi_rumah ?? 5,
      household.kepemilikan_aset ?? 5,
    ), [household]);

  const editScore = useMemo(() =>
    computeFuzzyPriority(
      editData.penghasilan,
      editData.family_count,
      editData.kondisi_rumah,
      editData.kepemilikan_aset,
    ), [editData]);

  const eventHandlers = useMemo(() => ({
    dragstart() {
      isDraggingRef.current = true;
      const m = markerRef.current;
      if (m?._icon) m._icon.classList.add('marker-dragging');
    },
    async dragend() {
      isDraggingRef.current = false;
      const m = markerRef.current;
      if (!m) return;
      if (m._icon) m._icon.classList.remove('marker-dragging');

      const { lat, lng } = m.getLatLng();
      const hh = householdRef.current;

      try {
        const res = await fetch(`${API_BASE}/api/update_poor_household.php`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: hh.id, latitude: lat, longitude: lng }),
        });
        const data = await res.json();
        if (data.success) {
          onUpdateRef.current(hh.id, { latitude: lat, longitude: lng });
          toastRef.current?.success('Household moved');
        } else {
          m.setLatLng([hh.latitude, hh.longitude]);
          toastRef.current?.error(data.error || 'Failed to update position');
        }
      } catch {
        m.setLatLng([hh.latitude, hh.longitude]);
        toastRef.current?.error('Network error — position not saved');
      }
    },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), []);

  const handleDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    try {
      const res = await fetch(`${API_BASE}/api/delete_poor_household.php`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: household.id }),
      });
      const data = await res.json();
      if (data.success) {
        onDelete(household.id);
        toast?.success('Household deleted');
      } else {
        toast?.error(data.error || 'Failed to delete');
      }
    } catch {
      toast?.error('Network error — delete failed');
    } finally {
      setDeleting(false);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (saving) return;
    setSaving(true);
    try {
      const poverty_level = derivePovertyLevel(editScore);
      const res = await fetch(`${API_BASE}/api/update_poor_household.php`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: household.id, ...editData, poverty_level }),
      });
      const data = await res.json();
      if (data.success) {
        onUpdate(household.id, { ...editData, poverty_level });
        setEditing(false);
        toast?.success('Household updated');
      } else {
        toast?.error(data.error || 'Failed to update');
      }
    } catch {
      toast?.error('Network error — update failed');
    } finally {
      setSaving(false);
    }
  };

  const markerPosition = useMemo(
    () => [household.latitude, household.longitude],
    [household.latitude, household.longitude]
  );

  const markerIcon = useMemo(
    () => createHouseholdIcon(household.poverty_level),
    [household.poverty_level]
  );

  const povertyBadgeStyle = {
    Extreme: { background: '#e63946', color: '#fff' },
    Miskin:  { background: '#f4a261', color: '#000' },
    Rentan:  { background: '#e9c46a', color: '#000' },
  };
  const badgeStyle = povertyBadgeStyle[household.poverty_level] || povertyBadgeStyle.Miskin;

  return (
    <Marker
      position={markerPosition}
      icon={markerIcon}
      draggable={!!isDragMode}
      ref={markerRef}
      eventHandlers={eventHandlers}
    >
      <Popup className="illustrative-popup wide-popup" closeButton={false}>
        <div className="card-form">
          <div className="card-illustration mini">
            <div className="icon-circle small">
              <House size={20} weight="fill" style={{ color: badgeStyle.background }} />
            </div>
            {isDragMode && <span className="drag-label">Drag Mode Active</span>}
          </div>

          <div className="card-content small-padding">
            <div className="info-badge" style={badgeStyle}>
              {household.poverty_level}
            </div>

            {editing ? (
              <form onSubmit={handleSaveEdit} style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6 }}>

                {/* Nama KK — full width */}
                <div className="form-field">
                  <label className="field-label"><House size={12} weight="bold" /><span>Nama KK</span></label>
                  <div className="input-wrapper">
                    <input
                      type="text"
                      value={editData.head_name}
                      onChange={e => setEditData(d => ({ ...d, head_name: e.target.value }))}
                      required
                      autoFocus
                    />
                  </div>
                </div>

                {/* Jumlah Tanggungan */}
                <div className="form-field">
                  <label className="field-label"><Users size={12} weight="bold" /><span>Jumlah Tanggungan (jiwa)</span></label>
                  <div className="input-wrapper">
                    <input
                      type="number"
                      min={1}
                      value={editData.family_count}
                      onChange={e => setEditData(d => ({ ...d, family_count: parseInt(e.target.value) || 1 }))}
                    />
                  </div>
                  <p style={{ fontSize: 9, color: '#999', marginTop: 2 }}>
                    Nilai &gt; 10 dianggap "Banyak" dalam fuzzy
                  </p>
                </div>

                {/* Fuzzy indicator fields */}
                <div style={{ borderTop: '1px solid rgba(0,0,0,0.08)', paddingTop: 8, marginTop: 2 }}>
                  <p style={{ fontSize: 10, fontWeight: 600, color: '#888', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 8 }}>
                    Indikator Fuzzy
                  </p>

                  {/* Penghasilan — full width */}
                  <div className="form-field" style={{ marginBottom: 8 }}>
                    <label className="field-label">
                      <CurrencyCircleDollar size={12} weight="bold" />
                      <span>Penghasilan (Rp/bulan)</span>
                    </label>
                    <div className="input-wrapper">
                      <input
                        type="number"
                        min={0}
                        max={5000000}
                        step={100000}
                        value={editData.penghasilan}
                        onChange={e => setEditData(d => ({ ...d, penghasilan: parseInt(e.target.value) || 0 }))}
                        placeholder="0 – 5.000.000"
                      />
                    </div>
                    <p style={{ fontSize: 9, color: '#999', marginTop: 2 }}>
                      Rp {editData.penghasilan.toLocaleString('id-ID')}
                    </p>
                  </div>

                  {/* Row: Kondisi Rumah | Kepemilikan Aset */}
                  <div className="form-grid-2">
                    <div className="form-field">
                      <label className="field-label" style={{ justifyContent: 'space-between' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <Buildings size={12} weight="bold" /><span>Kond. Rumah</span>
                        </span>
                        <span style={{ fontWeight: 700 }}>{editData.kondisi_rumah}/10</span>
                      </label>
                      <input
                        type="range" min={1} max={10}
                        value={editData.kondisi_rumah}
                        onChange={e => setEditData(d => ({ ...d, kondisi_rumah: parseInt(e.target.value) }))}
                        style={{ width: '100%', accentColor: '#5e6ad2', margin: '3px 0 1px' }}
                      />
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9, color: '#999', marginTop: -2 }}>
                        <span>Buruk</span><span>Layak</span>
                      </div>
                    </div>

                    <div className="form-field">
                      <label className="field-label" style={{ justifyContent: 'space-between' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <Wallet size={12} weight="bold" /><span>Aset</span>
                        </span>
                        <span style={{ fontWeight: 700 }}>{editData.kepemilikan_aset}/10</span>
                      </label>
                      <input
                        type="range" min={1} max={10}
                        value={editData.kepemilikan_aset}
                        onChange={e => setEditData(d => ({ ...d, kepemilikan_aset: parseInt(e.target.value) }))}
                        style={{ width: '100%', accentColor: '#5e6ad2', margin: '3px 0 1px' }}
                      />
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9, color: '#999', marginTop: -2 }}>
                        <span>Tidak</span><span>Banyak</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Live fuzzy score + auto-derived status */}
                <FuzzyScoreBadge score={editScore} />
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 8px', background: 'rgba(0,0,0,0.04)', borderRadius: 6 }}>
                  <span style={{ fontSize: 10, color: '#888' }}>Status otomatis</span>
                  <span style={{ fontSize: 10, fontWeight: 600, color: '#444' }}>{derivePovertyLevel(editScore)}</span>
                </div>

                {/* Catatan — full width */}
                <div className="form-field">
                  <label className="field-label"><NotePencil size={12} weight="bold" /><span>Catatan</span></label>
                  <div className="input-wrapper">
                    <input
                      type="text"
                      value={editData.notes}
                      onChange={e => setEditData(d => ({ ...d, notes: e.target.value }))}
                      placeholder="Opsional"
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 6, marginTop: 2 }}>
                  <button
                    type="button"
                    className="cancel-btn"
                    style={{ flex: 1 }}
                    onClick={() => setEditing(false)}
                  >
                    <X size={13} />
                  </button>
                  <button
                    type="submit"
                    className="card-action-btn"
                    style={{ flex: 2, margin: 0 }}
                    disabled={saving}
                  >
                    <Check size={13} />
                    <span>{saving ? 'Saving...' : 'Simpan'}</span>
                  </button>
                </div>
              </form>
            ) : (
              <>
                <h3>{household.head_name}</h3>
                <div className="mini-details">
                  <div className="detail-item">
                    <Users size={14} weight="fill" />
                    <span>{household.family_count} jiwa</span>
                  </div>
                  <div className="detail-item">
                    <CurrencyCircleDollar size={14} weight="fill" />
                    <span>Rp {(household.penghasilan ?? 1500000).toLocaleString('id-ID')}/bln</span>
                  </div>
                  {household.notes && (
                    <div className="detail-item">
                      <NotePencil size={14} weight="fill" />
                      <span style={{ fontStyle: 'italic', opacity: 0.8 }}>{household.notes}</span>
                    </div>
                  )}

                  {/* Coverage indicator */}
                  <div className="detail-item" style={{ marginTop: 4 }}>
                    <div style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      padding: '2px 7px',
                      borderRadius: 9999,
                      fontSize: 10,
                      fontWeight: 500,
                      background: coverageOwner
                        ? 'rgba(94,106,210,0.15)'
                        : 'rgba(229,72,77,0.12)',
                      color: coverageOwner ? '#5e6ad2' : '#e5484d',
                      border: `1px solid ${coverageOwner ? 'rgba(94,106,210,0.3)' : 'rgba(229,72,77,0.25)'}`,
                    }}>
                      {coverageOwner
                        ? `Terjangkau: ${coverageOwner.name}`
                        : 'Belum terjangkau'}
                    </div>
                  </div>
                </div>

                {/* Fuzzy priority score */}
                <FuzzyScoreBadge score={viewScore} />

                <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                  <button
                    className="card-action-btn"
                    style={{ flex: 1, margin: 0, background: 'var(--lin-surface-2)', color: 'var(--lin-ink)' }}
                    onClick={() => setEditing(true)}
                  >
                    <NotePencil size={14} weight="bold" />
                    <span>Edit</span>
                  </button>
                  <button
                    className="card-action-btn delete-variant"
                    style={{ flex: 1, margin: 0 }}
                    onClick={handleDelete}
                    disabled={deleting}
                  >
                    <Trash size={14} weight="bold" />
                    <span>{deleting ? '...' : 'Hapus'}</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </Popup>
    </Marker>
  );
}

export default PoorHouseholdMarker;
