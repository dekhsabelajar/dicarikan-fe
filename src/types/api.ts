export type BatchStatus =
  | 'queued'
  | 'running'
  | 'completed'
  | 'partial'
  | 'failed'
  | 'cancelled';

export type ContactStatus =
  | 'Belum_Dihubungi'
  | 'Pesan_Perkenalan_Terkirim'
  | 'Reminder_1_Terkirim'
  | 'Reminder_2_Terkirim';

export type ReactionLabel = 'Belum_Dijawab' | 'Positif' | 'Netral' | 'Negatif';

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface SearchBatchSummary {
  id: string;
  session_id?: string;
  keyword: string;
  location: string;
  status: BatchStatus;
  tasksTotal?: number;
  tasksDone?: number;
  totalFound?: number;
  tasks_total?: number;
  tasks_done?: number;
  total_found?: number;
  errorSummary?: string | null;
  error_summary?: string | null;
  createdAt?: string;
  created_at?: string;
  finishedAt?: string | null;
  finished_at?: string | null;
}

export interface SearchSessionItem {
  id: string;
  location: string;
  createdAt: string;
  batches: SearchBatchSummary[];
}

export interface BatchStatusResponse {
  id: string;
  session_id: string;
  keyword: string;
  location: string;
  status: BatchStatus;
  tasks_total: number;
  tasks_done: number;
  total_found: number;
  error_summary: string | null;
  failed_tasks: Array<{
    id: string;
    queryText: string;
    attempts: number;
    lastError: string | null;
  }>;
  created_at: string;
  finished_at: string | null;
}

export interface BusinessItem {
  batch_lead_id: string;
  batch_id: string;
  keyword: string;
  business_scale: 'UMKM Tunggal' | 'Jaringan / Multi-Cabang';
  lead: {
    id: string;
    contact_status: ContactStatus;
    reaction_label: ReactionLabel;
    do_not_contact: boolean;
    follow_up_at: string | null;
    last_contacted_at: string | null;
    other_batches: Array<{ id: string; keyword: string; location: string }>;
  };
  business: {
    id: string;
    gmaps_place_id: string | null;
    name: string;
    category: string;
    rating: number;
    reviews_count: number;
    phone_raw: string | null;
    phone_e164: string | null;
    phone_is_mobile: boolean;
    website: string | null;
    has_custom_website: boolean;
    gmaps_url: string;
    district: string;
    city: string;
    full_address: string;
    latitude: number;
    longitude: number;
  };
}

export interface MapPoint {
  lead_id: string;
  business_id: string;
  name: string;
  district: string;
  city: string;
  rating: number;
  reviews_count: number;
  has_custom_website: boolean;
  business_scale: 'UMKM Tunggal' | 'Jaringan / Multi-Cabang';
  latitude: number;
  longitude: number;
}

export interface DistrictWhitespaceRow {
  district: string;
  businessCount: number;
  avgReviews: number;
  pctWithoutWebsite: number;
  whitespaceScore: number;
  category: 'Peluang Tinggi (Whitespace)' | 'Potensial' | 'Kompetitif / Padat';
  limitedData: boolean;
}

export interface BatchAnalyticsResponse {
  completeness: {
    total: number;
    with_phone: number;
    phone_pct: number;
    with_website: number;
    website_pct: number;
  };
  whitespace: {
    rows: DistrictWhitespaceRow[];
    singleDistrictOnly: boolean;
    note: string | null;
  };
  business_scale: {
    summary: {
      umkm_tunggal: number;
      jaringan_multi_cabang: number;
    };
    chains: Array<{
      lead_id: string;
      name: string;
      category: string;
      district: string;
      custom_domain: string | null;
      reviews_count: number;
    }>;
    top_umkm_without_website: Array<{
      lead_id: string;
      name: string;
      category: string;
      district: string;
      rating: number;
      reviews_count: number;
    }>;
  };
  market_intelligence: {
    total_reviews_market: number;
    avg_market_rating: number;
    digital_gap_pct: number;
    penetration_by_district: Array<{
      district: string;
      total_businesses: number;
      with_website: number;
      without_website: number;
      digital_penetration_pct: number;
      total_reviews: number;
      avg_rating: number;
    }>;
    category_breakdown: Array<{
      category: string;
      count: number;
      without_website: number;
      avg_rating: number;
      avg_reviews: number;
    }>;
    rating_distribution: Array<{
      range: string;
      count: number;
    }>;
    top_competitors: Array<{
      lead_id: string;
      name: string;
      category: string;
      district: string;
      rating: number;
      reviews_count: number;
      has_custom_website: boolean;
      business_scale: string;
    }>;
  };
}

export interface LeadDetailResponse {
  id: string;
  contact_status: ContactStatus;
  reaction_label: ReactionLabel;
  notes: string | null;
  do_not_contact: boolean;
  follow_up_at: string | null;
  last_contacted_at: string | null;
  updated_at: string;
  business: BusinessItem['business'] & { scraped_at: string };
  events: Array<{
    id: string;
    type: 'status_changed' | 'reaction_changed' | 'note_changed' | 'dnc_changed';
    old_value: string | null;
    new_value: string | null;
    created_at: string;
  }>;
  batches: Array<{
    id: string;
    keyword: string;
    location: string;
    createdAt: string;
  }>;
}

export interface TemplatesResponse {
  templates: {
    intro: string;
    reminder_1: string;
    reminder_2: string;
  };
  defaults: {
    intro: string;
    reminder_1: string;
    reminder_2: string;
  };
}
