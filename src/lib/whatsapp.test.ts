import { describe, expect, it } from 'vitest';
import { buildWhatsAppUrl, interpolateWhatsAppTemplate } from './whatsapp';

describe('WhatsApp template helpers', () => {
  it('replaces all template variables and collapses extra spaces', () => {
    const body =
      'Halo {nama_usaha} di {kecamatan}, {wilayah}. Saya {nama_pengguna} membantu {kategori}.';
    const result = interpolateWhatsAppTemplate(body, {
      nama_usaha: 'Kopi Senja',
      kecamatan: 'Depok',
      wilayah: 'Sleman',
      kategori: 'Kafe',
      nama_pengguna: 'Budi'
    });

    expect(result).toBe('Halo Kopi Senja di Depok, Sleman. Saya Budi membantu Kafe.');
  });

  it('replaces missing variables with empty string cleanly', () => {
    const result = interpolateWhatsAppTemplate('Halo {nama_usaha} di {kecamatan}', {
      nama_usaha: 'Warung Maju'
    });
    expect(result).toBe('Halo Warung Maju di');
  });

  it('builds valid wa.me URL with encoded text', () => {
    const url = buildWhatsAppUrl('6281234567890', 'Halo Kopi Senja');
    expect(url).toBe('https://wa.me/6281234567890?text=Halo%20Kopi%20Senja');
  });
});
