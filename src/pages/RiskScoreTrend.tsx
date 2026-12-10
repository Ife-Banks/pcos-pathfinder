import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, TrendingDown, TrendingUp, Minus, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import apiClient from "@/services/apiClient";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine
} from "recharts";

const TEAL_PRIMARY = '#00897B';

interface PredictionRecord {
  id: string;
  risk_score: number;
  risk_tier: string;
  computed_at: string;
  data_completeness_pct?: number;
}

interface ChartDataPoint {
  date: string;
  score: number;
  tier: string;
  index: number;
}

interface WeekData {
  weekStart: Date;
  weekEnd: Date;
  latestPrediction: PredictionRecord;
  weekLabel: string;
  weekNumber: number;
}

const formatDelta = (val: number | null) => {
  if (val === null) return { text: "—", color: "text-gray-400", arrow: null };
  const text = val >= 0 ? `+${val.toFixed(2)}` : val.toFixed(2);
  if (Math.abs(val) < 0.005) return { text, color: "text-gray-500", arrow: null };
  if (val > 0) return { text, color: "#E74C3C", arrow: "↗" };
  return { text, color: TEAL_PRIMARY, arrow: "↘" };
};

const formatDateShort = (isoStr: string) => {
  const date = new Date(isoStr);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

// Get Monday-Sunday week boundaries for a given date
const getWeekBounds = (date: Date): { start: Date; end: Date } => {
  const d = new Date(date); // Create a copy to avoid mutation
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Monday = 1, Sunday = 0
  const start = new Date(d);
  start.setDate(diff);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  return { start, end };
};

// Get week number within a series (for display like "Week 1", "Week 2", etc.)
const getWeekKey = (date: Date): string => {
  const { start } = getWeekBounds(new Date(date));
  return start.toISOString().split('T')[0]; // YYYY-MM-DD of Monday
};

// Format week range for display (e.g., "Nov 10-16")
const formatWeekRange = (start: Date, end: Date): string => {
  const startMonth = start.toLocaleDateString("en-US", { month: "short" });
  const startDay = start.getDate();
  const endDay = end.getDate();
  const endMonth = end.toLocaleDateString("en-US", { month: "short" });
  
  if (startMonth === endMonth) {
    return `${startMonth} ${startDay}-${endDay}`;
  }
  return `${startMonth} ${startDay} - ${endMonth} ${endDay}`;
};

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border-l-2 border-teal-500 shadow-lg rounded-lg p-3 text-sm">
      <p className="text-gray-500 mb-1">{label}</p>
      <p className="font-bold text-gray-900">
        Risk Score : {payload[0].value.toFixed(2)}
      </p>
    </div>
  );
};

const SkeletonCard = () => (
  <div className="bg-white rounded-xl border border-gray-200 p-3 animate-pulse">
    <div className="h-3 bg-gray-200 rounded w-2/3 mx-auto mb-2" />
    <div className="h-6 bg-gray-100 rounded w-4/5 mx-auto" />
  </div>
);

const RiskScoreTrend = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState<PredictionRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data: PredictionRecord[] = [];
      let page = 1;
      let hasNextPage = true;
      while (hasNextPage) {
        // A stalled history request must not leave the whole screen in skeletons forever.
        const res = await apiClient.get(`/predictions/comprehensive/history/?page=${page}&page_size=100`, {
          timeout: 20000,
        });
        const body = res.data;
        if (body.status !== 'success') throw body;
        const records = Array.isArray(body.data) ? body.data : [];
        data.push(...records.map((r: any) => ({
          id: r.id,
          risk_score: Number(r.final_risk_score),
          risk_tier: r.risk_tier ?? "unknown",
          computed_at: r.computed_at,
          data_completeness_pct: r.data_completeness_pct,
        })).filter(record =>
          Number.isFinite(record.risk_score) &&
          !!record.computed_at &&
          Number.isFinite(new Date(record.computed_at).getTime())
        ));
        hasNextPage = Boolean(body.meta?.next);
        // Guard against a malformed pagination response repeatedly returning a next page.
        if (page >= 100 && hasNextPage) {
          throw new Error('Risk history contains too many pages to load at once.');
        }
        page += 1;
      }
      setHistory(data);
    } catch (err: any) {
      if (err?.response?.status === 401 || err?.status === 401) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        navigate('/login');
        return;
      }
      setError(err?.code === 'ECONNABORTED'
        ? 'Loading risk history took too long. Check your connection and try again.'
        : 'Unable to load risk trend data. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  // Sort predictions by date for processing
  const sorted = [...history].sort(
    (a, b) => new Date(a.computed_at).getTime() - new Date(b.computed_at).getTime()
  );

  // Group predictions by week and get latest per week
  const weeklyData = (() => {
    const weekMap = new Map<string, { start: Date; end: Date; predictions: PredictionRecord[] }>();
    
    sorted.forEach(p => {
      const date = new Date(p.computed_at);
      const weekKey = getWeekKey(date);
      const { start, end } = getWeekBounds(date);
      
      if (!weekMap.has(weekKey)) {
        weekMap.set(weekKey, { start, end, predictions: [] });
      }
      weekMap.get(weekKey)!.predictions.push(p);
    });
    
    // Convert to array, sort by week start, get latest prediction per week
    const weeks = Array.from(weekMap.entries())
      .map(([key, data]) => {
        const latestInWeek = data.predictions.reduce((latest, current) => {
          return new Date(current.computed_at) > new Date(latest.computed_at) ? current : latest;
        });
        return {
          weekStart: data.start,
          weekEnd: data.end,
          latestPrediction: latestInWeek,
          weekLabel: formatWeekRange(data.start, data.end),
          weekKey: key,
        };
      })
      .sort((a, b) => a.weekStart.getTime() - b.weekStart.getTime());
    
    // Assign week numbers (1-indexed from oldest to newest)
    return weeks.map((w, i) => ({ ...w, weekNumber: i + 1 }));
  })();

  const latest = weeklyData.length > 0 ? weeklyData[weeklyData.length - 1] : null;
  const previous = weeklyData.length > 1 ? weeklyData[weeklyData.length - 2] : null;
  const oldest = weeklyData.length > 0 ? weeklyData[0] : null;

  const currentScore = latest?.latestPrediction?.risk_score ?? null;
  const vsLastWeek = latest && previous
    ? latest.latestPrediction.risk_score - previous.latestPrediction.risk_score
    : null;
  const eightWeekDelta = latest && oldest
    ? latest.latestPrediction.risk_score - oldest.latestPrediction.risk_score
    : null;

  const currentDelta = formatDelta(vsLastWeek);
  const overallDelta = formatDelta(eightWeekDelta);

  const chartData: ChartDataPoint[] = weeklyData.map((w, i) => ({
    date: w.weekLabel,
    score: w.latestPrediction.risk_score,
    tier: w.latestPrediction.risk_tier,
    index: i,
  }));

  const weekCount = weeklyData.length;
  const subtitle = weekCount === 0
    ? "8-week history"
    : weekCount === 1
    ? "1-week history"
    : `${weekCount}-week history`;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-md border-b border-gray-200 px-4 py-3 flex items-center gap-3">
        <button
          onClick={() => navigate(-1)}
          className="p-1.5 rounded-lg hover:bg-gray-100"
        >
          <ArrowLeft className="w-5 h-5 text-gray-700" />
        </button>
        <div className="flex-1">
          <h1 className="font-display text-lg font-bold text-gray-900">Risk Trend</h1>
          <p className="text-xs text-gray-500">{subtitle}</p>
        </div>
      </header>

      <div className="p-4 space-y-4">
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-center justify-between">
            <span className="text-sm text-red-700">{error}</span>
            <Button size="sm" variant="outline" onClick={fetchHistory}>
              Retry
            </Button>
          </div>
        )}

        {loading && (
          <p className="flex items-center gap-2 text-sm text-gray-600" role="status" aria-live="polite">
            <Loader2 className="h-4 w-4 animate-spin text-teal-700" />
            Loading your risk history…
          </p>
        )}

        <div className="grid grid-cols-3 gap-3">
          {loading ? (
            <>
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
            </>
          ) : (
            <>
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                <Card className="border border-gray-200">
                  <CardContent className="p-3 text-center">
                    <p className="text-xs text-gray-500 mb-1">Current</p>
                    <p className="text-xl font-display font-bold text-gray-900">
                      {currentScore !== null ? currentScore.toFixed(2) : "—"}
                    </p>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
                <Card className="border border-gray-200">
                  <CardContent className="p-3 text-center">
                    <p className="text-xs text-gray-500 mb-1">vs Last Week</p>
                    <div
                      className="flex items-center justify-center gap-0.5"
                      style={{ color: currentDelta.color }}
                    >
                      {currentDelta.arrow === "↗" && <TrendingUp className="w-3.5 h-3.5" />}
                      {currentDelta.arrow === "↘" && <TrendingDown className="w-3.5 h-3.5" />}
                      {currentDelta.arrow === null && vsLastWeek !== null && <Minus className="w-3.5 h-3.5" />}
                      <span className="text-xl font-display font-bold">
                        {currentDelta.text}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
                <Card className="border border-gray-200">
                  <CardContent className="p-3 text-center">
                    <p className="text-xs text-gray-500 mb-1">Since first</p>
                    <div
                      className="flex items-center justify-center gap-0.5"
                      style={{ color: overallDelta.color }}
                    >
                      {overallDelta.arrow === "↗" && <TrendingUp className="w-3.5 h-3.5" />}
                      {overallDelta.arrow === "↘" && <TrendingDown className="w-3.5 h-3.5" />}
                      {overallDelta.arrow === null && eightWeekDelta !== null && <Minus className="w-3.5 h-3.5" />}
                      <span className="text-xl font-display font-bold">
                        {overallDelta.text}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </>
          )}
        </div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <Card className="border border-gray-200">
            <CardContent className="p-4 pt-5">
              {loading ? (
                <div className="h-[220px] bg-gray-100 rounded animate-pulse" />
              ) : weeklyData.length === 0 ? (
                <div className="h-[220px] flex flex-col items-center justify-center text-center px-4">
                  <p className="text-sm text-gray-600 mb-1">
                    Not enough data yet.
                  </p>
                  <p className="text-xs text-gray-400">
                    Complete daily check-ins to build your risk score history.
                  </p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart
                    data={chartData}
                    onMouseMove={(e: any) => {
                      if (e?.activePayloadIndex !== undefined) {
                        setActiveIndex(e.activePayloadIndex);
                      }
                    }}
                    onMouseLeave={() => setActiveIndex(null)}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#E5E7EB"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 11, fill: "#9CA3AF" }}
                      interval={chartData.length > 6 ? 1 : 0}
                    />
                    <YAxis
                      domain={[0, 1]}
                      ticks={[0, 0.25, 0.5, 0.75, 1]}
                      tick={{ fontSize: 11, fill: "#9CA3AF" }}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <ReferenceLine
                      y={0.5}
                      stroke="#F39C12"
                      strokeDasharray="5 5"
                      label={{
                        value: "Moderate",
                        fill: "#F39C12",
                        fontSize: 10,
                        position: "right",
                      }}
                    />
                    <ReferenceLine
                      y={0.75}
                      stroke="#E74C3C"
                      strokeDasharray="5 5"
                      label={{
                        value: "High",
                        fill: "#E74C3C",
                        fontSize: 10,
                        position: "right",
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="score"
                      stroke={TEAL_PRIMARY}
                      strokeWidth={2.5}
                      dot={{
                        fill: TEAL_PRIMARY,
                        strokeWidth: 2,
                        r: activeIndex !== null ? 4 : 5,
                      }}
                      activeDot={{
                        r: 7,
                        fill: "#FFFFFF",
                        stroke: TEAL_PRIMARY,
                        strokeWidth: 3,
                      }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </motion.div>

        <div>
          <h2 className="font-display font-semibold text-xs text-gray-400 uppercase tracking-wider mb-3">
            Weekly Changes
          </h2>
          <div className="space-y-2">
            {loading
              ? [1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="bg-white rounded-xl border border-gray-200 p-3 animate-pulse"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gray-100 rounded-xl" />
                      <div className="flex-1">
                        <div className="h-4 bg-gray-100 rounded w-2/3 mb-1" />
                        <div className="h-3 bg-gray-100 rounded w-1/2" />
                      </div>
                    </div>
                  </div>
                ))
              : weeklyData.length === 0 && !loading ? (
                <p className="text-sm text-gray-400 text-center py-4">
                  No weekly data yet.
                </p>
              ) : (
                [...weeklyData].reverse().map((week, revIdx) => {
                  const originalIdx = weeklyData.length - 1 - revIdx;
                  const prevWeek =
                    originalIdx > 0 ? weeklyData[originalIdx - 1] : null;
                  const delta =
                    prevWeek
                      ? week.latestPrediction.risk_score -
                        prevWeek.latestPrediction.risk_score
                      : null;
                  const formattedDelta = formatDelta(delta);

                  return (
                    <motion.div
                      key={week.weekKey}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.2 + revIdx * 0.04 }}
                      onClick={() => setActiveIndex(originalIdx)}
                      className={`bg-white rounded-xl border border-gray-200 cursor-pointer transition-all ${
                        activeIndex === originalIdx
                          ? "border-teal-400 ring-1 ring-teal-200"
                          : "hover:border-gray-300"
                      }`}
                    >
                      <CardContent className="p-3 flex items-center gap-3">
                        <div
                          className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center"
                          style={
                            activeIndex === originalIdx
                              ? { backgroundColor: TEAL_PRIMARY + "20" }
                              : {}
                          }
                        >
                          <span
                            className="text-xs font-bold font-display"
                            style={
                              activeIndex === originalIdx
                                ? { color: TEAL_PRIMARY }
                                : { color: "#9CA3AF" }
                            }
                          >
                            W{week.weekNumber}
                          </span>
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-semibold text-gray-900">
                            {week.weekLabel}
                          </p>
                          <p className="text-xs text-gray-500">
                            Score: {week.latestPrediction.risk_score.toFixed(2)}
                          </p>
                        </div>
                        {delta !== null ? (
                          <div
                            className="flex items-center gap-0.5"
                            style={{ color: formattedDelta.color }}
                          >
                            {formattedDelta.arrow === "↗" && (
                              <TrendingUp className="w-3.5 h-3.5" />
                            )}
                            {formattedDelta.arrow === "↘" && (
                              <TrendingDown className="w-3.5 h-3.5" />
                            )}
                            {formattedDelta.arrow === null && (
                              <Minus className="w-3.5 h-3.5" />
                            )}
                            <span className="text-sm font-bold font-display">
                              {formattedDelta.text}
                            </span>
                          </div>
                        ) : (
                          <Badge
                            variant="outline"
                            className="text-xs border-gray-300 text-gray-400"
                          >
                            Baseline
                          </Badge>
                        )}
                      </CardContent>
                    </motion.div>
                  );
                })
              )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RiskScoreTrend;
