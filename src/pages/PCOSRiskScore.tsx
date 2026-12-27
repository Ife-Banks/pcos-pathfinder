import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  TrendingUp,
  AlertTriangle,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Info,
  Loader2,
  RefreshCw,
  CheckCircle,
  Circle,
  AlertCircle,
  Scale,
  Activity,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { predictionService, PredictionRecord, SHAPDriver, ComprehensivePrediction } from "@/services/predictionService";
import { settingsService } from "@/services/settingsService";
import {
  expandAbbreviation,
  getUnifiedSeverityColor,
  getUnifiedSeverityBg,
  getDiseaseBorderColor,
  getWellnessColor,
  getWellnessBg,
  getDiseaseIcon,
  WELLNESS_KEYS,
  DISEASE_GROUPS,
} from "@/utils/diseaseDisplay";
import { toast } from "@/hooks/use-toast";

const TEAL = '#00897B';

const DATA_SOURCES = [
  { layer: 'symptom', name: 'Symptom Check-ins', icon: '📋', description: 'Daily check-in data' },
  { layer: 'menstrual', name: 'Menstrual Tracking', icon: '🩺', description: 'Cycle and period data' },
  { layer: 'rppg', name: 'rPPG / HRV', icon: '❤️', description: 'Heart rate variability' },
  { layer: 'rppg_v8', name: 'rPPG V8', icon: '📸', description: 'Camera-based rPPG' },
  { layer: 'mood', name: 'Mood Tracking', icon: '🧠', description: 'Mood assessment data' },
  { layer: 'lab', name: 'Lab Uploads', icon: '🧪', description: 'Interpreted lab panel results' },
];

interface TierConfig {
  max: number;
  label: string;
  tierLabel: string;
  icon: React.ElementType;
  color: string;
  bg: string;
  desc: string;
}

const TRIAGE_TIERS: TierConfig[] = [
  { max: 0.25, label: "Low", tierLabel: "Low Risk", icon: ShieldCheck, color: "#27AE60", bg: "bg-green-100", desc: "Your risk is within normal range" },
  { max: 0.5, label: "Moderate", tierLabel: "Moderate Risk", icon: Shield, color: "#F39C12", bg: "bg-amber-100", desc: "Monitor your symptoms closely" },
  { max: 0.75, label: "High", tierLabel: "High Risk", icon: ShieldAlert, color: "#E74C3C", bg: "bg-orange-100", desc: "Consult healthcare provider" },
  { max: 1.01, label: "Critical", tierLabel: "Critical Risk", icon: AlertTriangle, color: "#C0392B", bg: "bg-red-100", desc: "Seek immediate medical attention" },
];

const PCOSRiskScore = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [prediction, setPrediction] = useState<PredictionRecord | null>(null);
  const [comprehensive, setComprehensive] = useState<ComprehensivePrediction | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showCalculation, setShowCalculation] = useState(false);
  const [isMale, setIsMale] = useState<boolean | null>(null);
  const [isFemale, setIsFemale] = useState(false);

  const safeTierConfig = prediction
    ? (TRIAGE_TIERS.find(t => t.label.toUpperCase() === (prediction.risk_tier ?? '').toUpperCase())
      ?? TRIAGE_TIERS[0])
    : null;

  const fetchComprehensive = useCallback(async () => {
    try {
      const res = await predictionService.getComprehensive();
      const data = res.data;
      setComprehensive(data);
      
      // Also set legacy prediction format for gauge
      setPrediction({
        id: data.id,
        risk_score: data.final_risk_score,
        risk_tier: data.risk_tier,
        computed_at: data.computed_at,
        data_layers_used: data.data_layers_used,
        all_predictions: data.all_predictions,
        shap_drivers: data.shap_drivers,
      });

      localStorage.setItem('latest_prediction_id', data.id);
      localStorage.setItem('latest_risk_tier', data.risk_tier);
      localStorage.setItem('latest_risk_score', String(data.final_risk_score));
    } catch (err: any) {
      if (err?.status !== 404 && err?.response?.status !== 404) {
        console.error('Error fetching comprehensive prediction:', err);
      }
      // Fallback to legacy endpoint
      setComprehensive(null);
      try {
        const res = await predictionService.getPCOSRiskScore();
        setPrediction(res.data);
      } catch (legacyErr) {
        if (err?.status === 401) {
          localStorage.removeItem('access_token');
          localStorage.removeItem('refresh_token');
          navigate('/login');
          return;
        }
        if (err?.status === 404) {
          setPrediction(null);
          setComprehensive(null);
        } else {
          setError('Unable to load data. Please try again.');
        }
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [navigate]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await predictionService.triggerComprehensive();
      await fetchComprehensive();
      toast({ title: 'Success', description: 'Risk assessment updated.' });
    } catch (err) {
      toast({ title: 'Error', description: 'Failed to refresh. Please try again.', variant: 'destructive' });
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchComprehensive();
    settingsService.getProfile()
      .then(res => {
        const gender = (res.data?.gender || '').trim().toLowerCase();
        setIsMale(gender === 'male' ? true : gender === 'female' ? false : null);
        setIsFemale(gender === 'female');
      })
      .catch(() => { setIsMale(null); setIsFemale(false); });
  }, [fetchComprehensive]);

  const score = prediction?.risk_score ?? 0;
  const scoreName = isMale === null ? '' : isMale ? 'MAMH' : 'PMOS';
  const scoreTitle = scoreName ? `${scoreName} Risk Score` : '';
  const needleAngle = -90 + score * 180;

  const drivers = prediction?.shap_drivers ?? [];
  const sortedDrivers = [...drivers].sort((a, b) => Math.abs(b.shap_value) - Math.abs(a.shap_value));
  const maxShap = Math.max(...drivers.map(d => Math.abs(d.shap_value)), 0.01);
  const sourceDefinitions = new Map(DATA_SOURCES.map(source => [source.layer, source]));
  for (const source of comprehensive?.data_sources ?? []) {
    sourceDefinitions.set(source.layer, source);
  }
  const receivedLayers = new Set(comprehensive?.data_layers_used ?? prediction?.data_layers_used ?? []);
  for (const source of comprehensive?.data_sources ?? []) {
    if (source.active === true) receivedLayers.add(source.layer);
    else if (source.active === false) receivedLayers.delete(source.layer);
  }
  const dataSources = [...sourceDefinitions.values()]
    .filter(source => source.layer !== 'menstrual' || isFemale);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100">
        <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-md border-b border-gray-300 px-4 py-3 flex items-center gap-3">
          <button className="p-1.5 rounded-lg hover:bg-teal-700 hover:text-white flex items-center gap-1">
            <ArrowLeft className="w-5 h-5 text-gray-700 hover:text-teal-600" /> back
          </button>
          <div>
            <h1 className="font-display text-lg font-bold text-gray-900">{scoreTitle}</h1>
            <p className="text-sm font-black text-gray-900">AI-powered assessment</p>
          </div>
        </header>
        <div className="p-4 space-y-4">
          <div className="bg-white rounded-2xl border border-gray-300 p-6 animate-pulse">
            <div className="flex flex-col items-center">
              <div className="w-56 h-32 bg-gray-200 rounded-full" />
              <div className="h-8 bg-gray-200 rounded w-24 mt-4" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!prediction) {
    return (
      <div className="min-h-screen bg-gray-100">
        <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-md border-b border-gray-300 px-4 py-3 flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="p-1.5 rounded-lg hover:bg-teal-700 hover:text-white flex items-center gap-1">
            <ArrowLeft className="w-5 h-5 text-gray-700 hover:text-teal-600" /> back
          </button>
          <div>
            <h1 className="font-display text-lg font-bold text-gray-900">{scoreTitle}</h1>
            <p className="text-xs font-medium text-gray-900">AI-powered assessment</p>
          </div>
        </header>
        <div className="p-4 flex flex-col items-center justify-center min-h-[60vh] text-center">
          <div className="text-6xl mb-4">📊</div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">No Score Yet</h2>
          <p className="text-sm font-medium text-gray-900 max-w-xs">
            Complete your daily check-ins to generate your first {scoreName ? `${scoreName} ` : ''}risk score.
          </p>
          <Button
            onClick={() => navigate('/dashboard')}
            className="mt-6 rounded-xl text-white"
            style={{ backgroundColor: TEAL }}
          >
            Go to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  const TierIcon = safeTierConfig!.icon;

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-md border-b border-gray-300 px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="p-1.5 rounded-lg hover:bg-teal-700 hover:text-white flex items-center gap-1">
          <ArrowLeft className="w-5 h-5 text-gray-700 hover:text-teal-600" /> back
        </button>
        <div className="flex-1">
          <h1 className="font-display text-lg font-bold text-gray-900">{scoreTitle}</h1>
          <p className="text-xs font-medium text-gray-900">AI-powered assessment</p>
        </div>
        <button onClick={handleRefresh} disabled={refreshing} className="p-1.5 rounded-lg hover:bg-gray-200">
          <RefreshCw className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`} style={{ color: TEAL }} />
        </button>
        <button onClick={() => navigate("/risk-trend")} className="p-1.5 rounded-lg hover:bg-gray-200">
          <TrendingUp className="w-5 h-5" style={{ color: TEAL }} />
        </button>
      </header>

      <div className="p-4 space-y-4">
        {/* Data Sources Section */}
        {prediction && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="border border-gray-300">
              <CardContent className="pt-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-gray-700">Data Sources</h3>
                  {comprehensive && (
                    <span className="text-xs font-medium text-gray-900">{comprehensive.data_completeness_pct}% complete</span>
                  )}
                </div>
                <div className="space-y-2">
                  {dataSources.map((source) => {
                    const received = receivedLayers.has(source.layer);
                    return (
                      <div key={source.layer} className="flex items-center gap-2">
                        <span className="text-base" aria-hidden="true">{source.icon}</span>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium text-gray-800">{source.name}</p>
                          <p className="text-[10px] font-medium text-gray-900">{source.description}</p>
                        </div>
                        <span role="img" aria-label={received ? 'Data received' : 'Data not available in this assessment'}>
                          {received
                            ? <CheckCircle className="w-5 h-5 text-green-600" aria-hidden="true" />
                            : <Circle className="w-5 h-5 text-gray-400" aria-hidden="true" />}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Clinical Flags Section */}
        {comprehensive?.clinical_flags && comprehensive.clinical_flags.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <Card className="border-amber-200 bg-amber-50">
              <CardContent className="pt-4">
                <h3 className="text-sm font-semibold text-amber-800 mb-2">Clinical Indicators</h3>
                <div className="space-y-2">
                  {comprehensive.clinical_flags.map((flag) => (
                    <div key={flag.flag} className="flex items-start gap-2">
                      <AlertCircle className={`w-4 h-4 mt-0.5 ${flag.severity === 'high' ? 'text-red-500' : 'text-amber-500'}`} />
                      <div>
                        <p className="text-xs font-medium text-amber-900">{flag.label}</p>
                        <p className="text-[10px] text-amber-700">{flag.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-center justify-between">
            <span className="text-sm text-red-700">{error}</span>
            <Button size="sm" variant="outline" onClick={fetchComprehensive}>Retry</Button>
          </div>
        )}

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="overflow-hidden border border-gray-300">
            <CardContent className="pt-6 pb-4 flex flex-col items-center">
              <div className="relative w-56 h-32">
                <svg viewBox="0 0 200 110" className="w-full h-full">
                  <path d="M 20 100 A 80 80 0 0 1 60 32" fill="none" stroke="#27AE60" strokeWidth="14" strokeLinecap="round" />
                  <path d="M 60 32 A 80 80 0 0 1 100 20" fill="none" stroke="#F39C12" strokeWidth="14" />
                  <path d="M 100 20 A 80 80 0 0 1 140 32" fill="none" stroke="#E67E22" strokeWidth="14" />
                  <path d="M 140 32 A 80 80 0 0 1 180 100" fill="none" stroke="#E74C3C" strokeWidth="14" strokeLinecap="round" />
                  <motion.line
                    x1="100" y1="100" x2="100" y2="35"
                    stroke="#1F2937" strokeWidth="3" strokeLinecap="round"
                    initial={{ rotate: -90 }}
                    animate={{ rotate: needleAngle }}
                    transition={{ type: "spring", stiffness: 40, damping: 12, delay: 0.3 }}
                    style={{ transformOrigin: "100px 100px" }}
                  />
                  <circle cx="100" cy="100" r="6" fill="#1F2937" />
                </svg>
              </div>

              <motion.div
                className="text-center -mt-2"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.6 }}
              >
                <p className="text-4xl font-display font-bold text-gray-900">{score.toFixed(2)} <span className="text-xl font-black text-gray-800">/ 1.00</span></p>
                <div className="flex items-center justify-center gap-2 mt-1.5">
                  <TierIcon className="w-4 h-4" style={{ color: safeTierConfig.color }} />
                  <Badge className="border-0 font-display font-semibold text-white" style={{ backgroundColor: safeTierConfig.bg }}>
                    {safeTierConfig.tierLabel}
                  </Badge>
                </div>
                <p className="text-sm font-medium text-gray-900 mt-1">{safeTierConfig.desc}</p>
              </motion.div>
            </CardContent>
          </Card>
        </motion.div>

        {/* PCOS-Specific Score */}
        {scoreName && comprehensive?.pcos_specific_score !== undefined && comprehensive?.pcos_specific_score !== null && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
            <Card className="border-teal-200 bg-teal-50">
              <CardContent className="pt-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-teal-800">{scoreName}-Specific Score</h3>
                    <p className="text-xs text-teal-600">Weighted ensemble with clinical adjustments</p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-teal-700">{(comprehensive.pcos_specific_score * 100).toFixed(0)}%</p>
                    <p className="text-xs text-teal-500">{TRIAGE_TIERS.find(t => comprehensive.pcos_specific_score < t.max)?.tierLabel || 'Critical'}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Downstream Diseases Risk Prediction — Unified */}
        {comprehensive && (comprehensive.unified_disease_scores || comprehensive.all_predictions?.rppg_v8) && (() => {
          const scores = comprehensive.unified_disease_scores || {};
          const v8wellness = comprehensive.all_predictions?.rppg_v8 || {};
          return (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
              <Card className="border border-gray-300">
                <CardContent className="pt-4">
                  <h3 className="font-display font-extrabold text-gray-900 mb-4 text-xl flex items-center gap-2">
                    <AlertCircle className="w-6 h-6 text-teal-600" />
                    Downstream Diseases Risk Prediction
                  </h3>
                  <div className="mb-5 space-y-6">
                    {DISEASE_GROUPS.map(group => {
                      const items = group.keys.filter(k => scores[k] || v8wellness[k]).map(k => ({ key: k, data: scores[k], w: v8wellness[k] }));
                      if (items.length === 0) return null;
                      return (
                        <div key={group.title}>
                          <h4 className="text-sm font-extrabold text-gray-800 uppercase tracking-wider mb-3">{group.title}</h4>
                          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                            {items.map(({ key, data, w }) => {
                              if (w) {
                                const score = w.raw_score ?? (w.risk_score != null ? w.risk_score * 100 : null);
                                const sev = w.severity || 'Moderate';
                                return (
                                  <div
                                    key={key}
                                    className="flex items-center gap-2 p-3 rounded-xl border-l-4 shadow-sm"
                                    style={{
                                      backgroundColor: getWellnessBg(sev),
                                      borderLeftColor: getWellnessColor(sev),
                                    }}
                                  >
                                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-white/80 shadow-sm shrink-0">
                                      {getDiseaseIcon(key, getWellnessColor(sev))}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-center gap-1.5">
                                        <span className="text-xs font-bold text-gray-900 truncate">{expandAbbreviation(key, isMale === true)}</span>
                                        <span
                                          className="text-[10px] font-bold px-1.5 py-0.5 rounded-full text-white shadow-sm shrink-0"
                                          style={{ backgroundColor: getWellnessColor(sev) }}
                                        >
                                          {sev}
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-1.5 mt-1">
                                        <div className="flex-1 bg-white/70 rounded-full h-1.5 overflow-hidden shadow-inner">
                                          <div
                                            className="h-full rounded-full transition-all duration-500"
                                            style={{ width: `${Math.min(100, score ?? 0)}%`, backgroundColor: getWellnessColor(sev) }}
                                          />
                                        </div>
                                        <span className="text-xs font-extrabold text-gray-800 w-10 text-right">
                                          {score != null ? `${score.toFixed(0)}%` : '—'}
                                        </span>
                                      </div>
                                      <div className="mt-1">
                                        <span className="text-[9px] font-semibold text-gray-500 bg-white/70 px-1.5 py-0.5 rounded-full">
                                          1 Health Index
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
                                    className="flex items-center gap-2 p-3 rounded-xl border-l-4 shadow-sm"
                                    style={{
                                      backgroundColor: getUnifiedSeverityBg(data.severity),
                                      borderLeftColor: getDiseaseBorderColor(data.severity),
                                    }}
                                  >
                                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-white/80 shadow-sm shrink-0">
                                      {getDiseaseIcon(key, getUnifiedSeverityColor(data.severity))}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-center gap-1.5">
                                        <span className="text-xs font-bold text-gray-900 truncate">{expandAbbreviation(key, isMale === true)}</span>
                                        <span
                                          className="text-[10px] font-bold px-1.5 py-0.5 rounded-full text-white shadow-sm shrink-0"
                                          style={{ backgroundColor: getUnifiedSeverityColor(data.severity) }}
                                        >
                                          {data.severity}
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-1.5 mt-1">
                                        <div className="flex-1 bg-white/70 rounded-full h-1.5 overflow-hidden shadow-inner">
                                          <div
                                            className="h-full rounded-full transition-all duration-500"
                                            style={{ width: `${Math.min(100, data.unified_score * 100)}%`, backgroundColor: getUnifiedSeverityColor(data.severity) }}
                                          />
                                        </div>
                                        <span className="text-xs font-extrabold text-gray-800 w-10 text-right">
                                          {(data.unified_score * 100).toFixed(0)}%
                                        </span>
                                      </div>
                                      <div className="mt-1">
                                        <span className="text-[9px] font-semibold text-gray-500 bg-white/70 px-1.5 py-0.5 rounded-full">
                                          {data.contributing_models || 1} Health Indices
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
                </CardContent>
              </Card>
            </motion.div>
          );
        })()}

        {/* Clinical Rules Triggered */}
        {comprehensive?.clinical_rules_applied && comprehensive.clinical_rules_applied.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}>
            <Card className="border-teal-200 bg-teal-50">
              <CardContent className="pt-4">
                <h3 className="text-sm font-semibold text-teal-800 mb-2 flex items-center gap-2">
                  <Activity className="w-4 h-4" />
                  Clinical Rules Applied
                </h3>
                <ul className="space-y-1.5">
                  {comprehensive.clinical_rules_applied.map((rule, i) => (
                    <li key={i} className="flex items-center gap-2 text-xs text-teal-700">
                      <CheckCircle className="w-3.5 h-3.5 text-teal-600" />
                      {rule.label}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* How Was This Calculated? */}
        {(comprehensive?.calculation_explanation || comprehensive?.weights_used) && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
            <button 
              onClick={() => setShowCalculation(!showCalculation)}
              className="w-full flex items-center justify-between mb-3 bg-teal-50 border border-teal-200 rounded-xl p-3"
            >
              <div className="flex items-center gap-2">
                <Scale className="w-4 h-4 text-teal-600" />
                <span className="text-sm font-medium text-teal-800">How was this score calculated?</span>
              </div>
              {showCalculation ? <ChevronUp className="w-4 h-4 text-teal-600" /> : <ChevronDown className="w-4 h-4 text-teal-600" />}
            </button>
            
            {showCalculation && (
              <Card className="border border-gray-300 mb-4">
                <CardContent className="p-4 space-y-4">
                  {comprehensive.calculation_explanation && (
                    <p className="text-xs font-medium text-gray-900">{comprehensive.calculation_explanation}</p>
                  )}
                  
                  {comprehensive.weights_used && Object.keys(comprehensive.weights_used).length > 0 && (
                    <div>
                      <h4 className="text-xs font-semibold text-gray-700 mb-2">Model Weights Used{scoreName ? ` (for ${scoreName})` : ''}</h4>
                      <div className="grid grid-cols-4 gap-2 text-center">
                        {Object.entries(comprehensive.weights_used.PCOS || {}).map(([model, weight]) => (
                          <div key={model} className="bg-gray-100 rounded-lg p-2">
                            <div className="text-lg font-bold text-gray-900">{(weight * 100).toFixed(0)}%</div>
                            <div className="text-[10px] font-medium text-gray-900 capitalize">{model}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {comprehensive.calculation_breakdown?.boost_applied > 0 && (
                    <div className="bg-teal-50 rounded-lg p-3">
                      <p className="text-xs text-teal-700">
                        <span className="font-semibold">Clinical boost applied:</span> +{(comprehensive.calculation_breakdown.boost_applied * 100).toFixed(0)}%
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </motion.div>
        )}

        {sortedDrivers.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display font-semibold text-xs text-gray-900 uppercase tracking-wider">
                Contributing Factors
              </h2>
              <button
                onClick={() => navigate("/shap-detail")}
                className="text-xs font-semibold flex items-center gap-0.5"
                style={{ color: TEAL }}
              >
                Details <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <Card className="border border-gray-300">
              <CardContent className="p-4 space-y-3">
                {sortedDrivers.map((f, i) => (
                  <motion.div
                    key={f.feature}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 + i * 0.08 }}
                    className="space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-900">{f.display_name}</span>
                      <span
                        className="text-sm font-bold font-display"
                        style={{ color: f.direction === 'increases_risk' ? '#E74C3C' : TEAL }}
                      >
                        {f.shap_value >= 0 ? '+' : ''}{f.shap_value.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <motion.div
                          className="h-full rounded-full"
                          initial={{ width: 0 }}
                          animate={{ width: `${(Math.abs(f.shap_value) / maxShap) * 100}%` }}
                          transition={{ delay: 0.5 + i * 0.08, duration: 0.5 }}
                          style={{ backgroundColor: f.direction === 'increases_risk' ? '#E74C3C' : TEAL }}
                        />
                      </div>
                    </div>
                  </motion.div>
                ))}
              </CardContent>
            </Card>
          </motion.div>
        )}

        {sortedDrivers.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
            <h2 className="font-display font-semibold text-xs text-gray-900 uppercase tracking-wider mb-3">
              What This Means
            </h2>
            <div className="space-y-2">
              {sortedDrivers.map((f, i) => (
                <Card key={f.feature} className="border border-gray-300 shadow-none">
                  <CardContent className="p-3 flex gap-3">
                    <div
                      className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5"
                      style={{
                        backgroundColor: f.direction === 'increases_risk' ? '#FEE2E2' : '#E0F2F1',
                        color: f.direction === 'increases_risk' ? '#E74C3C' : TEAL,
                      }}
                    >
                      {i + 1}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900 font-display">{f.display_name}</p>
                      <p className="text-xs font-medium text-gray-900 leading-relaxed mt-0.5">{f.explanation}</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </motion.div>
        )}

        <div className="bg-gray-200 rounded-xl p-4 flex gap-3">
          <Info className="w-5 h-5 text-gray-900 shrink-0 mt-0.5" />
          <p className="text-xs font-medium text-gray-900 leading-relaxed">
            
            Consult your healthcare provider for treatment decisions.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 pb-4">
          <Button
            variant="outline"
            size="lg"
            className="rounded-xl border-gray-300"
            onClick={() => navigate("/risk-trend")}
          >
            View Trend
          </Button>
          <Button
            className="rounded-xl text-white"
            size="lg"
            style={{ backgroundColor: TEAL }}
            onClick={() => navigate("/shap-detail")}
          >
            Full Breakdown
          </Button>
        </div>

        {(prediction.risk_tier === 'High' || prediction.risk_tier === 'Critical') && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
            <Button
              variant="outline"
              size="lg"
              className="w-full mb-4 rounded-xl border-amber-300 text-amber-700 hover:bg-amber-50"
              onClick={() => navigate("/referral")}
            >
              View Clinical Referral Recommendation
            </Button>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default PCOSRiskScore;
