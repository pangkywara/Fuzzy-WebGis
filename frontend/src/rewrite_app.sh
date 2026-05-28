cat << 'APP_JSX' > /Users/pangkywaradjodi/SIG/pertemuan_1_Pak_Yus/frontend/src/App.jsx
import { useState, useEffect, useRef, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents, FeatureGroup, Polyline, Polygon } from 'react-leaflet';
import { EditControl } from 'react-leaflet-draw';
import * as turf from '@turf/turf';
import L from 'leaflet';
import {
  MapPin, Clock, Hash, TextAa, MapTrifold, ListNumbers, Trash,
} from '@phosphor-icons/react';
import 'leaflet/dist/leaflet.css';
import 'leaflet-draw/dist/leaflet.draw.css';
import './App.css';
import { AnimatedSave, AnimatedSpinner, AnimatedPlus } from './components/AnimatedIcons';

// Fix default marker icon issue with Vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const API_BASE = 'http://localhost:8000';

const createPinIcon = (color, strokeColor = '#1e293b') => {
  const svg = \`<svg xmlns="http://www.w3.org/2000/svg" width="32" height="42" viewBox="0 0 32 42">
    <path d="M16 0C7.2 0 0 7.2 0 16c0 12 16 26 16 26s16-14 16-26C32 7.2 24.8 0 16 0z" fill="\${color}" stroke="\${strokeColor}" stroke-width="1.5"/>
    <circle cx="16" cy="15" r="6" fill="white" opacity="0.9"/>
  </svg>\`;
  return L.divIcon({ html: svg, className: 'custom-pin', iconSize: [32, 42], iconAnchor: [16, 42], popupAnchor: [0, -42] });
};

const PIN_24H = createPinIcon('#6366f1', '#4338ca');
const PIN_LIMITED = createPinIcon('#f59e0b', '#b45309');
const PIN_NEW = createPinIcon('#10b981', '#047857');

function getPinIcon(location) {
  if (!location.status) return PIN_24H;
  const s = location.status.toLowerCase().trim();
  if (s === '24 hours' || s === '24h' || s === '24 jam' || s === '24hours') return PIN_24H;
  return PIN_LIMITED;
}

function DraggableMarker({ location, onUpdate, onDelete }) {
  const markerRef = useRef(null);
  const [deleting, setDeleting] = useState(false);

  const eventHandlers = useMemo(() => ({
    dragstart() { const m = markerRef.current; if (m?._icon) m._icon.classList.add('marker-dragging'); },
    async dragend() {
      const m = markerRef.current;
      if (!m) return;
      if (m._icon) m._icon.classList.remove('marker-dragging');
      const { lat, lng } = m.getLatLng();
      try {
        const res = await fetch(\`\${API_BASE}/api/update_location.php\`, {
          method: 'PUT', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: location.id, latitude: lat, longitude: lng }),
        });
        const data = await res.json();
        if (data.success) onUpdate(location.id, lat, lng);
        else { m.setLatLng([location.latitude, location.longitude]); alert(data.error || 'Failed to update'); }
      } catch (err) {
        m.setLatLng([location.latitude, location.longitude]); alert('Network error');
      }
    },
  }), [location, onUpdate]);

  const handleDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    try {
      const res = await fetch(\`\${API_BASE}/api/delete_location.php\`, {
        method: 'DELETE', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: location.id }),
      });
      const data = await res.json();
      if (data.success) onDelete(location.id);
      else alert(data.error || 'Failed to delete');
    } catch (err) { alert('Network error'); } finally { setDeleting(false); }
  };

  return (
    <Marker position={[location.latitude, location.longitude]} icon={getPinIcon(location)} draggable={true} ref={markerRef} eventHandlers={eventHandlers}>
      <Popup>
        <div className="info-popup">
          <div className="info-header"><span className="info-no">#{location.no}</span><h4>{location.name}</h4></div>
          <div className="info-details">
            <div className="info-row"><MapPin size={14} weight="fill"/><span>{location.latitude}, {location.longitude}</span></div>
            {location.status && <div className="info-row"><Clock size={14} weight="fill"/><span>{location.status}</span></div>}
          </div>
          <div className="info-actions">
            <span className="drag-hint">Drag pin to move</span>
            <button className="delete-btn" onClick={handleDelete} disabled={deleting}><Trash size={14} weight="bold"/><span>{deleting ? '...' : 'Delete'}</span></button>
          </div>
        </div>
      </Popup>
    </Marker>
  );
}

function LocationMarker({ onSave, nextNo }) {
  const [position, setPosition] = useState(null);
  const [formData, setFormData] = useState({ name: '', open_hour: '' });
  const [saving, setSaving] = useState(false);

  useMapEvents({ click(e) { setPosition(e.latlng); setFormData({ name: '', open_hour: '' }); setSaving(false); } });

  const handleSubmit = async (e) => {
    e.preventDefault(); e.stopPropagation();
    if (!position || saving) return;
    setSaving(true);
    try {
      const res = await fetch(\`\${API_BASE}/api/save_location.php\`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: formData.name, latitude: position.lat, longitude: position.lng, open_hour: formData.open_hour }),
      });
      const data = await res.json();
      if (data.success) { onSave(data.location); setPosition(null); }
      else alert(data.error || 'Failed to save');
    } catch (err) { alert('Network error'); } finally { setSaving(false); }
  };

  if (!position) return null;

  return (
    <Marker position={position} icon={PIN_NEW}>
      <Popup minWidth={300} maxWidth={340} closeOnClick={false} autoClose={false}>
        <form onSubmit={handleSubmit} className="popup-form">
          <div className="popup-header"><AnimatedPlus size={18} color="#10b981"/><span>Add Location</span></div>
          <div className="form-field">
            <div className="field-label"><TextAa size={14} weight="bold"/><span>Name</span></div>
            <input type="text" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} placeholder="Location name" required autoFocus />
          </div>
          <div className="form-row">
            <div className="form-field"><div className="field-label"><Hash size={14} weight="bold"/><span>No</span></div><input type="text" value={nextNo} readOnly className="readonly" /></div>
            <div className="form-field"><div className="field-label"><Clock size={14} weight="bold"/><span>Open Hour</span></div><input type="text" value={formData.open_hour} onChange={(e) => setFormData({...formData, open_hour: e.target.value})} placeholder="e.g. 08:00 - 17:00" /></div>
          </div>
          <div className="form-row">
            <div className="form-field"><div className="field-label"><MapPin size={14} weight="bold"/><span>Lat</span></div><input type="text" value={position.lat.toFixed(8)} readOnly className="readonly" /></div>
            <div className="form-field"><div className="field-label"><MapPin size={14} weight="bold"/><span>Lng</span></div><input type="text" value={position.lng.toFixed(8)} readOnly className="readonly" /></div>
          </div>
          <div className="popup-actions">
            <button type="button" className="cancel-btn" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setPosition(null); }} disabled={saving}>Cancel</button>
            <button type="submit" className="save-btn" disabled={saving}>{saving ? <AnimatedSpinner size={16} color="white"/> : <AnimatedSave size={16} color="white"/>}<span>{saving ? 'Saving...' : 'Save Location'}</span></button>
          </div>
        </form>
      </Popup>
    </Marker>
  );
}

function App() {
  const [locations, setLocations] = useState([]);
  const [roads, setRoads] = useState([]);
  const [lands, setLands] = useState([]);
  const [loading, setLoading] = useState(true);

  const [drawData, setDrawData] = useState(null);
  const [drawForm, setDrawForm] = useState({ name: '', status: '' });

  const fetchAllData = async () => {
    try {
      setLoading(true);
      const [lRes, rRes, laRes] = await Promise.all([
        fetch(\`\${API_BASE}/api/get_locations.php\`).catch(() => null),
        fetch(\`\${API_BASE}/api/get_roads.php\`).catch(() => null),
        fetch(\`\${API_BASE}/api/get_lands.php\`).catch(() => null)
      ]);
      if (lRes && lRes.ok) { const d = await lRes.json(); setLocations(Array.isArray(d) ? d : (d.data || [])); }
      if (rRes && rRes.ok) { const d = await rRes.json(); setRoads(Array.isArray(d?.data) ? d.data : []); }
      if (laRes && laRes.ok) { const d = await laRes.json(); setLands(Array.isArray(d?.data) ? d.data : []); }
    } catch (err) { console.error('Initial fetch failed', err); } finally { setLoading(false); }
  };

  useEffect(() => { fetchAllData(); }, []);

  const handleCreated = (e) => {
    const layer = e.layer;
    const type = e.layerType;
    const geojson = layer.toGeoJSON();
    
    if (type === 'polyline') {
      const length = turf.length(geojson, { units: 'meters' });
      setDrawData({ type: 'road', coordinates: geojson.geometry.coordinates, measurement: length, layer });
      setDrawForm({ name: '', status: 'National Road' });
    } else if (type === 'polygon') {
      const area = turf.area(geojson);
      setDrawData({ type: 'land', coordinates: geojson.geometry.coordinates, measurement: area, layer });
      setDrawForm({ name: '', status: 'SHM' });
    }
  };

  const handleDrawSubmit = async (e) => {
    e.preventDefault();
    if (!drawData) return;
    
    const isRoad = drawData.type === 'road';
    const endpoint = isRoad ? 'save_road.php' : 'save_land.php';
    const payload = {
      name: drawForm.name,
      status: drawForm.status,
      coordinates: drawData.coordinates
    };
    if (isRoad) payload.length = drawData.measurement;
    else payload.area = drawData.measurement;

    try {
      const res = await fetch(\`\${API_BASE}/api/\${endpoint}\`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const resData = await res.json();
      if (resData.status === 'success') {
        if (isRoad) setRoads(prev => [...prev, resData.data]);
        else setLands(prev => [...prev, resData.data]);
        
        drawData.layer.remove(); // Safely clear leaflet drawing layer to use the fetched React state
        setDrawData(null);
      } else {
        alert(resData.error || 'Failed to save drawn shape');
      }
    } catch (err) {
      alert('Network error while saving drawn shape');
    }
  };

  const getRoadColor = (status) => {
    if (status === 'National Road') return '#ef4444'; // Red
    if (status === 'Provincial Road') return '#eab308'; // Yellow
    if (status === 'Regency Road') return '#22c55e'; // Green
    return '#3b82f6';
  };

  const getLandColor = (status) => {
    if (status === 'SHM') return '#a855f7'; // Purple
    if (status === 'HGB') return '#f97316'; // Orange
    if (status === 'HGU') return '#14b8a6'; // Teal
    if (status === 'HP') return '#ec4899'; // Pink
    return '#6366f1';
  };

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-left">
          <MapTrifold size={22} weight="duotone" className="header-icon" />
          <div>
            <h1>Map Editor</h1>
            <p>Locations · Roads · Lands</p>
          </div>
        </div>
        <div className="header-right" style={{gap: '12px'}}>
          <div className="stat"><ListNumbers size={16} weight="bold" /><span>{locations.length} Pinned</span></div>
          <div className="stat"><ListNumbers size={16} weight="bold" /><span>{roads.length} Roads</span></div>
          <div className="stat"><ListNumbers size={16} weight="bold" /><span>{lands.length} Lands</span></div>
        </div>
      </header>

      {drawData && (
        <div className="draw-form-overlay" style={{position: 'absolute', top: 80, right: 20, zIndex: 1000, background: 'white', padding: 20, borderRadius: 8, boxShadow: '0 4px 6px rgba(0,0,0,0.1)'}}>
          <h3>Save new {drawData.type === 'road' ? 'Road' : 'Land Parcel'}</h3>
          <form onSubmit={handleDrawSubmit}>
            <div style={{marginBottom: 10}}>
              <label style={{display: 'block', fontSize: 12, marginBottom: 4, fontWeight: 'bold'}}>Name</label>
              <input type="text" value={drawForm.name} onChange={e => setDrawForm({...drawForm, name: e.target.value})} required style={{width: '100%', padding: 6, borderRadius: 4, border: '1px solid #ccc'}} />
            </div>
            <div style={{marginBottom: 10}}>
              <label style={{display: 'block', fontSize: 12, marginBottom: 4, fontWeight: 'bold'}}>Status</label>
              <select value={drawForm.status} onChange={e => setDrawForm({...drawForm, status: e.target.value})} style={{width: '100%', padding: 6, borderRadius: 4, border: '1px solid #ccc'}}>
                {drawData.type === 'road' ? (
                  <>
                    <option value="National Road">National Road</option>
                    <option value="Provincial Road">Provincial Road</option>
                    <option value="Regency Road">Regency Road</option>
                  </>
                ) : (
                  <>
                    <option value="SHM">SHM</option>
                    <option value="HGB">HGB</option>
                    <option value="HGU">HGU</option>
                    <option value="HP">HP</option>
                  </>
                )}
              </select>
            </div>
            <div style={{marginBottom: 15, fontSize: 13, color: '#666'}}>
              {drawData.type === 'road' ? \`Calculated length: \${drawData.measurement.toFixed(2)} meters\` : \`Calculated area: \${drawData.measurement.toFixed(2)} sq meters\`}
            </div>
            <div>
              <button type="button" onClick={() => { drawData.layer.remove(); setDrawData(null); }} style={{marginRight: 10, padding: '6px 12px', background: '#ccc', borderRadius: 4, border: 'none', cursor: 'pointer'}}>Cancel</button>
              <button type="submit" style={{padding: '6px 12px', background: '#2563eb', color: 'white', borderRadius: 4, border: 'none', cursor: 'pointer'}}>Save {drawData.type === 'road' ? 'Road' : 'Land'}</button>
            </div>
          </form>
        </div>
      )}

      <div className="map-wrapper">
        {loading && <div className="loading-overlay"><AnimatedSpinner size={40} /><span>Loading map data...</span></div>}
        <MapContainer center={[-0.055770, 109.348864]} zoom={13} className="map-container" scrollWheelZoom={true}>
          <TileLayer attribution='&copy; OpenStreetMap' url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
          
          <FeatureGroup>
            <EditControl 
              position="topright"
              onCreated={handleCreated} 
              draw={{ rectangle: false, circle: false, circlemarker: false, marker: false, polyline: true, polygon: true }} 
            />
          </FeatureGroup>

          {locations.map((loc) => (
             <DraggableMarker key={loc.id} location={loc} onUpdate={(id, lat, lng) => setLocations(p => p.map(l => l.id === id ? {...l, latitude: lat, longitude: lng} : l))} onDelete={(id) => setLocations(p => p.filter(l => l.id !== id))} />
          ))}

          {roads.map(road => (
            <Polyline key={\`road-\${road.id}\`} positions={road.coordinates.map(c => [c[1], c[0]])} color={getRoadColor(road.status)} weight={5}>
              <Popup><b>{road.name}</b><br/>{road.status}<br/>Length: {(road.length || 0).toFixed(2)} meters</Popup>
            </Polyline>
          ))}

          {lands.map(land => (
            <Polygon key={\`land-\${land.id}\`} positions={land.coordinates[0].map(c => [c[1], c[0]])} color={getLandColor(land.status)}>
              <Popup><b>{land.name}</b><br/>{land.status}<br/>Area: {(land.area || 0).toFixed(2)} square meters</Popup>
            </Polygon>
          ))}

          <LocationMarker onSave={(loc) => setLocations(p => [...p, loc])} nextNo={locations.length > 0 ? Math.max(...locations.map((l) => l.no || 0)) + 1 : 1} />
        </MapContainer>
      </div>
    </div>
  );
}

export default App;
APP_JSX
