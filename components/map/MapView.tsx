'use client';

import { useState, useCallback, useRef } from 'react';
import Map, { Layer, Source, MapRef } from 'react-map-gl/maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';

interface Territory {
  id: string;
  team_id: string;
  boundary: string;
  color: string;
  area_sq_meters: number;
}

interface MapViewProps {
  territories: Territory[];
  onMapClick?: (lng: number, lat: number) => void;
  simulateMode?: boolean;
  simulatePath?: [number, number][];
}

const MAP_STYLE_URL = process.env.NEXT_PUBLIC_MAP_STYLE_URL || 'https://demotiles.maplibre.org/style.json';

export function MapView({ territories, onMapClick, simulateMode, simulatePath }: MapViewProps) {
  const mapRef = useRef<MapRef>(null);
  const [mapError, setMapError] = useState<string | null>(null);
  const [viewState, setViewState] = useState({
    longitude: -74.006,
    latitude: 40.7128,
    zoom: 12,
  });

  const handleMapClick = useCallback((event: any) => {
    if (simulateMode && onMapClick) {
      const { lng, lat } = event.lngLat;
      onMapClick(lng, lat);
    }
  }, [simulateMode, onMapClick]);

  const territoriesGeoJSON = {
    type: 'FeatureCollection' as const,
    features: territories.map(territory => {
      const coords = parseWKT(territory.boundary);
      return {
        type: 'Feature' as const,
        properties: {
          id: territory.id,
          team_id: territory.team_id,
          color: territory.color,
          area: territory.area_sq_meters,
        },
        geometry: {
          type: 'Polygon' as const,
          coordinates: coords || [[]],
        },
      };
    }),
  };

  const simulatePathGeoJSON = simulatePath && simulatePath.length > 0 ? {
    type: 'FeatureCollection' as const,
    features: [{
      type: 'Feature' as const,
      properties: {},
      geometry: {
        type: 'LineString' as const,
        coordinates: simulatePath,
      },
    }],
  } : null;

  return (
    <div className="relative h-full w-full bg-carbon-900">
      <Map
        ref={mapRef}
        {...viewState}
        onMove={evt => setViewState(evt.viewState)}
        onClick={handleMapClick}
        mapStyle={MAP_STYLE_URL}
        onError={(event: any) => {
          const message = event?.error?.message || 'Failed to load map tiles.';
          setMapError(message);
        }}
        style={{ width: '100%', height: '100%' }}
        cursor={simulateMode ? 'crosshair' : 'grab'}
      >
        <Source id="territories" type="geojson" data={territoriesGeoJSON}>
          <Layer
            id="territories-fill"
            type="fill"
            paint={{
              'fill-color': ['get', 'color'],
              'fill-opacity': 0.3,
            }}
          />
          <Layer
            id="territories-outline"
            type="line"
            paint={{
              'line-color': ['get', 'color'],
              'line-width': 2,
              'line-opacity': 0.8,
            }}
          />
        </Source>

        {simulatePathGeoJSON && (
          <Source id="simulate-path" type="geojson" data={simulatePathGeoJSON}>
            <Layer
              id="simulate-path-line"
              type="line"
              paint={{
                'line-color': '#00D9FF',
                'line-width': 3,
                'line-opacity': 0.9,
              }}
            />
            <Layer
              id="simulate-path-points"
              type="circle"
              paint={{
                'circle-radius': 6,
                'circle-color': '#00D9FF',
                'circle-stroke-width': 2,
                'circle-stroke-color': '#ffffff',
              }}
            />
          </Source>
        )}
      </Map>

      {mapError && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-carbon-900/85 p-4 text-center">
          <div>
            <p className="text-neon-pink font-semibold mb-2">Map failed to load</p>
            <p className="text-sm text-white/70">{mapError}</p>
          </div>
        </div>
      )}
    </div>
  );
}

function parseWKT(wkt: string): [number, number][][] | null {
  try {
    if (wkt.startsWith('POLYGON')) {
      const coordsStr = wkt.match(/\(\((.*?)\)\)/)?.[1];
      if (!coordsStr) return null;
      
      const coordinates = coordsStr.split(',').map(pair => {
        const [lng, lat] = pair.trim().split(' ').map(Number);
        return [lng, lat] as [number, number];
      });
      
      return [coordinates];
    }
    return null;
  } catch (error) {
    console.error('Error parsing WKT:', error);
    return null;
  }
}
