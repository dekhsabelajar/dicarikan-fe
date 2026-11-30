import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowRight,
  faCheck,
  faClockRotateLeft,
  faLocationDot,
  faMagnifyingGlass,
  faPlus,
  faSpinner,
  faTrash,
  faTriangleExclamation,
  faXmark
} from '@fortawesome/free-solid-svg-icons';
import { ApiError, apiFetch } from '../lib/api';
import type { SearchSessionItem } from '../types/api';
import {
  DEFAULT_KEYWORDS,
  DEFAULT_LOCATIONS,
  POPULAR_KEYWORDS,
  POPULAR_LOCATIONS,
  VAGUE_KEYWORD_RECOMMENDATIONS
} from '../data/searchPresets';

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

  const [selectedKeywords, setSelectedKeywords] = useState<string[]>([]);
  const [customKeywordsInput, setCustomKeywordsInput] = useState('');

  const [selectedLocations, setSelectedLocations] = useState<string[]>([]);
  const [customLocationsInput, setCustomLocationsInput] = useState('');

  const [fetchDetails, setFetchDetails] = useState(true);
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

  const parsedCustomKeywords = customKeywordsInput
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean);

  const allKeywords = Array.from(new Set([...selectedKeywords, ...parsedCustomKeywords]));

  const parsedCustomLocations = customLocationsInput
    .split(',')
    .map((l) => l.trim())
    .filter(Boolean);

  const allLocations = Array.from(new Set([...selectedLocations, ...parsedCustomLocations]));

  // Detect vague keywords across both selected and custom inputs
  const detectedVagueTerms: Array<{ vague: string; recommendation: string }> = [];
  for (const kw of allKeywords) {
    const lower = kw.toLowerCase().trim();
    if (VAGUE_KEYWORD_RECOMMENDATIONS[lower]) {
      detectedVagueTerms.push({
        vague: kw,
        recommendation: VAGUE_KEYWORD_RECOMMENDATIONS[lower]
      });
    }
  }

  function handleAddKeyword(kw: string) {
    const clean = kw.trim();
    if (!clean) return;
    if (selectedKeywords.includes(clean)) return;
    if (allKeywords.length >= 10) {
      setFormError('Maksimal 10 kata kunci per pencarian.');
      return;
    }
    setFormError(null);
    setSelectedKeywords((prev) => [...prev, clean]);
  }

  function handleRemoveKeyword(kw: string) {
    setSelectedKeywords((prev) => prev.filter((k) => k !== kw));
  }

  function handleAddLocation(loc: string) {
    const clean = loc.trim();
    if (!clean) return;
    if (selectedLocations.includes(clean)) return;
    setFormError(null);
    setSelectedLocations((prev) => [...prev, clean]);
  }

  function handleRemoveLocation(loc: string) {
    setSelectedLocations((prev) => prev.filter((l) => l !== loc));
  }

  function handleReplaceVagueKeyword(vague: string, recommendation: string) {
    // If present in selectedKeywords, replace there
    if (selectedKeywords.includes(vague)) {
      setSelectedKeywords((prev) => prev.map((k) => (k === vague ? recommendation : k)));
    }
    // If present in customKeywordsInput, replace there
    if (customKeywordsInput) {
      const updated = customKeywordsInput
        .split(',')
        .map((k) => (k.trim().toLowerCase() === vague.toLowerCase() ? recommendation : k.trim()))
        .filter(Boolean)
        .join(', ');
      setCustomKeywordsInput(updated);
    }
    setFormError(null);
  }

  async function handleCreateSearch(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (allKeywords.length === 0) {
      setFormError('Pilih atau masukkan minimal satu kata kunci pencarian (contoh: "Gym & Fitness", "Cafe").');
      return;
    }

    if (allKeywords.length > 10) {
      setFormError('Maksimal 10 kata kunci per pencarian. Silakan kurangi kata kunci.');
      return;
    }

    if (allLocations.length === 0) {
      setFormError('Pilih atau tambahkan minimal satu tag lokasi (contoh: "Yogyakarta", "Sleman", "Klaten").');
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
          keywords: allKeywords,
          location: allLocations.join(', '),
          include_details: fetchDetails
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
        <div className="border-b border-slate-100 pb-4">
          <h1 className="text-xl font-bold text-slate-900">Pencarian Lead Baru</h1>
          <p className="mt-1 text-sm text-slate-600">
            Sistem ekstraksi data bisnis dan analisis pasar lokal dari Google Maps dengan pemetaan kecamatan terstruktur.
          </p>
        </div>

        {formError && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700 flex items-center gap-2">
            <FontAwesomeIcon icon={faTriangleExclamation} />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleCreateSearch} className="mt-5 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Column 1: Keywords & Niche */}
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
              <div>
                <label className="block text-sm font-semibold text-slate-800">
                  Pilih Kata Kunci / Niche (Maks. 10)
                </label>
                <p className="mt-0.5 text-xs text-slate-500">
                  Gunakan kata kunci spesifik (contoh: <span className="font-semibold text-emerald-700">Gym &amp; Fitness</span> bukan hanya &ldquo;gym&rdquo;) agar hasil tidak tercampur dengan toko perlengkapan olahraga, stadion, atau klinik.
                </p>
              </div>

              {/* Selected keywords badges */}
              {selectedKeywords.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  {selectedKeywords.map((kw) => (
                    <span
                      key={kw}
                      className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800 border border-emerald-200"
                    >
                      <span>{kw}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveKeyword(kw)}
                        className="text-emerald-700 hover:text-emerald-900 ml-0.5"
                        title={`Hapus ${kw}`}
                      >
                        <FontAwesomeIcon icon={faXmark} />
                      </button>
                    </span>
                  ))}
                  <button
                    type="button"
                    onClick={() => setSelectedKeywords([])}
                    className="text-xs text-slate-500 hover:text-red-600 underline ml-1"
                  >
                    Hapus semua
                  </button>
                </div>
              )}

              {/* Preset Dropdown */}
              <div>
                <select
                  value=""
                  onChange={(e) => {
                    if (e.target.value) {
                      handleAddKeyword(e.target.value);
                    }
                  }}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                >
                  <option value="">Pilih dari preset niche terverifikasi (40+ pilihan)...</option>
                  {DEFAULT_KEYWORDS.map((kw) => (
                    <option key={kw} value={kw} disabled={selectedKeywords.includes(kw)}>
                      {kw} {selectedKeywords.includes(kw) ? '(Dipilih)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Popular quick chips */}
              <div className="space-y-1">
                <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  Paling sering dicari:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {POPULAR_KEYWORDS.map((kw) => {
                    const isSelected = selectedKeywords.includes(kw);
                    return (
                      <button
                        key={kw}
                        type="button"
                        onClick={() => (isSelected ? handleRemoveKeyword(kw) : handleAddKeyword(kw))}
                        className={`rounded-full px-2.5 py-1 text-xs transition-colors ${
                          isSelected
                            ? 'bg-emerald-600 text-white font-medium'
                            : 'bg-white border border-slate-300 text-slate-700 hover:border-emerald-500 hover:text-emerald-700'
                        }`}
                      >
                        {isSelected ? (
                          <FontAwesomeIcon icon={faCheck} className="mr-1 text-[10px]" />
                        ) : (
                          <FontAwesomeIcon icon={faPlus} className="mr-1 text-[10px]" />
                        )}
                        {kw}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Custom keywords input */}
              <div className="pt-2 border-t border-slate-200">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tambah Kata Kunci Kustom (pisahkan koma, maks. total 10)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                    <FontAwesomeIcon icon={faMagnifyingGlass} />
                  </span>
                  <input
                    type="text"
                    value={customKeywordsInput}
                    onChange={(e) => {
                      setCustomKeywordsInput(e.target.value);
                      setFormError(null);
                    }}
                    placeholder="Contoh: coffee shop, coworking space, bakery"
                    className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm bg-white focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                  />
                </div>
              </div>

              {/* Vague keyword safeguard warning */}
              {detectedVagueTerms.length > 0 && (
                <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 space-y-2">
                  <div className="flex items-start gap-2">
                    <FontAwesomeIcon icon={faTriangleExclamation} className="text-amber-600 mt-0.5" />
                    <div>
                      <p className="font-semibold">Tips Kualitas Data Pencarian</p>
                      <p className="mt-0.5 text-amber-800">
                        Kata kunci terlalu umum dapat menghasilkan bisnis yang tidak relevan (seperti toko perlengkapan olahraga atau klinik non-target):
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1 pl-6">
                    {detectedVagueTerms.map(({ vague, recommendation }) => (
                      <button
                        key={vague}
                        type="button"
                        onClick={() => handleReplaceVagueKeyword(vague, recommendation)}
                        className="inline-flex items-center gap-1 rounded bg-amber-200/80 px-2 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-300 transition-colors"
                      >
                        <span>Ganti &ldquo;{vague}&rdquo; dengan &ldquo;{recommendation}&rdquo;</span>
                        <FontAwesomeIcon icon={faArrowRight} className="text-[10px]" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Column 2: Locations */}
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
              <div>
                <label className="block text-sm font-semibold text-slate-800">
                  Tag Lokasi / Kota
                </label>
                <p className="mt-0.5 text-xs text-slate-500">
                  Pilih kota atau kabupaten resmi (contoh: <span className="font-semibold text-emerald-700">Yogyakarta</span>, <span className="font-semibold text-emerald-700">Sleman</span>, <span className="font-semibold text-emerald-700">Klaten</span>) agar sistem membagi pencarian per kecamatan secara presisi.
                </p>
              </div>

              {/* Selected locations badges */}
              {selectedLocations.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  {selectedLocations.map((loc) => (
                    <span
                      key={loc}
                      className="inline-flex items-center gap-1 rounded-md bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-800 border border-blue-200"
                    >
                      <span>{loc}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveLocation(loc)}
                        className="text-blue-700 hover:text-blue-900 ml-0.5"
                        title={`Hapus ${loc}`}
                      >
                        <FontAwesomeIcon icon={faXmark} />
                      </button>
                    </span>
                  ))}
                  <button
                    type="button"
                    onClick={() => setSelectedLocations([])}
                    className="text-xs text-slate-500 hover:text-red-600 underline ml-1"
                  >
                    Hapus semua
                  </button>
                </div>
              )}

              {/* Preset Dropdown */}
              <div>
                <select
                  value=""
                  onChange={(e) => {
                    if (e.target.value) {
                      handleAddLocation(e.target.value);
                    }
                  }}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                >
                  <option value="">Pilih dari preset kota/daerah terverifikasi (40+ kota)...</option>
                  {DEFAULT_LOCATIONS.map((loc) => (
                    <option key={loc} value={loc} disabled={selectedLocations.includes(loc)}>
                      {loc} {selectedLocations.includes(loc) ? '(Dipilih)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Popular quick chips */}
              <div className="space-y-1">
                <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  Kota target populer:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {POPULAR_LOCATIONS.map((loc) => {
                    const isSelected = selectedLocations.includes(loc);
                    return (
                      <button
                        key={loc}
                        type="button"
                        onClick={() => (isSelected ? handleRemoveLocation(loc) : handleAddLocation(loc))}
                        className={`rounded-full px-2.5 py-1 text-xs transition-colors ${
                          isSelected
                            ? 'bg-blue-600 text-white font-medium'
                            : 'bg-white border border-slate-300 text-slate-700 hover:border-blue-500 hover:text-blue-700'
                        }`}
                      >
                        {isSelected ? (
                          <FontAwesomeIcon icon={faCheck} className="mr-1 text-[10px]" />
                        ) : (
                          <FontAwesomeIcon icon={faPlus} className="mr-1 text-[10px]" />
                        )}
                        {loc}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Custom location input */}
              <div className="pt-2 border-t border-slate-200">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tambah Tag Lokasi Kustom (opsional, pisahkan koma)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                    <FontAwesomeIcon icon={faLocationDot} />
                  </span>
                  <input
                    type="text"
                    value={customLocationsInput}
                    onChange={(e) => {
                      setCustomLocationsInput(e.target.value);
                      setFormError(null);
                    }}
                    placeholder="Contoh: Bantul, Wonosari, Salatiga"
                    className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm bg-white focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Action Row: Checkboxes & Submit Button */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-2 border-t border-slate-100">
            <div className="space-y-1">
              <label className="inline-flex items-center gap-2 text-sm text-slate-800 font-medium cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={fetchDetails}
                  onChange={(e) => setFetchDetails(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span>Ambil No. HP &amp; Website (Detail Paralel)</span>
              </label>
              <p className="text-xs text-slate-500 pl-6">
                {fetchDetails
                  ? 'Mengunjungi halaman detail tiap bisnis secara paralel untuk mengambil No. HP & Website yang tidak tampil di list utama.'
                  : 'Mode Cepat aktif (hanya mengambil data list utama tanpa No. HP & Website, proses jauh lebih singkat).'}
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60 transition-colors"
            >
              {submitting ? (
                <>
                  <FontAwesomeIcon icon={faSpinner} spin />
                  <span>Memulai Pencarian...</span>
                </>
              ) : (
                <>
                  <span>Cari Lead Sekarang</span>
                  <FontAwesomeIcon icon={faArrowRight} />
                </>
              )}
            </button>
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
