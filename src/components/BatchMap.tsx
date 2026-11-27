import { useMemo, useState } from 'react';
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

export function BatchMap({ points, onSelectLead }: BatchMapProps) {
  const [mode, setMode] = useState<'scatter' | 'hex'>('scatter');
  const [hoverInfo, setHoverInfo] = useState<{
    x: number;
    y: number;
    point: MapPoint;
  } | null>(null);

  const initialViewState = useMemo(() => {
    if (points.length === 0) {
      return { longitude: 110.37, latitude: -7.78, zoom: 11, pitch: 0, bearing: 0 };
    }
    const avgLat = points.reduce((acc, p) => acc + p.latitude, 0) / points.length;
    const avgLng = points.reduce((acc, p) => acc + p.longitude, 0) / points.length;
    return {
      longitude: avgLng,
      latitude: avgLat,
      zoom: 12,
      pitch: mode === 'hex' ? 42 : 0,
      bearing: 0
    };
  }, [points, mode]);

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
          if (d.business_scale === 'Jaringan / Multi-Cabang') return [234, 88, 12, 220]; // orange
          if (d.has_custom_website) return [37, 99, 235, 220]; // blue
          return [22, 163, 74, 220]; // green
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
          <DeckGL initialViewState={initialViewState} controller layers={layers}>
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
