import { useMemo, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowDownWideShort,
  faCircleInfo,
  faTriangleExclamation
} from '@fortawesome/free-solid-svg-icons';
import type { DistrictWhitespaceRow } from '../types/api';

const PAGE_SIZE = 10;

interface WhitespaceTableProps {
  rows: DistrictWhitespaceRow[];
  note: string | null;
}

export function WhitespaceTable({ rows, note }: WhitespaceTableProps) {
  const [sortAsc, setSortAsc] = useState(false);
  const [page, setPage] = useState(1);

  const sorted = useMemo(() => {
    return [...rows].sort((a, b) =>
      sortAsc ? a.whitespaceScore - b.whitespaceScore : b.whitespaceScore - a.whitespaceScore
    );
  }, [rows, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = sorted.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const badgeClass = (category: DistrictWhitespaceRow['category']) => {
    if (category === 'Peluang Tinggi (Whitespace)') {
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    }
    if (category === 'Potensial') {
      return 'bg-amber-50 text-amber-700 border-amber-200';
    }
    return 'bg-slate-100 text-slate-700 border-slate-200';
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Indeks Whitespace per Kecamatan
          </h3>
          <p className="text-xs text-slate-500">
            Menilai peluang pasar berdasarkan permintaan ulasan, kepadatan kompetitor, dan celah digital.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setSortAsc((prev) => !prev);
            setPage(1);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <FontAwesomeIcon icon={faArrowDownWideShort} />
          <span>{sortAsc ? 'Skor Terendah' : 'Skor Tertinggi'}</span>
        </button>
      </div>

      {note && (
        <div className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
          <FontAwesomeIcon icon={faCircleInfo} />
          <span>{note}</span>
        </div>
      )}

      {paginated.length === 0 ? (
        <div className="p-6 text-center text-sm text-slate-500">
          Belum ada data kecamatan untuk dianalisis.
        </div>
      ) : (
        <>
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Kecamatan</th>
                  <th className="px-4 py-3 text-right">Jumlah Bisnis</th>
                  <th className="px-4 py-3 text-right">Rata-rata Ulasan</th>
                  <th className="px-4 py-3 text-right">% Tanpa Website</th>
                  <th className="px-4 py-3 text-right">Skor</th>
                  <th className="px-4 py-3">Kategori</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginated.map((row) => (
                  <tr key={row.district} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      <div className="flex items-center gap-2">
                        <span>{row.district}</span>
                        {row.limitedData && (
                          <span
                            title="Kurang dari 3 bisnis di kecamatan ini"
                            className="inline-flex items-center gap-1 rounded bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 border border-amber-200"
                          >
                            <FontAwesomeIcon icon={faTriangleExclamation} />
                            <span>Data Terbatas</span>
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">{row.businessCount}</td>
                    <td className="px-4 py-3 text-right">{row.avgReviews}</td>
                    <td className="px-4 py-3 text-right">{row.pctWithoutWebsite}%</td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900">
                      {row.whitespaceScore}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium ${badgeClass(
                          row.category
                        )}`}
                      >
                        {row.category}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="md:hidden divide-y divide-slate-100">
            {paginated.map((row) => (
              <div key={row.district} className="p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">{row.district}</span>
                  <span className="text-sm font-bold text-slate-900">Skor {row.whitespaceScore}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium ${badgeClass(
                      row.category
                    )}`}
                  >
                    {row.category}
                  </span>
                  {row.limitedData && (
                    <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 border border-amber-200">
                      <FontAwesomeIcon icon={faTriangleExclamation} />
                      <span>Data Terbatas</span>
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs text-slate-600 pt-1">
                  <div>Bisnis: {row.businessCount}</div>
                  <div>Ulasan: {row.avgReviews}</div>
                  <div>No Web: {row.pctWithoutWebsite}%</div>
                </div>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="border-t border-slate-200 px-4 py-3 flex items-center justify-between text-xs">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-slate-200 px-3 py-1.5 disabled:opacity-50"
              >
                Sebelumnya
              </button>
              <span className="text-slate-600">
                Halaman {currentPage} dari {totalPages} ({sorted.length} kecamatan)
              </span>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-lg border border-slate-200 px-3 py-1.5 disabled:opacity-50"
              >
                Berikutnya
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
