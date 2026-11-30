import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faWhatsapp } from '@fortawesome/free-brands-svg-icons';
import {
  faArrowLeft,
  faArrowUpRightFromSquare,
  faCheck,
  faDownload,
  faGlobe,
  faMagnifyingGlass,
  faPhone,
  faPlay,
  faStop,
  faTrash,
  faTriangleExclamation
} from '@fortawesome/free-solid-svg-icons';
import { BatchMap } from '../components/BatchMap';
import { BusinessScaleSection } from '../components/BusinessScaleSection';
import { MarketIntelligenceSection } from '../components/MarketIntelligenceSection';
import { WhitespaceTable } from '../components/WhitespaceTable';
import { apiFetch, buildFilterQueryString } from '../lib/api';
import {
  buildWhatsAppUrl,
  CONTACT_STATUS_LABELS,
  getContactStatusBadgeClass,
  interpolateWhatsAppTemplate
} from '../lib/whatsapp';
import type {
  BatchAnalyticsResponse,
  BatchStatusResponse,
  BusinessItem,
  ContactStatus,
  MapPoint,
  TemplatesResponse,
  User
} from '../types/api';

interface BatchExplorerPageProps {
  user?: User | null;
}

export function BatchExplorerPage({ user }: BatchExplorerPageProps) {
  const { batchId = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('');
  const [scale, setScale] = useState('');
  const [minReviews, setMinReviews] = useState('');
  const [hasPhone, setHasPhone] = useState(false);
  const [needsFollowUp, setNeedsFollowUp] = useState(false);
  const [page, setPage] = useState(1);

  const filterParams = {
    q: q || undefined,
    category: category || undefined,
    city: city || undefined,
    district: district || undefined,
    scale: scale || undefined,
    min_reviews: minReviews ? Number(minReviews) : undefined,
    has_phone: hasPhone || undefined,
    needs_follow_up: needsFollowUp || undefined,
    page,
    limit: 10
  };

  const filterQs = buildFilterQueryString(filterParams);
  const exportQs = buildFilterQueryString({
    ...filterParams,
    page: undefined,
    limit: undefined
  });

  const statusQuery = useQuery({
    queryKey: ['batch-status', batchId],
    queryFn: async () => {
      const res = await apiFetch<BatchStatusResponse>(`/api/batches/${batchId}/status`);
      return res.data;
    },
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === 'queued' || status === 'running' ? 2000 : false;
    }
  });

  const isBatchRunning =
    statusQuery.data?.status === 'queued' || statusQuery.data?.status === 'running';

  const businessesQuery = useQuery({
    queryKey: ['batch-businesses', batchId, filterQs],
    queryFn: async () => {
      const res = await apiFetch<{
        items: BusinessItem[];
        filters: { cities: string[]; districts: string[]; categories?: string[] };
      }>(`/api/batches/${batchId}/businesses${filterQs}`);
      return {
        ...res.data,
        meta: res.meta as { page: number; limit: number; total: number; total_pages: number }
      };
    },
    refetchInterval: isBatchRunning ? 2500 : false
  });

  const mapQuery = useQuery({
    queryKey: ['batch-map', batchId, exportQs],
    queryFn: async () => {
      const res = await apiFetch<{ points: MapPoint[] }>(`/api/batches/${batchId}/map${exportQs}`);
      return res.data.points;
    },
    refetchInterval: isBatchRunning ? 2500 : false
  });

  const analyticsQuery = useQuery({
    queryKey: ['batch-analytics', batchId, exportQs],
    queryFn: async () => {
      const res = await apiFetch<BatchAnalyticsResponse>(
        `/api/batches/${batchId}/analytics${exportQs}`
      );
      return res.data;
    },
    refetchInterval: isBatchRunning ? 3000 : false
  });

  const templatesQuery = useQuery({
    queryKey: ['templates'],
    queryFn: async () => {
      const res = await apiFetch<TemplatesResponse>('/api/templates');
      return res.data;
    }
  });

  const [outreachMap, setOutreachMap] = useState<
    Record<string, Set<'intro' | 'reminder_1' | 'reminder_2'>>
  >({});

  function isLeadOutreachDone(
    leadId: string,
    kind: 'intro' | 'reminder_1' | 'reminder_2',
    status: ContactStatus
  ): boolean {
    const fromState = outreachMap[leadId];
    if (fromState && fromState.has(kind)) return true;

    if (kind === 'intro' && status !== 'Belum_Dihubungi') return true;
    if (
      kind === 'reminder_1' &&
      (status === 'Reminder_1_Terkirim' || status === 'Reminder_2_Terkirim')
    )
      return true;
    if (kind === 'reminder_2' && status === 'Reminder_2_Terkirim') return true;

    try {
      const stored = localStorage.getItem(`dicarikan_outreach_${leadId}`);
      if (stored) {
        const parsed = JSON.parse(stored) as string[];
        if (parsed.includes(kind)) return true;
      }
    } catch {
      // ignore JSON parse error
    }

    return false;
  }

  async function handleTableOutreach(
    item: BusinessItem,
    kind: 'intro' | 'reminder_1' | 'reminder_2'
  ) {
    if (!templatesQuery.data) return;
    const b = item.business;
    if (!b.phone_e164 || !b.phone_is_mobile || item.lead.do_not_contact) return;

    const templateBody = templatesQuery.data.templates[kind];
    const message = interpolateWhatsAppTemplate(templateBody, {
      nama_usaha: b.name,
      kecamatan: b.district,
      kategori: b.category,
      wilayah: b.city,
      nama_pengguna: user?.name ?? 'Tim Dicarikan'
    });

    window.open(buildWhatsAppUrl(b.phone_e164, message), '_blank', 'noopener,noreferrer');

    setOutreachMap((prev) => {
      const currentSet = new Set(prev[item.lead.id] || []);
      currentSet.add(kind);
      try {
        localStorage.setItem(
          `dicarikan_outreach_${item.lead.id}`,
          JSON.stringify(Array.from(currentSet))
        );
      } catch {
        // ignore
      }
      return { ...prev, [item.lead.id]: currentSet };
    });

    const newStatus: ContactStatus =
      kind === 'intro'
        ? 'Pesan_Perkenalan_Terkirim'
        : kind === 'reminder_1'
        ? 'Reminder_1_Terkirim'
        : 'Reminder_2_Terkirim';

    try {
      await apiFetch(`/api/leads/${item.lead.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ contact_status: newStatus })
      });
      await queryClient.invalidateQueries({ queryKey: ['batch-businesses'] });
      await queryClient.invalidateQueries({ queryKey: ['batch-analytics'] });
    } catch {
      // ignore
    }
  }

  async function handleResume() {
    await apiFetch(`/api/batches/${batchId}/resume`, { method: 'POST' });
    await queryClient.invalidateQueries({ queryKey: ['batch-status', batchId] });
  }

  async function handleCancel() {
    await apiFetch(`/api/batches/${batchId}/cancel`, { method: 'POST' });
    await queryClient.invalidateQueries({ queryKey: ['batch-status', batchId] });
  }

  async function handleDelete() {
    if (!window.confirm('Hapus batch ini? Data CRM lead Anda tetap aman tersimpan.')) return;
    await apiFetch(`/api/batches/${batchId}`, { method: 'DELETE' });
    navigate('/');
  }

  const batch = statusQuery.data;
  const isActive = batch?.status === 'queued' || batch?.status === 'running';
  const progressPct =
    batch && batch.tasks_total > 0
      ? Math.round((batch.tasks_done / batch.tasks_total) * 100)
      : 0;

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
            {batch ? `${batch.keyword} - ${batch.location}` : 'Memuat Batch...'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(batch?.status === 'partial' || batch?.status === 'failed' || batch?.status === 'cancelled') && (
            <button
              type="button"
              onClick={handleResume}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <FontAwesomeIcon icon={faPlay} />
              <span>Lanjutkan / Coba Ulang</span>
            </button>
          )}
          {isActive && (
            <button
              type="button"
              onClick={handleCancel}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
            >
              <FontAwesomeIcon icon={faStop} />
              <span>Batalkan</span>
            </button>
          )}
          <a
            href={`/api/batches/${batchId}/export.csv${exportQs}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <FontAwesomeIcon icon={faDownload} />
            <span>Ekspor CSV</span>
          </a>
          <button
            type="button"
            onClick={handleDelete}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
          >
            <FontAwesomeIcon icon={faTrash} />
            <span>Hapus</span>
          </button>
        </div>
      </div>

      {batch && isActive && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-blue-900">
            <span>
              Sedang mengambil data ({batch.tasks_done}/{batch.tasks_total} sub-tugas selesai)
            </span>
            <span>{batch.total_found} bisnis tersimpan</span>
          </div>
          <div className="h-2 w-full rounded-full bg-blue-200 overflow-hidden">
            <div
              className="h-full bg-blue-600 transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      )}

      {batch?.status === 'partial' && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 space-y-1">
          <div className="flex items-center gap-2 font-semibold">
            <FontAwesomeIcon icon={faTriangleExclamation} />
            <span>Sebagian wilayah gagal diambil</span>
          </div>
          <p className="text-xs">{batch.error_summary}</p>
          {batch.failed_tasks.length > 0 && (
            <ul className="list-disc pl-5 text-xs space-y-0.5 pt-1">
              {batch.failed_tasks.map((t) => (
                <li key={t.id}>
                  {t.queryText} ({t.lastError ?? 'Gagal'})
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {analyticsQuery.data && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Total Lead Terfilter</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {analyticsQuery.data.completeness.total}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Kelengkapan Telepon</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">
              {analyticsQuery.data.completeness.phone_pct}%
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Kelengkapan Website</p>
            <p className="mt-1 text-2xl font-bold text-blue-700">
              {analyticsQuery.data.completeness.website_pct}%
            </p>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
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
              placeholder="Cari nama, alamat, kategori"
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

          <select
            value={scale}
            onChange={(e) => {
              setScale(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="">Semua Skala Usaha</option>
            <option value="UMKM Tunggal">UMKM Tunggal</option>
            <option value="Jaringan / Multi-Cabang">Jaringan / Multi-Cabang</option>
          </select>

          <input
            type="number"
            min={0}
            value={minReviews}
            onChange={(e) => {
              setMinReviews(e.target.value);
              setPage(1);
            }}
            placeholder="Min. ulasan"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-6 text-sm text-slate-700 pt-1">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={hasPhone}
              onChange={(e) => {
                setHasPhone(e.target.checked);
                setPage(1);
              }}
              className="rounded border-slate-300 text-emerald-600"
            />
            <span>Hanya yang ada No. HP</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={needsFollowUp}
              onChange={(e) => {
                setNeedsFollowUp(e.target.checked);
                setPage(1);
              }}
              className="rounded border-slate-300 text-emerald-600"
            />
            <span>Perlu Follow-up</span>
          </label>
        </div>
      </div>

      <BatchMap
        points={mapQuery.data ?? []}
        locationHint={batch?.location}
        onSelectLead={(leadId) => navigate(`/batches/${batchId}/leads/${leadId}`)}
      />

      {analyticsQuery.data && (
        <>
          <MarketIntelligenceSection batchId={batchId} analytics={analyticsQuery.data} />
          <WhitespaceTable
            rows={analyticsQuery.data.whitespace.rows}
            note={analyticsQuery.data.whitespace.note}
          />
          <BusinessScaleSection
            batchId={batchId}
            data={analyticsQuery.data.business_scale}
          />
        </>
      )}

      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-4 py-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">Daftar Bisnis & Lead</h3>
          <span className="text-xs text-slate-500">
            Menampilkan {businessesQuery.data?.items.length ?? 0} dari{' '}
            {businessesQuery.data?.meta.total ?? 0} data
          </span>
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Nama Usaha</th>
                <th className="px-4 py-3">Skala Usaha</th>
                <th className="px-4 py-3">Rating / Ulasan</th>
                <th className="px-4 py-3">Telepon (+62)</th>
                <th className="px-4 py-3">Website</th>
                <th className="px-4 py-3">Kecamatan</th>
                <th className="px-4 py-3">Status Kontak</th>
                <th className="px-4 py-3">Outreach WhatsApp</th>
                <th className="px-4 py-3">Maps</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {businessesQuery.data?.items.map((item) => (
                <tr
                  key={item.batch_lead_id}
                  className="hover:bg-slate-50 cursor-pointer"
                  onClick={() => navigate(`/batches/${batchId}/leads/${item.lead.id}`)}
                >
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{item.business.name}</p>
                    <p className="text-xs text-slate-500">{item.business.category}</p>
                    {item.lead.other_batches.length > 0 &&
                      item.lead.contact_status !== 'Belum_Dihubungi' && (
                        <span className="mt-1 inline-block rounded bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 border border-amber-200">
                          Sudah dihubungi (batch: {item.lead.other_batches[0].keyword})
                        </span>
                      )}
                  </td>
                  <td className="px-4 py-3 text-xs">{item.business_scale}</td>
                  <td className="px-4 py-3 text-xs">
                    {item.business.rating.toFixed(1)} ({item.business.reviews_count})
                  </td>
                  <td className="px-4 py-3 text-xs font-mono">
                    {item.business.phone_e164 ?? '-'}
                  </td>
                  <td className="px-4 py-3 text-xs" onClick={(e) => e.stopPropagation()}>
                    {item.business.website ? (
                      <a
                        href={item.business.website}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-blue-600 hover:underline"
                      >
                        <FontAwesomeIcon icon={faGlobe} />
                        <span>Buka</span>
                      </a>
                    ) : (
                      <span className="text-slate-400">Tidak ada</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <p>{item.business.district}</p>
                    <p className="text-slate-400">{item.business.city}</p>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <span
                      className={`inline-block rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap shadow-2xs ${getContactStatusBadgeClass(
                        item.lead.contact_status
                      )}`}
                    >
                      {CONTACT_STATUS_LABELS[item.lead.contact_status] ?? item.lead.contact_status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs" onClick={(e) => e.stopPropagation()}>
                    {item.lead.do_not_contact ? (
                      <span className="rounded bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700 border border-rose-200">
                        Jangan Hubungi (DNC)
                      </span>
                    ) : !item.business.phone_e164 ? (
                      <span className="text-slate-400 text-xs italic">Tanpa No HP</span>
                    ) : !item.business.phone_is_mobile ? (
                      <span className="text-slate-400 text-xs italic">Bukan Seluler</span>
                    ) : (
                      <div className="flex items-center gap-1.5 flex-nowrap">
                        {(['intro', 'reminder_1', 'reminder_2'] as const).map((kind) => {
                          const isDone = isLeadOutreachDone(
                            item.lead.id,
                            kind,
                            item.lead.contact_status
                          );
                          return (
                            <button
                              key={kind}
                              type="button"
                              onClick={() => handleTableOutreach(item, kind)}
                              title={
                                isDone
                                  ? `${
                                      kind === 'intro'
                                        ? 'Perkenalan'
                                        : kind === 'reminder_1'
                                        ? 'Reminder 1'
                                        : 'Reminder 2'
                                    } sudah dilakukan (klik untuk kirim ulang)`
                                  : `Kirim ${
                                      kind === 'intro'
                                        ? 'Pesan Perkenalan'
                                        : kind === 'reminder_1'
                                        ? 'Reminder 1'
                                        : 'Reminder 2'
                                    } via WhatsApp`
                              }
                              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition-all shadow-xs ${
                                isDone
                                  ? 'bg-slate-800 text-emerald-300 border border-slate-700 hover:bg-slate-900 ring-1 ring-emerald-500/30'
                                  : 'bg-emerald-600 text-white hover:bg-emerald-700'
                              }`}
                            >
                              <FontAwesomeIcon
                                icon={isDone ? faCheck : faWhatsapp}
                                className={isDone ? 'text-emerald-400 font-bold' : 'text-xs'}
                              />
                              <span>
                                {kind === 'intro' ? 'Intro' : kind === 'reminder_1' ? 'R1' : 'R2'}
                                {isDone ? ' (Sudah)' : ''}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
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
              onClick={() => navigate(`/batches/${batchId}/leads/${item.lead.id}`)}
              className="p-4 space-y-2.5 hover:bg-slate-50"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-slate-900">{item.business.name}</p>
                  <p className="text-xs text-slate-500">
                    {item.business.category} - {item.business.district}
                  </p>
                </div>
                <span className="text-xs font-semibold text-slate-700">
                  {item.business.rating.toFixed(1)} ({item.business.reviews_count})
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded bg-slate-100 px-2 py-0.5">{item.business_scale}</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${getContactStatusBadgeClass(
                    item.lead.contact_status
                  )}`}
                >
                  {CONTACT_STATUS_LABELS[item.lead.contact_status] ?? item.lead.contact_status}
                </span>
              </div>
              {item.business.phone_e164 && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
                  <p className="text-xs text-slate-600 inline-flex items-center gap-1.5">
                    <FontAwesomeIcon icon={faPhone} />
                    <span>{item.business.phone_e164}</span>
                  </p>
                  {!item.lead.do_not_contact && item.business.phone_is_mobile && (
                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      {(['intro', 'reminder_1', 'reminder_2'] as const).map((kind) => {
                        const isDone = isLeadOutreachDone(
                          item.lead.id,
                          kind,
                          item.lead.contact_status
                        );
                        return (
                          <button
                            key={kind}
                            type="button"
                            onClick={() => handleTableOutreach(item, kind)}
                            className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[10px] font-semibold transition-all ${
                              isDone
                                ? 'bg-slate-800 text-emerald-300 border border-slate-700'
                                : 'bg-emerald-600 text-white'
                            }`}
                          >
                            <FontAwesomeIcon icon={isDone ? faCheck : faWhatsapp} />
                            <span>
                              {kind === 'intro' ? 'Intro' : kind === 'reminder_1' ? 'R1' : 'R2'}
                              {isDone ? ' (Sudah)' : ''}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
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
