"use client";

import { useRef, useState, useMemo, useCallback } from "react";
import type { Map as LeafletMap } from "leaflet";
import { toast } from "sonner";

import MapView from "./map-view";
import MapToolbar from "@/components/map-toolbar";
import AppSidebar from "@/components/app-sidebar";
import { computeCoverage } from "@/lib/coverage";
import { useMapFlyTo } from "@/hooks/use-map-fly-to";
import {
  SidebarProvider,
  SidebarInset,
} from "@/components/ui/sidebar";

export default function MapShell() {
  const mapRef = useRef<LeafletMap | null>(null);

  /* ─── Data State ─── */
  const [locations, setLocations] = useState<any[]>([]);
  const [roads, setRoads] = useState<any[]>([]);
  const [lands, setLands] = useState<any[]>([]);
  const [poorHouseholds, setPoorHouseholds] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  /* ─── UI State ─── */
  const [isDragMode, setIsDragMode] = useState(false);
  const [addPinMode, setAddPinMode] = useState(false);
  const [addHouseholdMode, setAddHouseholdMode] = useState(false);
  const [highlightedId, setHighlightedId] = useState<number | null>(null);

  /* ─── FlyTo ─── */
  const { flyToLocation, flyToFeature } = useMapFlyTo(mapRef);

  /* ─── Coverage ─── */
  const coverageResult = useMemo(
    () => computeCoverage(poorHouseholds, locations),
    [poorHouseholds, locations]
  );

  /* ─── Location CRUD ─── */
  const handleLocationSave = useCallback((loc: any) => {
    setLocations((prev) => [
      ...prev,
      {
        ...loc,
        no: prev.length > 0 ? Math.max(...prev.map((l) => l.no || 0)) + 1 : 1,
      },
    ]);
  }, []);

  const handleLocationUpdate = useCallback((id: number, data: any) => {
    setLocations((prev) =>
      prev.map((l) => (l.id === id ? { ...l, ...data } : l))
    );
  }, []);

  const handleLocationDelete = useCallback((id: number) => {
    setLocations((prev) => prev.filter((l) => l.id !== id));
  }, []);

  /* ─── Road CRUD ─── */
  const handleRoadCreate = useCallback((road: any) => {
    setRoads((prev) => [...prev, road]);
    toast.success("Road created");
  }, []);

  const handleRoadUpdate = useCallback((id: number, data: any) => {
    setRoads((prev) => prev.map((r) => (r.id === id ? { ...r, ...data } : r)));
  }, []);

  const handleRoadDelete = useCallback((id: number) => {
    setRoads((prev) => prev.filter((r) => r.id !== id));
  }, []);

  /* ─── Land CRUD ─── */
  const handleLandCreate = useCallback((land: any) => {
    setLands((prev) => [...prev, land]);
    toast.success("Land parcel created");
  }, []);

  const handleLandUpdate = useCallback((id: number, data: any) => {
    setLands((prev) =>
      prev.map((l) => (l.id === id ? { ...l, ...data } : l))
    );
  }, []);

  const handleLandDelete = useCallback((id: number) => {
    setLands((prev) => prev.filter((l) => l.id !== id));
  }, []);

  /* ─── Household CRUD ─── */
  const handleHouseholdSave = useCallback((hh: any) => {
    setPoorHouseholds((prev) => [...prev, hh]);
  }, []);

  const handleHouseholdUpdate = useCallback((id: number, data: any) => {
    setPoorHouseholds((prev) =>
      prev.map((h) => (h.id === id ? { ...h, ...data } : h))
    );
  }, []);

  const handleHouseholdDelete = useCallback((id: number) => {
    setPoorHouseholds((prev) => prev.filter((h) => h.id !== id));
  }, []);

  /* ─── Sidebar FlyTo ─── */
  const handleFlyToLocation = useCallback(
    (item: any) => {
      if (item.latitude && item.longitude) {
        flyToLocation(item.latitude, item.longitude);
      } else if (item.coordinates) {
        // For roads/lands, compute bounds
        try {
          const L = require("leaflet");
          const coords = Array.isArray(item.coordinates[0]?.[0])
            ? item.coordinates[0] // polygon ring
            : item.coordinates; // polyline
          const latLngs = coords.map((c: number[]) =>
            L.latLng(c[1], c[0])
          );
          const bounds = L.latLngBounds(latLngs);
          flyToFeature(bounds);
        } catch {}
      }
    },
    [flyToLocation, flyToFeature]
  );

  const toastObj = useMemo(
    () => ({
      success: (msg: string) => toast.success(msg),
      error: (msg: string) => toast.error(msg),
    }),
    []
  );

  return (
    <SidebarProvider defaultOpen={false}>
      <AppSidebar
        locations={locations}
        roads={roads}
        lands={lands}
        poorHouseholds={poorHouseholds}
        coverageResult={coverageResult}
        onFlyTo={handleFlyToLocation}
        highlightedId={highlightedId}
      />
      <SidebarInset>
        <div className="relative flex flex-col w-full h-screen">
          {/* Map */}
          <div className="flex-1 relative">
            <MapView
              locations={locations}
              roads={roads}
              lands={lands}
              poorHouseholds={poorHouseholds}
              isDragMode={isDragMode}
              addPinMode={addPinMode}
              addHouseholdMode={addHouseholdMode}
              onSetAddPinMode={setAddPinMode}
              onSetAddHouseholdMode={setAddHouseholdMode}
              onLocationSave={handleLocationSave}
              onLocationUpdate={handleLocationUpdate}
              onLocationDelete={handleLocationDelete}
              onRoadUpdate={handleRoadUpdate}
              onRoadDelete={handleRoadDelete}
              onRoadCreate={handleRoadCreate}
              onLandUpdate={handleLandUpdate}
              onLandDelete={handleLandDelete}
              onLandCreate={handleLandCreate}
              onHouseholdSave={handleHouseholdSave}
              onHouseholdUpdate={handleHouseholdUpdate}
              onHouseholdDelete={handleHouseholdDelete}
              onHighlight={setHighlightedId}
              coverageResult={coverageResult}
              toast={toastObj}
              mapRef={mapRef}
            />

            {/* Toolbar */}
            <MapToolbar
              addPinMode={addPinMode}
              addHouseholdMode={addHouseholdMode}
              isDragMode={isDragMode}
              onToggleAddPin={() => {
                setAddPinMode((v) => !v);
                setAddHouseholdMode(false);
              }}
              onToggleAddHousehold={() => {
                setAddHouseholdMode((v) => !v);
                setAddPinMode(false);
              }}
              onToggleDrag={() => setIsDragMode((v) => !v)}
              locationCount={locations.length}
              roadCount={roads.length}
              landCount={lands.length}
              householdCount={poorHouseholds.length}
              locations={locations}
              roads={roads}
              lands={lands}
              poorHouseholds={poorHouseholds}
            />
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
