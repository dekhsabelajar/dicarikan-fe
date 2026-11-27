import { useEffect, useMemo, useState } from 'react';
import DeckGL from '@deck.gl/react';
import { ScatterplotLayer } from '@deck.gl/layers';
import { HexagonLayer } from '@deck.gl/aggregation-layers';
import { Map as MapGL } from 'react-map-gl/maplibre';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faLayerGroup, faLocationDot } from '@fortawesome/free-solid-svg-icons';
import type { MapPoint } from '../types/api';

const CARTO_ROAD_STYLE = 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json';

interface BatchMapProps {
  points: MapPoint[];
  onSelectLead?: (leadId: string) => void;
}

interface ViewState {
  longitude: number;
  latitude: number;
  zoom: number;
  pitch: number;
  bearing: number;
}

function computeFitViewState(points: MapPoint[], pitch: number): ViewState {
  if (points.length === 0) {
    return { longitude: 106.827, latitude: -6.175, zoom: 11, pitch, bearing: 0 };
  }

  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;

  for (const p of points) {
    if (p.latitude < minLat) minLat = p.latitude;
    if (p.latitude > maxLat) maxLat = p.latitude;
    if (p.longitude < minLng) minLng = p.longitude;
    if (p.longitude > maxLng) maxLng = p.longitude;
  }

  const centerLat = (minLat + maxLat) / 2;
  const centerLng = (minLng + maxLng) / 2;
  const maxSpan = Math.max(maxLat - minLat, maxLng - minLng, 0.005);

  let zoom = 12;
  if (maxSpan > 0.5) zoom = 9.5;
  else if (maxSpan > 0.25) zoom = 10.5;
  else if (maxSpan > 0.12) zoom = 11.5;
  else if (maxSpan > 0.05) zoom = 12.5;
  else if (maxSpan > 0.02) zoom = 13.5;
  else zoom = 14.5;

  return {
    longitude: centerLng,
    latitude: centerLat,
    zoom,
    pitch,
    bearing: 0
  };
}

export function BatchMap({ points, onSelectLead }: BatchMapProps) {
  const [mode, setMode] = useState<'scatter' | 'hex'>('scatter');
  const [viewState, setViewState] = useState<ViewState>(() =>
    computeFitViewState(points, 0)
  );
  const [hasAutoFitted, setHasAutoFitted] = useState(false);
  const [hoverInfo, setHoverInfo] = useState<{
    x: number;
    y: number;
    point: MapPoint;
  } | null>(null);

  // Auto-fit map to searched region as soon as points arrive or change significantly
  const boundsKey = useMemo(() => {
    if (points.length === 0) return 'empty';
    const first = points[0];
    const last = points[points.length - 1];
    return `${points.length}:${first.latitude.toFixed(3)},${first.longitude.toFixed(3)}:${last.latitude.toFixed(3)},${last.longitude.toFixed(3)}`;
  }, [points]);

  useEffect(() => {
    if (points.length === 0) return;
    if (!hasAutoFitted || points.length <= 20) {
      setViewState(computeFitViewState(points, mode === 'hex' ? 42 : 0));
      setHasAutoFitted(true);
    }
  }, [boundsKey, mode]);

  const layers = useMemo(() => {
    if (mode === 'hex') {
      return [
        new HexagonLayer<MapPoint>({
          id: 'business-density-hex',
          data: points,
          getPosition: (d) => [d.longitude, d.latitude],
          radius: 450,
          elevationScale: 8,
          extruded: true,
          pickable: true
        })
      ];
    }

    return [
      new ScatterplotLayer<MapPoint>({
        id: 'business-points',
        data: points,
        pickable: true,
        opacity: 0.85,
        stroked: true,
        filled: true,
        radiusScale: 6,
        radiusMinPixels: 5,
        radiusMaxPixels: 28,
        lineWidthMinPixels: 1,
        getPosition: (d) => [d.longitude, d.latitude],
        getRadius: (d) => Math.max(8, Math.sqrt(d.reviews_count + 1) * 4),
        getFillColor: (d) => {
          if (d.business_scale === 'Jaringan / Multi-Cabang') return [234, 88, 12, 220];
          if (d.has_custom_website) return [37, 99, 235, 220];
          return [22, 163, 74, 220];
        },
        getLineColor: [255, 255, 255, 200],
        onHover: (info) => {
          if (info.object) {
            setHoverInfo({ x: info.x, y: info.y, point: info.object });
          } else {
            setHoverInfo(null);
          }
        },
        onClick: (info) => {
          if (info.object && onSelectLead) {
            onSelectLead(info.object.lead_id);
          }
        }
      })
    ];
  }, [points, mode, onSelectLead]);

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMode('scatter')}
            className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold ${
              mode === 'scatter'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <FontAwesomeIcon icon={faLocationDot} />
            <span>Titik Bisnis</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('hex')}
            className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold ${
              mode === 'hex'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <FontAwesomeIcon icon={faLayerGroup} />
            <span>Kepadatan Area (450m)</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-green-600 inline-block" />
            <span>UMKM Tanpa Website</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-blue-600 inline-block" />
            <span>UMKM Memiliki Website</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-orange-600 inline-block" />
            <span>Jaringan / Multi-Cabang</span>
          </span>
        </div>
      </div>

      <div className="relative h-[400px] w-full bg-slate-100">
        {points.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-slate-500">
            Belum ada titik koordinat untuk ditampilkan pada peta.
          </div>
        ) : (
          <DeckGL
            viewState={viewState}
            onViewStateChange={(evt) => setViewState(evt.viewState as ViewState)}
            controller
            layers={layers}
          >
            <MapGL mapStyle={CARTO_ROAD_STYLE} />
          </DeckGL>
        )}

        {hoverInfo && mode === 'scatter' && (
          <div
            className="pointer-events-none absolute z-20 max-w-xs rounded-lg border border-slate-200 bg-white p-3 text-xs shadow-lg"
            style={{ left: hoverInfo.x + 12, top: hoverInfo.y + 12 }}
          >
            <p className="font-semibold text-slate-900">{hoverInfo.point.name}</p>
            <p className="text-slate-600">{hoverInfo.point.business_scale}</p>
            <p className="text-slate-500">Kecamatan: {hoverInfo.point.district}</p>
            <p className="mt-1 text-slate-700">
              Rating {hoverInfo.point.rating.toFixed(1)} ({hoverInfo.point.reviews_count} ulasan)
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
