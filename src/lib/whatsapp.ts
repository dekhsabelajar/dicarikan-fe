export interface TemplateVariables {
  nama_usaha?: string;
  kecamatan?: string;
  kategori?: string;
  wilayah?: string;
  nama_pengguna?: string;
}

export function interpolateWhatsAppTemplate(
  template: string,
  vars: TemplateVariables
): string {
  const map: Record<string, string> = {
    nama_usaha: vars.nama_usaha?.trim() ?? '',
    kecamatan: vars.kecamatan?.trim() ?? '',
    kategori: vars.kategori?.trim() ?? '',
    wilayah: vars.wilayah?.trim() ?? '',
    nama_pengguna: vars.nama_pengguna?.trim() ?? ''
  };

  return template
    .replace(/\{(nama_usaha|kecamatan|kategori|wilayah|nama_pengguna)\}/g, (_, key: string) => {
      return map[key] ?? '';
    })
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+,/g, ',')
    .trim();
}

export function buildWhatsAppUrl(phoneE164: string, message: string): string {
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${phoneE164}?text=${encoded}`;
}

export const CONTACT_STATUS_LABELS: Record<string, string> = {
  Belum_Dihubungi: 'Belum Dihubungi',
  Pesan_Perkenalan_Terkirim: 'Pesan Perkenalan Terkirim',
  Reminder_1_Terkirim: 'Reminder 1 Terkirim',
  Reminder_2_Terkirim: 'Reminder 2 Terkirim'
};

export function getContactStatusBadgeClass(status: string): string {
  switch (status) {
    case 'Belum_Dihubungi':
      return 'bg-slate-100 text-slate-700 border border-slate-200';
    case 'Pesan_Perkenalan_Terkirim':
      return 'bg-blue-50 text-blue-700 border border-blue-200 font-semibold';
    case 'Reminder_1_Terkirim':
      return 'bg-amber-50 text-amber-800 border border-amber-200 font-semibold';
    case 'Reminder_2_Terkirim':
      return 'bg-purple-50 text-purple-700 border border-purple-200 font-semibold';
    case 'Tertarik':
    case 'Closing_Won':
    case 'Sudah_Bermitra':
      return 'bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold';
    case 'Tidak_Tertarik':
    case 'Closing_Lost':
      return 'bg-rose-50 text-rose-700 border border-rose-200 font-semibold';
    default:
      return 'bg-slate-100 text-slate-700 border border-slate-200';
  }
}

export const REACTION_LABEL_TEXT: Record<string, string> = {
  Belum_Dijawab: 'Belum Dijawab',
  Positif: 'Positif',
  Netral: 'Netral',
  Negatif: 'Negatif'
};
