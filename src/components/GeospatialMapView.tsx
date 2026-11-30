import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Layers, Ruler, Radio, RotateCcw } from 'lucide-react';
import type {
  GeologicalFormation,
  LiveEarthquake,
  LiveNaturalEvent,
} from '../types/geology';
import { CATEGORY_COLORS, FORMATIONS } from '../data/formations';
import { TECTONIC_PLATES } from '../data/earthBoundaries';

interface GeospatialMapViewProps {
  selectedFormation: GeologicalFormation;
  onSelectFormation: (f: GeologicalFormation) => void;
  earthquakes: LiveEarthquake[];
  naturalEvents: LiveNaturalEvent[];
}

type MapLayerMode = 'satellite' | 'terrain' | 'street';

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const GeospatialMapView: React.FC<GeospatialMapViewProps> = ({
  selectedFormation,
  onSelectFormation,
  earthquakes,
  naturalEvents,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const formationLayerRef = useRef<L.LayerGroup | null>(null);
  const hazardLayerRef = useRef<L.LayerGroup | null>(null);
  const measureLayerRef = useRef<L.LayerGroup | null>(null);

  const [layerMode, setLayerMode] = useState<MapLayerMode>('satellite');
  const [hazardOverlay, setHazardOverlay] = useState(true);
  const [measureMode, setMeasureMode] = useState(false);
  const [measurePoints, setMeasurePoints] = useState<[number, number][]>([]);
  const [cursorCoords, setCursorCoords] = useState<{ lat: number; lng: number } | null>(null);

  const onSelectRef = useRef(onSelectFormation);
  onSelectRef.current = onSelectFormation;

  const measureModeRef = useRef(measureMode);
  measureModeRef.current = measureMode;

  // Initialize Leaflet Map once
  useEffect(() => {
    if (!mapContainerRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [selectedFormation.lat, selectedFormation.lng],
      zoom: 5,
      minZoom: 2,
      maxZoom: 16,
      worldCopyJump: true,
    });

    const formationLayer = L.layerGroup().addTo(map);
    const hazardLayer = L.layerGroup().addTo(map);
    const measureLayer = L.layerGroup().addTo(map);

    mapInstanceRef.current = map;
    formationLayerRef.current = formationLayer;
    hazardLayerRef.current = hazardLayer;
    measureLayerRef.current = measureLayer;

    map.on('mousemove', (e: L.LeafletMouseEvent) => {
      setCursorCoords({ lat: e.latlng.lat, lng: e.latlng.lng });
    });

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (!measureModeRef.current) return;
      setMeasurePoints((prev) => {
        const next: [number, number][] =
          prev.length >= 2 ? [[e.latlng.lat, e.latlng.lng]] : [...prev, [e.latlng.lat, e.latlng.lng]];
        return next;
      });
    });

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Switch Base Map Tile Layer
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    let url = '';
    let attribution = '';
    if (layerMode === 'satellite') {
      url = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
      attribution = 'Tiles &copy; Esri World Imagery';
    } else if (layerMode === 'terrain') {
      url = 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png';
      attribution = '&copy; OpenTopoMap (CC-BY-SA)';
    } else {
      url = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
      attribution = '&copy; OpenStreetMap contributors';
    }

    tileLayerRef.current = L.tileLayer(url, { attribution, maxZoom: 16 }).addTo(map);
    tileLayerRef.current.bringToBack();
  }, [layerMode]);

  // Center map smoothly when selectedFormation changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    map.flyTo([selectedFormation.lat, selectedFormation.lng], 6, { duration: 1.0 });
  }, [selectedFormation.id]);

  // Render Formation Markers & Selection Radius
  useEffect(() => {
    const layer = formationLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    for (const f of FORMATIONS) {
      const isSelected = f.id === selectedFormation.id;
      const color = CATEGORY_COLORS[f.category];
      const marker = L.circleMarker([f.lat, f.lng], {
        radius: isSelected ? 9 : 6,
        color: isSelected ? '#FFFFFF' : color,
        weight: isSelected ? 2.5 : 1.5,
        fillColor: color,
        fillOpacity: 0.9,
      });

      marker.bindPopup(
        `<div style="min-width:190px">
          <div style="font-size:10px;color:#94A3B8;font-family:monospace">${escapeHtml(f.category.toUpperCase())} · ${escapeHtml(f.country)}</div>
          <div style="font-size:13px;font-weight:600;color:#fff;margin-top:2px">${escapeHtml(f.name)}</div>
          <div style="font-size:11px;color:#CBD5E1;margin-top:4px">Elev: ${f.elevationM} m · Risk: ${escapeHtml(f.overallTier)}</div>
        </div>`
      );

      marker.on('click', () => {
        if (!measureModeRef.current) {
          onSelectRef.current(f);
        }
      });

      marker.addTo(layer);

      if (isSelected) {
        L.circle([f.lat, f.lng], {
          radius: 100000, // 100 km regional monitoring buffer
          color: '#22D3EE',
          weight: 1.2,
          dashArray: '4 4',
          fillColor: '#06B6D4',
          fillOpacity: 0.08,
        }).addTo(layer);
      }
    }
  }, [selectedFormation.id]);

  // Render Hazard Overlay Mode (Tectonic Boundaries + USGS Quakes + NASA EONET)
  useEffect(() => {
    const layer = hazardLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    if (!hazardOverlay) return;

    // Tectonic Plate Boundaries
    for (const plate of TECTONIC_PLATES) {
      const latlngs = plate.path.map(([lng, lat]) => [lat, lng] as [number, number]);
      L.polyline(latlngs, {
        color: plate.type === 'Subduction' ? '#EF4444' : '#F59E0B',
        weight: 2,
        opacity: 0.75,
        dashArray: plate.type === 'Divergent' ? '6 6' : undefined,
      })
        .bindPopup(`<strong>${escapeHtml(plate.name)}</strong><br/>Boundary Type: ${escapeHtml(plate.type)}`)
        .addTo(layer);
    }

    // Live USGS Earthquakes
    for (const eq of earthquakes) {
      const color = eq.magnitude >= 5.5 ? '#EF4444' : eq.magnitude >= 4.5 ? '#F59E0B' : '#FACC15';
      L.circleMarker([eq.lat, eq.lng], {
        radius: Math.max(4, eq.magnitude * 1.8),
        color,
        weight: 1.5,
        fillColor: color,
        fillOpacity: 0.35,
      })
        .bindPopup(
          `<div style="font-size:12px">
            <strong style="color:#FBBF24">M${eq.magnitude.toFixed(1)} Earthquake</strong><br/>
            ${escapeHtml(eq.place)}<br/>
            <span style="color:#94A3B8;font-family:monospace">Depth: ${eq.depthKm} km · ${new Date(eq.timeIso).toUTCString()}</span>
          </div>`
        )
        .addTo(layer);
    }

    // Live NASA EONET Natural Events
    for (const ev of naturalEvents) {
      L.circleMarker([ev.lat, ev.lng], {
        radius: 7,
        color: '#FB923C',
        weight: 2,
        fillColor: '#EA580C',
        fillOpacity: 0.55,
      })
        .bindPopup(
          `<div style="font-size:12px">
            <strong style="color:#FB923C">${escapeHtml(ev.category)}</strong><br/>
            ${escapeHtml(ev.title)}<br/>
            <span style="color:#94A3B8;font-family:monospace">NASA EONET · ${escapeHtml(ev.dateIso.slice(0, 10))}</span>
          </div>`
        )
        .addTo(layer);
    }
  }, [hazardOverlay, earthquakes, naturalEvents]);

  // Render Distance Measurement Line
  useEffect(() => {
    const layer = measureLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    for (const pt of measurePoints) {
      L.circleMarker(pt, {
        radius: 5,
        color: '#22D3EE',
        fillColor: '#22D3EE',
        fillOpacity: 1,
      }).addTo(layer);
    }

    if (measurePoints.length === 2) {
      L.polyline(measurePoints, {
        color: '#22D3EE',
        weight: 2.5,
        dashArray: '5 5',
      }).addTo(layer);
    }
  }, [measurePoints]);

  const measuredDistanceKm =
    measurePoints.length === 2
      ? haversineKm(measurePoints[0][0], measurePoints[0][1], measurePoints[1][0], measurePoints[1][1])
      : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-semibold text-white">Geospatial Intelligence & 2D Hazard Map</h2>
          <p className="text-sm text-slate-400 mt-0.5">
            Switch between satellite, topographic contour, and OpenStreetMap layers with real-time seismic/EONET overlays and geodesic measurement.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Layer Mode Switcher */}
          <div className="flex items-center gap-1 bg-[#0D1424] border border-slate-800 rounded-lg p-1">
            {(
              [
                { id: 'satellite', label: 'Satellite' },
                { id: 'terrain', label: 'Terrain DEM' },
                { id: 'street', label: 'Street OSM' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setLayerMode(m.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  layerMode === m.id
                    ? 'bg-cyan-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                {m.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setHazardOverlay((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
              hazardOverlay
                ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                : 'border-slate-700 bg-[#0D1424] text-slate-400 hover:text-white'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            Hazard Overlay Mode
          </button>

          <button
            type="button"
            onClick={() => {
              setMeasureMode((v) => !v);
              setMeasurePoints([]);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
              measureMode
                ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                : 'border-slate-700 bg-[#0D1424] text-slate-300 hover:text-white'
            }`}
          >
            <Ruler className="w-3.5 h-3.5" />
            {measureMode ? 'Measuring (Click 2 pts)' : 'Measure Distance'}
          </button>

          <button
            type="button"
            onClick={() => mapInstanceRef.current?.flyTo([selectedFormation.lat, selectedFormation.lng], 6)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-700 bg-[#0D1424] text-slate-300 hover:text-white transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Center Site
          </button>
        </div>
      </div>

      {/* Telemetry / Measurement Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800 bg-[#0D1424] px-4 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-4 text-slate-300">
          <span>
            Active Focus: <strong className="text-white">{selectedFormation.name}</strong>
          </span>
          <span className="font-mono text-slate-400">
            {selectedFormation.lat.toFixed(4)}°, {selectedFormation.lng.toFixed(4)}° · Elev {selectedFormation.elevationM} m
          </span>
          {cursorCoords && (
            <span className="font-mono text-cyan-300 hidden sm:inline">
              Cursor: {cursorCoords.lat.toFixed(3)}°, {cursorCoords.lng.toFixed(3)}°
            </span>
          )}
        </div>

        <div className="flex items-center gap-4 font-mono text-[11px]">
          {measuredDistanceKm !== null ? (
            <span className="text-cyan-300 font-semibold">
              Geodesic Distance: {measuredDistanceKm.toFixed(1)} km ({(measuredDistanceKm * 0.621371).toFixed(1)} mi)
            </span>
          ) : measureMode ? (
            <span className="text-amber-300">
              {measurePoints.length === 0 ? 'Click start point on map' : 'Click destination point on map'}
            </span>
          ) : (
            <span className="text-slate-400">
              Overlays: {earthquakes.length} USGS Quakes · {naturalEvents.length} NASA EONET Events · Tectonic Belts
            </span>
          )}
        </div>
      </div>

      {/* Map Viewport */}
      <div className="relative h-[540px] w-full rounded-xl overflow-hidden border border-slate-800">
        <div ref={mapContainerRef} className="w-full h-full" />
      </div>
    </div>
  );
};
