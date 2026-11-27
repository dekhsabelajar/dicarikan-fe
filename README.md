# dicarikan-fe

Antarmuka web React + TypeScript untuk **dicarikan**, platform lead generation B2B, analitik whitespace per kecamatan, dan CRM outreach WhatsApp.

## Teknologi Utama

- **Framework**: React 19 + TypeScript + Vite
- **Styling**: Tailwind CSS v4 (responsif hingga lebar 360px)
- **Ikon**: FontAwesome (`@fortawesome/react-fontawesome`)
- **Peta Interaktif**: `react-map-gl` (MapLibre) + `deck.gl` (`ScatterplotLayer` & `HexagonLayer` 450m) dengan basemap CARTO_ROAD
- **Grafik**: Recharts
- **State & Fetching**: TanStack Query

## Struktur Direktori

```
dicarikan-fe/
├── .agents/
│   ├── rules/frontend-standards.md
│   └── skills/dicarikan-fe-loop/SKILL.md
├── src/
│   ├── components/
│   │   ├── BatchMap.tsx
│   │   ├── BusinessScaleSection.tsx
│   │   ├── Layout.tsx
│   │   └── WhitespaceTable.tsx
│   ├── lib/
│   │   ├── api.ts
│   │   └── whatsapp.ts
│   ├── pages/
│   │   ├── AuthPage.tsx
│   │   ├── BatchExplorerPage.tsx
│   │   ├── DashboardPage.tsx
│   │   ├── LeadDetailPage.tsx
│   │   ├── SessionExplorerPage.tsx
│   │   ├── TemplatesPage.tsx
│   │   └── TermsPage.tsx
│   └── types/
│       └── api.ts
├── Dockerfile
└── nginx.conf
```

## Menjalankan Secara Lokal

1. Instal dependensi:
   ```bash
   npm install
   ```
2. Jalankan server pengembangan (proxy `/api` otomatis ke `http://localhost:5000`):
   ```bash
   npm run dev
   ```
3. Buka `http://localhost:5173`.

## Pengujian & Build Produksi

```bash
npm run typecheck
npm run build
npm test
```
