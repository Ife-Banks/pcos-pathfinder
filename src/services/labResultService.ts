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

export interface LabResultResponse {
  id: string;
  document_id: string | null;
  result_date: string | null;
  values: Record<string, number>;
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
    document_id?: string;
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
