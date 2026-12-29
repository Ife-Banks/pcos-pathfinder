import apiClient from './apiClient';

export const phcAPI = {
  // PHC1 - Authentication
  login: async (credentials: { email: string; password: string }) => {
    const res = await apiClient.post('/auth/login/', credentials);
    return res.data;
  },

  refreshToken: async (refreshToken: string) => {
    const res = await apiClient.post('/auth/token/refresh/', { refresh: refreshToken });
    return res.data;
  },

  getMe: async (accessToken: string) => {
    const res = await apiClient.get('/auth/me/');
    return res.data;
  },

  changePassword: async (passwords: { old_password: string; new_password: string }) => {
    const res = await apiClient.post('/auth/me/change-password/', passwords);
    return res.data;
  },

  logout: async (refreshToken: string, accessToken: string) => {
    const res = await apiClient.post('/auth/logout/', { refresh: refreshToken });
    return res.data;
  },

  // PHC2 - Patient Queue
  getQueue: async (filters?: {
    status?: string;
    condition?: string;
    severity?: string;
  }) => {
    const params = new URLSearchParams();
    if (filters?.status) params.append('status', filters.status);
    if (filters?.condition) params.append('condition', filters.condition);
    if (filters?.severity) params.append('severity', filters.severity);
    
    const res = await apiClient.get(`/centers/phc/queue/?${params}`);
    return res.data;
  },

  // PHC3 - Patient Detail
  getRecord: async (recordId: string) => {
    const res = await apiClient.get(`/centers/phc/queue/${recordId}/`);
    return res.data;
  },

  updateRecord: async (recordId: string, updates: {
    status?: string;
    notes?: string;
    next_followup?: string;
  }) => {
    const res = await apiClient.patch(`/centers/phc/queue/${recordId}/`, updates);
    return res.data;
  },

  escalateRecord: async (recordId: string, escalationData: {
    fmc_id: string;
    urgency: string;
    reason: string;
    notes: string;
    attach_pdf?: boolean;
  }) => {
    const res = await apiClient.post(`/centers/phc/queue/${recordId}/escalate/`, escalationData);
    return res.data;
  },

  getPatientData: async (recordId: string) => {
    const res = await apiClient.get(`/centers/phc/queue/${recordId}/patient-data/`);
    return res.data;
  },

  // PHC4 - Walk-in Registration
  registerWalkIn: async (walkInData: {
    first_name: string;
    last_name: string;
    email?: string;
    phone: string;
    date_of_birth: string;
    height_cm?: number;
    weight_kg?: number;
    bmi?: number;
    waist_cm?: number;
    acanthosis_nigricans?: boolean;
    cycle_regularity?: 'regular' | 'irregular' | 'not_sure';
    typical_cycle_length?: number;
    last_period_date?: string;
    bleeding_intensity?: number;
    night_sweats?: 'none' | 'occasional' | 'frequent';
    persistent_fatigue?: boolean;
    family_history?: string[];
  }) => {
    const res = await apiClient.post('/centers/phc/walk-in/', walkInData);
    return res.data;
  },

  lookupPatient: async (query: { phone?: string; email?: string }) => {
    const res = await apiClient.get('/centers/phc/patient-lookup/', { params: query });
    return res.data;
  },

  registerWalkInComprehensive: async (walkInData: {
    first_name: string;
    last_name: string;
    email?: string;
    phone?: string;
    date_of_birth?: string;
    gender?: string;
    nationality?: string;
    ethnicity?: string;
    blood_group?: string;
    genotype?: string;
    condition?: string;
    severity?: string;
    family_history?: string[];
    height_cm?: number;
    weight_kg?: number;
    waist_cm?: number;
    hip_cm?: number;
    acanthosis_nigricans?: string;
    skin_tags?: string;
    scalp_hair_thinning?: string;
    cycle_regularity?: string;
    typical_cycle_length?: number;
    periods_per_year?: number;
    last_period_date?: string;
    bleeding_intensity?: string;
    night_sweats?: string;
    fatigue_level?: string;
    high_blood_pressure?: string;
    consent_given?: boolean;
  }) => {
    const res = await apiClient.post('/centers/phc/walk-in/comprehensive/', walkInData, { timeout: 60000 });
    const body = res.data;
    if (body?.status && body.status !== 'success') {
      throw new Error(body.message || 'Registration failed');
    }
    return body?.data || body;
  },

  sendCredentials: async (patientId: string, phoneNumber: string) => {
    const res = await apiClient.post('/auth/send-credentials/', {
      patient_id: patientId,
      phone_number: phoneNumber
    });
    return res.data;
  },

  // PHC5 - Lifestyle Advice
  getRecentAdvice: async (limit: number = 10) => {
    const res = await apiClient.get(`/centers/phc/advice/history/?limit=${limit}`);
    return res.data;
  },

  sendAdvice: async (adviceData: {
    queue_record_id: string;
    condition: string;
    message: string;
    followup_date?: string | null;
  }) => {
    const res = await apiClient.post('/centers/phc/advice/', adviceData);
    return res.data;
  },

  // Advice templates — backend endpoints pending; calls degrade gracefully
  getAdviceTemplates: async () => {
    const res = await apiClient.get('/centers/phc/advice/templates/');
    return res.data;
  },

  createAdviceTemplate: async (template: {
    title: string;
    condition: string;
    message: string;
    is_active?: boolean;
  }) => {
    const res = await apiClient.post('/centers/phc/advice/templates/', template);
    return res.data;
  },

  deleteAdviceTemplate: async (templateId: string) => {
    const res = await apiClient.delete(`/centers/phc/advice/templates/${templateId}/`);
    return res.data;
  },

  // PHC7 - Analytics
  getAnalytics: async (range: string = '30d', startDate?: string, endDate?: string) => {
    const params = new URLSearchParams({ range });
    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);
    
    const res = await apiClient.get(`/centers/phc/analytics/?${params}`);
    return res.data;
  },

  // PHC-Chat - Conversations
  getPHCConversations: async () => {
    const res = await apiClient.get(`/chat/phc-conversations/`);
    return res.data;
  },
  getPHCMessages: async (conversationId: string) => {
    const res = await apiClient.get(`/chat/conversations/${conversationId}/messages/`);
    return res.data;
  },
  sendPHCMessage: async (conversationId: string, body: string) => {
    const res = await apiClient.post(`/chat/phc-conversations/${conversationId}/send/`, { body });
    return res.data;
  },

  // PHC8 - Notifications
  getNotifications: async () => {
    const res = await apiClient.get('/notifications/');
    return res.data;
  },

  getUnreadCount: async () => {
    const res = await apiClient.get('/notifications/unread-count/');
    return res.data;
  },

  markNotificationRead: async (notificationId: string) => {
    const res = await apiClient.patch(`/notifications/${notificationId}/read/`, { is_read: true });
    return res.data;
  },

  markAllNotificationsRead: async () => {
    const res = await apiClient.patch('/notifications/mark-all-read/', {});
    return res.data;
  },

  deleteNotification: async (notificationId: string) => {
  const res = await apiClient.delete(`/notifications/${notificationId}/`);
  return res.data;
},

  // PHC9 - Settings & Management
  getPHCProfile: async () => {
    const res = await apiClient.get('/centers/phc/profile/');
    return res.data;
  },

  updatePHCProfile: async (updates: {
    name?: string;
    address?: string;
    phone?: string;
    email?: string;
  }) => {
    const res = await apiClient.patch('/centers/phc/profile/', updates);
    return res.data;
  },

  getNotificationPreferences: async () => {
    const res = await apiClient.get('/settings/notifications/');
    return res.data;
  },

  updateNotificationPreferences: async (preferences: {
    new_referral?: boolean;
    score_change?: boolean;
    overdue_followup?: boolean;
    missed_checkin?: boolean;
  }) => {
    const res = await apiClient.patch('/settings/notifications/', preferences);
    return res.data;
  },

  // Staff Management (PHC Admin only)
  getStaff: async () => {
    const res = await apiClient.get('/centers/phc/staff/');
    return res.data;
  },

  createStaff: async (staffData: {
    full_name: string;
    email: string;
    staff_role: string;
    employee_id?: string;
  }) => {
    const res = await apiClient.post('/centers/phc/staff/', staffData);
    return res.data;
  },

  getStaffMember: async (staffId: string) => {
    const res = await apiClient.get(`/centers/phc/staff/${staffId}/`);
    return res.data;
  },

  updateStaffMember: async (staffId: string, updates: {
    staff_role?: string;
    employee_id?: string;
  }) => {
    const res = await apiClient.patch(`/centers/phc/staff/${staffId}/`, updates);
    return res.data;
  },

  deactivateStaff: async (staffId: string) => {
    const res = await apiClient.delete(`/centers/phc/staff/${staffId}/`);
    return res.data;
  },

  // Network
  getPHCs: async (state?: string, lga?: string) => {
    const params = new URLSearchParams();
    if (state) params.append('state', state);
    if (lga) params.append('lga', lga);
    
    const res = await apiClient.get(`/centers/phc/?${params}`);
    return res.data;
  },

  getFMCs: async () => {
    const res = await apiClient.get('/centers/fmc/');
    return res.data;
  },
};

export const fmcAPI = {
  getFMCProfile: async () => {
    const res = await apiClient.get('/centers/fmc/profile/');
    return res.data;
  },

  updateFMCProfile: async (updates: any) => {
    const res = await apiClient.patch('/centers/fmc/profile/', updates);
    return res.data;
  },

  getFMCNotificationPreferences: async () => {
    const res = await apiClient.get('/fmc/notification-preferences/');
    return res.data;
  },

  updateFMCNotificationPreferences: async (prefs: any) => {
    const res = await apiClient.patch('/fmc/notification-preferences/', prefs);
    return res.data;
  },

  uploadFMAvatar: async (formData: FormData) => {
    const res = await apiClient.patch('/auth/me/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return res.data;
  },

  changePassword: async (passwords: { old_password: string; new_password: string }) => {
    const res = await apiClient.post('/auth/me/change-password/', passwords);
    return res.data;
  },

  logout: async (refresh: string) => {
    const res = await apiClient.post('/auth/logout/', { refresh });
    return res.data;
  },
};

