import apiClient from './apiClient';

export type SubscriptionPlan = 'trial' | 'basic' | 'classic' | 'premium';
export type PaidPlan = Exclude<SubscriptionPlan, 'trial'>;

export interface SubscriptionData {
  id: string;
  plan: SubscriptionPlan;
  status: 'active' | 'expired' | 'cancelled';
  trial_activated: boolean;
  trial_start: string;
  trial_end: string;
  paid_start: string | null;
  paid_end: string | null;
  is_active: boolean;
  is_trial: boolean;
  days_remaining: number;
  has_classic_access: boolean;
  has_premium_access: boolean;
}

export const subscriptionAPI = {
  getStatus: async (): Promise<SubscriptionData> => {
    const res = await apiClient.get('/subscriptions/status/');
    return res.data.data;
  },
  startTrial: async (): Promise<SubscriptionData> => {
    const res = await apiClient.post('/subscriptions/start-trial/');
    return res.data.data;
  },
  initiatePayment: async (plan: PaidPlan) => {
    const res = await apiClient.post('/subscriptions/initiate/', { plan });
    return res.data as { payment_url: string };
  },
};
