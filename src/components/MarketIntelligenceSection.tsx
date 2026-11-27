import { useNavigate } from 'react-router-dom';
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
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import type { BatchAnalyticsResponse } from '../types/api';

interface MarketIntelligenceSectionProps {
  batchId: string;
  analytics: BatchAnalyticsResponse;
}

export function MarketIntelligenceSection({
  batchId,
  analytics
}: MarketIntelligenceSectionProps) {
  const navigate = useNavigate();
  const mi = analytics.market_intelligence;
  if (!mi) return null;

  const topDistricts = mi.penetration_by_district.slice(0, 10);
  const topCategories = mi.category_breakdown.slice(0, 8);
  const topCompetitorsChart = mi.top_competitors.slice(0, 10);
  const competitorChartHeight = Math.max(180, topCompetitorsChart.length * 28);

  return (
    <section className="space-y-4">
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-3.5">
          <h3 className="text-sm font-semibold text-slate-900">
            Penetrasi Bisnis & Adopsi Website per Kecamatan
          </h3>
          <p className="text-xs text-slate-500 mb-2">
            Membandingkan jumlah kompetitor yang sudah memiliki website vs belum memiliki website.
          </p>
          <div className="h-52 w-full">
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

        <div className="rounded-xl border border-slate-200 bg-white p-3.5">
          <h3 className="text-sm font-semibold text-slate-900">
            Distribusi Rating Kompetitor
          </h3>
          <p className="text-xs text-slate-500 mb-2">
            Menunjukkan kualitas layanan kompetitor eksisting di wilayah target.
          </p>
          <div className="h-52 w-full">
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

      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Visualisasi Top 10 Kompetitor Terkuat (Berdasarkan Jumlah Ulasan)
            </h3>
            <p className="text-xs text-slate-500">
              Klik batang grafik untuk membuka detail CRM kompetitor tersebut.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-blue-600 inline-block" />
              <span>Ada Website</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-emerald-600 inline-block" />
              <span>Tanpa Website</span>
            </span>
          </div>
        </div>

        {topCompetitorsChart.length === 0 ? (
          <div className="p-6 text-center text-sm text-slate-500">
            Belum ada data kompetitor.
          </div>
        ) : (
          <div style={{ height: competitorChartHeight }} className="w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topCompetitorsChart}
                layout="vertical"
                margin={{ top: 4, right: 24, left: 16, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={170}
                  tick={{ fontSize: 11 }}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const c = payload[0].payload as (typeof topCompetitorsChart)[number];
                    return (
                      <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs shadow-lg space-y-1">
                        <p className="font-semibold text-slate-900">{c.name}</p>
                        <p className="text-slate-600">
                          {c.category} - {c.district}
                        </p>
                        <p className="text-slate-700">
                          Rating {c.rating.toFixed(1)} ({c.reviews_count.toLocaleString('id-ID')} ulasan)
                        </p>
                        <p className="text-slate-600">Skala: {c.business_scale}</p>
                        <p className={c.has_custom_website ? 'text-blue-700' : 'text-emerald-700'}>
                          {c.has_custom_website ? 'Sudah memiliki website' : 'Belum memiliki website'}
                        </p>
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey="reviews_count"
                  radius={[0, 6, 6, 0]}
                  className="cursor-pointer"
                  onClick={(entry) => {
                    const leadId = (entry as unknown as { lead_id?: string })?.lead_id;
                    if (leadId) navigate(`/batches/${batchId}/leads/${leadId}`);
                  }}
                >
                  {topCompetitorsChart.map((entry) => (
                    <Cell
                      key={entry.lead_id}
                      fill={entry.has_custom_website ? '#2563eb' : '#16a34a'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </section>
  );
}
