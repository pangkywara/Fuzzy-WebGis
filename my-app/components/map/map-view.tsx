"use client";

import { useRef, useEffect, useCallback, useState } from "react";
import {
  MapContainer,
  TileLayer,
  GeoJSON,
  LayersControl,
  FeatureGroup,
} from "react-leaflet";
import type { Map as LeafletMap } from "leaflet";

import GeomanControls from "./geoman-controls";
import DraggableMarker from "./draggable-marker";
import LocationMarker from "./location-marker";
import EditableRoad from "./editable-road";
import EditableLand from "./editable-land";
import HouseholdPlacer from "./household-placer";
import PoorHouseholdMarker from "./poor-household-marker";

interface MapViewProps {
  locations: any[];
  roads: any[];
  lands: any[];
  poorHouseholds: any[];
  isDragMode: boolean;
  addPinMode: boolean;
  addHouseholdMode: boolean;
  onSetAddPinMode: (v: boolean) => void;
  onSetAddHouseholdMode: (v: boolean) => void;
  onLocationSave: (loc: any) => void;
  onLocationUpdate: (id: number, data: any) => void;
  onLocationDelete: (id: number) => void;
  onRoadUpdate: (id: number, data: any) => void;
  onRoadDelete: (id: number) => void;
  onRoadCreate: (road: any) => void;
  onLandUpdate: (id: number, data: any) => void;
  onLandDelete: (id: number) => void;
  onLandCreate: (land: any) => void;
  onHouseholdSave: (hh: any) => void;
  onHouseholdUpdate: (id: number, data: any) => void;
  onHouseholdDelete: (id: number) => void;
  onHighlight: (id: number) => void;
  coverageResult: any;
  toast: any;
  mapRef: React.MutableRefObject<LeafletMap | null>;
}

export default function MapView({
  locations,
  roads,
  lands,
  poorHouseholds,
  isDragMode,
  addPinMode,
  addHouseholdMode,
  onSetAddPinMode,
  onSetAddHouseholdMode,
  onLocationSave,
  onLocationUpdate,
  onLocationDelete,
  onRoadUpdate,
  onRoadDelete,
  onRoadCreate,
  onLandUpdate,
  onLandDelete,
  onLandCreate,
  onHouseholdSave,
  onHouseholdUpdate,
  onHouseholdDelete,
  onHighlight,
  coverageResult,
  toast,
  mapRef,
}: MapViewProps) {
  const [adminBoundary, setAdminBoundary] = useState<any>(null);
  const [drawFormData, setDrawFormData] = useState<any>(null);

  // Load admin boundary
  useEffect(() => {
    fetch("/ADM-KALBAR-RBI.geojson")
      .then((r) => r.json())
      .then(setAdminBoundary)
      .catch(() => console.warn("Admin boundary GeoJSON not loaded"));
  }, []);

  const handleMapCreated = useCallback(
    (mapInstance: LeafletMap) => {
      mapRef.current = mapInstance;
    },
    [mapRef]
  );

  const handleGeomanCreatedSync = useCallback(
    (e: any) => {
      const layer = e.layer;
      const geojson = layer.toGeoJSON();
      const shapeType = e.shape;

      import("@turf/turf").then((turf) => {
        if (shapeType === "Line") {
          const length = turf.length(geojson, { units: "meters" });
          setDrawFormData({
            type: "road",
            coordinates: geojson.geometry.coordinates,
            length,
            layer,
          });
        } else if (shapeType === "Polygon") {
          const area = turf.area(geojson);
          setDrawFormData({
            type: "land",
            coordinates: geojson.geometry.coordinates,
            area,
            layer,
          });
        }
      });
    },
    []
  );

  const handleDrawSubmit = async (name: string, status: string) => {
    if (!drawFormData) return;

    const { type, coordinates, length, area, layer } = drawFormData;

    if (type === "road") {
      onRoadCreate({
        id: Date.now(),
        name,
        status,
        coordinates,
        length: length || 0,
      });
    } else {
      onLandCreate({
        id: Date.now(),
        name,
        status,
        coordinates,
        area: area || 0,
      });
    }

    // Remove temp draw layer
    if (layer && mapRef.current) {
      try { mapRef.current.removeLayer(layer); } catch {}
    }

    setDrawFormData(null);
  };

  const handleDrawCancel = () => {
    if (drawFormData?.layer && mapRef.current) {
      try { mapRef.current.removeLayer(drawFormData.layer); } catch {}
    }
    setDrawFormData(null);
  };

  const nextNo =
    locations.length > 0
      ? Math.max(...locations.map((l: any) => l.no || 0)) + 1
      : 1;

  return (
    <div className="relative w-full h-full">
      <MapContainer
        center={[-0.05, 109.33]}
        zoom={13}
        className="w-full h-full"
        zoomControl={true}
        ref={handleMapCreated}
      >
        <LayersControl position="topright">
          {/* Base Layers */}
          <LayersControl.BaseLayer name="CartoDB Voyager">
            <TileLayer
              url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>'
            />
          </LayersControl.BaseLayer>
          <LayersControl.BaseLayer checked name="OSM Standard">
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            />
          </LayersControl.BaseLayer>
          <LayersControl.BaseLayer name="OSM HOT">
            <TileLayer
              url="https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            />
          </LayersControl.BaseLayer>
          <LayersControl.BaseLayer name="OpenTopoMap">
            <TileLayer
              url="https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png"
              attribution='&copy; <a href="https://opentopomap.org">OpenTopoMap</a>'
            />
          </LayersControl.BaseLayer>

          {/* Overlay: Admin Boundary */}
          {adminBoundary && (
            <LayersControl.Overlay checked name="Admin Boundary">
              <GeoJSON
                data={adminBoundary}
                style={{
                  color: "#ff385c",
                  weight: 2,
                  opacity: 0.6,
                  fillOpacity: 0.05,
                }}
              />
            </LayersControl.Overlay>
          )}

          {/* Overlay: Locations */}
          <LayersControl.Overlay checked name="Locations">
            <FeatureGroup>
              {locations.map((loc: any) => (
                <DraggableMarker
                  key={loc.id}
                  location={loc}
                  isDragMode={isDragMode}
                  onUpdate={onLocationUpdate}
                  onDelete={onLocationDelete}
                  toast={toast}
                  onHighlight={onHighlight}
                  coverageData={
                    coverageResult?.perPlace?.get(loc.id) || null
                  }
                />
              ))}
            </FeatureGroup>
          </LayersControl.Overlay>

          {/* Overlay: Roads */}
          <LayersControl.Overlay checked name="Roads">
            <FeatureGroup>
              {roads.map((road: any) => (
                <EditableRoad
                  key={road.id}
                  road={road}
                  onUpdate={onRoadUpdate}
                  onDelete={onRoadDelete}
                  toast={toast}
                  onHighlight={onHighlight}
                />
              ))}
            </FeatureGroup>
          </LayersControl.Overlay>

          {/* Overlay: Lands */}
          <LayersControl.Overlay checked name="Lands">
            <FeatureGroup>
              {lands.map((land: any) => (
                <EditableLand
                  key={land.id}
                  land={land}
                  onUpdate={onLandUpdate}
                  onDelete={onLandDelete}
                  toast={toast}
                  onHighlight={onHighlight}
                />
              ))}
            </FeatureGroup>
          </LayersControl.Overlay>

          {/* Overlay: Poor Households */}
          <LayersControl.Overlay checked name="Households">
            <FeatureGroup>
              {poorHouseholds.map((hh: any) => (
                <PoorHouseholdMarker
                  key={hh.id}
                  household={hh}
                  isDragMode={isDragMode}
                  onUpdate={onHouseholdUpdate}
                  onDelete={onHouseholdDelete}
                  toast={toast}
                  coverageOwner={coverageResult?.householdOwner?.get(hh.id) || null}
                />
              ))}
            </FeatureGroup>
          </LayersControl.Overlay>
        </LayersControl>

        {/* Geoman Draw Controls */}
        <GeomanControls
          onCreated={handleGeomanCreatedSync}
          isDragMode={isDragMode}
        />

        {/* Placement Modes */}
        {addPinMode && (
          <LocationMarker
            active={addPinMode}
            onDisabled={() => onSetAddPinMode(false)}
            onSave={onLocationSave}
            nextNo={nextNo}
            toast={toast}
          />
        )}
        {addHouseholdMode && (
          <HouseholdPlacer
            active={addHouseholdMode}
            onDisabled={() => onSetAddHouseholdMode(false)}
            onSave={onHouseholdSave}
            toast={toast}
          />
        )}
      </MapContainer>

      {/* Draw Form Overlay */}
      {drawFormData && (
        <DrawFormOverlay
          data={drawFormData}
          onSubmit={handleDrawSubmit}
          onCancel={handleDrawCancel}
        />
      )}
    </div>
  );
}

/* ─── Draw Form ─── */
function DrawFormOverlay({
  data,
  onSubmit,
  onCancel,
}: {
  data: any;
  onSubmit: (name: string, status: string) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState("");
  const defaultStatus =
    data.type === "road" ? "National Road" : "SHM";
  const [status, setStatus] = useState(defaultStatus);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSubmit(name.trim(), status);
  };

  return (
    <div className="draw-overlay">
      <h3>
        {data.type === "road" ? "New Road" : "New Land Parcel"}
      </h3>
      <div className="draw-measurement">
        {data.type === "road"
          ? `Length: ${(data.length || 0).toFixed(2)} m`
          : `Area: ${(data.area || 0).toFixed(2)} m²`}
      </div>
      <form onSubmit={handleSubmit}>
        <div className="popup-field">
          <label>Name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={data.type === "road" ? "Road name" : "Land parcel name"}
            required
            autoFocus
          />
        </div>
        <div className="popup-field">
          <label>Status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            {data.type === "road" ? (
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
        <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
          <button
            type="button"
            className="popup-btn popup-btn-secondary"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="popup-btn popup-btn-primary"
            style={{ flex: 2 }}
          >
            Save {data.type === "road" ? "Road" : "Land"}
          </button>
        </div>
      </form>
    </div>
  );
}
