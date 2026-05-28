"use client";

import { useCallback, type RefObject } from "react";
import type { Map as LeafletMap } from "leaflet";

export function useMapFlyTo(mapRef: RefObject<LeafletMap | null>) {
  const flyToLocation = useCallback(
    (lat: number, lng: number, zoom = 17) => {
      if (mapRef.current)
        mapRef.current.flyTo([lat, lng], zoom, { duration: 1.2 });
    },
    [mapRef]
  );

  const flyToFeature = useCallback(
    (bounds: L.LatLngBoundsExpression) => {
      if (mapRef.current && bounds)
        mapRef.current.fitBounds(bounds, {
          padding: [40, 40],
          maxZoom: 17,
        });
    },
    [mapRef]
  );

  return { flyToLocation, flyToFeature };
}
