export function TermsPage() {
  return (
    <div className="max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-4">
      <h1 className="text-xl font-bold text-slate-900">Syarat Penggunaan & Etika Outreach</h1>
      <p className="text-sm text-slate-600 leading-relaxed">
        Platform <strong>dicarikan</strong> dirancang untuk membantu pelaku usaha, freelancer, dan
        agensi digital menemukan peluang kerja sama B2B secara bertanggung jawab.
      </p>
      <ul className="list-disc pl-5 space-y-2 text-sm text-slate-700">
        <li>
          Patuhi Undang-Undang Pelindungan Data Pribadi (UU PDP) dan kebijakan WhatsApp mengenai
          larangan pengiriman pesan massal atau spam.
        </li>
        <li>
          Pengiriman pesan dilakukan secara manual dari akun WhatsApp pengguna sendiri. Sistem
          tidak melakukan pengiriman otomatis.
        </li>
        <li>
          Hanya hubungi nomor bisnis yang memang dipublikasikan untuk keperluan usaha.
        </li>
        <li>
          Segera aktifkan penanda <strong>Jangan Hubungi (Do Not Contact)</strong> apabila pemilik
          usaha meminta untuk tidak dihubungi kembali.
        </li>
      </ul>
    </div>
  );
}
