import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faWhatsapp } from '@fortawesome/free-brands-svg-icons';
import {
  faArrowLeft,
  faArrowUpRightFromSquare,
  faBan,
  faClock,
  faFloppyDisk,
  faGlobe,
  faPhone
} from '@fortawesome/free-solid-svg-icons';
import { apiFetch } from '../lib/api';
import {
  buildWhatsAppUrl,
  CONTACT_STATUS_LABELS,
  interpolateWhatsAppTemplate,
  REACTION_LABEL_TEXT
} from '../lib/whatsapp';
import type {
  ContactStatus,
  LeadDetailResponse,
  ReactionLabel,
  TemplatesResponse,
  User
} from '../types/api';

interface LeadDetailPageProps {
  user: User;
}

const TEMPLATE_TO_STATUS: Record<'intro' | 'reminder_1' | 'reminder_2', ContactStatus> = {
  intro: 'Pesan_Perkenalan_Terkirim',
  reminder_1: 'Reminder_1_Terkirim',
  reminder_2: 'Reminder_2_Terkirim'
};

export function LeadDetailPage({ user }: LeadDetailPageProps) {
  const { batchId = '', leadId = '' } = useParams();
  const queryClient = useQueryClient();

  const leadQuery = useQuery({
    queryKey: ['lead-detail', leadId],
    queryFn: async () => {
      const res = await apiFetch<LeadDetailResponse>(`/api/leads/${leadId}`);
      return res.data;
    }
  });

  const templatesQuery = useQuery({
    queryKey: ['templates'],
    queryFn: async () => {
      const res = await apiFetch<TemplatesResponse>('/api/templates');
      return res.data;
    }
  });

  const [contactStatus, setContactStatus] = useState<ContactStatus>('Belum_Dihubungi');
  const [reactionLabel, setReactionLabel] = useState<ReactionLabel>('Belum_Dijawab');
  const [notes, setNotes] = useState('');
  const [doNotContact, setDoNotContact] = useState(false);
  const [followUpAt, setFollowUpAt] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [pendingSentPrompt, setPendingSentPrompt] = useState<ContactStatus | null>(null);

  useEffect(() => {
    if (!leadQuery.data) return;
    setContactStatus(leadQuery.data.contact_status);
    setReactionLabel(leadQuery.data.reaction_label);
    setNotes(leadQuery.data.notes ?? '');
    setDoNotContact(leadQuery.data.do_not_contact);
    setFollowUpAt(
      leadQuery.data.follow_up_at ? leadQuery.data.follow_up_at.slice(0, 10) : ''
    );
  }, [leadQuery.data]);

  async function saveChanges(overrides?: Partial<{ contact_status: ContactStatus }>) {
    setSaving(true);
    setSaveMessage(null);
    try {
      await apiFetch(`/api/leads/${leadId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          contact_status: overrides?.contact_status ?? contactStatus,
          reaction_label: reactionLabel,
          notes: notes || null,
          do_not_contact: doNotContact,
          follow_up_at: followUpAt ? new Date(`${followUpAt}T09:00:00Z`).toISOString() : null
        })
      });
      setPendingSentPrompt(null);
      setSaveMessage('Perubahan CRM berhasil disimpan.');
      await queryClient.invalidateQueries({ queryKey: ['lead-detail', leadId] });
    } finally {
      setSaving(false);
    }
  }

  function handleOpenWhatsApp(kind: 'intro' | 'reminder_1' | 'reminder_2') {
    if (!leadQuery.data || !templatesQuery.data) return;
    const b = leadQuery.data.business;
    if (!b.phone_e164 || !b.phone_is_mobile || doNotContact) return;

    const templateBody = templatesQuery.data.templates[kind];
    const message = interpolateWhatsAppTemplate(templateBody, {
      nama_usaha: b.name,
      kecamatan: b.district,
      kategori: b.category,
      wilayah: b.city,
      nama_pengguna: user.name
    });

    window.open(buildWhatsAppUrl(b.phone_e164, message), '_blank', 'noopener,noreferrer');
    setPendingSentPrompt(TEMPLATE_TO_STATUS[kind]);
  }

  if (leadQuery.isLoading) {
    return <div className="p-8 text-center text-sm text-slate-500">Memuat detail lead...</div>;
  }

  if (!leadQuery.data) {
    return <div className="p-8 text-center text-sm text-red-600">Lead tidak ditemukan.</div>;
  }

  const lead = leadQuery.data;
  const b = lead.business;
  const waDisabledReason = doNotContact
    ? 'Lead ditandai Jangan Hubungi'
    : !b.phone_e164
    ? 'Tidak ada nomor telepon'
    : !b.phone_is_mobile
    ? 'Nomor bukan seluler'
    : null;

  return (
    <div className="space-y-6">
      <div>
        <Link
          to={batchId ? `/batches/${batchId}` : '/'}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 mb-2"
        >
          <FontAwesomeIcon icon={faArrowLeft} />
          <span>Kembali ke Daftar Batch</span>
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{b.name}</h1>
            <p className="text-sm text-slate-600">
              {b.category} - {b.district}, {b.city}
            </p>
          </div>
          <a
            href={b.gmaps_url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <span>Buka Google Maps</span>
            <FontAwesomeIcon icon={faArrowUpRightFromSquare} />
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">Informasi Bisnis</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-slate-500">Rating & Ulasan</p>
                <p className="font-medium">
                  {b.rating.toFixed(1)} ({b.reviews_count} ulasan)
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Telepon</p>
                <p className="font-medium inline-flex items-center gap-1.5">
                  <FontAwesomeIcon icon={faPhone} className="text-slate-400" />
                  <span>{b.phone_e164 ?? b.phone_raw ?? 'Tidak tersedia'}</span>
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Website</p>
                {b.website ? (
                  <a
                    href={b.website}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-blue-600 hover:underline break-all"
                  >
                    <FontAwesomeIcon icon={faGlobe} />
                    <span>{b.website}</span>
                  </a>
                ) : (
                  <p className="text-slate-500">Tidak memiliki website</p>
                )}
              </div>
              <div>
                <p className="text-xs text-slate-500">Koordinat</p>
                <p className="font-mono text-xs">
                  {b.latitude.toFixed(6)}, {b.longitude.toFixed(6)}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs text-slate-500">Alamat Lengkap</p>
                <p className="text-slate-700">{b.full_address}</p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Outreach WhatsApp</h2>
              <p className="text-xs text-slate-500">
                Pesan dibuka di WhatsApp Anda sendiri. Jeda yang disarankan: Reminder 1 setelah 2 hari,
                Reminder 2 setelah 5 hari.
              </p>
            </div>

            {waDisabledReason && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800">
                {waDisabledReason}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(['intro', 'reminder_1', 'reminder_2'] as const).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  disabled={Boolean(waDisabledReason)}
                  onClick={() => handleOpenWhatsApp(kind)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-500"
                >
                  <FontAwesomeIcon icon={faWhatsapp} />
                  <span>
                    {kind === 'intro'
                      ? 'Pesan Perkenalan'
                      : kind === 'reminder_1'
                      ? 'Reminder 1'
                      : 'Reminder 2'}
                  </span>
                </button>
              ))}
            </div>

            {pendingSentPrompt && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
                <span>
                  Tandai status sebagai "{CONTACT_STATUS_LABELS[pendingSentPrompt]}"?
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setContactStatus(pendingSentPrompt);
                      saveChanges({ contact_status: pendingSentPrompt });
                    }}
                    className="rounded-md bg-emerald-600 px-3 py-1 font-semibold text-white hover:bg-emerald-700"
                  >
                    Ya, Tandai Terkirim
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingSentPrompt(null)}
                    className="rounded-md border border-emerald-300 px-3 py-1 font-medium"
                  >
                    Batal
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900">Riwayat Aktivitas</h2>
            {lead.events.length === 0 ? (
              <p className="text-xs text-slate-500">Belum ada aktivitas tercatat.</p>
            ) : (
              <ul className="space-y-3">
                {lead.events.map((ev) => (
                  <li key={ev.id} className="flex items-start gap-3 text-xs">
                    <FontAwesomeIcon icon={faClock} className="mt-0.5 text-slate-400" />
                    <div>
                      <p className="font-medium text-slate-800">
                        {ev.type}: {ev.old_value ?? '-'} menjadi {ev.new_value ?? '-'}
                      </p>
                      <p className="text-slate-500">
                        {new Date(ev.created_at).toLocaleString('id-ID')}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900">Status CRM</h2>

            {saveMessage && (
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800">
                {saveMessage}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Status Kontak
              </label>
              <select
                value={contactStatus}
                onChange={(e) => setContactStatus(e.target.value as ContactStatus)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {Object.entries(CONTACT_STATUS_LABELS).map(([val, label]) => (
                  <option key={val} value={val}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Label Reaksi
              </label>
              <select
                value={reactionLabel}
                onChange={(e) => setReactionLabel(e.target.value as ReactionLabel)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {Object.entries(REACTION_LABEL_TEXT).map(([val, label]) => (
                  <option key={val} value={val}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Ingatkan Saya (Follow-up)
              </label>
              <input
                type="date"
                value={followUpAt}
                onChange={(e) => setFollowUpAt(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Catatan (maks. 1.000 karakter)
              </label>
              <textarea
                rows={4}
                maxLength={1000}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Tulis hasil diskusi atau kebutuhan calon klien..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <label className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-800 cursor-pointer">
              <input
                type="checkbox"
                checked={doNotContact}
                onChange={(e) => setDoNotContact(e.target.checked)}
              />
              <FontAwesomeIcon icon={faBan} />
              <span>Jangan Hubungi (Do Not Contact)</span>
            </label>

            <button
              type="button"
              disabled={saving}
              onClick={() => saveChanges()}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              <FontAwesomeIcon icon={faFloppyDisk} />
              <span>{saving ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
            </button>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
            <h2 className="text-sm font-semibold text-slate-900">Muncul di Batch</h2>
            <ul className="space-y-1.5 text-xs">
              {lead.batches.map((bt) => (
                <li key={bt.id}>
                  <Link
                    to={`/batches/${bt.id}`}
                    className="text-emerald-700 hover:underline font-medium"
                  >
                    {bt.keyword} - {bt.location}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
