import React, { useState, useEffect } from 'react';
import { Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import { House, Users, NotePencil, CurrencyCircleDollar, Buildings, Wallet } from '@phosphor-icons/react';
import { API_BASE, createHouseholdIcon } from '../../config/constants';
import { computeFuzzyPriority, scoreToLabel, scoreToColor, derivePovertyLevel } from '../../lib/fuzzy';

const DEFAULT_ICON = createHouseholdIcon('Miskin');

function HouseholdPlacer({ active, onDisabled, onSave, toast }) {
  const [position, setPosition] = useState(null);
  const [formData, setFormData] = useState({
    head_name:        '',
    family_count:     1,
    notes:            '',
    penghasilan:      1500000,
    kondisi_rumah:    5,
    kepemilikan_aset: 5,
  });
  const [saving, setSaving] = useState(false);

  const map = useMap();

  useEffect(() => {
    if (active && map.pm) map.pm.disableDraw();
  }, [active, map]);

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
      setFormData({
        head_name: '', family_count: 1, notes: '',
        penghasilan: 1500000, kondisi_rumah: 5, kepemilikan_aset: 5,
      });
      setSaving(false);
      onDisabled();
    },
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!position || saving) return;
    setSaving(true);

    try {
      const res = await fetch(`${API_BASE}/api/save_poor_household.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          head_name:        formData.head_name,
          family_count:     Number(formData.family_count),
          poverty_level:    derivePovertyLevel(previewScore),
          latitude:         position.lat,
          longitude:        position.lng,
          notes:            formData.notes,
          penghasilan:      Number(formData.penghasilan),
          kondisi_rumah:    Number(formData.kondisi_rumah),
          kepemilikan_aset: Number(formData.kepemilikan_aset),
        }),
      });
      const data = await res.json();
      if (data.success) {
        onSave(data.household);
        setPosition(null);
        toast?.success('Rumah tangga miskin disimpan');
      } else {
        toast?.error(data.error || 'Gagal menyimpan');
      }
    } catch {
      toast?.error('Network error — data tidak tersimpan');
    } finally {
      setSaving(false);
    }
  };

  if (!position) return null;

  const previewScore = computeFuzzyPriority(
    formData.penghasilan,
    formData.family_count,
    formData.kondisi_rumah,
    formData.kepemilikan_aset,
  );
  const previewLabel = scoreToLabel(previewScore);
  const previewColor = scoreToColor(previewScore);
  const currentIcon  = createHouseholdIcon(derivePovertyLevel(previewScore));

  return (
    <Marker position={position} icon={currentIcon}>
      <Popup className="illustrative-popup wide-popup" closeButton={false}>
        <form onSubmit={handleSubmit} className="card-form">
          <div className="card-illustration mini">
            <div className="icon-circle small">
              <House size={20} weight="fill" style={{ color: '#e63946' }} />
            </div>
            <span className="drag-label">Rumah Tangga Miskin</span>
          </div>

          <div className="card-content small-padding">
            <div className="input-group-modern">

              {/* Row 1: Name (full width) */}
              <div className="form-field">
                <label htmlFor="hh-name" className="field-label">
                  <House size={14} weight="bold" /><span>Nama Kepala Keluarga</span>
                </label>
                <div className="input-wrapper">
                  <input
                    id="hh-name"
                    type="text"
                    value={formData.head_name}
                    onChange={e => setFormData({ ...formData, head_name: e.target.value })}
                    placeholder="Nama KK"
                    required
                    autoFocus
                  />
                </div>
              </div>

              {/* Row 2: Jumlah Tanggungan */}
              <div className="form-field">
                <label htmlFor="hh-count" className="field-label">
                  <Users size={14} weight="bold" /><span>Jumlah Tanggungan (jiwa)</span>
                </label>
                <div className="input-wrapper">
                  <input
                    id="hh-count"
                    type="number"
                    min={1}
                    value={formData.family_count}
                    onChange={e => setFormData({ ...formData, family_count: parseInt(e.target.value) || 1 })}
                  />
                </div>
                <p style={{ fontSize: 9, color: '#999', marginTop: 2 }}>
                  Nilai &gt; 10 dianggap sebagai "Banyak" dalam fuzzy
                </p>
              </div>

              {/* Fuzzy section */}
              <div style={{ borderTop: '1px solid rgba(0,0,0,0.08)', paddingTop: 10, marginTop: 2 }}>
                <p style={{ fontSize: 10, fontWeight: 600, color: '#888', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 8 }}>
                  Indikator Fuzzy
                </p>

                {/* Penghasilan full width */}
                <div className="form-field" style={{ marginBottom: 8 }}>
                  <label className="field-label">
                    <CurrencyCircleDollar size={14} weight="bold" /><span>Penghasilan (Rp/bulan)</span>
                  </label>
                  <div className="input-wrapper">
                    <input
                      type="number"
                      min={0}
                      max={5000000}
                      step={100000}
                      value={formData.penghasilan}
                      onChange={e => setFormData({ ...formData, penghasilan: parseInt(e.target.value) || 0 })}
                      placeholder="0 – 5.000.000"
                    />
                  </div>
                  <p style={{ fontSize: 9, color: '#999', marginTop: 2 }}>
                    Rp {formData.penghasilan.toLocaleString('id-ID')}
                  </p>
                </div>

                {/* Row: Kondisi Rumah | Kepemilikan Aset */}
                <div className="form-grid-2" style={{ marginBottom: 8 }}>
                  <div className="form-field">
                    <label className="field-label" style={{ justifyContent: 'space-between' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Buildings size={13} weight="bold" /><span>Kond. Rumah</span>
                      </span>
                      <span style={{ fontWeight: 700 }}>{formData.kondisi_rumah}/10</span>
                    </label>
                    <input
                      type="range" min={1} max={10}
                      value={formData.kondisi_rumah}
                      onChange={e => setFormData({ ...formData, kondisi_rumah: parseInt(e.target.value) })}
                      style={{ width: '100%', accentColor: '#5e6ad2', margin: '3px 0 1px' }}
                    />
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9, color: '#999' }}>
                      <span>Buruk</span><span>Layak</span>
                    </div>
                  </div>

                  <div className="form-field">
                    <label className="field-label" style={{ justifyContent: 'space-between' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Wallet size={13} weight="bold" /><span>Aset</span>
                      </span>
                      <span style={{ fontWeight: 700 }}>{formData.kepemilikan_aset}/10</span>
                    </label>
                    <input
                      type="range" min={1} max={10}
                      value={formData.kepemilikan_aset}
                      onChange={e => setFormData({ ...formData, kepemilikan_aset: parseInt(e.target.value) })}
                      style={{ width: '100%', accentColor: '#5e6ad2', margin: '3px 0 1px' }}
                    />
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9, color: '#999' }}>
                      <span>Tidak</span><span>Banyak</span>
                    </div>
                  </div>
                </div>

                {/* Live fuzzy preview + auto-derived status */}
                <div style={{
                  padding: '6px 8px', background: 'rgba(0,0,0,0.04)', borderRadius: 8,
                  display: 'flex', flexDirection: 'column', gap: 4,
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: 10, fontWeight: 600, color: '#666' }}>Prioritas Fuzzy</span>
                    <span style={{
                      background: previewColor,
                      color: previewLabel === 'SEDANG' ? '#000' : '#fff',
                      padding: '2px 8px', borderRadius: 12, fontSize: 10, fontWeight: 700,
                    }}>
                      {previewScore.toFixed(1)} — {previewLabel}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: 10, color: '#888' }}>Status otomatis</span>
                    <span style={{ fontSize: 10, fontWeight: 600, color: '#444' }}>
                      {derivePovertyLevel(previewScore)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Notes full width */}
              <div className="form-field">
                <label htmlFor="hh-notes" className="field-label">
                  <NotePencil size={14} weight="bold" /><span>Catatan (opsional)</span>
                </label>
                <div className="input-wrapper">
                  <input
                    id="hh-notes"
                    type="text"
                    value={formData.notes}
                    onChange={e => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="Keterangan tambahan"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="popup-actions" style={{ padding: '0 14px 14px 14px' }}>
            <button
              type="button"
              className="cancel-btn"
              style={{ flex: 1 }}
              onClick={() => setPosition(null)}
            >
              Batal
            </button>
            <button
              type="submit"
              className="card-action-btn"
              style={{ flex: 2, margin: 0 }}
              disabled={saving}
            >
              {saving ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </Popup>
    </Marker>
  );
}

export default HouseholdPlacer;
