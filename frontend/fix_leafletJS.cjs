const fs = require('fs');
let code = fs.readFileSync('/Users/pangkywaradjodi/SIG/pertemuan_1_Pak_Yus/frontend/src/App.jsx', 'utf8');

// Replace Turf imports and usage
code = code.replace("import * as turf from '@turf/turf';", "import 'leaflet-geometryutil';");

const oldCreated = `  const handleCreated = (e) => {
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
  };`;

const newCreated = `  const handleCreated = (e) => {
    const layer = e.layer;
    const type = e.layerType;
    const geojson = layer.toGeoJSON();
    
    if (type === 'polyline') {
      const latlngs = layer.getLatLngs();
      let length = 0;
      for (let i = 0; i < latlngs.length - 1; i++) {
        length += latlngs[i].distanceTo(latlngs[i + 1]);
      }
      setDrawData({ type: 'road', coordinates: geojson.geometry.coordinates, measurement: length, layer });
      setDrawForm({ name: '', status: 'National Road' });
    } else if (type === 'polygon') {
      const latlngs = layer.getLatLngs()[0];
      // Use Leaflet's built-in geodesicArea method for polygons assuming standard 2D map
      // Leaflet geometry util is available on L.GeometryUtil if imported, else we can use map's sphere or a simple fallback.
      // Since leaflet-draw uses L.GeometryUtil, it is available globally!
      const area = L.GeometryUtil.geodesicArea(latlngs);
      setDrawData({ type: 'land', coordinates: geojson.geometry.coordinates, measurement: area, layer });
      setDrawForm({ name: '', status: 'SHM' });
    }
  };`;

code = code.replace(oldCreated, newCreated);
fs.writeFileSync('/Users/pangkywaradjodi/SIG/pertemuan_1_Pak_Yus/frontend/src/App.jsx', code);
