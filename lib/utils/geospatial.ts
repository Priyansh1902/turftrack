import * as turf from '@turf/turf';
import type { Coordinate, GeoJSONLineString, GeoJSONPolygon } from '@/types';

export function coordinatesToLineString(coords: Coordinate[]): GeoJSONLineString {
  return {
    type: 'LineString',
    coordinates: coords.map(c => [c.lng, c.lat])
  };
}

export function coordinatesToPolygon(coords: Coordinate[]): GeoJSONPolygon | null {
  if (coords.length < 3) return null;
  
  const closedCoords = [...coords];
  const first = coords[0];
  const last = coords[coords.length - 1];
  
  if (first.lat !== last.lat || first.lng !== last.lng) {
    closedCoords.push(first);
  }
  
  return {
    type: 'Polygon',
    coordinates: [closedCoords.map(c => [c.lng, c.lat])]
  };
}

export function isClosedLoop(coords: Coordinate[], thresholdMeters: number = 50): boolean {
  if (coords.length < 3) return false;
  
  const first = coords[0];
  const last = coords[coords.length - 1];
  
  const from = turf.point([first.lng, first.lat]);
  const to = turf.point([last.lng, last.lat]);
  const distanceMeters = turf.distance(from, to, { units: 'meters' });
  
  return distanceMeters <= thresholdMeters;
}

export function calculatePolygonArea(polygon: GeoJSONPolygon): number {
  const turfPolygon = turf.polygon(polygon.coordinates);
  return turf.area(turfPolygon);
}

export function calculateLineStringLength(lineString: GeoJSONLineString): number {
  const turfLine = turf.lineString(lineString.coordinates);
  return turf.length(turfLine, { units: 'meters' });
}

export function checkPolygonIntersection(
  polygon1: GeoJSONPolygon,
  polygon2: GeoJSONPolygon
): boolean {
  const turfPoly1 = turf.polygon(polygon1.coordinates);
  const turfPoly2 = turf.polygon(polygon2.coordinates);
  
  return turf.booleanIntersects(turfPoly1, turfPoly2);
}

export function calculateIntersectionArea(
  polygon1: GeoJSONPolygon,
  polygon2: GeoJSONPolygon
): number {
  try {
    const turfPoly1 = turf.polygon(polygon1.coordinates);
    const turfPoly2 = turf.polygon(polygon2.coordinates);
    
    const intersection = turf.intersect(turf.featureCollection([turfPoly1, turfPoly2]));
    
    if (!intersection) return 0;
    
    return turf.area(intersection);
  } catch (error) {
    console.error('Error calculating intersection:', error);
    return 0;
  }
}

export function formatArea(sqMeters: number): string {
  const sqKm = sqMeters / 1_000_000;
  const sqMiles = sqMeters / 2_589_988;
  
  if (sqKm >= 1) {
    return `${sqKm.toFixed(2)} km²`;
  } else if (sqMiles >= 0.01) {
    return `${sqMiles.toFixed(3)} mi²`;
  } else {
    return `${sqMeters.toFixed(0)} m²`;
  }
}

export function formatDistance(meters: number): string {
  const km = meters / 1000;
  const miles = meters / 1609.34;
  
  if (km >= 1) {
    return `${km.toFixed(2)} km`;
  } else if (miles >= 0.1) {
    return `${miles.toFixed(2)} mi`;
  } else {
    return `${meters.toFixed(0)} m`;
  }
}

export function geoJSONToWKT(geojson: GeoJSONPolygon | GeoJSONLineString): string {
  if (geojson.type === 'Polygon') {
    const coords = geojson.coordinates[0]
      .map(c => `${c[0]} ${c[1]}`)
      .join(', ');
    return `POLYGON((${coords}))`;
  } else if (geojson.type === 'LineString') {
    const coords = geojson.coordinates
      .map(c => `${c[0]} ${c[1]}`)
      .join(', ');
    return `LINESTRING(${coords})`;
  }
  return '';
}

export function wktToGeoJSON(wkt: string): GeoJSONPolygon | GeoJSONLineString | null {
  try {
    if (wkt.startsWith('POLYGON')) {
      const coordsStr = wkt.match(/\(\((.*?)\)\)/)?.[1];
      if (!coordsStr) return null;
      
      const coordinates = coordsStr.split(',').map(pair => {
        const [lng, lat] = pair.trim().split(' ').map(Number);
        return [lng, lat] as [number, number];
      });
      
      return {
        type: 'Polygon',
        coordinates: [coordinates]
      };
    } else if (wkt.startsWith('LINESTRING')) {
      const coordsStr = wkt.match(/\((.*?)\)/)?.[1];
      if (!coordsStr) return null;
      
      const coordinates = coordsStr.split(',').map(pair => {
        const [lng, lat] = pair.trim().split(' ').map(Number);
        return [lng, lat] as [number, number];
      });
      
      return {
        type: 'LineString',
        coordinates
      };
    }
    
    return null;
  } catch (error) {
    console.error('Error parsing WKT:', error);
    return null;
  }
}
