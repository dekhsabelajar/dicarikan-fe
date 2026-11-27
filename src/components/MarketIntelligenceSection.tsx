import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faChartColumn,
  faChartLine,
  faGlobe,
  faStar,
  faUsers
} from '@fortawesome/free-solid-svg-icons';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import type { BatchAnalyticsResponse } from '../types/api';

const PAGE_SIZE = 10;

interface MarketIntelligenceSectionProps {
  batchId: string;
  analytics: BatchAnalyticsResponse;
}

export function MarketIntelligenceSection({
  batchId,
  analytics
}: MarketIntelligenceSectionProps) {
  const [compPage, setCompPage] = useState(1);
  const mi = analytics.market_intelligence;
  if (!mi) return null;

  const topDistricts = mi.penetration_by_district.slice(0, 10);
  const topCategories = mi.category_breakdown.slice(0, 8);
  const competitors = mi.top_competitors;
  const totalCompPages = Math.max(1, Math.ceil(competitors.length / PAGE_SIZE));
  const currentCompPage = Math.min(compPage, totalCompPages);
  const paginatedCompetitors = competitors.slice(
    (currentCompPage - 1) * PAGE_SIZE,
    currentCompPage * PAGE_SIZE
  );

  return (
    <section className="space-y-6">
      <div className="flex items-center gap-2">
        <FontAwesomeIcon icon={faChartLine} className="text-emerald-600" />
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Market Intelligence & Analisis Kompetitor
          </h2>
          <p className="text-xs text-slate-500">
            Ringkasan penetrasi bisnis, adopsi digital, distribusi rating, dan kekuatan kompetitor.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Volume Ulasan Pasar</span>
            <FontAwesomeIcon icon={faUsers} className="text-slate-400" />
          </div>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {mi.total_reviews_market.toLocaleString('id-ID')}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Rata-rata Rating Kompetitor</span>
            <FontAwesomeIcon icon={faStar} className="text-amber-500" />
          </div>
          <p className="mt-1 text-2xl font-bold text-slate-900">{mi.avg_market_rating}</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Celah Digital (Tanpa Website)</span>
            <FontAwesomeIcon icon={faGlobe} className="text-emerald-600" />
          </div>
          <p className="mt-1 text-2xl font-bold text-emerald-700">{mi.digital_gap_pct}%</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Penetrasi Kategori Dominan</span>
            <FontAwesomeIcon icon={faChartColumn} className="text-blue-600" />
          </div>
          <p className="mt-1 text-sm font-bold text-slate-900 truncate">
            {topCategories[0]?.category ?? '-'}
          </p>
          <p className="text-xs text-slate-500">{topCategories[0]?.count ?? 0} entitas</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <h3 className="text-sm font-semibold text-slate-900">
            Penetrasi Bisnis & Adopsi Website per Kecamatan
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Membandingkan jumlah kompetitor yang sudah memiliki website vs belum memiliki website.
          </p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topDistricts}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="district" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar
                  dataKey="without_website"
                  name="Belum Punya Website"
                  stackId="a"
                  fill="#16a34a"
                />
                <Bar
                  dataKey="with_website"
                  name="Sudah Punya Website"
                  stackId="a"
                  fill="#2563eb"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <h3 className="text-sm font-semibold text-slate-900">
            Distribusi Rating Kompetitor
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Menunjukkan kualitas layanan kompetitor eksisting di wilayah target.
          </p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={mi.rating_distribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="range" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar
                  dataKey="count"
                  name="Jumlah Bisnis"
                  fill="#f59e0b"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-4 py-3 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Analisis Kompetitor Terkuat (Berdasarkan Ulasan)
            </h3>
            <p className="text-xs text-slate-500">
              Daftar pemain utama di pasar untuk benchmarking kekuatan merek dan kehadiran digital.
            </p>
          </div>
          <span className="text-xs text-slate-500">{competitors.length} kompetitor</span>
        </div>

        {paginatedCompetitors.length === 0 ? (
          <div className="p-6 text-center text-sm text-slate-500">
            Belum ada data kompetitor.
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Nama Kompetitor</th>
                    <th className="px-4 py-3">Kategori</th>
                    <th className="px-4 py-3">Kecamatan</th>
                    <th className="px-4 py-3">Skala Usaha</th>
                    <th className="px-4 py-3 text-right">Rating</th>
                    <th className="px-4 py-3 text-right">Ulasan</th>
                    <th className="px-4 py-3">Website</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedCompetitors.map((c) => (
                    <tr key={c.lead_id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium text-slate-900">
                        <Link
                          to={`/batches/${batchId}/leads/${c.lead_id}`}
                          className="hover:text-emerald-700 hover:underline"
                        >
                          {c.name}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">{c.category}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">{c.district}</td>
                      <td className="px-4 py-3 text-xs">{c.business_scale}</td>
                      <td className="px-4 py-3 text-right text-xs">{c.rating.toFixed(1)}</td>
                      <td className="px-4 py-3 text-right text-xs font-semibold">
                        {c.reviews_count.toLocaleString('id-ID')}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {c.has_custom_website ? (
                          <span className="rounded-full bg-blue-50 text-blue-700 px-2 py-0.5 font-medium">
                            Ada Website
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-50 text-emerald-700 px-2 py-0.5 font-medium">
                            Tanpa Website
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="md:hidden divide-y divide-slate-100">
              {paginatedCompetitors.map((c) => (
                <Link
                  key={c.lead_id}
                  to={`/batches/${batchId}/leads/${c.lead_id}`}
                  className="block p-4 space-y-1 hover:bg-slate-50"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900 text-sm">{c.name}</span>
                    <span className="text-xs font-semibold text-slate-700">
                      {c.reviews_count} ulasan
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {c.category} - {c.district} (Rating {c.rating.toFixed(1)})
                  </p>
                </Link>
              ))}
            </div>

            {totalCompPages > 1 && (
              <div className="border-t border-slate-200 px-4 py-3 flex items-center justify-between text-xs">
                <button
                  type="button"
                  disabled={currentCompPage <= 1}
                  onClick={() => setCompPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 disabled:opacity-50"
                >
                  Sebelumnya
                </button>
                <span className="text-slate-600">
                  Halaman {currentCompPage} dari {totalCompPages}
                </span>
                <button
                  type="button"
                  disabled={currentCompPage >= totalCompPages}
                  onClick={() => setCompPage((p) => Math.min(totalCompPages, p + 1))}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 disabled:opacity-50"
                >
                  Berikutnya
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
