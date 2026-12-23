import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { useNavigate, useLocation } from "react-router-dom";
import { ArrowLeft, Scissors, ChevronRight, Check, Clock, Activity } from "lucide-react";
import apiClient from "@/services/apiClient";
import { useUserGender } from "@/hooks/useUserGender";
import {
  latestToolDoneAtMs,
  dayWindowTimeLeftMs,
  markToolDoneAt,
  formatTimeRemaining,
} from "@/utils/weekUtils";

interface TodayStatus {
  mfg_completed?: boolean;
}

interface WeeklyTool {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  icon: React.ElementType;
  route: string;
  gradient: string;
  completed: boolean;
  frequency: string;
}

const TEAL_PRIMARY = '#00897B';

const WeeklyToolsScreen = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [todayStatus, setTodayStatus] = useState<TodayStatus>({});
  // Newest completion timestamp (local cache or server assessed_date) —
  // the 7-day window is computed from it on every render so the countdown
  // ticks down live, same as mobile.
  const [mfgDoneAtMs, setMfgDoneAtMs] = useState<number | null>(null);
  const [tick, setTick] = useState(0);
  const { isMale } = useUserGender();

  const MFG_WINDOW_DAYS = 7;

  const loadWeeklyStatus = useCallback(async () => {
    // Canonical endpoint — same one mobile prefers (mfg is a legacy alias).
    let serverAt: string | null = null;
    try {
      const res = await apiClient.get('/checkin/hair-pattern/');
      const mfgData = res?.data?.data ?? res?.data ?? {};
      serverAt = mfgData?.assessed_date
        ?? mfgData?.submitted_at
        ?? mfgData?.created_at
        ?? null;
    } catch {
      // Fall through to the local timestamp below.
    }

    // Newest of local completion stamp and server record wins — a submit
    // on mobile shows done here, and a web submit survives a cold/failed
    // server read via the local stamp.
    const resolvedMs = latestToolDoneAtMs('mfg', serverAt);
    if (resolvedMs != null) {
      const serverMs = serverAt ? Date.parse(serverAt) : NaN;
      if (!Number.isNaN(serverMs) && resolvedMs === serverMs) {
        markToolDoneAt('mfg', new Date(serverMs));
      }
      setMfgDoneAtMs(resolvedMs);
    } else {
      setMfgDoneAtMs(null);
    }

    // Calendar-day window — identical rule to mobile: done until local
    // midnight MFG_WINDOW_DAYS after the submission day.
    const remaining = resolvedMs != null
      ? dayWindowTimeLeftMs(resolvedMs, MFG_WINDOW_DAYS)
      : null;
    setTodayStatus({ mfg_completed: remaining != null });
  }, []);

  useEffect(() => {
    loadWeeklyStatus();
  }, [loadWeeklyStatus]);

  useEffect(() => {
    const handleFocus = () => loadWeeklyStatus();
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [loadWeeklyStatus]);

  useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), 60000);
    return () => clearInterval(interval);
  }, []);

  const getTools = (): WeeklyTool[] => [
    {
      id: "mfg",
      title: "Hirsutism Score",
      subtitle: "Rate hair growth across different areas",
      description: "Score hair growth on 9 areas of your body. Helps track changes linked to your hormonal health.",
      icon: Scissors,
      route: "/weekly-tools/hirsutism",
      gradient: "gradient-clinical",
      completed: todayStatus.mfg_completed === true,
      frequency: "Weekly",
    },
  ];

  const weeklyTools = getTools();
  const completedCount = weeklyTools.filter((t) => t.completed).length;
  const allComplete = weeklyTools.every((t) => t.completed);
  void tick; // re-render each minute so the countdown advances
  const mfgTimeLeftMs =
    mfgDoneAtMs != null ? dayWindowTimeLeftMs(mfgDoneAtMs, MFG_WINDOW_DAYS) : null;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="px-6 pt-8 pb-6" style={{ backgroundColor: TEAL_PRIMARY }}>
        <div className="flex items-center gap-3 mb-1">
          <button
  onClick={() => navigate("/dashboard")}
  className="flex items-center justify-center gap-2 text-white transition duration-200 ease-in-out rounded-full px-3 py-2 hover:bg-white hover:text-green-600 focus:outline-none focus:ring-2 focus:ring-white focus:ring-opacity-50"
>
  <ArrowLeft className="w-5 h-5" />
  <span className="text-xl font-bold font-[var(--font-display)]">
    Weekly Tools
  </span>
</button>
          
        </div>
        <p className="text-white/70 text-sm ml-8">Your once-a-week health check-in</p>
      </div>

      <div className="px-6 py-6 max-w-lg mx-auto">
        {/* Informational Banner */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl border border-gray-200 bg-white p-5 mb-6"
        >
          <div className="flex items-start gap-4">
            <div className="h-12 w-12 rounded-xl gradient-primary flex items-center justify-center shrink-0">
              <Activity className="h-6 w-6 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-base font-bold text-gray-900 font-[var(--font-display)] mb-1">
                Your Weekly Check-in
              </h3>
              <p className="text-xs text-gray-600 leading-relaxed">
                This one only needs doing once a week - It tracks hair growth patterns linked to your hormonal health.
              </p>
            </div>
          </div>
        </motion.div>

        {allComplete && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-xl p-5 mb-6 border-2"
            style={{ backgroundColor: '#F0FFF4', borderColor: '#27AE60' }}
          >
            <h3 className="text-lg font-bold text-[#27AE60] mb-2">All weekly check-ins complete! 🎉</h3>
            <p className="text-sm text-gray-600 mb-4">View your combined mood & cognitive risk analysis</p>
            <button
              onClick={() => navigate('/weekly-tools/results')}
              className="w-full py-3 rounded-lg font-semibold text-white flex items-center justify-center gap-2"
              style={{ backgroundColor: '#27AE60' }}
            >
              View Combined Results
              <ChevronRight className="w-4 h-4" />
            </button>
          </motion.div>
        )}

        <div className="space-y-4">
          {weeklyTools.map((tool, idx) => (
            <motion.button
              key={tool.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              onClick={() => navigate(tool.route)}
              className="w-full rounded-2xl border border-gray-200 bg-white p-5 text-left hover:shadow-md transition-all group"
            >
              <div className="flex items-start gap-4">
                <div
                  className={`h-12 w-12 rounded-xl flex items-center justify-center shrink-0 ${
                    tool.gradient === 'gradient-clinical' ? 'gradient-clinical' : tool.gradient
                  }`}
                >
                  {tool.gradient === 'gradient-clinical' ? (
                    <div className="h-12 w-12 rounded-xl flex items-center justify-center">
                      <Scissors className="h-6 w-6 text-white" />
                    </div>
                  ) : (
                    <tool.icon className="h-6 w-6 text-white" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-base font-bold text-gray-900 font-[var(--font-display)]">
                      {tool.title}
                    </h3>
                    {tool.completed ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-100 text-green-700 text-xs font-medium">
                        Done
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-xs font-medium">
                        Due
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-gray-500 mb-2">{tool.subtitle}</p>
                  <p className="text-xs text-gray-600 leading-relaxed">
                    {tool.description}
                  </p>
                  {tool.completed && mfgTimeLeftMs != null && (
                    <p className="text-xs text-green-700 mt-2 font-medium">
                      Available again in {formatTimeRemaining(mfgTimeLeftMs)}
                    </p>
                  )}

                  <div className="flex items-center justify-between mt-3">
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <Clock className="w-3 h-3" />
                      {tool.frequency}
                    </div>
                    <span className="text-xs text-gray-500">
                      {tool.completed ? '1/1 done' : '0/1 done'}
                    </span>
                  </div>
                </div>

                <ChevronRight className="h-5 w-5 text-gray-400 group-hover:text-gray-600 transition-colors shrink-0 mt-1" />
              </div>
            </motion.button>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="mt-6 rounded-xl border border-gray-200 bg-white p-4"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-gray-700">This Week's Progress</span>
            <span className="text-xs text-gray-500">
              {completedCount}/1 completed
            </span>
          </div>
          <div className="flex gap-2">
            {weeklyTools.map((tool) => (
              <div
                key={tool.id}
                className={`flex-1 h-2 rounded-full ${
                  tool.completed ? '' : 'bg-gray-200'
                }`}
                style={tool.completed ? { backgroundColor: TEAL_PRIMARY } : {}}
              />
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default WeeklyToolsScreen;
