import { useQuery, useQueryClient } from '@tanstack/react-query';
import { dashboardService, UserProfile, PredictionData } from '@/services/dashboardService';
import { checkinService } from '@/services/checkinService';
import { menstrualService } from '@/services/menstrualService';
import { syncServerToolLogs } from '@/utils/weekUtils';

export const useUserProfile = () => {
  return useQuery({
    queryKey: ['user-profile'],
    queryFn: () => dashboardService.getUserProfile(),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
};

export const useMLPredictions = (userGender?: string) => {
  return useQuery({
    queryKey: ['ml-predictions', userGender],
    queryFn: () => dashboardService.getMLPredictions(userGender),
    staleTime: 30 * 1000, // 30 seconds
    gcTime: 5 * 60 * 1000, // 5 minutes
    refetchOnWindowFocus: false, // Don't refetch on window focus - predictions are expensive
    enabled: !!userGender, // Only run when gender is available to avoid duplicate calls
  });
};

export const useCheckinToday = () => {
  return useQuery({
    queryKey: ['checkin-today'],
    queryFn: () => checkinService.getTodayStatus(),
    staleTime: 30 * 1000, // 30 seconds
    gcTime: 5 * 60 * 1000, // 5 minutes
    refetchOnWindowFocus: true,
  });
};

export const useTodaySummary = () => {
  return useQuery({
    queryKey: ['today-summary'],
    queryFn: () => dashboardService.getTodaySummary(),
    staleTime: 30 * 1000, // 30 seconds
    gcTime: 5 * 60 * 1000, // 5 minutes
    refetchOnWindowFocus: true,
  });
};

export const useLatestRppgSession = () => {
  return useQuery({
    queryKey: ['latest-rppg-session'],
    queryFn: () => dashboardService.getLatestRppgSession(),
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  });
};

export const useMoodHistory = () => {
  return useQuery({
    queryKey: ['mood-history'],
    queryFn: async () => {
      const { apiClient } = await import('@/services/apiClient');
      const res = await apiClient.get('/mood/history?limit=30');
      return (res.data?.data?.logs ?? []) as any[];
    },
    staleTime: 60 * 1000, // 1 minute
    gcTime: 5 * 60 * 1000, // 5 minutes
  });
};

// Pulls the server's per-tool last-log timestamps into the localStorage
// cooldown store so affect/focus timers stay in sync across devices.
export const useToolLogSync = () => {
  return useQuery({
    queryKey: ['mood-tool-logs'],
    queryFn: async () => {
      const { apiClient } = await import('@/services/apiClient');
      const res = await apiClient.get('/mood/tool-logs');
      const tools = (res.data?.data?.tools ?? {}) as Record<string, unknown>;
      syncServerToolLogs(tools);
      return tools;
    },
    staleTime: 60 * 1000, // 1 minute
    gcTime: 5 * 60 * 1000,
  });
};

export const useLatestMoodPredictions = () => {
  return useQuery({
    queryKey: ['mood-predictions-latest'],
    queryFn: async () => {
      const { apiClient } = await import('@/services/apiClient');
      const res = await apiClient.get('/mood/predictions/latest');
      return (res.data?.data?.predictions ?? {}) as Record<string, any>;
    },
    staleTime: 60 * 1000, // 1 minute
    gcTime: 5 * 60 * 1000, // 5 minutes
  });
};

export const useMenstrualHistory = () => {
  return useQuery({
    queryKey: ['menstrual-history'],
    queryFn: () => menstrualService.getCycleHistory(),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
};

export const useMorningCheckin = (sessionId: string | null) => {
  return useQuery({
    queryKey: ['morning-checkin', sessionId],
    queryFn: async () => {
      if (!sessionId) return null;
      const { apiClient } = await import('@/services/apiClient');
      const res = await apiClient.get(`/checkin/morning/${sessionId}/`);
      return res.data?.data;
    },
    enabled: !!sessionId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
};

export const useDashboardData = () => {
  const queryClient = useQueryClient();

  const profileQuery = useUserProfile();
  const gender = profileQuery.data?.data?.gender?.toLowerCase();
  
  // Only run predictions query when gender is available to avoid duplicate calls
  const predictionsQuery = useMLPredictions(gender);
  
  const checkinTodayQuery = useCheckinToday();
  const todaySummaryQuery = useTodaySummary();
  const latestRppgSessionQuery = useLatestRppgSession();
  const moodHistoryQuery = useMoodHistory();
  const moodPredictionsQuery = useLatestMoodPredictions();
  useToolLogSync();
  // Removed menstrualHistoryQuery - not used on dashboard, saves 7.8KB request

  // Get session ID for morning check-in
  const morningSessionId = checkinTodayQuery.data?.data?.morning_session_id || null;
  const morningCheckinQuery = useMorningCheckin(morningSessionId);

  const invalidateDashboard = () => {
    queryClient.invalidateQueries({ queryKey: ['user-profile'] });
    queryClient.invalidateQueries({ queryKey: ['ml-predictions'] });
    queryClient.invalidateQueries({ queryKey: ['checkin-today'] });
    queryClient.invalidateQueries({ queryKey: ['today-summary'] });
    queryClient.invalidateQueries({ queryKey: ['latest-rppg-session'] });
    queryClient.invalidateQueries({ queryKey: ['mood-predictions-latest'] });
  };

  return {
    profile: profileQuery,
    predictions: predictionsQuery,
    checkinToday: checkinTodayQuery,
    todaySummary: todaySummaryQuery,
    latestRppgSession: latestRppgSessionQuery,
    moodHistory: moodHistoryQuery,
    moodPredictions: moodPredictionsQuery,
    morningCheckin: morningCheckinQuery,
    invalidateDashboard,
    isLoading: profileQuery.isLoading || predictionsQuery.isLoading || checkinTodayQuery.isLoading,
    isError: profileQuery.isError || predictionsQuery.isError || checkinTodayQuery.isError,
  };
};
