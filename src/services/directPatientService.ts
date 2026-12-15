import apiClient from '@/services/apiClient';

const DIRECT_BASE = '/direct';

const unwrapData = <T,>(body: unknown): T => ((body as { data?: T })?.data ?? body) as T;

interface DirectStatusResponse {
  is_direct: boolean;
  onboarding_step: number | null;
  onboarding_completed: boolean;
  emergency_hospital_count: number;
  next_step: number | string | null;
}

interface Hospital {
  id: number | string;
  code?: string | null;
  name: string;
  state?: number | string | null;
  state_name?: string | null;
  lga?: number | string | null;
  lga_name?: string | null;
  level?: string;
  ownership?: string;
  facility_category?: string;
  has_emergency?: boolean;
  is_24h?: boolean;
  address?: string;
  phone?: string;
  latitude?: number | string | null;
  longitude?: number | string | null;
}

interface HospitalListResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: Hospital[];
}

interface HospitalFacets {
  categories: string[];
  levels: string[];
  ownerships: string[];
}

interface EmergencyHospitalsResponse {
  hospital_ids: (number | string)[];
  picks: EmergencyPick[];
}

interface EmergencyPick {
  id: number | string;
  hospital_id: number | string;
  priority: number;
  hospital: Hospital;
  hospital_name?: string;
  hospital_level?: string;
  hospital_state?: string | null;
  hospital_lga?: string | null;
  created_at?: string;
}

const normalizeEmergencyResponse = (body: unknown): EmergencyHospitalsResponse => {
  const envelope = body as { data?: unknown; picks?: EmergencyPick[] };
  const raw = Array.isArray(envelope?.data) ? envelope.data : envelope?.picks;
  const picks = (Array.isArray(raw) ? raw : []) as EmergencyPick[];

  return {
    hospital_ids: picks.map((pick) => pick.hospital_id ?? pick.hospital?.id ?? pick.hospital),
    picks,
  };
};

export const directPatientService = {

  // GET /api/v1/direct/status/
  getStatus: async (): Promise<DirectStatusResponse> => {
    const res = await apiClient.get(`${DIRECT_BASE}/status/`);
    return unwrapData<DirectStatusResponse>(res.data);
  },

  // GET /api/v1/direct/hospitals/
  listHospitals: async (params?: {
    state?: string;
    state_name?: string;
    lga?: string;
    lga_name?: string;
    level?: string;
    ownership?: string;
    facility_category?: string;
    has_emergency?: boolean;
    is_24h?: boolean;
    search?: string;
    page?: number;
    page_size?: number;
  }): Promise<HospitalListResponse> => {
    const res = await apiClient.get(`${DIRECT_BASE}/hospitals/`, { params });
    const body = res.data;
    const data = body?.data;
    const results: Hospital[] = Array.isArray(data)
      ? data
      : Array.isArray(data?.results)
      ? data.results
      : [];
    const meta = body?.meta ?? {};

    return {
      count: meta.count ?? data?.count ?? results.length,
      next: meta.next ?? data?.next ?? null,
      previous: meta.previous ?? data?.previous ?? null,
      results,
    };
  },

  // GET /api/v1/direct/hospitals/facets/
  getHospitalFacets: async (): Promise<HospitalFacets> => {
    const res = await apiClient.get(`${DIRECT_BASE}/hospitals/facets/`);
    return unwrapData<HospitalFacets>(res.data);
  },

  // GET /api/v1/direct/emergency-hospitals/
  getEmergencyHospitals: async (): Promise<EmergencyHospitalsResponse> => {
    const res = await apiClient.get(`${DIRECT_BASE}/emergency-hospitals/`);
    return normalizeEmergencyResponse(res.data);
  },

  // PUT /api/v1/direct/emergency-hospitals/
  updateEmergencyHospitals: async (hospitalIds: (number | string)[]): Promise<EmergencyHospitalsResponse> => {
    const res = await apiClient.put(`${DIRECT_BASE}/emergency-hospitals/`, { hospital_ids: hospitalIds });
    return normalizeEmergencyResponse(res.data);
  },

  // POST /api/v1/direct/complete/
  completeOnboarding: async (): Promise<{ redirect: string; onboarding_completed: boolean; onboarding_step: number }> => {
    const res = await apiClient.post(`${DIRECT_BASE}/complete/`);
    return unwrapData(res.data);
  },
};
