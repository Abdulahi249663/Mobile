import { Linking } from 'react-native';
import { Flight } from '@/models/types';
import { calculateDistanceKm } from '@/models/pricing';

export interface RouteMapInfo {
  distanceKm: number;
  polyline: { latitude: number; longitude: number }[];
  styleUrl: string;
  source: 'maplibre-style-api' | 'airport-coordinates';
  apiNotice?: string;
}

export const MAPLIBRE_STYLE_URL = 'https://demotiles.maplibre.org/style.json';

/**
 * MapLibre API service:
 * Queries the MapLibre GL Style API (demotiles.maplibre.org/style.json — no API key required)
 * and builds an interactive MapLibre GL JS HTML map with departure/destination markers & route line.
 */
export async function fetchFlightRouteMapInfo(flight: Flight): Promise<RouteMapInfo> {
  const directKm = calculateDistanceKm(
    flight.dep_lat,
    flight.dep_lng,
    flight.dest_lat,
    flight.dest_lng,
  );

  const fallback: RouteMapInfo = {
    distanceKm: directKm,
    polyline: [
      { latitude: flight.dep_lat, longitude: flight.dep_lng },
      { latitude: flight.dest_lat, longitude: flight.dest_lng },
    ],
    styleUrl: MAPLIBRE_STYLE_URL,
    source: 'airport-coordinates',
  };

  try {
    const res = await fetch(MAPLIBRE_STYLE_URL);
    if (!res.ok) {
      return {
        ...fallback,
        apiNotice: `MapLibre Style API returned HTTP ${res.status}; showing route coordinates.`,
      };
    }
    return {
      ...fallback,
      source: 'maplibre-style-api',
    };
  } catch {
    return {
      ...fallback,
      apiNotice: 'Offline or network unreachable — displaying local airport coordinates.',
    };
  }
}

export function buildMapLibreHtml(flight: Flight, styleUrl: string): string {
  const midLng = (flight.dep_lng + flight.dest_lng) / 2;
  const midLat = (flight.dep_lat + flight.dest_lat) / 2;
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link href="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css" rel="stylesheet" />
  <script src="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js"></script>
  <style>
    html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    const map = new maplibregl.Map({
      container: 'map',
      style: '${styleUrl}',
      center: [${midLng}, ${midLat}],
      zoom: 2.2
    });
    map.on('load', () => {
      map.addSource('route', {
        type: 'geojson',
        data: {
          type: 'Feature',
          geometry: {
            type: 'LineString',
            coordinates: [
              [${flight.dep_lng}, ${flight.dep_lat}],
              [${flight.dest_lng}, ${flight.dest_lat}]
            ]
          }
        }
      });
      map.addLayer({
        id: 'route-line',
        type: 'line',
        source: 'route',
        paint: { 'line-color': '#F97316', 'line-width': 3 }
      });
      new maplibregl.Marker({ color: '#0284C7' })
        .setLngLat([${flight.dep_lng}, ${flight.dep_lat}])
        .setPopup(new maplibregl.Popup().setText('${flight.departure_code} — ${flight.departure_airport}'))
        .addTo(map);
      new maplibregl.Marker({ color: '#F97316' })
        .setLngLat([${flight.dest_lng}, ${flight.dest_lat}])
        .setPopup(new maplibregl.Popup().setText('${flight.destination_code} — ${flight.destination_airport}'))
        .addTo(map);
    });
  </script>
</body>
</html>`;
}

export async function openAirportInMap(
  airportLabel: string,
  latitude: number,
  longitude: number,
): Promise<void> {
  const url = `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=12/${latitude}/${longitude}`;
  const supported = await Linking.canOpenURL(url);
  if (!supported) {
    throw new Error(`Unable to open map for ${airportLabel} on this device.`);
  }
  await Linking.openURL(url);
}
