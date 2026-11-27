import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import type { BatchAnalyticsResponse } from '../types/api';

interface BusinessScaleSectionProps {
  batchId: string;
  data: BatchAnalyticsResponse['business_scale'];
}

export function BusinessScaleSection({ batchId, data }: BusinessScaleSectionProps) {
  const chartData = [
    { name: 'UMKM Tunggal', jumlah: data.summary.umkm_tunggal },
    { name: 'Jaringan / Multi-Cabang', jumlah: data.summary.jaringan_multi_cabang }
  ];

  const hasChains = data.chains.length > 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <h3 className="text-sm font-semibold text-slate-900">Analisis Skala Usaha</h3>
        <p className="text-xs text-slate-500 mb-4">
          Perbandingan UMKM Tunggal dengan Jaringan / Multi-Cabang pada batch ini.
        </p>
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="jumlah" fill="#059669" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-4 py-3">
          <h3 className="text-sm font-semibold text-slate-900">
            {hasChains
              ? 'Entitas Terdeteksi Multi-Cabang / Jaringan'
              : 'Top UMKM Tunggal Tanpa Website'}
          </h3>
          <p className="text-xs text-slate-500">
            {hasChains
              ? 'Bisnis yang memiliki domain kustom sama atau nama brand berulang.'
              : 'Kandidat prioritas dengan jumlah ulasan tertinggi namun belum memiliki website.'}
          </p>
        </div>

        <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto">
          {hasChains ? (
            data.chains.map((item) => (
              <Link
                key={item.lead_id}
                to={`/batches/${batchId}/leads/${item.lead_id}`}
                className="flex items-center justify-between px-4 py-2.5 hover:bg-slate-50 text-sm"
              >
                <div>
                  <p className="font-medium text-slate-900">{item.name}</p>
                  <p className="text-xs text-slate-500">
                    {item.district} - {item.custom_domain ?? item.category}
                  </p>
                </div>
                <span className="text-xs font-medium text-slate-600">
                  {item.reviews_count} ulasan
                </span>
              </Link>
            ))
          ) : data.top_umkm_without_website.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500">
              Tidak ada data untuk ditampilkan.
            </div>
          ) : (
            data.top_umkm_without_website.map((item) => (
              <Link
                key={item.lead_id}
                to={`/batches/${batchId}/leads/${item.lead_id}`}
                className="flex items-center justify-between px-4 py-2.5 hover:bg-slate-50 text-sm"
              >
                <div>
                  <p className="font-medium text-slate-900">{item.name}</p>
                  <p className="text-xs text-slate-500">
                    {item.district} - {item.category}
                  </p>
                </div>
                <span className="text-xs font-medium text-emerald-700">
                  {item.reviews_count} ulasan
                </span>
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
