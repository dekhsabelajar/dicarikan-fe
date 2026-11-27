import { useMemo, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowDownWideShort, faCircleInfo } from '@fortawesome/free-solid-svg-icons';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import type { DistrictWhitespaceRow } from '../types/api';

interface WhitespaceTableProps {
  rows: DistrictWhitespaceRow[];
  note: string | null;
}

function getScoreColor(category: DistrictWhitespaceRow['category']): string {
  if (category === 'Peluang Tinggi (Whitespace)') return '#059669';
  if (category === 'Potensial') return '#d97706';
  return '#64748b';
}

export function WhitespaceTable({ rows, note }: WhitespaceTableProps) {
  const [sortAsc, setSortAsc] = useState(false);

  const chartData = useMemo(() => {
    return [...rows]
      .sort((a, b) =>
        sortAsc ? a.whitespaceScore - b.whitespaceScore : b.whitespaceScore - a.whitespaceScore
      )
      .slice(0, 12);
  }, [rows, sortAsc]);

  const chartHeight = Math.max(180, chartData.length * 28);

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-3.5 py-2.5">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Visualisasi Indeks Whitespace per Kecamatan
          </h3>
          <p className="text-xs text-slate-500">
            Skor peluang pasar berdasarkan permintaan ulasan, kepadatan kompetitor, dan celah digital.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSortAsc((prev) => !prev)}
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

      {chartData.length === 0 ? (
        <div className="p-6 text-center text-sm text-slate-500">
          Belum ada data kecamatan untuk dianalisis.
        </div>
      ) : (
        <div className="p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-emerald-600 inline-block" />
              <span>Peluang Tinggi (&ge; 60)</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-amber-600 inline-block" />
              <span>Potensial (42 - 59)</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-slate-500 inline-block" />
              <span>Kompetitif / Padat (&lt; 42)</span>
            </span>
          </div>

          <div style={{ height: chartHeight }} className="w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 4, right: 24, left: 16, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
                <YAxis
                  type="category"
                  dataKey="district"
                  width={130}
                  tick={{ fontSize: 11 }}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload as DistrictWhitespaceRow;
                    return (
                      <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs shadow-lg space-y-1">
                        <p className="font-semibold text-slate-900">{d.district}</p>
                        <p className="text-slate-700">
                          Skor Whitespace: <strong>{d.whitespaceScore}</strong> ({d.category})
                        </p>
                        <p className="text-slate-600">Jumlah Bisnis: {d.businessCount}</p>
                        <p className="text-slate-600">Rata-rata Ulasan: {d.avgReviews}</p>
                        <p className="text-slate-600">Tanpa Website: {d.pctWithoutWebsite}%</p>
                        {d.limitedData && (
                          <p className="text-amber-700 font-medium">
                            Data Terbatas (kurang dari 3 bisnis)
                          </p>
                        )}
                      </div>
                    );
                  }}
                />
                <Bar dataKey="whitespaceScore" radius={[0, 6, 6, 0]}>
                  {chartData.map((entry) => (
                    <Cell key={entry.district} fill={getScoreColor(entry.category)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
