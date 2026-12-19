import type { QueryClient } from '@tanstack/react-query';

const USER_SCOPED_KEYS = [
  'latest_prediction_id',
  'latest_risk_tier',
  'latest_risk_score',
  'nextRppgCaptureAt',
  'nextRppgV8CaptureAt',
];

export function clearUserScopedState(queryClient: QueryClient): void {
  queryClient.clear();
  localStorage.removeItem('user');
  USER_SCOPED_KEYS.forEach((key) => localStorage.removeItem(key));

  Object.keys(localStorage)
    .filter((key) => key.startsWith('mshm_'))
    .forEach((key) => localStorage.removeItem(key));
}
