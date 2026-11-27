import { useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFloppyDisk, faUser } from '@fortawesome/free-solid-svg-icons';
import { ApiError, apiFetch } from '../lib/api';
import type { User } from '../types/api';

interface ProfilePageProps {
  user: User;
}

export function ProfilePage({ user }: ProfilePageProps) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(user.name);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    setError(null);
    setSaving(true);
    try {
      const res = await apiFetch<{ user: User }>('/api/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({ name: name.trim() })
      });
      queryClient.setQueryData(['auth-me'], res.data.user);
      setMessage('Nama profil berhasil diperbarui.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Gagal memperbarui profil');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-lg rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
          <FontAwesomeIcon icon={faUser} />
        </span>
        <div>
          <h1 className="text-lg font-bold text-slate-900">Profil Pengguna</h1>
          <p className="text-xs text-slate-500">
            Nama Anda juga digunakan pada variabel template WhatsApp <code>{'{nama_pengguna}'}</code>.
          </p>
        </div>
      </div>

      {message && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
          <input
            type="email"
            disabled
            value={user.email}
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Nama Lengkap</label>
          <input
            type="text"
            required
            minLength={2}
            maxLength={100}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
        >
          <FontAwesomeIcon icon={faFloppyDisk} />
          <span>{saving ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
        </button>
      </form>
    </div>
  );
}
