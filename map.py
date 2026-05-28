import json
import math

def web_mercator_to_wgs84(x, y):
    """Converts Web Mercator (EPSG:3857) to WGS84 (EPSG:4326)."""
    lon = (x / 20037508.34) * 180
    lat = (math.atan(math.exp(y / 20037508.34 * math.pi)) * 2 / math.pi - 0.5) * 180
    return [lon, lat]

def convert_to_geojson(map_file):
    with open(map_file, 'r') as f:
        data = json.load(f)

    for layer in data.get('operationalLayers', []):
        title = layer.get('title', 'layer').replace(" ", "_")
        geojson = {"type": "FeatureCollection", "features": []}
        
        # Access the features within the nested ArcGIS structure
        try:
            layers_list = layer['featureCollection']['layers']
            for sub_layer in layers_list:
                features = sub_layer['featureSet']['features']
                geom_type = sub_layer['featureSet'].get('geometryType')

                for feat in features:
                    new_feat = {
                        "type": "Feature",
                        "properties": feat.get('attributes', {}),
                        "geometry": {"type": "", "coordinates": []}
                    }

                    # Handle Polylines (Roads/Boundaries)
                    if geom_type == "esriGeometryPolyline":
                        new_feat["geometry"]["type"] = "MultiLineString"
                        paths = feat['geometry']['paths']
                        new_feat["geometry"]["coordinates"] = [
                            [web_mercator_to_wgs84(pt[0], pt[1]) for pt in path] 
                            for path in paths
                        ]

                    # Handle Polygons (District Areas)
                    elif geom_type == "esriGeometryPolygon":
                        new_feat["geometry"]["type"] = "Polygon"
                        rings = feat['geometry']['rings']
                        new_feat["geometry"]["coordinates"] = [
                            [web_mercator_to_wgs84(pt[0], pt[1]) for pt in ring] 
                            for ring in rings
                        ]

                    # Handle Points
                    elif "x" in feat['geometry']:
                        new_feat["geometry"]["type"] = "Point"
                        new_feat["geometry"]["coordinates"] = web_mercator_to_wgs84(
                            feat['geometry']['x'], feat['geometry']['y']
                        )

                    geojson['features'].append(new_feat)

            # Save each layer as a GeoJSON file
            output_filename = f"{title}.geojson"
            with open(output_filename, 'w') as out:
                json.dump(geojson, out)
            print(f"Successfully created {output_filename}")

        except KeyError:
            continue

convert_to_geojson('map.json')