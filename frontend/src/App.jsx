import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { MapContainer, TileLayer, GeoJSON, LayersControl, LayerGroup } from 'react-leaflet';
import '@geoman-io/leaflet-geoman-free';
import * as turf from '@turf/turf';
import L from 'leaflet';
import {
  MapPin, MapTrifold, ListNumbers, Clock, Mosque, Church, Sun, Moon, House
} from '@phosphor-icons/react';
import 'leaflet/dist/leaflet.css';
import '@geoman-io/leaflet-geoman-free/dist/leaflet-geoman.css';
import './App.css';
import { AnimatedSpinner } from './components/AnimatedIcons';
import { useToast, Toaster } from './components/ui/Toast';
import { useMapFlyTo } from './hooks/useMapFlyTo';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './components/ui/tooltip';
import DataSidebar from './components/sidebar/DataSidebar';

// Fix default marker icon issue with Vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

import { API_BASE, isTwentyFourHoursStatus } from './config/constants';
import { computeCoverage } from './lib/coverage';
import DraggableMarker from './components/map/DraggableMarker';
import LocationMarker from './components/map/LocationMarker';
import PoorHouseholdMarker from './components/map/PoorHouseholdMarker';
import HouseholdPlacer from './components/map/HouseholdPlacer';
import GeomanControls from './components/map/GeomanControls';
import EditableRoad from './components/map/EditableRoad';
import EditableLand from './components/map/EditableLand';

function App() {
  const [locations, setLocations] = useState([]);
  const [roads, setRoads] = useState([]);
  const [lands, setLands] = useState([]);
  const [loading, setLoading] = useState(true);

  const [poorHouseholds, setPoorHouseholds] = useState([]);
  const [addPinMode, setAddPinMode] = useState(false);
  const [addHouseholdMode, setAddHouseholdMode] = useState(false);
  const [dragDropMode, setDragDropMode] = useState(false);
  const [adminBoundsData, setAdminBoundsData] = useState(null);

  const [drawData, setDrawData] = useState(null);
  const [drawForm, setDrawForm] = useState({ name: '', status: '' });
  const [drawSubmitting, setDrawSubmitting] = useState(false);
  const drawNameRef = useRef(null);

  const [darkMode, setDarkMode] = useState(() =>
    window.matchMedia('(prefers-color-scheme: dark)').matches
  );

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [highlightedId, setHighlightedId] = useState(null);
  const [sidebarTab, setSidebarTab] = useState('locations');

  const { toasts, toast } = useToast();
  const mapRef = useRef(null);
  const { flyToLocation, flyToFeature } = useMapFlyTo(mapRef);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const onUpdateLocation = useCallback((id, data) => {
    setLocations((p) => p.map((l) => (Number(l.id) === Number(id) ? { ...l, ...data } : l)));
  }, []);

  const onDeleteLocation = useCallback((id) => {
    setLocations((p) => p.filter((l) => Number(l.id) !== Number(id)));
  }, []);

  const handleHighlight = useCallback((type, id) => {
    setHighlightedId({ type, id });
    setSidebarTab(type === 'location' ? 'locations' : type === 'road' ? 'roads' : 'lands');
  }, []);

  const fetchAllData = async () => {
    try {
      setLoading(true);
      const [lRes, rRes, laRes, hhRes] = await Promise.all([
        fetch(`${API_BASE}/api/get_locations.php`).catch(() => null),
        fetch(`${API_BASE}/api/get_roads.php`).catch(() => null),
        fetch(`${API_BASE}/api/get_lands.php`).catch(() => null),
        fetch(`${API_BASE}/api/get_poor_households.php`).catch(() => null),
      ]);
      if (lRes && lRes.ok) { const d = await lRes.json(); setLocations(Array.isArray(d) ? d : (d.data || [])); }
      if (rRes && rRes.ok) { const d = await rRes.json(); setRoads(Array.isArray(d?.data) ? d.data : []); }
      if (laRes && laRes.ok) { const d = await laRes.json(); setLands(Array.isArray(d?.data) ? d.data : []); }
      if (hhRes && hhRes.ok) { const d = await hhRes.json(); setPoorHouseholds(Array.isArray(d) ? d : []); }

      const failures = [];
      if (!lRes || !lRes.ok) failures.push('locations');
      if (!rRes || !rRes.ok) failures.push('roads');
      if (!laRes || !laRes.ok) failures.push('lands');
      if (failures.length) toast.error(`Failed to load: ${failures.join(', ')}. Check your connection.`);
    } catch (err) {
      console.error('Initial fetch failed', err);
      toast.error('Failed to load map data. Check your connection.');
    } finally { setLoading(false); }
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { fetchAllData(); }, []);

  useEffect(() => {
    fetch('/ADM-KALBAR-RBI.geojson')
      .then((res) => res.json())
      .then((data) => setAdminBoundsData(data))
      .catch((err) => console.error('Failed to load admin bounds', err));
  }, []);

  const coverage = useMemo(
    () => computeCoverage(poorHouseholds, locations),
    [poorHouseholds, locations]
  );

  const onUpdateHousehold = useCallback((id, data) => {
    setPoorHouseholds((p) => p.map((h) => (Number(h.id) === Number(id) ? { ...h, ...data } : h)));
  }, []);

  const onDeleteHousehold = useCallback((id) => {
    setPoorHouseholds((p) => p.filter((h) => Number(h.id) !== Number(id)));
  }, []);

  // Cancel active modes with Escape key
  useEffect(() => {
    const fn = (e) => {
      if (e.key !== 'Escape') return;
      if (addPinMode) setAddPinMode(false);
      if (addHouseholdMode) setAddHouseholdMode(false);
      if (dragDropMode) setDragDropMode(false);
    };
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [addPinMode, addHouseholdMode, dragDropMode]);

  // Auto-focus draw form name input when it opens
  useEffect(() => {
    if (drawData) setTimeout(() => drawNameRef.current?.focus(), 50);
  }, [drawData]);

  // Focus trap for draw form overlay
  const handleDrawFormKeyDown = useCallback((e) => {
    if (e.key !== 'Tab') return;
    const overlay = e.currentTarget;
    const focusable = Array.from(overlay.querySelectorAll('input, select, button:not([disabled])'));
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey) {
      if (document.activeElement === first) { e.preventDefault(); last.focus(); }
    } else {
      if (document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }, []);

  const handleCreated = useCallback((e) => {
    const layer = e.layer;
    const type = String(e.shape || e.layerType || '').toLowerCase();
    const geojson = layer.toGeoJSON();

    if (type === 'line' || type === 'polyline') {
      const length = turf.length(geojson, { units: 'meters' });
      setDrawData({ type: 'road', coordinates: geojson.geometry.coordinates, measurement: length, layer });
      setDrawForm({ name: '', status: 'National Road' });
    } else if (type === 'polygon') {
      const area = turf.area(geojson);
      setDrawData({ type: 'land', coordinates: geojson.geometry.coordinates, measurement: area, layer });
      setDrawForm({ name: '', status: 'SHM' });
    }
  }, []);

  const handleDrawSubmit = async (e) => {
    e.preventDefault();
    if (!drawData || drawSubmitting) return;

    const trimmedName = drawForm.name.trim();
    if (!trimmedName) {
      toast.error('Name is required');
      return;
    }

    setDrawSubmitting(true);
    const isRoad = drawData.type === 'road';
    const endpoint = isRoad ? 'save_road.php' : 'save_land.php';
    const payload = { name: trimmedName, status: drawForm.status, coordinates: drawData.coordinates };
    if (isRoad) payload.length = drawData.measurement;
    else payload.area = drawData.measurement;

    try {
      const res = await fetch(`${API_BASE}/api/${endpoint}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const resData = await res.json();
      if (resData.status === 'success') {
        if (isRoad) setRoads(prev => [...prev, resData.data]);
        else setLands(prev => [...prev, resData.data]);
        drawData.layer.remove();
        setDrawData(null);
        toast.success(`${isRoad ? 'Road' : 'Land parcel'} saved successfully`);
      } else {
        toast.error(resData.error || 'Failed to save drawn shape');
      }
    } catch (err) {
      console.error('Save error:', err);
      toast.error('Network error while saving: ' + err.message);
    } finally {
      setDrawSubmitting(false);
    }
  };

  const categoryStats = useMemo(() => {
    let twentyFourHours = 0;
    let nonTwentyFourHours = 0;
    let mosque = 0;
    let church = 0;
    let temple = 0;

    for (const location of locations) {
      const status = String(location.status || '').toLowerCase();
      const name = String(location.name || '').toLowerCase();

      if (status.includes('mosque') || name.includes('mosque') || status.includes('masjid')) {
        mosque += 1;
      } else if (status.includes('church') || name.includes('church') || status.includes('gereja')) {
        church += 1;
      } else if (status.includes('temple') || name.includes('temple') || status.includes('vihara') || status.includes('pura')) {
        temple += 1;
      } else if (isTwentyFourHoursStatus(location.status)) {
        twentyFourHours += 1;
      } else {
        nonTwentyFourHours += 1;
      }
    }

    return { twentyFourHours, nonTwentyFourHours, mosque, church, temple };
  }, [locations]);

  const groupedLocations = useMemo(() => {
    const twentyFourHours = [];
    const nonTwentyFourHours = [];
    const religious = [];

    for (const location of locations) {
      const status = String(location.status || '').toLowerCase();
      const name = String(location.name || '').toLowerCase();

      const isReligious =
        status.includes('mosque') || name.includes('mosque') || status.includes('masjid') ||
        status.includes('church') || name.includes('church') || status.includes('gereja') ||
        status.includes('temple') || name.includes('temple') || status.includes('vihara') || status.includes('pura');

      if (isReligious) religious.push(location);
      else if (isTwentyFourHoursStatus(location.status)) twentyFourHours.push(location);
      else nonTwentyFourHours.push(location);
    }

    return { twentyFourHours, nonTwentyFourHours, religious };
  }, [locations]);

  return (
    <TooltipProvider delayDuration={400}>
    <div className="app">
      <Toaster toasts={toasts} />
      <header className="app-header">
        <div className="header-left">
          <MapTrifold size={22} weight="duotone" className="header-icon" />
          <div>
            <h1>Map Editor</h1>
            <p>Locations · Roads · Lands</p>
          </div>
        </div>
        <div className="header-right">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                className={`action-button ${addPinMode ? 'danger' : 'primary'}`}
                onClick={() => { setDragDropMode(false); setAddHouseholdMode(false); setAddPinMode(!addPinMode); }}
                aria-label={addPinMode ? 'Cancel pin placement' : 'Add new location pin'}
                aria-pressed={addPinMode}
              >
                <MapPin size={18} weight="bold" />
                <span>{addPinMode ? 'Cancel' : 'Add Pin'}</span>
              </button>
            </TooltipTrigger>
            <TooltipContent>Add a new location point to the map</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <button
                className={`action-button ${addHouseholdMode ? 'danger' : 'primary'}`}
                onClick={() => { setDragDropMode(false); setAddPinMode(false); setAddHouseholdMode(!addHouseholdMode); }}
                aria-label={addHouseholdMode ? 'Batal tambah rumah tangga' : 'Tambah rumah tangga miskin'}
                aria-pressed={addHouseholdMode}
              >
                <House size={18} weight="bold" />
                <span>{addHouseholdMode ? 'Batal' : 'Tambah RTM'}</span>
              </button>
            </TooltipTrigger>
            <TooltipContent>Tambahkan titik rumah tangga miskin ke peta</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <button
                className={`action-button ${dragDropMode ? 'danger' : 'secondary'}`}
                onClick={() => { setAddPinMode(false); setAddHouseholdMode(false); setDragDropMode(!dragDropMode); }}
                aria-label={dragDropMode ? 'Finish drag mode' : 'Enable drag to reposition markers'}
                aria-pressed={dragDropMode}
              >
                <MapPin size={18} weight="bold" />
                <span>{dragDropMode ? 'Done' : 'Drag Tool'}</span>
              </button>
            </TooltipTrigger>
            <TooltipContent>Drag and drop existing markers to reposition</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <button
                className={`action-button ${sidebarOpen ? 'primary' : 'secondary'}`}
                onClick={() => setSidebarOpen(o => !o)}
                aria-label={sidebarOpen ? 'Close data panel' : 'Open data panel'}
                aria-expanded={sidebarOpen}
              >
                <ListNumbers size={18} weight="bold" />
                <span>Data</span>
              </button>
            </TooltipTrigger>
            <TooltipContent>Browse and search all map data</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <button
                className="action-button secondary icon-only"
                onClick={() => setDarkMode(d => !d)}
                aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {darkMode ? <Sun size={18} weight="bold" /> : <Moon size={18} weight="bold" />}
              </button>
            </TooltipTrigger>
            <TooltipContent>{darkMode ? 'Switch to light mode' : 'Switch to dark mode'}</TooltipContent>
          </Tooltip>

          <div className="stats-group">
            <div className="stat" title="Total locations" aria-label={`${locations.length} total locations`}><ListNumbers size={14} weight="bold" /><span>{locations.length}</span></div>
            <div className="stat" title="SPBU 24H" aria-label={`${categoryStats.twentyFourHours} 24-hour gas stations`}><Clock size={14} weight="bold" /><span>{categoryStats.twentyFourHours}</span></div>
            <div className="stat" title="Mosques" aria-label={`${categoryStats.mosque} mosques`}><Mosque size={14} weight="bold" /><span>{categoryStats.mosque}</span></div>
            <div className="stat" title="Churches" aria-label={`${categoryStats.church} churches`}><Church size={14} weight="bold" /><span>{categoryStats.church}</span></div>
            <div className="stat" title="Total roads" aria-label={`${roads.length} roads`}><MapTrifold size={14} weight="bold" /><span>{roads.length} R</span></div>
            <div className="stat" title="Total lands" aria-label={`${lands.length} land parcels`}><MapTrifold size={14} weight="bold" /><span>{lands.length} L</span></div>
            <div className="stat" title="Rumah tangga miskin" aria-label={`${poorHouseholds.length} poor households`}><House size={14} weight="bold" /><span>{poorHouseholds.length} RTM</span></div>
            {poorHouseholds.length > 0 && (
              <div
                className="stat"
                title="Coverage percent"
                aria-label={`${coverage.coveragePercent}% terjangkau`}
                style={{ color: coverage.coveragePercent > 0 ? 'var(--lin-primary)' : undefined }}
              >
                <span>{coverage.coveragePercent}%</span>
              </div>
            )}
          </div>
        </div>
      </header>

      {drawData && (
        <div
          className="draw-form-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={`Save new ${drawData.type === 'road' ? 'Road' : 'Land Parcel'}`}
          onKeyDown={handleDrawFormKeyDown}
        >
          <h3 className="draw-form-title">Save new {drawData.type === 'road' ? 'Road' : 'Land Parcel'}</h3>
          <form onSubmit={handleDrawSubmit}>
            <div className="draw-form-field">
              <label htmlFor="draw-name" className="draw-form-label">Name</label>
              <input
                id="draw-name"
                ref={drawNameRef}
                type="text"
                value={drawForm.name}
                onChange={e => setDrawForm({ ...drawForm, name: e.target.value })}
                required
                className="draw-form-input"
                placeholder={`Enter ${drawData.type === 'road' ? 'road' : 'parcel'} name`}
              />
            </div>
            <div className="draw-form-field">
              <label htmlFor="draw-status" className="draw-form-label">Status</label>
              <select
                id="draw-status"
                value={drawForm.status}
                onChange={e => setDrawForm({ ...drawForm, status: e.target.value })}
                className="draw-form-select"
              >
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
            <div className="draw-form-measurement">
              {drawData.type === 'road'
                ? `Length: ${drawData.measurement.toFixed(2)} m`
                : `Area: ${drawData.measurement.toFixed(2)} m²`}
            </div>
            <div className="draw-form-actions">
              <button
                type="button"
                onClick={() => { drawData.layer.remove(); setDrawData(null); }}
                className="draw-cancel-btn"
              >Cancel</button>
              <button
                type="submit"
                disabled={drawSubmitting}
                className="draw-save-btn"
              >{drawSubmitting ? 'Saving...' : `Save ${drawData.type === 'road' ? 'Road' : 'Land'}`}</button>
            </div>
          </form>
        </div>
      )}

      <DataSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        locations={locations}
        roads={roads}
        lands={lands}
        poorHouseholds={poorHouseholds}
        coverage={coverage}
        loading={loading}
        onFlyToLocation={flyToLocation}
        onFlyToFeature={flyToFeature}
        highlightedId={highlightedId}
        onHighlight={handleHighlight}
        activeTab={sidebarTab}
        onTabChange={setSidebarTab}
      />

      <div className="map-wrapper">
        {loading && <div className="loading-overlay"><AnimatedSpinner size={40} /><span>Loading map data...</span></div>}
        <MapContainer ref={mapRef} center={[-0.055770, 109.348864]} zoom={13} className="map-container" scrollWheelZoom={true}>
          <LayersControl position="topright">
            <LayersControl.BaseLayer checked name="OpenStreetMap">
              <TileLayer attribution='&copy; OpenStreetMap' url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
            </LayersControl.BaseLayer>

            <LayersControl.BaseLayer name="OpenStreetMap.HOT">
              <TileLayer
                attribution='&copy; OpenStreetMap contributors, Tiles style by Humanitarian OpenStreetMap Team hosted by OpenStreetMap France'
                url="https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png"
              />
            </LayersControl.BaseLayer>

            <LayersControl.BaseLayer name="OpenTopoMap">
              <TileLayer
                attribution='Map data: &copy; OpenStreetMap contributors, SRTM | Map style: &copy; OpenTopoMap (CC-BY-SA)'
                url="https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png"
              />
            </LayersControl.BaseLayer>

            <LayersControl.Overlay checked name={`SPBU 24 Hours (${categoryStats.twentyFourHours})`}>
              <LayerGroup>
                {groupedLocations.twentyFourHours.map((loc) => (
                  <DraggableMarker isDragMode={dragDropMode} key={loc.id} location={loc} onUpdate={onUpdateLocation} onDelete={onDeleteLocation} toast={toast} onHighlight={(id) => handleHighlight('location', id)} />
                ))}
              </LayerGroup>
            </LayersControl.Overlay>

            <LayersControl.Overlay checked name={`Religious Places (${categoryStats.mosque + categoryStats.church + categoryStats.temple})`}>
              <LayerGroup>
                {groupedLocations.religious.map((loc) => (
                  <DraggableMarker
                    isDragMode={dragDropMode}
                    key={loc.id}
                    location={loc}
                    onUpdate={onUpdateLocation}
                    onDelete={onDeleteLocation}
                    toast={toast}
                    onHighlight={(id) => handleHighlight('location', id)}
                    coverageData={coverage.perPlace.get(loc.id)}
                  />
                ))}
              </LayerGroup>
            </LayersControl.Overlay>

            <LayersControl.Overlay checked name={`SPBU Non-24 Hours (${categoryStats.nonTwentyFourHours})`}>
              <LayerGroup>
                {groupedLocations.nonTwentyFourHours.map((loc) => (
                  <DraggableMarker isDragMode={dragDropMode} key={loc.id} location={loc} onUpdate={onUpdateLocation} onDelete={onDeleteLocation} toast={toast} onHighlight={(id) => handleHighlight('location', id)} />
                ))}
              </LayerGroup>
            </LayersControl.Overlay>

            <LayersControl.Overlay checked name={`Roads (${roads.length})`}>
              <LayerGroup>
                {roads.map((road) => (
                  <EditableRoad
                    key={`road-${road.id}`}
                    road={road}
                    onUpdate={(id, updates) => setRoads((p) => p.map((r) => (r.id === id ? { ...r, ...updates } : r)))}
                    onDelete={(id) => setRoads((p) => p.filter((r) => r.id !== id))}
                    toast={toast}
                    onHighlight={(id) => handleHighlight('road', id)}
                  />
                ))}
              </LayerGroup>
            </LayersControl.Overlay>

            <LayersControl.Overlay checked name={`Lands (${lands.length})`}>
              <LayerGroup>
                {lands.map((land) => (
                  <EditableLand
                    key={`land-${land.id}`}
                    land={land}
                    onUpdate={(id, updates) => setLands((p) => p.map((l) => (l.id === id ? { ...l, ...updates } : l)))}
                    onDelete={(id) => setLands((p) => p.filter((l) => l.id !== id))}
                    toast={toast}
                    onHighlight={(id) => handleHighlight('land', id)}
                  />
                ))}
              </LayerGroup>
            </LayersControl.Overlay>

            <LayersControl.Overlay name="Administrative Boundaries">
              <LayerGroup>
                {adminBoundsData && (
                  <GeoJSON
                    data={adminBoundsData}
                    style={{ color: '#4f46e5', weight: 2, opacity: 0.8, fillColor: '#818cf8', fillOpacity: 0.1 }}
                  />
                )}
              </LayerGroup>
            </LayersControl.Overlay>

            <LayersControl.Overlay checked name={`Rumah Tangga Miskin (${poorHouseholds.length})`}>
              <LayerGroup>
                {poorHouseholds.map((hh) => (
                  <PoorHouseholdMarker
                    key={hh.id}
                    household={hh}
                    isDragMode={dragDropMode}
                    onUpdate={onUpdateHousehold}
                    onDelete={onDeleteHousehold}
                    toast={toast}
                    coverageOwner={coverage.householdOwner.get(hh.id) ?? null}
                  />
                ))}
              </LayerGroup>
            </LayersControl.Overlay>
          </LayersControl>

          <GeomanControls onCreated={handleCreated} isDragMode={dragDropMode} />

          <LocationMarker
            active={addPinMode}
            onDisabled={() => setAddPinMode(false)}
            onSave={(loc) => setLocations(p => [...p, loc])}
            nextNo={locations.length > 0 ? Math.max(...locations.map((l) => l.no || 0)) + 1 : 1}
            toast={toast}
          />

          <HouseholdPlacer
            active={addHouseholdMode}
            onDisabled={() => setAddHouseholdMode(false)}
            onSave={(hh) => setPoorHouseholds(p => [...p, hh])}
            toast={toast}
          />
        </MapContainer>
      </div>
    </div>
    </TooltipProvider>
  );
}

export default App;
