import { QueryClient } from '@tanstack/react-query';
import { afterEach, describe, expect, it } from 'vitest';
import { clearUserScopedState } from '../utils/clearUserScopedState';

describe('clearUserScopedState', () => {
  afterEach(() => localStorage.clear());

  it('clears cached queries and account-specific browser data', () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(['user-profile'], { full_name: 'Previous User' });
    queryClient.setQueryData(['today-summary'], { score: 82 });

    localStorage.setItem('user', JSON.stringify({ full_name: 'Previous User' }));
    localStorage.setItem('latest_risk_score', '82');
    localStorage.setItem('latest_prediction_id', 'prediction-old-user');
    localStorage.setItem('mshm_phq4_completed_week', '2026-W51');
    localStorage.setItem('paystack_reference', 'unfinished-payment');

    clearUserScopedState(queryClient);

    expect(queryClient.getQueryCache().getAll()).toHaveLength(0);
    expect(localStorage.getItem('user')).toBeNull();
    expect(localStorage.getItem('latest_risk_score')).toBeNull();
    expect(localStorage.getItem('latest_prediction_id')).toBeNull();
    expect(localStorage.getItem('mshm_phq4_completed_week')).toBeNull();
    expect(localStorage.getItem('paystack_reference')).toBe('unfinished-payment');

    queryClient.clear();
  });
});
