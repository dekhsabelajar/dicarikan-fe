import { useEffect, useMemo, useState } from 'react';
import DeckGL from '@deck.gl/react';
import { ScatterplotLayer } from '@deck.gl/layers';
import { HexagonLayer } from '@deck.gl/aggregation-layers';
import { Map as MapGL } from 'react-map-gl/maplibre';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faLayerGroup, faLocationDot } from '@fortawesome/free-solid-svg-icons';
import type { MapPoint } from '../types/api';

const CARTO_ROAD_STYLE = 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json';

const REGION_CENTERS: Array<{ keywords: string[]; lat: number; lng: number; zoom: number }> = [
  { keywords: ['jogja', 'yogyakarta', 'sleman', 'bantul', 'kulon progo', 'gunungkidul'], lat: -7.7956, lng: 110.3695, zoom: 11.5 },
  { keywords: ['bandung', 'cimahi'], lat: -6.9175, lng: 107.6191, zoom: 11.5 },
  { keywords: ['surabaya', 'sidoarjo', 'gresik'], lat: -7.2575, lng: 112.7521, zoom: 11.5 },
  { keywords: ['semarang'], lat: -6.9667, lng: 110.4167, zoom: 11.5 },
  { keywords: ['solo', 'surakarta'], lat: -7.5755, lng: 110.8243, zoom: 12 },
  { keywords: ['malang', 'batu'], lat: -7.9666, lng: 112.6326, zoom: 11.5 },
  { keywords: ['medan'], lat: 3.5952, lng: 98.6722, zoom: 11.5 },
  { keywords: ['makassar'], lat: -5.1477, lng: 119.4327, zoom: 11.5 },
  { keywords: ['denpasar', 'badung', 'bali', 'ubud', 'kuta'], lat: -8.6705, lng: 115.2126, zoom: 11.5 },
  { keywords: ['palembang'], lat: -2.9761, lng: 104.7754, zoom: 11.5 },
  { keywords: ['balikpapan'], lat: -1.2379, lng: 116.8529, zoom: 11.5 },
  { keywords: ['samarinda'], lat: -0.5022, lng: 117.1536, zoom: 11.5 },
  { keywords: ['bogor'], lat: -6.5971, lng: 106.806, zoom: 11.5 },
  { keywords: ['bekasi'], lat: -6.2383, lng: 106.9756, zoom: 11.5 },
  { keywords: ['tangerang'], lat: -6.1783, lng: 106.6319, zoom: 11.5 },
  { keywords: ['depok'], lat: -6.4025, lng: 106.7942, zoom: 12 },
  { keywords: ['jakarta'], lat: -6.2088, lng: 106.8456, zoom: 11.5 }
];

function getFallbackCenter(locationHint?: string): { lat: number; lng: number; zoom: number } {
  if (locationHint) {
    const lower = locationHint.toLowerCase();
    for (const region of REGION_CENTERS) {
      if (region.keywords.some((k) => lower.includes(k))) {
        return { lat: region.lat, lng: region.lng, zoom: region.zoom };
      }
    }
  }
  return { lat: -2.5, lng: 118.0, zoom: 4.5 };
}

interface BatchMapProps {
  points: MapPoint[];
  locationHint?: string;
  onSelectLead?: (leadId: string) => void;
}

interface ViewState {
  longitude: number;
  latitude: number;
  zoom: number;
  pitch: number;
  bearing: number;
}

function computeConcentratedViewState(
  points: MapPoint[],
  pitch: number,
  locationHint?: string
): ViewState {
  const isJakartaSearch = Boolean(locationHint && locationHint.toLowerCase().includes('jakarta'));
  const validPoints = isJakartaSearch
    ? points
    : points.filter((p) => !(p.latitude === -6.2 && p.longitude === 106.816666));

  const targetPoints = validPoints.length > 0 ? validPoints : [];

  if (targetPoints.length === 0) {
    const fb = getFallbackCenter(locationHint);
    return { longitude: fb.lng, latitude: fb.lat, zoom: fb.zoom, pitch, bearing: 0 };
  }

  if (targetPoints.length === 1) {
    return {
      longitude: targetPoints[0].longitude,
      latitude: targetPoints[0].latitude,
      zoom: 14.5,
      pitch,
      bearing: 0
    };
  }

  const cells = new Map<
    string,
    { count: number; reviewsSum: number; latSum: number; lngSum: number }
  >();

  for (const p of targetPoints) {
    const keyLat = Math.round(p.latitude * 100);
    const keyLng = Math.round(p.longitude * 100);
    const key = `${keyLat}:${keyLng}`;
    const cell = cells.get(key) ?? { count: 0, reviewsSum: 0, latSum: 0, lngSum: 0 };
    cell.count += 1;
    cell.reviewsSum += p.reviews_count || 0;
    cell.latSum += p.latitude;
    cell.lngSum += p.longitude;
    cells.set(key, cell);
  }

  let peakCell = { count: -1, reviewsSum: -1, latSum: 0, lngSum: 0 };
  for (const cell of cells.values()) {
    if (
      cell.count > peakCell.count ||
      (cell.count === peakCell.count && cell.reviewsSum > peakCell.reviewsSum)
    ) {
      peakCell = cell;
    }
  }

  const peakLat = peakCell.latSum / peakCell.count;
  const peakLng = peakCell.lngSum / peakCell.count;

  const clusterPoints = targetPoints.filter(
    (p) =>
      Math.abs(p.latitude - peakLat) <= 0.035 &&
      Math.abs(p.longitude - peakLng) <= 0.035
  );

  const activeCluster = clusterPoints.length > 0 ? clusterPoints : targetPoints;
  const centerLat =
    activeCluster.reduce((sum, p) => sum + p.latitude, 0) / activeCluster.length;
  const centerLng =
    activeCluster.reduce((sum, p) => sum + p.longitude, 0) / activeCluster.length;

  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;
  for (const p of activeCluster) {
    if (p.latitude < minLat) minLat = p.latitude;
    if (p.latitude > maxLat) maxLat = p.latitude;
    if (p.longitude < minLng) minLng = p.longitude;
    if (p.longitude > maxLng) maxLng = p.longitude;
  }

  const span = Math.max(maxLat - minLat, maxLng - minLng, 0.005);
  let zoom = 13.5;
  if (span > 0.08) zoom = 12.2;
  else if (span > 0.04) zoom = 13.0;
  else if (span > 0.02) zoom = 13.8;
  else zoom = 14.5;

  return {
    longitude: centerLng,
    latitude: centerLat,
    zoom,
    pitch,
    bearing: 0
  };
}

export function BatchMap({ points, locationHint, onSelectLead }: BatchMapProps) {
  const [mode, setMode] = useState<'scatter' | 'hex'>('scatter');
  const [viewState, setViewState] = useState<ViewState>(() =>
    computeConcentratedViewState(points, 0, locationHint)
  );
  const [hasAutoFitted, setHasAutoFitted] = useState(false);
  const [hoverInfo, setHoverInfo] = useState<{
    x: number;
    y: number;
    point: MapPoint;
  } | null>(null);

  const boundsKey = useMemo(() => {
    if (points.length === 0) return `empty:${locationHint ?? ''}`;
    const first = points[0];
    const last = points[points.length - 1];
    return `${points.length}:${first.latitude.toFixed(3)},${first.longitude.toFixed(3)}:${last.latitude.toFixed(3)},${last.longitude.toFixed(3)}`;
  }, [points, locationHint]);

  useEffect(() => {
    if (points.length === 0) {
      setViewState(computeConcentratedViewState([], mode === 'hex' ? 42 : 0, locationHint));
      return;
    }
    if (!hasAutoFitted || points.length <= 30) {
      setViewState(computeConcentratedViewState(points, mode === 'hex' ? 42 : 0, locationHint));
      setHasAutoFitted(true);
    }
  }, [boundsKey, mode, locationHint]);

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
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMode('scatter')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold ${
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
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold ${
              mode === 'hex'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <FontAwesomeIcon icon={faLayerGroup} />
            <span>Kepadatan Area (450m)</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-green-600 inline-block" />
            <span>UMKM Tanpa Website</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-blue-600 inline-block" />
            <span>UMKM Memiliki Website</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-orange-600 inline-block" />
            <span>Jaringan / Multi-Cabang</span>
          </span>
        </div>
      </div>

      <div className="relative h-[300px] w-full bg-slate-100">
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
            className="pointer-events-none absolute z-20 max-w-xs rounded-lg border border-slate-200 bg-white p-2.5 text-xs shadow-lg"
            style={{ left: hoverInfo.x + 12, top: hoverInfo.y + 12 }}
          >
            <p className="font-semibold text-slate-900">{hoverInfo.point.name}</p>
            <p className="text-slate-600">{hoverInfo.point.business_scale}</p>
            <p className="text-slate-500">Kecamatan: {hoverInfo.point.district}</p>
            <p className="mt-0.5 text-slate-700">
              Rating {hoverInfo.point.rating.toFixed(1)} ({hoverInfo.point.reviews_count} ulasan)
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
