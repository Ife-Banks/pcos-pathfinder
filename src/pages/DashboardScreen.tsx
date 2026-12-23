import DailyTipPopup from "@/components/DailyTipPopup";
import { useState, useEffect, useCallback, useRef } from "react";
import { toast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import { useNavigate, useLocation } from "react-router-dom";
import {
  Sun, Moon, Activity, TrendingUp, Calendar, AlertCircle, MessageCircle,
  ChevronRight, ChevronDown, ChevronUp, Bell, User, Heart, BarChart3, ClipboardCheck, Loader2, Check, Camera, LogOut, Wrench, Timer,
  Brain, Droplets, HeartPulse, Thermometer, Target, Zap, Smile, Frown, Shield, Stethoscope, Info, FlaskConical
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNotifications } from "@/context/NotificationContext";
import { useAuth } from "@/context/AuthContext";
import { NotificationPanel } from "@/components/NotificationPanel";
import { MetricCard } from "@/components/Dashboard/MetricCard";
import { dashboardService, UserProfile, PredictionData } from "@/services/dashboardService";
import { checkinService } from "@/services/checkinService";
import { menstrualService, CriterionFlags } from "@/services/menstrualService";
import { apiClient } from "@/services/apiClient";
import { isToolCompleteThisWeek, getCurrentWeekKey, isToolCompleteToday, wasToolLoggedToday, moodLogIsToday, isToolDoneWithinWindow } from "@/utils/weekUtils";
import { getHrvLabel, getFatigueLabel, getRiskSeverityLabel } from "@/utils/dashboardHelpers";
import { useDashboardData } from "@/hooks/useDashboardQueries";
import logo from "@/assets/logo.png";
import { AnimatePresence } from "framer-motion";
import { expandAbbreviation, getUnifiedSeverityColor, getUnifiedSeverityBg, getDiseaseBorderColor, getDiseaseIcon } from "@/utils/diseaseDisplay";

const TrialBanner = () => {
  const { subscription } = useAuth();
  const navigate = useNavigate();
  if (!subscription?.is_trial || !subscription?.is_active) return null;
  const days = subscription.days_remaining;
  if (days > 14) return null;
  const urgent = days <= 3;
  return (
    <div className={`mx-6 mt-3 rounded-xl px-4 py-3 flex items-center justify-between gap-3 ${urgent ? 'bg-red-50 border border-red-200' : 'bg-amber-50 border border-amber-200'}`}>
      <p className={`text-sm font-medium ${urgent ? 'text-red-700' : 'text-amber-700'}`}>
        {days === 0 ? 'Your trial expires today' : `${days} day${days === 1 ? '' : 's'} left in your free trial`}
      </p>
      <button
        onClick={() => navigate('/subscription/upgrade')}
        className={`text-xs font-semibold shrink-0 px-3 py-1 rounded-lg ${urgent ? 'bg-red-600 text-white' : 'bg-amber-500 text-white'}`}
      >
        Upgrade
      </button>
    </div>
  );
};

const TEAL_PRIMARY = '#00897B';

const getDaysSince = (iso: string) =>
  Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);

const getRiskTier = (score: number) => {
  if (score < 0.25) return { label: "Low", color: "#27AE60", bg: "bg-green-100", textColor: "text-green-700" };
  if (score < 0.5) return { label: "Moderate", color: "#F39C12", bg: "bg-amber-100", textColor: "text-amber-700" };
  if (score < 0.75) return { label: "High", color: "#E74C3C", bg: "bg-orange-100", textColor: "text-orange-700" };
  return { label: "Critical", color: "#C0392B", bg: "bg-red-100", textColor: "text-red-700" };
};

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour >= 0 && hour <= 4) return "Good night";
  if (hour >= 5 && hour <= 11) return "Good morning";
  if (hour >= 12 && hour <= 16) return "Good afternoon";
  if (hour >= 17 && hour <= 23) return "Good evening";
  return "Good morning";
};

  const getRelativeTime = (dateStr: string): string | null => {
  if (!dateStr || dateStr === "") return null;
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return null;
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  if (diffMs < 0) return 'just now';
  const seconds = Math.floor(diffMs / 1000);
  if (seconds < 60) return `${seconds} sec${seconds !== 1 ? 's' : ''} ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min${minutes !== 1 ? 's' : ''} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr${hours !== 1 ? 's' : ''} ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} day${days !== 1 ? 's' : ''} ago`;
  const months = Math.floor(days / 30);
  return `${months} month${months !== 1 ? 's' : ''} ago`;
};

const getCompletenessColor = (pct: number) => {
  if (pct < 40) return "#E74C3C";
  if (pct < 71) return "#F39C12";
  if (pct < 90) return TEAL_PRIMARY;
  return "#27AE60";
};

const getMetricColor = (pct: number): string => {
  if (pct < 31) return "#EF4444";
  if (pct < 71) return "#F39C12";
  if (pct < 90) return TEAL_PRIMARY;
  return "#27AE60";
};



const getDiseaseIcon = (disease: string, color?: string): React.ReactNode => {
  const iconClass = "w-5 h-5 shrink-0";
  const c = color || '#6b7280';
  switch (disease) {
    case 'CVD': return <Heart className={iconClass} style={{ color: c }} />;
    case 'T2D': return <Droplets className={iconClass} style={{ color: c }} />;
    case 'Metabolic': return <Activity className={iconClass} style={{ color: c }} />;
    case 'HeartFailure': return <HeartPulse className={iconClass} style={{ color: c }} />;
    case 'ChronicStress': return <Brain className={iconClass} style={{ color: c }} />;
    case 'Infertility': return <Target className={iconClass} style={{ color: c }} />;
    case 'PMDD': return <Moon className={iconClass} style={{ color: c }} />;
    case 'Dysmenorrhea': return <Thermometer className={iconClass} style={{ color: c }} />;
    case 'Endometrial': return <Stethoscope className={iconClass} style={{ color: c }} />;
    case 'Sleep_Quality': return <Moon className={iconClass} style={{ color: c }} />;
    case 'Focus_Memory': return <Brain className={iconClass} style={{ color: c }} />;
    case 'Mental_Wellness': return <Heart className={iconClass} style={{ color: c }} />;
    case 'Mood_Score': return <Sun className={iconClass} style={{ color: c }} />;
    case 'Anxiety': return <Smile className={iconClass} style={{ color: c }} />;
    case 'Depression': return <Frown className={iconClass} style={{ color: c }} />;
    case 'Stroke': return <Zap className={iconClass} style={{ color: c }} />;
    case 'MetSyn': return <Shield className={iconClass} style={{ color: c }} />;
    case 'Infertility_Mood': return <Target className={iconClass} style={{ color: c }} />;
    case 'CVD_Mood': return <Heart className={iconClass} style={{ color: c }} />;
    case 'T2D_Mood': return <Droplets className={iconClass} style={{ color: c }} />;
    case 'MetSyn_Mood': return <Shield className={iconClass} style={{ color: c }} />;
    case 'Stroke_Mood': return <Zap className={iconClass} style={{ color: c }} />;
    case 'PCOS': return <Activity className={iconClass} style={{ color: c }} />;
    case 'MAMH': return <Shield className={iconClass} style={{ color: c }} />;
    case 'Hypogonadism': return <Thermometer className={iconClass} style={{ color: c }} />;
    case 'SexualDysfunction': return <Heart className={iconClass} style={{ color: c }} />;
    case 'ProstateCancer': return <Stethoscope className={iconClass} style={{ color: c }} />;
    default: return <Activity className={iconClass} style={{ color: c }} />;
  }
};

const getDiseaseBorderColor = (severity: string): string => {
  switch (severity) {
    case 'Extreme': return '#dc2626';
    case 'Severe': return '#ea580c';
    case 'Moderate': return '#d97706';
    case 'Mild': return '#2563eb';
    case 'Minimal': return '#16a34a';
    default: return '#d1d5db';
  }
};

const getUnifiedSeverityColor = (severity: string): string => {
  switch (severity) {
    case 'Extreme': return '#dc2626';
    case 'Severe': return '#ea580c';
    case 'Moderate': return '#d97706';
    case 'Mild': return '#2563eb';
    case 'Minimal': return '#16a34a';
    default: return '#6b7280';
  }
};

const getUnifiedSeverityBg = (severity: string): string => {
  switch (severity) {
    case 'Extreme': return '#fef2f2';
    case 'Severe': return '#fff7ed';
    case 'Moderate': return '#fffbeb';
    case 'Mild': return '#eff6ff';
    case 'Minimal': return '#f0fdf4';
    default: return '#f9fafb';
  }
};

const getWellnessColor = (severity: string): string => {
  switch (severity) {
    case 'Excellent': return '#16a34a';
    case 'Good': return '#0d9488';
    case 'Moderate': return '#d97706';
    case 'Below Average': return '#ea580c';
    case 'Poor': return '#dc2626';
    default: return '#6b7280';
  }
};

const getWellnessBg = (severity: string): string => {
  switch (severity) {
    case 'Excellent': return '#f0fdf4';
    case 'Good': return '#f0fdfa';
    case 'Moderate': return '#fffbeb';
    case 'Below Average': return '#fff7ed';
    case 'Poor': return '#fef2f2';
    default: return '#f9fafb';
  }
};



const RiskGauge = ({ score }: { score?: number }) => {
  const safeScore = score ?? 0;
  const tier = getRiskTier(safeScore);
  const angle = safeScore * 180;

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-64 h-36 overflow-hidden">
        <svg viewBox="0 0 260 140" className="w-full h-full">
          <defs>
            <linearGradient id="gaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#27AE60" />
              <stop offset="33%" stopColor="#F1C40F" />
              <stop offset="66%" stopColor="#E67E22" />
              <stop offset="100%" stopColor="#E74C3C" />
            </linearGradient>
            <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
            <linearGradient id="needleGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#374151" />
              <stop offset="100%" stopColor="#1F2937" />
            </linearGradient>
          </defs>
          {/* Background track */}
          <path
            d="M 20 130 A 110 110 0 0 1 240 130"
            fill="none"
            stroke="#F3F4F6"
            strokeWidth="16"
            strokeLinecap="round"
          />
          {/* Colored progress arc */}
          <motion.path
            d="M 20 130 A 110 110 0 0 1 240 130"
            fill="none"
            stroke="url(#gaugeGrad)"
            strokeWidth="16"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: score }}
            transition={{ duration: 1.5, ease: "easeOut", delay: 0.3 }}
            filter="url(#glow)"
          />
          {/* Needle */}
          <motion.line
            x1="130" y1="130" x2="130" y2="30"
            stroke="url(#needleGrad)"
            strokeWidth="4"
            strokeLinecap="round"
            style={{ transformOrigin: "130px 130px" }}
            initial={{ rotate: -90 }}
            animate={{ rotate: angle - 90 }}
            transition={{ duration: 1.5, ease: "easeOut", delay: 0.3 }}
          />
          {/* Center circle */}
          <circle cx="130" cy="130" r="8" fill="#374151" />
          <circle cx="130" cy="130" r="4" fill="#fff" />
          {/* Tick marks */}
          {[0, 0.25, 0.5, 0.75, 1].map((tick, i) => (
            <line
              key={i}
              x1={130 + 95 * Math.cos((tick * 180 - 90) * Math.PI / 180)}
              y1={130 + 95 * Math.sin((tick * 180 - 90) * Math.PI / 180)}
              x2={130 + 105 * Math.cos((tick * 180 - 90) * Math.PI / 180)}
              y2={130 + 105 * Math.sin((tick * 180 - 90) * Math.PI / 180)}
              stroke="#9CA3AF"
              strokeWidth="2"
              strokeLinecap="round"
            />
          ))}
        </svg>
      </div>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="text-center -mt-2"
      >
        <div className="flex items-baseline justify-center gap-1">
          <span className="text-5xl font-bold font-display" style={{ color: tier.color }}>
            {safeScore.toFixed(2)}
          </span>
          <span className="text-lg font-semibold text-gray-500">/ 1.00</span>
        </div>
        <div className="mt-3 inline-flex items-center gap-2 px-5 py-2 rounded-full shadow-sm" style={{ backgroundColor: tier.bg }}>
          <span className="text-sm font-bold" style={{ color: tier.color }}>
            Risk Tier: {tier.label}
          </span>
        </div>
      </motion.div>
    </div>
  );
};

const CompletenessRing = ({ percent, missing }: { percent: number; missing: number }) => {
  const circumference = 2 * Math.PI * 20;
  const offset = circumference - (percent / 100) * circumference;
  const color = getCompletenessColor(percent);

  return (
    <div className="relative h-14 w-14">
      <svg viewBox="0 0 48 48" className="w-full h-full -rotate-90">
        <circle cx="24" cy="24" r="20" fill="none" stroke="#E5E7EB" strokeWidth="4" />
        <motion.circle
          cx="24" cy="24" r="20"
          fill="none"
          stroke={color}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1, ease: "easeOut", delay: 0.5 }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-xs font-bold font-display text-gray-900">
        {percent}%
      </span>
    </div>
  );
};

const SkeletonCard = () => (
  <div className="bg-white rounded-2xl border border-gray-200 p-4 animate-pulse">
    <div className="h-4 bg-gray-200 rounded w-1/3 mb-3" />
    <div className="h-24 bg-gray-100 rounded" />
  </div>
);

interface TodayData {
  morning_status: 'complete' | 'pending' | 'partial' | 'missed' | 'in_progress';
  evening_status: 'complete' | 'pending' | 'partial' | 'missed' | 'in_progress';
  streak_days: number;
  completeness_pct: number;
  missed_yesterday: string[];
  date: string;
}

interface TodaySummary {
  hrv_rmssd: number | null;
  fatigue_vas: number | null;
  mood_score: number | null;
  cardiovascular_score?: number | null;
  cardiovascular_severity?: string;
  infertility_score?: number | null;
  infertility_severity?: string;
  t2d_score?: number | null;
  t2d_severity?: string;
  chronic_stress_score?: number | null;
  chronic_stress_severity?: string;
  depression_score?: number | null;
  depression_severity?: string;
}

interface MenstrualSummary {
  mean_cycle_len: number | null;
  CLV: number | null;
  total_cycles_stored: number;
  criterion_flags?: CriterionFlags;
}

const DashboardScreen = () => {
  const [, refreshContinuousStatus] = useState(0);
  const navigate = useNavigate();
  const location = useLocation();
  const { unreadCount } = useNotifications();
  const { user, logout } = useAuth();

  useEffect(() => {
    const timer = window.setInterval(() => refreshContinuousStatus((value) => value + 1), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  // Redirect patients with incomplete onboarding back to onboarding
  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    if ((user.role === 'patient' || user.role === 'direct_patient') && !user.onboarding_completed) {
      navigate('/onboarding');
    }
  }, [user, navigate]);

  const [isNotificationPanelOpen, setIsNotificationPanelOpen] = useState(false);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const profileDropdownRef = useRef<HTMLDivElement>(null);
  // const [refreshing, setRefreshing] = useState(false); // Removed - React Query handles background refetching
  const [menstrualSummary, setMenstrualSummary] = useState<MenstrualSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showModelDetail, setShowModelDetail] = useState(false);
  const pollingRef = useRef<NodeJS.Timeout | null>(null);
  const pollingAttempts = useRef(0);

  // Use React Query hooks for data fetching
  const {
    profile: profileQuery,
    predictions: predictionsQuery,
    checkinToday: checkinTodayQuery,
    todaySummary: todaySummaryQuery,
    latestRppgSession: latestRppgSessionQuery,
    moodHistory: moodHistoryQuery,
    moodPredictions: moodPredictionsQuery,
    morningCheckin: morningCheckinQuery,
    invalidateDashboard,
  } = useDashboardData();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target as Node)) {
        setIsProfileDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);

    // Listen for prediction updates via WebSocket
    const handlePredictionUpdate = (event: CustomEvent) => {
      console.log('🔄 [Dashboard] Prediction update event received');
      console.log('  - Prediction ID:', event.detail.prediction_id);
      console.log('  - Risk Score:', event.detail.risk_score);
      console.log('  - Risk Tier:', event.detail.risk_tier);
      console.log('  - Invalidating dashboard queries...');
      invalidateDashboard();
      console.log('  - Dashboard queries invalidated');
    };
    window.addEventListener('prediction-update', handlePredictionUpdate as EventListener);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('prediction-update', handlePredictionUpdate as EventListener);
    };
  }, [invalidateDashboard]);

  const greeting = getGreeting();
  const currentHour = new Date().getHours();
  const currentWeek = getCurrentWeekKey();

  // Extract data from queries
  const prediction = predictionsQuery.data?.data || null;
  const profile = profileQuery.data?.data || null;
  const todayData = checkinTodayQuery.data?.data || null;
  const todaySummary = todaySummaryQuery.data || null;
  const morningCheckin = morningCheckinQuery.data || null;

  // Measure HRV card state — mirrors mobile: done when today's summary has
  // an rPPG session, subtitle shows the latest RMSSD.
  const hrvDone = todaySummary?.rppg?.captured_at != null;
  const hrvRmssd = todaySummary?.hrv?.rmssd ?? todaySummary?.rppg?.rmssd;

  // HRV: prefer the quality-weighted average of today's rPPG sessions,
  // then latest session, then check-in HRV.
  const todayHrv = todaySummary?.hrv?.rmssd
    ?? todaySummary?.rppg?.rmssd
    ?? todaySummary?.checkin?.hrv_rmssd
    ?? latestRppgSessionQuery.data?.rmssd
    ?? null;

  // Mood carry-forward (parity with mobile): when today has no mood log,
  // the cards keep showing the most recent logged day's scores.
  const moodLogs: any[] = moodHistoryQuery.data ?? [];

  // Cross-device completion: mobile writes affect/focus/phq4/sleep into the
  // shared MoodDailyLog, so the server log is authoritative — localStorage
  // flags alone would show "due" forever for check-ins done on another
  // device (or another browser).
  const todayMoodLog = moodLogs.find(moodLogIsToday) ?? null;
  const serverPhq4Done =
    todayMoodLog?.phq4Total != null || todayMoodLog?.phq4_total != null ||
    todayMoodLog?.phq4Item1 != null || todayMoodLog?.phq4_item1 != null;
  const serverSleepDone =
    todayMoodLog?.sleepQuality != null || todayMoodLog?.sleep_quality != null ||
    todayMoodLog?.sleepSatisfaction != null || todayMoodLog?.sleep_satisfaction != null ||
    todayMoodLog?.hoursSlept != null || todayMoodLog?.hours_slept != null;

  const dailyToolsComplete =
    (isToolCompleteToday('phq4') || serverPhq4Done) &&
    (isToolCompleteToday('sleep') || serverSleepDone);
  // Daily Continuous requires BOTH Mood Check and Focus & Memory submitted
  // today — mirrors mobile's last_completed_at isToday + /mood/tool-logs
  // merge. Mood-log fields are NOT used here: mobile check-ins write
  // derived affect/focus values via /mood/log/complete, which would
  // falsely mark the tools done without the user ever opening them.
  const dailyContinuousComplete =
    (isToolCompleteToday('affect') || wasToolLoggedToday('affect')) &&
    (isToolCompleteToday('focus') || wasToolLoggedToday('focus'));

  const moodFallback =
    moodLogs.find(moodLogIsToday) ??
    moodLogs[0] ??
    null;
  const moodFallbackValence =
    moodFallback?.affectValence ?? moodFallback?.affect_valence ?? null;
  const moodFallbackFatigue =
    moodFallback?.mentalFatigue ?? moodFallback?.mental_fatigue ?? null;

  const moodCheckValence =
    todaySummary?.mood?.moodCheckValence ??
    todaySummary?.mood?.mood_check_valence ??
    moodFallback?.moodCheckValence ??
    moodFallback?.mood_check_valence ??
    null;
  // Keep the Mood tile's source and interpretation aligned with mobile:
  // raw Mood Check (1–9), then PHQ-4 total, then legacy affect (1–3).
  const affectValence =
    todaySummary?.mood?.affectValence ??
    todaySummary?.mood?.affect_valence ??
    moodFallbackValence;
  const phq4Total =
    todaySummary?.mood?.phq4Total ??
    todaySummary?.mood?.phq4_total ??
    moodFallback?.phq4Total ??
    moodFallback?.phq4_total ??
    null;
  const moodDisplayValence = moodCheckValence ?? phq4Total ?? affectValence;
  const moodDisplayLabel = moodCheckValence != null
    ? (Number(moodCheckValence) >= 7 ? 'Positive' : Number(moodCheckValence) >= 4 ? 'Neutral' : 'Negative')
    : phq4Total != null
      ? (() => {
          const score = Number(phq4Total) / 12;
          if (score <= 0.2) return 'Minimal';
          if (score <= 0.4) return 'Mild';
          if (score <= 0.6) return 'Moderate';
          if (score <= 0.8) return 'Severe';
          return 'Extreme';
        })()
      : affectValence != null
        ? ({ 1: 'Negative', 2: 'Neutral', 3: 'Positive' } as Record<number, string>)[Number(affectValence)] ?? '—'
        : null;
  const fatigueDisplay =
    todaySummary?.checkin?.fatigue_vas && todaySummary.checkin.fatigue_vas > 0
      ? todaySummary.checkin.fatigue_vas
      : moodFallbackFatigue;

  // Mood-model predictions (/mood/predictions/latest) — per-disease
  // {risk_score, severity} used as fallback when the unified ensemble has
  // no score for a condition. Mirrors the mobile dashboard's fallback chain.
  const moodPreds: Record<string, any> = moodPredictionsQuery.data ?? {};
  const moodRiskMetric = (key: string) => {
    const p = moodPreds[key];
    const score = typeof p?.risk_score === 'number' ? p.risk_score : null;
    if (score == null) return { value: null as string | null, severity: null as string | null };
    return {
      value: (score * 100).toFixed(0),
      severity: (p.severity as string) ?? getRiskSeverityLabel(score),
    };
  };
  const depressionMood = moodRiskMetric('Depression');
  const chronicStressMood = moodRiskMetric('ChronicStress');

  // Set loading states
  const loading = profileQuery.isLoading || predictionsQuery.isLoading || checkinTodayQuery.isLoading;
  const predictionLoading = predictionsQuery.isLoading;

  const startPredictionPolling = useCallback(() => {
    if (pollingRef.current) return;
    pollingAttempts.current = 0;
    pollingRef.current = setInterval(async () => {
      pollingAttempts.current++;
      try {
        // Use React Query to refetch predictions
        await invalidateDashboard();
        const newPred = predictionsQuery.data?.data;
        if (newPred && newPred.id) {
          const days = getDaysSince(newPred.computed_at);
          const isNew = days === 0;
          if (isNew || pollingAttempts.current >= 3) {
            clearInterval(pollingRef.current!);
            pollingRef.current = null;
          }
        }
      } catch {
        // Silently ignore polling errors
      }
      if (pollingAttempts.current >= 3) {
        clearInterval(pollingRef.current!);
        pollingRef.current = null;
      }
    }, 5000);
  }, [invalidateDashboard, predictionsQuery.data]);

  // React Query handles data fetching automatically
  // Initial load is handled by useDashboardData hook
  // Refresh is handled by invalidateDashboard from useDashboardData

  useEffect(() => {
    // Start prediction polling if both check-ins are complete
    if (todayData?.morning_status === 'complete' && todayData?.evening_status === 'complete') {
      startPredictionPolling();
    }

    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, [todayData?.morning_status, todayData?.evening_status, startPredictionPolling]);

  // Handle window focus for background refetch (React Query handles this automatically)
  // useDashboardData hook has refetchOnWindowFocus: true

  const getInitials = (name: string) => name.charAt(0).toUpperCase();

  const getMorningSubtitle = () => {
    if (!todayData) return "Log fatigue & pressure";
    switch (todayData.morning_status) {
      case 'complete': return "Completed today";
      case 'partial':
      case 'in_progress': return "In progress — tap to continue";
      default: return "Log fatigue & pressure";
    }
  };

  const getEveningSubtitle = () => {
    if (!todayData) return "Log soreness & acne";
    switch (todayData.evening_status) {
      case 'complete': return "Completed today";
      case 'partial':
      case 'in_progress': return "In progress — tap to continue";
      default: return "Log soreness & acne";
    }
  };

  const [mfgData, setMfgData] = useState<any>(null);

  const loadMfgData = useCallback(async () => {
    try {
      const { hairPatternService } = await import('@/services/mfgService');
      const data = await hairPatternService.getLatest();
      setMfgData(data?.data);
    } catch (err) {
      console.warn('Failed to load mfg data:', err);
    }
  }, []);

  const getMfgSubtitle = () => {
    if (mfgData?.total_score !== undefined) {
      return `Score: ${mfgData.total_score}/36 · ${mfgData.hirsutism_severity || 'Normal'}`;
    }
    return mfgComplete ? "Hair pattern complete" : "Track hair pattern & PHQ-4 due";
  };

  useEffect(() => {
    loadMfgData();
  }, [loadMfgData]);

  // Weekly-tool done state: the server record is authoritative (mobile
  // checks the same assessed_date with a calendar-day 7-day window) — the
  // localStorage week flag and local done-timestamp are fallbacks for
  // offline/submitted-here.
  const mfgServerDone = isToolDoneWithinWindow(
    'mfg', 7, mfgData?.assessed_date ?? mfgData?.submitted_at ?? mfgData?.created_at
  );
  const mfgComplete = isToolCompleteThisWeek('mfg') || mfgServerDone;

  const isMale = profile?.gender?.toLowerCase() === 'male';
  const isFemale = profile?.gender?.toLowerCase() === 'female';

  // Debug gender detection
  console.log('[Dashboard] Profile gender:', profile?.gender, 'isMale:', isMale, 'isFemale:', isFemale);

  // For males the 'PCOS' disease slot carries the MEMS (male metabolic
  // phenotype) signal — label it accordingly instead of the ovarian term.
  const diseaseDisplayName = (key: string): string =>
    expandAbbreviation(key, isMale);

  const getCycleStatus = (summary: MenstrualSummary): string => {
    const flags = summary.criterion_flags;
    if (!flags) return '';
    if (!flags.criterion_1_positive) return 'No irregularity detected';
    const labels: Record<string, string> = {
      'oligomenorrhea': 'Oligomenorrhea (cycle >35 days)',
      'amenorrhea_risk': 'Amenorrhea Risk (<8 periods/year)',
      'irregular_cycle_pattern': 'Irregular Pattern (CLV >7 days)',
    };
    return flags.criteria
      .filter((c) => c.triggered)
      .map((c) => labels[c.condition] || c.condition)
      .join(', ');
  };

  const periodCardSubtitle = menstrualSummary && menstrualSummary.mean_cycle_len
    ? `Cycle Length ${Math.round(menstrualSummary.mean_cycle_len)} days · CLV ${menstrualSummary.CLV ?? '—'} · ${getCycleStatus(menstrualSummary)}`
    : "Log your cycle";

  const riskScoreTitle = isMale ? "Metabolic-Associated Male Hypogonadism (MAMH)" : "Polyendocrine Metabolic Ovarian Syndrome (PMOS) Score";

  const morningComplete = todayData?.morning_status === 'complete';
  const eveningComplete = todayData?.evening_status === 'complete';
  const localMinutes = new Date().getHours() * 60 + new Date().getMinutes();
  const morningWindowOpen = localMinutes >= 5 * 60 && localMinutes < 12 * 60;
  const eveningWindowOpen = localMinutes >= 12 * 60;
  const bothComplete = morningComplete && eveningComplete;
  const missedYesterday = todayData?.missed_yesterday ?? [];
  const hasMissedYesterday = missedYesterday.length > 0;

  const completenessPct = todayData?.completeness_pct ?? 0;
  const missingCount = Math.round((100 - completenessPct) / 100 * 5);
  const streakDays = todayData?.streak_days ?? 0;

  const quickActions: Array<{
    icon: React.ElementType; title: string; subtitle: string;
    route: string; gradient: string; urgent: boolean; dotColor?: string;
    bgTint?: string; tappable?: boolean; locked?: boolean;
  }> = [];

  // Always show both Morning and Evening check-ins regardless of time
  if (morningComplete) {
    quickActions.push({
      icon: Sun, title: "Morning Check-In ✓", subtitle: "Completed today",
      route: "/checkin/morning", gradient: "gradient-primary",
      urgent: false, dotColor: '#27AE60', bgTint: 'bg-green-50 border-green-200', tappable: false,
    });
  } else {
    quickActions.push({
      icon: Sun, title: "Morning Check-In", subtitle: morningWindowOpen ? getMorningSubtitle() : "Opens 5:00 AM · closes 12:00 PM",
      route: "/checkin/morning", gradient: "gradient-primary",
      urgent: morningWindowOpen, dotColor: '#F59E0B', locked: !morningWindowOpen,
    });
  }

  if (eveningComplete) {
    quickActions.push({
      icon: Moon, title: "Evening Check-In ✓", subtitle: "Completed today",
      route: "/checkin/evening", gradient: "bg-teal-500",
      urgent: false, dotColor: '#27AE60', bgTint: 'bg-green-50 border-green-200', tappable: false,
    });
  } else {
    quickActions.push({
      icon: Moon, title: "Evening Check-In", subtitle: eveningWindowOpen ? getEveningSubtitle() : "Opens 12:00 PM · closes 11:59 PM",
      route: "/checkin/evening", gradient: "bg-teal-500",
      urgent: eveningWindowOpen, dotColor: TEAL_PRIMARY, locked: !eveningWindowOpen,
    });
  }

  if (isFemale) {
    quickActions.push(
      { icon: Calendar, title: "Period Tracking", subtitle: periodCardSubtitle, route: "/period-logging", gradient: "gradient-clinical", urgent: false },
    );
  }

  quickActions.push(
    {
      icon: Timer,
      title: dailyContinuousComplete ? "Daily Continuous check-in done ✓" : "Daily Continuous check-in",
      subtitle: "Hourly tracking & 4-hourly tracking",
      route: "/daily-continuous",
      gradient: "bg-indigo-500",
      urgent: false,
      dotColor: dailyContinuousComplete ? '#27AE60' : '#F59E0B',
      bgTint: dailyContinuousComplete ? 'bg-green-50 border-green-200' : undefined,
    },
    {
      icon: Wrench,
      title: dailyToolsComplete ? "Daily Tools check-in done ✓" : "Daily Tools check-in",
      subtitle: "Mood, sleep, focus and mental wellness",
      route: "/daily-tools",
      gradient: "gradient-clinical",
      urgent: false,
      dotColor: dailyToolsComplete ? '#27AE60' : '#F59E0B',
      bgTint: dailyToolsComplete ? 'bg-green-50 border-green-200' : undefined,
    },
    {
      icon: User,
      title: "Androgenic Hair Pattern",
      subtitle: getMfgSubtitle(),
      route: "/weekly-tools",
      gradient: "gradient-primary",
      urgent: !mfgComplete,
      dotColor: mfgComplete ? '#27AE60' : '#F59E0B',
      bgTint: mfgComplete ? 'bg-green-50 border-green-200' : undefined,
    },
    { icon: Activity, title: "Measure rPPG HRV", subtitle: "rPPG Passive Sensing (Capture Raw rPPG Signals – More than 18 physiological metrics)", route: "/rppg-passive", gradient: "bg-emerald-500", urgent: false },
    {
      icon: Camera,
      title: hrvDone ? "Measure HRV ✓" : "Measure HRV",
      subtitle: hrvRmssd != null
        ? `Last RMSSD ${Math.round(hrvRmssd)} ms`
        : "Capture heart rate variability",
      route: "/rppg-capture", gradient: "bg-blue-500", urgent: false,
      dotColor: hrvDone ? '#27AE60' : undefined,
      bgTint: hrvDone ? 'bg-green-50 border-green-200' : undefined,
    },
    { icon: BarChart3, title: "Risk Trends", subtitle: "View your history", route: "/risk-trend", gradient: "gradient-clinical", urgent: false }
  );

  const riskTier = prediction ? getRiskTier(prediction.risk_score) : null;
  const predictionAge = prediction ? getRelativeTime(prediction.computed_at) : null;
  const hasValidDate = predictionAge !== null;

  const activeRoute = location.pathname;

  const navItems = [
    { icon: Activity, label: "Home", route: "/dashboard" },
    ...(isFemale ? [{ icon: Calendar, label: "Cycle", route: "/cycle-history" }] : []),
    { icon: BarChart3, label: "Results", route: "/risk-score" },
    { icon: MessageCircle, label: "Messages", route: "/messages" },
    { icon: User, label: "Profile", route: "/profile" },
  ].map(item => ({ ...item, active: activeRoute === item.route }));

  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <motion.header
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="sticky top-0 z-10 bg-white/90 backdrop-blur-lg border-b border-gray-200 px-4 sm:px-6 py-3 sm:py-4"
      >
        <div className="flex items-center justify-between gap-2 max-w-4xl mx-auto min-w-0">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <img src={logo} alt="AI-MSHM" className="h-9 w-9 sm:h-10 sm:w-10 shrink-0" />
            <div className="min-w-0">
              <p className="text-sm text-gray-600 font-medium">{greeting}</p>
              <p className="font-display font-bold text-gray-900 text-base sm:text-lg truncate max-w-[52vw] sm:max-w-none">
                {loading ? (
                  <span className="h-5 w-28 bg-gray-200 rounded animate-pulse inline-block" />
                ) : (
                  profile?.full_name || 'User'
                )}
              </p>
              {profile?.unique_id && (
                <p className="text-sm text-teal-600 font-semibold">{profile.unique_id}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              onClick={() => setIsNotificationPanelOpen(true)}
              className="relative h-9 w-9 rounded-full bg-gray-100 flex items-center justify-center text-gray-600 hover:text-gray-900 transition-colors"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-bold">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
            <div className="relative" ref={profileDropdownRef}>
              <button
                onClick={() => setIsProfileDropdownOpen(!isProfileDropdownOpen)}
                className="h-9 w-9 rounded-full flex items-center justify-center text-white font-semibold text-sm"
                style={{ backgroundColor: TEAL_PRIMARY }}
              >
                {profile?.avatar_url ? (
                  <img src={profile.avatar_url} alt="" className="h-full w-full rounded-full object-cover" />
                ) : (
                  profile?.full_name ? getInitials(profile.full_name) : <User className="h-4 w-4" />
                )}
              </button>
              <AnimatePresence>
                {isProfileDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -5, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -5, scale: 0.95 }}
                    transition={{ duration: 0.15, ease: 'easeOut' }}
                    className="absolute right-0 mt-2 w-44 bg-white rounded-xl shadow-lg border border-gray-200 py-1 z-50"
                  >
                    <button
                      onClick={() => {
                        navigate('/profile');
                        setIsProfileDropdownOpen(false);
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                    >
                      <User className="h-4 w-4 text-gray-500" />
                      Profile Analytics
                    </button>
                    <div className="h-px bg-gray-100 my-1" />
                    <button
                      onClick={async () => {
                        setIsProfileDropdownOpen(false);
                        await logout();
                        navigate('/login');
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <LogOut className="h-4 w-4" />
                      Log out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </motion.header>
      <TrialBanner />
      <div className="flex-1 px-4 sm:px-6 py-4 sm:py-6 pb-6 max-w-4xl mx-auto w-full space-y-5 sm:space-y-6">
        {(profileQuery.isFetching || predictionsQuery.isFetching) && (
          <div className="flex items-center justify-center py-2">
            <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
            <span className="text-sm text-gray-500 ml-2">Refreshing...</span>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
            {error} · Tap to retry
          </div>
        )}

        {hasMissedYesterday && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex gap-2"
          >
            <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
            <p className="text-xs text-amber-800">
              You missed your {missedYesterday.join(' & ')} check-in yesterday. Your streak has been reset.
            </p>
          </motion.div>
        )}

        {bothComplete && predictionLoading && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-teal-50 border border-teal-200 rounded-xl p-3 flex gap-2"
          >
            <Activity className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
            <p className="text-xs text-teal-800">
              Your risk score is being updated...
            </p>
          </motion.div>
        )}

        {loading ? (
          <>
            <SkeletonCard />
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white rounded-xl border border-gray-200 p-4 animate-pulse">
                <div className="h-14 w-14 bg-gray-100 rounded-full mb-3" />
                <div className="h-4 bg-gray-200 rounded w-2/3" />
              </div>
              <div className="bg-white rounded-xl border border-gray-200 p-4 animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-1/2 mb-3" />
                <div className="h-8 bg-gray-200 rounded w-1/3 mb-2" />
                <div className="flex gap-1">
                  {[1,2,3,4,5,6,7].map(i => <div key={i} className="h-1.5 flex-1 bg-gray-200 rounded-full" />)}
                </div>
              </div>
            </div>
          </>
        ) : (
          <>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm"
            >
              <div className="mb-2">
                <div className="flex justify-end mb-2">
                  {prediction && hasValidDate && (
                    <span className="text-xs text-gray-600 bg-gray-100 px-2.5 py-1 rounded-full font-medium">
                      Updated {predictionAge}
                    </span>
                  )}
                </div>
                <h2 className="font-display font-bold text-gray-900 text-base leading-tight">{riskScoreTitle}</h2>
              </div>
              {prediction ? (
                <>
                  <RiskGauge score={prediction.risk_score} />
                  <p className="text-sm text-gray-600 mt-4 text-center leading-relaxed">
                    {isMale
                      ? "Some indicators associated with MAMH are present. Continue monitoring and discuss with a clinician if symptoms persist."
                      : "Some indicators associated with PMOS are present. Continue monitoring and discuss with a clinician if symptoms persist."
                    }
                  </p>
                </>
              ) : predictionLoading ? (
                <div className="flex flex-col items-center py-8">
                  <div className="w-48 h-28 flex items-center justify-center text-gray-400">
                    <Loader2 className="w-8 h-8 animate-spin mb-2" />
                    Calculating your score...
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center py-8">
                  <div className="w-48 h-28 flex items-center justify-center text-gray-400">
                    No score yet
                  </div>
                  <p className="text-sm text-gray-600 mt-2 text-center font-medium">
                    Complete your check-ins to generate your first score
                  </p>
                </div>
              )}
            </motion.div>

            {/* Downstream Disease Risk Prediction — Unified */}
            {prediction && (prediction.unified_disease_scores || prediction.symptom_intensity_risks || prediction.menstrual_risks || prediction.rppg_risks) && (
              <>
              {(() => { console.log('[Dashboard] prediction keys:', Object.keys(prediction)); console.log('[Dashboard] unified_disease_scores:', prediction.unified_disease_scores); console.log('[Dashboard] risk_score:', prediction.risk_score, 'risk_tier:', prediction.risk_tier); return null; })()}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="bg-white rounded-2xl border border-gray-200 p-4"
              >
                <h3 className="font-display font-extrabold text-gray-900 mb-4 text-xl flex items-center gap-2">
                  <AlertCircle className="w-6 h-6 text-teal-600" />
                  Downstream Health Conditions Risk Status
                </h3>

                {/* Unified per-disease scores — grouped grid */}
                {prediction.unified_disease_scores && Object.keys(prediction.unified_disease_scores).length > 0 && (() => {
                  const wellnessKeys = ['Sleep_Quality', 'Focus_Memory', 'Mental_Wellness', 'Mood_Score'];
                  const v8wellness = prediction.rppg_v8_risks || {};
                  const diseaseGroups: { title: string; keys: string[]; cols?: number }[] = isMale
                    ? [
                        { title: 'Mental Health', keys: [...wellnessKeys, 'Anxiety', 'Depression', 'ChronicStress'] },
                        { title: 'Metabolic Health', keys: ['T2D', 'Metabolic'] },
                        { title: 'Cardiovascular & Neurological Health', keys: ['CVD', 'Stroke', 'HeartFailure'] },
                        { title: 'Reproductive Health', keys: ['Infertility'] },
                        { title: 'Male Endocrine-Metabolic Syndrome (MEMS)', keys: ['PCOS', 'Hypogonadism', 'MAMH', 'SexualDysfunction', 'ProstateCancer'] },
                      ]
                    : [
                        { title: 'Mental Health', keys: [...wellnessKeys, 'Anxiety', 'Depression', 'ChronicStress', 'PMDD'] },
                        { title: 'Metabolic Health', keys: ['T2D', 'Metabolic'] },
                        { title: 'Cardiovascular & Neurological Health', keys: ['CVD', 'Stroke', 'HeartFailure'] },
                        { title: 'Reproductive Health', keys: ['Infertility', 'Endometrial', 'Dysmenorrhea'] },
                      ];
                  const scores = prediction.unified_disease_scores!;
                  return (
                    <div className="mb-5 space-y-6">
                      {diseaseGroups.map(group => {
                        const items = group.keys.filter(k => scores[k] || v8wellness[k]).map(k => ({ key: k, data: scores[k], w: v8wellness[k] }));
                        if (items.length === 0) return null;
                        return (
                          <div key={group.title}>
                            <h4 className="text-sm font-extrabold text-gray-800 uppercase tracking-wider mb-3">{group.title}</h4>
                            <div className={`grid gap-2 ${group.cols === 3 ? 'grid-cols-3' : 'grid-cols-1'}`}>
                              {items.map(({ key, data, w }) => {
                                if (w && wellnessKeys.includes(key)) {
                                  const score = w.raw_score ?? (w.risk_score != null ? w.risk_score * 100 : null);
                                  const sev = w.severity || 'Moderate';
                                  return (
                                    <div
                                      key={key}
                                      className="flex items-center gap-2 p-2 rounded-lg border-l-4 shadow-sm"
                                      style={{
                                        backgroundColor: getWellnessBg(sev),
                                        borderLeftColor: getWellnessColor(sev),
                                      }}
                                    >
                                  <div className="flex items-center justify-center w-7 h-7 rounded-full bg-white/90 shadow-sm shrink-0">
                                    {getDiseaseIcon(key, getWellnessColor(sev))}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-start gap-1.5">
                                      <span className="text-[10px] font-bold text-gray-900 leading-tight line-clamp-1">
                                        {diseaseDisplayName(key)}
                                          </span>
                                          <span
                                            className="text-[9px] font-bold px-1 py-0.5 rounded-full text-white shadow-sm shrink-0"
                                            style={{ backgroundColor: getWellnessColor(sev) }}
                                          >
                                            {sev}
                                          </span>
                                        </div>
                                        <div className="flex items-center gap-1.5 mt-1">
                                          <div className="flex-1 bg-white/70 rounded-full h-1 overflow-hidden shadow-inner">
                                            <div
                                              className="h-full rounded-full transition-all duration-500"
                                              style={{
                                                width: `${Math.min(100, score ?? 0)}%`,
                                                backgroundColor: getWellnessColor(sev),
                                              }}
                                            />
                                          </div>
                                          <span className="text-[10px] font-extrabold text-gray-800 w-10 text-right">
                                            {score != null && score > 0 ? `${score.toFixed(0)}%` : '—'}
                                          </span>
                                        </div>

                                      </div>
                                    </div>
                                  );
                                }
                                if (data) {
                                  return (
                                    <div
                                      key={key}
                                      className="flex items-center gap-2 p-2 rounded-lg border-l-4 shadow-sm"
                                      style={{
                                        backgroundColor: getUnifiedSeverityBg(data.severity),
                                        borderLeftColor: getDiseaseBorderColor(data.severity),
                                      }}
                                    >
                                  <div className="flex items-center justify-center w-7 h-7 rounded-full bg-white/90 shadow-sm shrink-0">
                                    {getDiseaseIcon(key, getUnifiedSeverityColor(data.severity))}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-start gap-1.5">
                                      <span className="text-[10px] font-bold text-gray-900 leading-tight line-clamp-1">
                                        {diseaseDisplayName(key)}
                                      </span>
                                      <span className="text-[9px] text-gray-500 ml-1">
                                        ({data.contributing_models}) - {data.contributing_models === 1 ? 'Hindex' : 'Hindicies'}
                                      </span>
                                      <span
                                        className="text-[9px] font-bold px-1 py-0.5 rounded-full text-white shadow-sm shrink-0"
                                        style={{ backgroundColor: getUnifiedSeverityColor(data.severity) }}
                                      >
                                        {data.severity}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-1.5 mt-1">
                                      <div className="flex-1 bg-white/70 rounded-full h-1 overflow-hidden shadow-inner">
                                        <div
                                          className="h-full rounded-full transition-all duration-500"
                                          style={{
                                            width: `${Math.min(100, data.unified_score * 100)}%`,
                                            backgroundColor: getUnifiedSeverityColor(data.severity),
                                          }}
                                        />
                                      </div>
                                      <span className="text-[10px] font-extrabold text-gray-800 w-10 text-right">
                                        {data.unified_score > 0 ? `${(data.unified_score * 100).toFixed(0)}%` : '—'}
                                      </span>
                                    </div>

                                  </div>
                                </div>
                              );
                                }
                                return null;
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}

                {/* Per-model breakdown (collapsible) */}
                {(prediction.symptom_intensity_risks || prediction.menstrual_risks || prediction.rppg_risks || (prediction.calculation_breakdown?.lab?.disease_scores && Object.keys(prediction.calculation_breakdown.lab.disease_scores).length > 0)) && (
                  <div>
                    <button
                      onClick={() => setShowModelDetail(!showModelDetail)}
                      className="flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl font-bold text-lg text-white transition-all duration-200 hover:shadow-lg active:scale-[0.98]"
                      style={{
                        background: showModelDetail
                          ? 'linear-gradient(135deg, #00897B 0%, #00695C 100%)'
                          : 'linear-gradient(135deg, #00897B 0%, #26A69A 100%)',
                      }}
                    >
                      {showModelDetail ? <ChevronUp className="w-6 h-6" /> : <ChevronDown className="w-6 h-6" />}
                      <span className="tracking-wide">
                        {showModelDetail ? 'Hide' : 'Click to check'} Downstream Health Conditions Breakdown
                      </span>
                      <Info className="w-5 h-5 opacity-70" />
                    </button>

                    {showModelDetail && (
                      <div className="space-y-5 mt-4">
                        {/* 1. Symptom Intensity */}
                        {prediction.symptom_intensity_risks && (
                          <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
                            <div className="flex items-center gap-2 mb-3">
                              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-teal-100">
                                <ClipboardCheck className="w-5 h-5 text-teal-600" />
                              </div>
                              <p className="text-base font-bold text-gray-900">Symptom Intensity</p>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                              {Object.entries(prediction.symptom_intensity_risks).map(([key, value]) => (
                                <div key={key} className="text-center p-3 bg-teal-50 rounded-xl border border-teal-100">
                                  <div className="font-semibold text-gray-700 text-xs line-clamp-2 leading-tight">{diseaseDisplayName(key)}</div>
                                  <div className="text-teal-700 font-extrabold text-base mt-1">{(value * 100).toFixed(0)}%</div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* 2. Menstrual Health (female only) */}
                        {!isMale && prediction.menstrual_risks && (
                          <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
                            <div className="flex items-center gap-2 mb-3">
                              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-purple-100">
                                <Stethoscope className="w-5 h-5 text-purple-600" />
                              </div>
                              <p className="text-base font-bold text-gray-900">Menstrual Health</p>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                              {Object.entries(prediction.menstrual_risks).map(([key, value]) => (
                                <div key={key} className="text-center p-3 bg-purple-50 rounded-xl border border-purple-100">
                                  <div className="font-semibold text-gray-700 text-xs line-clamp-2 leading-tight">{diseaseDisplayName(key)}</div>
                                  <div className="text-purple-700 font-extrabold text-base mt-1">{(value * 100).toFixed(0)}%</div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* 3. rPPG Camera */}
                        {prediction.rppg_risks && (
                          <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
                            <div className="flex items-center gap-2 mb-3">
                              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-blue-100">
                                <Camera className="w-5 h-5 text-blue-600" />
                              </div>
                              <p className="text-base font-bold text-gray-900">rPPG / Heart Rate Variability</p>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                              <div className="p-4 bg-blue-50 rounded-xl text-center border border-blue-100">
                                <div className="flex items-center justify-center gap-1.5 mb-1">
                                  <Heart className="w-4 h-4 text-red-500" />
                                  <span className="text-sm font-bold text-gray-800">Cardiovascular Disease</span>
                                </div>
                                <div className="font-extrabold text-lg text-blue-700">
                                  {prediction.rppg_status?.metabolic_cardio?.status === 'pending'
                                    ? `${prediction.rppg_status?.metabolic_cardio?.current_span_days ?? 0}/${prediction.rppg_status?.metabolic_cardio?.required_span_days ?? 30} days`
                                    : prediction.rppg_risks.metabolic?.CVD != null
                                      ? `${(prediction.rppg_risks.metabolic.CVD * 100).toFixed(0)}%`
                                      : '—'}
                                </div>
                              </div>
                              <div className="p-4 bg-blue-50 rounded-xl text-center border border-blue-100">
                                <div className="flex items-center justify-center gap-1.5 mb-1">
                                  <Droplets className="w-4 h-4 text-blue-500" />
                                  <span className="text-sm font-bold text-gray-800">Type 2 Diabetes</span>
                                </div>
                                <div className="font-extrabold text-lg text-blue-700">
                                  {prediction.rppg_status?.metabolic_cardio?.status === 'pending'
                                    ? `${prediction.rppg_status?.metabolic_cardio?.current_span_days ?? 0}/${prediction.rppg_status?.metabolic_cardio?.required_span_days ?? 30} days`
                                    : prediction.rppg_risks.metabolic?.T2D != null
                                      ? `${(prediction.rppg_risks.metabolic.T2D * 100).toFixed(0)}%`
                                      : '—'}
                                </div>
                              </div>
                              <div className="p-4 bg-indigo-50 rounded-xl text-center border border-indigo-100">
                                <div className="flex items-center justify-center gap-1.5 mb-1">
                                  <Brain className="w-4 h-4 text-purple-500" />
                                  <span className="text-sm font-bold text-gray-800">Stress</span>
                                </div>
                                <div className="font-extrabold text-lg text-indigo-700">
                                  {prediction.rppg_status?.stress_reproductive?.status === 'pending'
                                    ? `${prediction.rppg_status.stress_reproductive.current_span_days ?? 0}/${prediction.rppg_status.stress_reproductive.required_span_days ?? 7}d`
                                    : `${((prediction.rppg_risks.reproductive?.Stress || 0) * 100).toFixed(0)}%`}
                                </div>
                              </div>
                              {!isMale && (
                              <div className="p-4 bg-indigo-50 rounded-xl text-center border border-indigo-100">
                                <div className="flex items-center justify-center gap-1.5 mb-1">
                                  <Target className="w-4 h-4 text-cyan-500" />
                                  <span className="text-sm font-bold text-gray-800">Infertility</span>
                                </div>
                                <div className="font-extrabold text-lg text-indigo-700">
                                  {prediction.rppg_status?.stress_reproductive?.status === 'pending'
                                    ? `${prediction.rppg_status.stress_reproductive.current_span_days ?? 0}/${prediction.rppg_status.stress_reproductive.required_span_days ?? 7}d`
                                    : `${((prediction.rppg_risks.reproductive?.Infertility || 0) * 100).toFixed(0)}%`}
                                </div>
                              </div>
                              )}
                            </div>
                          </div>
                        )}

                        {/* 4. rPPG V8 Camera */}
                        <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
                          <div className="flex items-center gap-2 mb-3">
                            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-sky-100">
                              <Camera className="w-5 h-5 text-sky-600" />
                            </div>
                            <p className="text-base font-bold text-gray-900">rPPG / HRV Passive Sensing</p>
                            {prediction.rppg_v8_n_sessions != null && (
                              <span className="ml-auto text-xs font-medium text-sky-600 bg-sky-50 px-2 py-0.5 rounded-full">
                                {prediction.rppg_v8_n_sessions} session{prediction.rppg_v8_n_sessions !== 1 ? 's' : ''}
                              </span>
                            )}
                          </div>
                          {prediction.rppg_v8_risks && Object.keys(prediction.rppg_v8_risks).filter(k => k !== '_meta').length > 0 ? (
                            <div className="grid grid-cols-2 gap-3">
                              {Object.entries(prediction.rppg_v8_risks)
                                .filter(([key]) => key !== '_meta')
                                .map(([key, entry]) => {
                                  const rawScore = entry.raw_score ?? 0;
                                  const severity = entry.severity || '';
                                  const isWellness = ['Sleep_Quality', 'Focus_Memory', 'Mental_Wellness', 'Mood_Score'].includes(key);
                                  const borderColor = isWellness
                                    ? rawScore >= 80 ? 'border-emerald-200' :
                                      rawScore >= 60 ? 'border-blue-200' :
                                      rawScore >= 40 ? 'border-amber-200' : 'border-red-200'
                                    : rawScore >= 60 ? 'border-red-200' :
                                      rawScore >= 40 ? 'border-orange-200' :
                                      rawScore >= 20 ? 'border-amber-200' : 'border-emerald-200';
                                  const bgColor = isWellness
                                    ? rawScore >= 80 ? 'bg-emerald-50' :
                                      rawScore >= 60 ? 'bg-blue-50' :
                                      rawScore >= 40 ? 'bg-amber-50' : 'bg-red-50'
                                    : rawScore >= 60 ? 'bg-red-50' :
                                      rawScore >= 40 ? 'bg-orange-50' :
                                      rawScore >= 20 ? 'bg-amber-50' : 'bg-emerald-50';
                                  const textColor = isWellness
                                    ? rawScore >= 80 ? 'text-emerald-700' :
                                      rawScore >= 60 ? 'text-blue-700' :
                                      rawScore >= 40 ? 'text-amber-700' : 'text-red-700'
                                    : rawScore >= 60 ? 'text-red-700' :
                                      rawScore >= 40 ? 'text-orange-700' :
                                      rawScore >= 20 ? 'text-amber-700' : 'text-emerald-700';
                                  return (
                                    <div key={key} className={`p-3 rounded-xl text-center border ${bgColor} ${borderColor}`}>
                                      <div className="text-sm font-bold text-gray-800">{diseaseDisplayName(key)}</div>
                                      <div className={`font-extrabold text-lg mt-1 ${textColor}`}>
                                        {rawScore.toFixed(2)}%
                                      </div>
                                      {severity && <div className="text-xs font-medium text-gray-500 mt-0.5">{severity}</div>}
                                    </div>
                                  );
                                })}
                            </div>
                          ) : (
                            <div className="text-center py-4 px-4 bg-sky-50 rounded-xl border border-sky-100">
                              <p className="text-sm font-semibold text-sky-700">No rPPG V8 data yet</p>
                              <p className="text-xs text-sky-600 mt-1">Capture an rPPG V8 session from the Tools page to see your advanced camera-based predictions</p>
                            </div>
                          )}
                        </div>

                        {/* 5. Mood Analysis */}
                        {prediction.rppg_risks?.mood && (
                          <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
                            <div className="flex items-center gap-2 mb-3">
                              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-violet-100">
                                <Brain className="w-5 h-5 text-violet-600" />
                              </div>
                              <p className="text-base font-bold text-gray-900">Mood Analysis</p>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                              {Object.entries(prediction.rppg_risks.mood).slice(0, 3).map(([key, value]) => (
                                <div key={key} className="text-center p-3 bg-violet-50 rounded-xl border border-violet-100">
                                  <div className="font-semibold text-gray-700 text-xs line-clamp-2 leading-tight">{diseaseDisplayName(key)}</div>
                                  <div className="text-violet-700 font-extrabold text-lg mt-1">{(value * 100).toFixed(0)}%</div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* 6. Lab Uploads — disease-mapped scores from the latest interpreted panel */}
                        {(() => {
                          const lab = prediction.calculation_breakdown?.lab;
                          const diseaseScores = lab?.disease_scores || {};
                          const diseaseKeys = Object.keys(diseaseScores);
                          if (!lab || diseaseKeys.length === 0) return null;
                          return (
                            <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
                              <div className="flex items-center gap-2 mb-3">
                                <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-100">
                                  <FlaskConical className="w-5 h-5 text-emerald-600" />
                                </div>
                                <p className="text-base font-bold text-gray-900">Lab Uploads</p>
                                {lab.result_date && (
                                  <span className="ml-auto text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                                    {new Date(`${lab.result_date}T00:00:00`).toLocaleDateString()}
                                  </span>
                                )}
                              </div>
                              <div className="grid grid-cols-2 gap-3">
                                {diseaseKeys.map((key) => (
                                  <div key={key} className="text-center p-3 bg-emerald-50 rounded-xl border border-emerald-100">
                                    <div className="font-semibold text-gray-700 text-xs line-clamp-2 leading-tight">{diseaseDisplayName(key)}</div>
                                    <div className="text-emerald-700 font-extrabold text-base mt-1">
                                      {((diseaseScores[key] ?? 0) * 100).toFixed(0)}%
                                    </div>
                                  </div>
                                ))}
                              </div>
                              {lab.findings && lab.findings.length > 0 && (
                                <p className="text-xs text-gray-500 mt-3 leading-relaxed">
                                  Based on {lab.analytes ?? '—'} analytes: {lab.findings.map((f) => f.name).join(', ')}.
                                  {lab.rules_version ? ` Rules v${lab.rules_version}.` : ''}
                                </p>
                              )}
                            </div>
                          );
                        })()}
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
              </>
            )}

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="grid grid-cols-1 gap-3"
            >
              <div className="bg-white rounded-xl border border-gray-200 p-5 flex items-center gap-4">
                <CompletenessRing percent={completenessPct} missing={missingCount} />
                <div>
                  <p className="text-sm text-gray-600 font-medium">Data</p>
                  <p className="font-display font-bold text-gray-900 text-lg">Completeness</p>
                  <p className="text-sm text-gray-600 mt-1">
                    {completenessPct >= 100
                      ? 'All data complete ✓'
                      : `${missingCount} missing inputs`}
                  </p>
                </div>
              </div>
              <div className="bg-white rounded-xl border border-gray-200 p-5">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Activity className="h-5 w-5" style={{ color: TEAL_PRIMARY }} />
                    <p className="text-sm text-teal-700 font-bold">Check-in Streak</p>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-bold font-display text-amber-500">{streakDays}</span>
                    <span className="text-2xl font-bold text-black-900">/30</span>
                    <span className="text-lg text-black-500">days</span>
                  </div>
                </div>
                <div className="grid grid-cols-8 gap-x-1 gap-y-3 mt-3">
                  {Array.from({ length: 30 }, (_, i) => i + 1).map((d) => (
                    <div
                      key={d}
                      className="h-2 rounded-full"
                      style={d <= streakDays ? { backgroundColor: TEAL_PRIMARY } : { backgroundColor: '#b4bac6' }}
                    />
                  ))}
                </div>
              </div>
            </motion.div>
          </>
        )}

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <h3 className="font-display font-bold text-gray-900 mb-3 text-lg">Quick Actions</h3>
          <div className="space-y-3">
            {quickActions.map((action, i) => (
              <motion.button
                key={action.title}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 + i * 0.08 }}
                onClick={() => {
                  if (action.locked) {
                    toast({ title: action.route.includes('morning') ? "Morning check-in is open from 5:00 AM to 12:00 PM" : "Evening check-in is open from 12:00 PM to 11:59 PM" });
                    return;
                  }
                  navigate(action.route);
                }}
                className={`w-full flex items-center gap-4 p-4 rounded-xl border hover:shadow-md transition-all group text-left ${action.bgTint ?? 'bg-white border-gray-200'}`}
              >
                <div className={`h-12 w-12 rounded-xl ${action.gradient} flex items-center justify-center shrink-0`}>
                  <action.icon className="h-6 w-6 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-display font-bold text-gray-900 text-base">{action.title}</p>
                    {'dotColor' in action && (
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: action.dotColor }} />
                    )}
                    {action.urgent && !('dotColor' in action) && (
                      <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                    )}
                  </div>
                  <p className="text-sm text-gray-600 mt-0.5">{action.subtitle}</p>
                </div>
                <ChevronRight className="h-5 w-5 text-gray-400 group-hover:text-gray-600 transition-colors" />
              </motion.button>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-white rounded-2xl border border-gray-200 p-5"
        >
          <h3 className="font-display font-bold text-gray-900 mb-4 text-lg">Today's Summary</h3>

          <div className="grid grid-cols-3 gap-3">
            <MetricCard
              icon={Heart}
              value={todayHrv !== null ? todayHrv.toFixed(0) : null}
              label="HRV"
              severity={todayHrv !== null ? getHrvLabel(todayHrv) : null}
              iconColor="text-teal-500"
            />
            <MetricCard
              icon={Sun}
              value={moodDisplayValence != null ? Number(moodDisplayValence).toFixed(0) : null}
              label="Mood"
              severity={moodDisplayLabel}
              iconColor="text-purple-500"
            />
            <MetricCard
              icon={TrendingUp}
              value={fatigueDisplay != null ? Number(fatigueDisplay).toFixed(0) : morningComplete ? '✓' : null}
              label="Fatigue"
              severity={fatigueDisplay != null ? getFatigueLabel(Number(fatigueDisplay)) : null}
              iconColor="text-amber-500"
            />
            <MetricCard
              icon={Droplets}
              value={prediction?.unified_disease_scores?.T2D ? (prediction.unified_disease_scores.T2D.unified_score * 100).toFixed(0) : null}
              label="Type 2 Diabetes"
              severity={prediction?.unified_disease_scores?.T2D?.severity || null}
            />
            <MetricCard
              icon={HeartPulse}
              value={prediction?.unified_disease_scores?.CVD ? (prediction.unified_disease_scores.CVD.unified_score * 100).toFixed(0) : null}
              label="Cardiovascular"
              severity={prediction?.unified_disease_scores?.CVD?.severity || null}
            />
            <MetricCard
              icon={Brain}
              value={prediction?.unified_disease_scores?.ChronicStress ? (prediction.unified_disease_scores.ChronicStress.unified_score * 100).toFixed(0) : chronicStressMood.value ?? (todaySummary?.mood_chronic_stress ? (todaySummary.mood_chronic_stress * 100).toFixed(0) : null)}
              label="Chronic Stress"
              severity={prediction?.unified_disease_scores?.ChronicStress?.severity || chronicStressMood.severity || (todaySummary?.mood_chronic_stress ? getRiskSeverityLabel(todaySummary.mood_chronic_stress) : null)}
            />
            {isMale ? (
              <MetricCard
                icon={Activity}
                value={prediction?.unified_disease_scores?.HeartFailure ? (prediction.unified_disease_scores.HeartFailure.unified_score * 100).toFixed(0) : null}
                label="Heart Failure"
                severity={prediction?.unified_disease_scores?.HeartFailure?.severity || null}
              />
            ) : (
              <MetricCard
                icon={Target}
                value={prediction?.unified_disease_scores?.Infertility ? (prediction.unified_disease_scores.Infertility.unified_score * 100).toFixed(0) : null}
                label="Infertility"
                severity={prediction?.unified_disease_scores?.Infertility?.severity || null}
              />
            )}
            <MetricCard
              icon={Frown}
              value={prediction?.unified_disease_scores?.Depression ? (prediction.unified_disease_scores.Depression.unified_score * 100).toFixed(0) : depressionMood.value}
              label="Depression"
              severity={prediction?.unified_disease_scores?.Depression?.severity || depressionMood.severity}
            />
          </div>

          {/* Morning/Evening Check-in Status — mirrors mobile _StatusPill:
              complete→Done, partial→Partial, missed→Missed, else Pending */}
          <div className="flex flex-wrap gap-2">
            {([
              { label: 'Morning', status: todayData?.morning_status },
              { label: 'Evening', status: todayData?.evening_status },
            ] as const).map(({ label, status }) => {
              const done = status === 'complete';
              const partial = status === 'partial' || status === 'in_progress';
              const missed = status === 'missed';
              const cls = done
                ? 'bg-green-100 text-green-800'
                : partial
                  ? 'bg-blue-100 text-blue-800'
                  : missed
                    ? 'bg-red-100 text-red-800'
                    : 'bg-amber-100 text-amber-800';
              const dot = done ? 'bg-green-500' : partial ? 'bg-blue-500' : missed ? 'bg-red-500' : 'bg-amber-500';
              const text = done ? 'Done' : partial ? 'Partial' : missed ? 'Missed' : 'Pending';
              return (
                <span key={label} className={`flex items-center gap-1.5 text-sm ${cls} px-3 py-1.5 rounded-full font-semibold`}>
                  <span className={`h-2 w-2 rounded-full ${dot}`} />{label}: {text}
                </span>
              );
            })}
          </div>

          {!morningComplete && (
            <div className="mt-4 flex items-center gap-2 p-3 rounded-lg bg-amber-50 border border-amber-200">
              <AlertCircle className="h-5 w-5 text-amber-600 shrink-0" />
              <p className="text-sm text-amber-800 font-medium">
                Complete your morning check-in to update today's data.
              </p>
            </div>
          )}

          {bothComplete && currentHour >= 17 && !prediction && (
            <div className="mt-4 flex items-center gap-2 p-3 rounded-lg bg-teal-50 border border-teal-200">
              <Activity className="h-5 w-5 text-teal-600 shrink-0" />
              <p className="text-sm text-teal-800 font-medium">
                Complete your evening check-in to unlock today's risk prediction.
              </p>
            </div>
          )}
        </motion.div>
      </div>

      <nav className="sticky bottom-0 z-20 bg-white/95 backdrop-blur-lg border-t border-gray-200 px-1 sm:px-6 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <div className="flex justify-around max-w-4xl mx-auto">
          {navItems.map((item) => (
            <button
              key={item.label}
              onClick={() => navigate(item.route)}
              className={`flex flex-col items-center gap-1 px-1.5 sm:px-3 py-1.5 rounded-xl transition-all duration-150 min-w-0 flex-1 sm:flex-none ${
                item.active
                  ? "text-teal-800 bg-teal-100/70"
                  : "text-gray-600 hover:text-teal-800 hover:bg-teal-100"
              }`}
            >
              <item.icon className="h-5 w-5 sm:h-6 sm:w-6" />
              <span className="text-[10px] sm:text-xs font-display font-extrabold leading-tight">{item.label}</span>
              {item.active && <div className="h-0.5 w-4 rounded-full" style={{ backgroundColor: TEAL_PRIMARY }} />}
            </button>
          ))}
        </div>
      </nav>

      <DailyTipPopup />
      <NotificationPanel
        isOpen={isNotificationPanelOpen}
        onClose={() => setIsNotificationPanelOpen(false)}
      />
    </div>
  );
};

export default DashboardScreen;

