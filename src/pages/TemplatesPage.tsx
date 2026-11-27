import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFloppyDisk, faRotateLeft } from '@fortawesome/free-solid-svg-icons';
import { apiFetch } from '../lib/api';
import { interpolateWhatsAppTemplate } from '../lib/whatsapp';
import type { TemplatesResponse, User } from '../types/api';

interface TemplatesPageProps {
  user: User;
}

const TEMPLATE_META: Array<{
  kind: 'intro' | 'reminder_1' | 'reminder_2';
  title: string;
}> = [
  { kind: 'intro', title: 'Pesan Perkenalan' },
  { kind: 'reminder_1', title: 'Reminder 1' },
  { kind: 'reminder_2', title: 'Reminder 2' }
];

export function TemplatesPage({ user }: TemplatesPageProps) {
  const queryClient = useQueryClient();
  const [drafts, setDrafts] = useState({ intro: '', reminder_1: '', reminder_2: '' });
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ['templates'],
    queryFn: async () => {
      const res = await apiFetch<TemplatesResponse>('/api/templates');
      return res.data;
    }
  });

  useEffect(() => {
    if (query.data) {
      setDrafts(query.data.templates);
    }
  }, [query.data]);

  async function saveTemplate(kind: 'intro' | 'reminder_1' | 'reminder_2', body: string) {
    setSavedNotice(null);
    await apiFetch(`/api/templates/${kind}`, {
      method: 'PUT',
      body: JSON.stringify({ body })
    });
    setSavedNotice('Template berhasil disimpan.');
    await queryClient.invalidateQueries({ queryKey: ['templates'] });
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Pengaturan Template WhatsApp</h1>
        <p className="mt-1 text-sm text-slate-600">
          Variabel yang tersedia: <code>{'{nama_usaha}'}</code>, <code>{'{kecamatan}'}</code>,{' '}
          <code>{'{kategori}'}</code>, <code>{'{wilayah}'}</code>, <code>{'{nama_pengguna}'}</code>.
        </p>
      </div>

      {savedNotice && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
          {savedNotice}
        </div>
      )}

      <div className="space-y-6">
        {TEMPLATE_META.map(({ kind, title }) => {
          const preview = interpolateWhatsAppTemplate(drafts[kind], {
            nama_usaha: 'Kedai Kopi Senja',
            kecamatan: 'Depok',
            kategori: 'Kafe',
            wilayah: 'Sleman',
            nama_pengguna: user.name
          });

          return (
            <div key={kind} className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (!query.data) return;
                      const def = query.data.defaults[kind];
                      setDrafts((prev) => ({ ...prev, [kind]: def }));
                      saveTemplate(kind, def);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <FontAwesomeIcon icon={faRotateLeft} />
                    <span>Kembalikan ke bawaan</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => saveTemplate(kind, drafts[kind])}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <FontAwesomeIcon icon={faFloppyDisk} />
                    <span>Simpan</span>
                  </button>
                </div>
              </div>

              <textarea
                rows={4}
                value={drafts[kind]}
                onChange={(e) => setDrafts((prev) => ({ ...prev, [kind]: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />

              <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-700">
                <p className="font-semibold text-slate-500 mb-1">Pratinjau Pesan:</p>
                <p>{preview}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
