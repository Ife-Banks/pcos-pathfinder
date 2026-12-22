import apiClient from '@/services/apiClient';

const BASE = '/direct';

export interface LabDocumentResponse {
  id: string;
  original_filename: string;
  content_type: string;
  size_bytes: number;
  extraction_status: 'review' | 'manual_review' | 'failed';
  extracted_values: Record<string, number>;
  created_at: string;
}

/** Per-test clinical context sent with a lab panel (all optional). */
export interface LabContext {
  cycle_day?: number | null;
  fasting_confirmed?: boolean | null;
  pregnant?: boolean | null;
  hormonal_contraception?: boolean | null;
  metformin?: boolean | null;
  other_medication?: string | null;
  cycle_irregular?: boolean | null;
  symptoms?: string[];
}

export interface LabCriticalAlert {
  severity: 'urgent' | 'review' | string;
  parameter: string;
  message: string;
}

export interface LabPattern {
  id: string;
  name: string;
  confidence: 'likely' | 'possible' | 'strong_signal' | string;
  message: string;
  reason?: string;
  missing_inputs?: string[];
  next_steps?: string[];
  suppressed?: boolean;
  suppression_note?: string | null;
  pcos_score?: number;
}

export interface LabInterpretation {
  rules_version: string;
  disclaimer: string;
  test_date?: string | null;
  context?: LabContext & {
    age?: number | null;
    gender?: string | null;
    bmi?: number | null;
    cycle_regularity?: string | null;
  };
  parameters?: Record<
    string,
    {
      label: string;
      value: number;
      unit: string;
      reference: string;
      flag: string | null;
      flag_meaning: string | null;
    }
  >;
  derived?: Record<string, { value: number; flag: string }>;
  critical_alerts: LabCriticalAlert[];
  patterns: LabPattern[];
  pcos_pattern: { score: number; tier: string; message: string } | null;
  context_notes: string[];
  suggested_tests: string[];
}

export interface LabResultResponse {
  id: string;
  document_id: string | null;
  result_date: string | null;
  values: Record<string, number>;
  context: LabContext;
  interpretation: LabInterpretation;
  created_at: string;
}

const unwrap = <T,>(response: any): T => {
  if (response?.status !== 'success') {
    throw new Error(response?.message || 'The lab-results request failed.');
  }
  return response.data as T;
};

export const labResultService = {
  list: async (): Promise<LabResultResponse[]> => {
    const response = await apiClient.get(`${BASE}/lab-results/`);
    return unwrap<LabResultResponse[]>(response.data);
  },

  save: async (payload: {
    values: Record<string, number>;
    result_date?: string;
    document_id?: string;
    context?: LabContext;
  }): Promise<LabResultResponse> => {
    const response = await apiClient.post(`${BASE}/lab-results/`, payload);
    return unwrap<LabResultResponse>(response.data);
  },

  upload: async (file: File): Promise<LabDocumentResponse> => {
    const form = new FormData();
    form.append('file', file);
    const response = await apiClient.post(`${BASE}/lab-documents/`, form);
    return unwrap<LabDocumentResponse>(response.data);
  },
};
