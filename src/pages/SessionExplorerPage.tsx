import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowLeft,
  faArrowUpRightFromSquare,
  faDownload,
  faMagnifyingGlass
} from '@fortawesome/free-solid-svg-icons';
import { BatchMap } from '../components/BatchMap';
import { WhitespaceTable } from '../components/WhitespaceTable';
import { apiFetch, buildFilterQueryString } from '../lib/api';
import { CONTACT_STATUS_LABELS } from '../lib/whatsapp';
import type { BusinessItem, DistrictWhitespaceRow, MapPoint, SearchBatchSummary } from '../types/api';

interface SessionDetailResponse {
  session: {
    id: string;
    location: string;
    createdAt: string;
    batches: SearchBatchSummary[];
  };
}

export function SessionExplorerPage() {
  const { sessionId = '' } = useParams();
  const navigate = useNavigate();

  const [niche, setNiche] = useState('');
  const [category, setCategory] = useState('');
  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('');
  const [hasPhone, setHasPhone] = useState(false);
  const [page, setPage] = useState(1);

  const filterParams = {
    niche: niche || undefined,
    category: category || undefined,
    q: q || undefined,
    city: city || undefined,
    district: district || undefined,
    has_phone: hasPhone || undefined,
    page,
    limit: 10
  };

  const filterQs = buildFilterQueryString(filterParams);
  const exportQs = buildFilterQueryString({ ...filterParams, page: undefined, limit: undefined });

  const sessionQuery = useQuery({
    queryKey: ['session-detail', sessionId],
    queryFn: async () => {
      const res = await apiFetch<SessionDetailResponse>(`/api/sessions/${sessionId}`);
      return res.data.session;
    },
    refetchInterval: (query) => {
      const batches = query.state.data?.batches ?? [];
      return batches.some((b) => b.status === 'queued' || b.status === 'running') ? 2000 : false;
    }
  });

  const isSessionRunning = Boolean(
    sessionQuery.data?.batches.some((b) => b.status === 'queued' || b.status === 'running')
  );

  const businessesQuery = useQuery({
    queryKey: ['session-businesses', sessionId, filterQs],
    queryFn: async () => {
      const res = await apiFetch<{
        items: BusinessItem[];
        filters: { cities: string[]; districts: string[]; niches: string[]; categories?: string[] };
      }>(`/api/sessions/${sessionId}/businesses${filterQs}`);
      return {
        ...res.data,
        meta: res.meta as { page: number; limit: number; total: number; total_pages: number }
      };
    },
    refetchInterval: isSessionRunning ? 2500 : false
  });

  const mapQuery = useQuery({
    queryKey: ['session-map', sessionId, exportQs],
    queryFn: async () => {
      const res = await apiFetch<{ points: MapPoint[] }>(`/api/sessions/${sessionId}/map${exportQs}`);
      return res.data.points;
    },
    refetchInterval: isSessionRunning ? 2500 : false
  });

  const analyticsQuery = useQuery({
    queryKey: ['session-analytics', sessionId, exportQs],
    queryFn: async () => {
      const res = await apiFetch<{
        per_batch: Array<{
          batch_id: string;
          keyword: string;
          total: number;
          whitespace: {
            rows: DistrictWhitespaceRow[];
            singleDistrictOnly: boolean;
            note: string | null;
          };
          umkm_tunggal: number;
          jaringan_multi_cabang: number;
        }>;
      }>(`/api/sessions/${sessionId}/analytics${exportQs}`);
      return res.data.per_batch;
    },
    refetchInterval: isSessionRunning ? 3000 : false
  });

  const session = sessionQuery.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 mb-2"
          >
            <FontAwesomeIcon icon={faArrowLeft} />
            <span>Kembali ke Daftar Pencarian</span>
          </Link>
          <h1 className="text-xl font-bold text-slate-900">
            Sesi Gabungan: {session?.location ?? 'Memuat...'}
          </h1>
        </div>

        <a
          href={`/api/sessions/${sessionId}/export.csv${exportQs}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <FontAwesomeIcon icon={faDownload} />
          <span>Ekspor CSV Gabungan</span>
        </a>
      </div>

      {session && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {session.batches.map((b) => (
            <Link
              key={b.id}
              to={`/batches/${b.id}`}
              className="rounded-xl border border-slate-200 bg-white p-4 hover:border-emerald-400"
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-900 text-sm">{b.keyword}</span>
                <span className="text-xs rounded-full bg-slate-100 px-2 py-0.5">{b.status}</span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {b.totalFound ?? b.total_found ?? 0} bisnis tersimpan
              </p>
            </Link>
          ))}
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <select
          value={niche}
          onChange={(e) => {
            setNiche(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
        >
          <option value="">Semua Niche</option>
          {businessesQuery.data?.filters.niches.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>

        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
            <FontAwesomeIcon icon={faMagnifyingGlass} />
          </span>
          <input
            type="text"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Cari nama atau alamat"
            className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm"
          />
        </div>

        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
        >
          <option value="">Semua Kategori</option>
          {businessesQuery.data?.filters.categories?.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={city}
          onChange={(e) => {
            setCity(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
        >
          <option value="">Semua Wilayah</option>
          {businessesQuery.data?.filters.cities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={district}
          onChange={(e) => {
            setDistrict(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
        >
          <option value="">Semua Kecamatan</option>
          {businessesQuery.data?.filters.districts.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>

        <label className="inline-flex items-center gap-2 text-sm text-slate-700 px-2">
          <input
            type="checkbox"
            checked={hasPhone}
            onChange={(e) => {
              setHasPhone(e.target.checked);
              setPage(1);
            }}
          />
          <span>Hanya ada No. HP</span>
        </label>
      </div>

      <BatchMap
        points={mapQuery.data ?? []}
        locationHint={session?.location}
        onSelectLead={(leadId) => {
          const matched = businessesQuery.data?.items.find((i) => i.lead.id === leadId);
          const targetBatchId = matched?.batch_id ?? session?.batches[0]?.id ?? '';
          navigate(`/batches/${targetBatchId}/leads/${leadId}`);
        }}
      />

      {analyticsQuery.data?.map((batchAnalytic) => (
        <div key={batchAnalytic.batch_id} className="space-y-2">
          <h2 className="text-sm font-semibold text-slate-900">
            Analitik Niche: {batchAnalytic.keyword} ({batchAnalytic.total} bisnis)
          </h2>
          <WhitespaceTable
            rows={batchAnalytic.whitespace.rows}
            note={batchAnalytic.whitespace.note}
          />
        </div>
      ))}

      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-4 py-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">Tabel Gabungan Sesi</h3>
          <span className="text-xs text-slate-500">
            Total {businessesQuery.data?.meta.total ?? 0} data
          </span>
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Niche</th>
                <th className="px-4 py-3">Nama Usaha</th>
                <th className="px-4 py-3">Skala</th>
                <th className="px-4 py-3">Ulasan</th>
                <th className="px-4 py-3">Telepon</th>
                <th className="px-4 py-3">Kecamatan</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Maps</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {businessesQuery.data?.items.map((item) => (
                <tr
                  key={item.batch_lead_id}
                  onClick={() => navigate(`/batches/${item.batch_id}/leads/${item.lead.id}`)}
                  className="hover:bg-slate-50 cursor-pointer"
                >
                  <td className="px-4 py-3 text-xs font-medium">{item.keyword}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{item.business.name}</td>
                  <td className="px-4 py-3 text-xs">{item.business_scale}</td>
                  <td className="px-4 py-3 text-xs">
                    {item.business.rating.toFixed(1)} ({item.business.reviews_count})
                  </td>
                  <td className="px-4 py-3 text-xs font-mono">
                    {item.business.phone_e164 ?? '-'}
                  </td>
                  <td className="px-4 py-3 text-xs">{item.business.district}</td>
                  <td className="px-4 py-3 text-xs">
                    {CONTACT_STATUS_LABELS[item.lead.contact_status] ?? item.lead.contact_status}
                  </td>
                  <td className="px-4 py-3 text-xs" onClick={(e) => e.stopPropagation()}>
                    <a
                      href={item.business.gmaps_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-emerald-700 hover:underline"
                    >
                      <span>Buka Maps</span>
                      <FontAwesomeIcon icon={faArrowUpRightFromSquare} />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="md:hidden divide-y divide-slate-100">
          {businessesQuery.data?.items.map((item) => (
            <div
              key={item.batch_lead_id}
              onClick={() => navigate(`/batches/${item.batch_id}/leads/${item.lead.id}`)}
              className="p-4 space-y-1.5"
            >
              <p className="text-xs font-semibold text-emerald-700">{item.keyword}</p>
              <p className="font-semibold text-slate-900">{item.business.name}</p>
              <p className="text-xs text-slate-500">
                {item.business.district} - {item.business.phone_e164 ?? 'Tanpa No. HP'}
              </p>
            </div>
          ))}
        </div>

        {businessesQuery.data && businessesQuery.data.meta.total_pages > 1 && (
          <div className="border-t border-slate-200 px-4 py-3 flex items-center justify-between text-xs">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-slate-200 px-3 py-1.5 disabled:opacity-50"
            >
              Sebelumnya
            </button>
            <span>
              Halaman {businessesQuery.data.meta.page} dari {businessesQuery.data.meta.total_pages}
            </span>
            <button
              type="button"
              disabled={page >= businessesQuery.data.meta.total_pages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 disabled:opacity-50"
            >
              Berikutnya
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
