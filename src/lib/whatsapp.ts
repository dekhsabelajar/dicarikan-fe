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

export const REACTION_LABEL_TEXT: Record<string, string> = {
  Belum_Dijawab: 'Belum Dijawab',
  Positif: 'Positif',
  Netral: 'Netral',
  Negatif: 'Negatif'
};
