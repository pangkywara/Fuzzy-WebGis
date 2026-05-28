import { useCallback } from 'react';

export function useMapFlyTo(mapRef) {
  const flyToLocation = useCallback((lat, lng, zoom = 17) => {
    if (mapRef.current) mapRef.current.flyTo([lat, lng], zoom, { duration: 1.2 });
  }, [mapRef]);

  const flyToFeature = useCallback((bounds) => {
    if (mapRef.current && bounds) mapRef.current.fitBounds(bounds, { padding: [40, 40], duration: 1.2 });
  }, [mapRef]);

  return { flyToLocation, flyToFeature };
}
