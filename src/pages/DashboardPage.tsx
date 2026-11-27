import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowRight,
  faClockRotateLeft,
  faLocationDot,
  faMagnifyingGlass,
  faSpinner,
  faTrash,
  faTriangleExclamation
} from '@fortawesome/free-solid-svg-icons';
import { ApiError, apiFetch } from '../lib/api';
import type { SearchSessionItem } from '../types/api';

const STATUS_BADGE: Record<string, string> = {
  queued: 'bg-slate-100 text-slate-700',
  running: 'bg-blue-50 text-blue-700',
  completed: 'bg-emerald-50 text-emerald-700',
  partial: 'bg-amber-50 text-amber-700',
  failed: 'bg-red-50 text-red-700',
  cancelled: 'bg-slate-200 text-slate-700'
};

type DeleteTarget =
  | { kind: 'all' }
  | { kind: 'session'; sessionId: string; location: string };

export function DashboardPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [keywordsInput, setKeywordsInput] = useState('');
  const [locationInput, setLocationInput] = useState('');
  const [fastMode, setFastMode] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [deleting, setDeleting] = useState(false);

  const searchesQuery = useQuery({
    queryKey: ['searches'],
    queryFn: async () => {
      const res = await apiFetch<{ sessions: SearchSessionItem[] }>('/api/searches');
      return res.data.sessions;
    }
  });

  async function handleCreateSearch(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    const keywords = keywordsInput
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean);

    if (keywords.length === 0) {
      setFormError('Masukkan minimal satu niche atau kata kunci.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<{
        session_id: string;
        batch_ids: string[];
      }>('/api/searches', {
        method: 'POST',
        body: JSON.stringify({
          keywords,
          location: locationInput.trim(),
          include_details: !fastMode
        })
      });

      await queryClient.invalidateQueries({ queryKey: ['searches'] });

      if (res.data.batch_ids.length === 1) {
        navigate(`/batches/${res.data.batch_ids[0]}`);
      } else {
        navigate(`/sessions/${res.data.session_id}`);
      }
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Gagal membuat pencarian');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.kind === 'all') {
        await apiFetch('/api/searches', { method: 'DELETE' });
      } else {
        await apiFetch(`/api/searches/${deleteTarget.sessionId}`, { method: 'DELETE' });
      }
      await queryClient.invalidateQueries({ queryKey: ['searches'] });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-xl font-bold text-slate-900">Pencarian Lead Baru</h1>
        <p className="mt-1 text-sm text-slate-600">
          Masukkan satu atau beberapa niche (pisahkan dengan koma) dan lokasi target di Indonesia.
          Sistem akan mengambil seluruh data bisnis per kecamatan secara tuntas.
        </p>

        {formError && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
            {formError}
          </div>
        )}

        <form onSubmit={handleCreateSearch} className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-5">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Niche / Kata Kunci
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                <FontAwesomeIcon icon={faMagnifyingGlass} />
              </span>
              <input
                type="text"
                required
                value={keywordsInput}
                onChange={(e) => setKeywordsInput(e.target.value)}
                placeholder="kedai kopi, barbershop, klinik gigi"
                className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
              />
            </div>
          </div>

          <div className="md:col-span-5">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Lokasi (Kota / Kabupaten / Kecamatan)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                <FontAwesomeIcon icon={faLocationDot} />
              </span>
              <input
                type="text"
                required
                value={locationInput}
                onChange={(e) => setLocationInput(e.target.value)}
                placeholder="Jogja, Sleman, atau Depok, Sleman"
                className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
              />
            </div>
          </div>

          <div className="md:col-span-2 flex items-end">
            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <FontAwesomeIcon icon={faSpinner} spin />
                  <span>Memulai...</span>
                </>
              ) : (
                <>
                  <span>Cari Lead</span>
                  <FontAwesomeIcon icon={faArrowRight} />
                </>
              )}
            </button>
          </div>

          <div className="md:col-span-12">
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={fastMode}
                onChange={(e) => setFastMode(e.target.checked)}
                className="rounded border-slate-300 text-emerald-600"
              />
              <span>
                Mode Cepat (tanpa mengambil No. Telepon & Website — proses scraping jauh lebih cepat)
              </span>
            </label>
          </div>
        </form>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-slate-900">
            <FontAwesomeIcon icon={faClockRotateLeft} className="text-slate-500" />
            <h2 className="text-lg font-semibold">Riwayat Pencarian</h2>
          </div>

          {(searchesQuery.data?.length ?? 0) > 0 && (
            <button
              type="button"
              onClick={() => setDeleteTarget({ kind: 'all' })}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
            >
              <FontAwesomeIcon icon={faTrash} />
              <span>Hapus Semua Riwayat</span>
            </button>
          )}
        </div>

        {searchesQuery.isLoading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Memuat riwayat pencarian...
          </div>
        ) : searchesQuery.isError ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            Gagal memuat riwayat pencarian.
          </div>
        ) : (searchesQuery.data?.length ?? 0) === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            Belum ada pencarian. Mulai pencarian pertama Anda di formulir atas.
          </div>
        ) : (
          <div className="space-y-4">
            {searchesQuery.data?.map((session) => (
              <div
                key={session.id}
                className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-slate-900">{session.location}</h3>
                    <p className="text-xs text-slate-500">
                      {new Date(session.createdAt).toLocaleString('id-ID')} - {session.batches.length}{' '}
                      keyword
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {session.batches.length > 1 && (
                      <Link
                        to={`/sessions/${session.id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                      >
                        <span>Buka Gabungan Sesi</span>
                        <FontAwesomeIcon icon={faArrowRight} />
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteTarget({
                          kind: 'session',
                          sessionId: session.id,
                          location: session.location
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                    >
                      <FontAwesomeIcon icon={faTrash} />
                      <span>Hapus</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {session.batches.map((batch) => (
                    <Link
                      key={batch.id}
                      to={`/batches/${batch.id}`}
                      className="rounded-lg border border-slate-200 p-3.5 hover:border-emerald-400 hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-slate-900 text-sm">{batch.keyword}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                            STATUS_BADGE[batch.status] ?? 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {batch.status}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-slate-500">
                        {batch.totalFound ?? 0} bisnis tersimpan ({batch.tasksDone ?? 0}/
                        {batch.tasksTotal ?? 0} sub-tugas)
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
                <FontAwesomeIcon icon={faTriangleExclamation} />
              </span>
              <div>
                <h3 className="text-base font-bold text-slate-900">Konfirmasi Hapus Riwayat</h3>
                <p className="mt-1 text-sm text-slate-600">
                  {deleteTarget.kind === 'all'
                    ? 'Seluruh riwayat sesi dan batch pencarian Anda akan dihapus permanen.'
                    : `Sesi pencarian "${deleteTarget.location}" beserta seluruh batch dan hasilnya akan dihapus permanen.`}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                <FontAwesomeIcon icon={faTrash} />
                <span>{deleting ? 'Menghapus...' : 'Ya, Hapus Permanen'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
