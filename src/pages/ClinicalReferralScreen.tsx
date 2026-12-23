import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  AlertTriangle,
  MapPin,
  FileText,
  Shield,
  Stethoscope,
  Building2,
  Copy,
  Check,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { predictionService, ComprehensivePrediction } from "@/services/predictionService";
import { labResultService, LabResultResponse } from "@/services/labResultService";
import { menstrualService, HistoryResponse } from "@/services/menstrualService";
import { settingsService } from "@/services/settingsService";
import { useAuth } from "@/context/AuthContext";
import apiClient from "@/services/apiClient";
import { toast } from "@/hooks/use-toast";

const TEAL = '#00897B';

const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  elevated:      { bg: 'bg-amber-100', text: 'text-amber-700' },
  high:          { bg: 'bg-amber-100', text: 'text-amber-700' },
  'very high':   { bg: 'bg-red-100',    text: 'text-red-700' },
  'diabetes range': { bg: 'bg-red-100', text: 'text-red-700' },
  'prediabetes range': { bg: 'bg-amber-100', text: 'text-amber-700' },
  irregular:    { bg: 'bg-orange-100', text: 'text-orange-700' },
  borderline:    { bg: 'bg-amber-100', text: 'text-amber-700' },
  normal:        { bg: 'bg-green-100',  text: 'text-green-700' },
  'in range':    { bg: 'bg-green-100',  text: 'text-green-700' },
  low:           { bg: 'bg-teal-100',   text: 'text-teal-700' },
  '—':           { bg: 'bg-gray-100',   text: 'text-gray-500' },
};

const URGENCY_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  Urgent:   { bg: 'bg-amber-100',  text: 'text-amber-700',  border: 'border-amber-300' },
  Priority: { bg: 'bg-orange-100', text: 'text-orange-700', border: 'border-orange-300' },
  Routine:  { bg: 'bg-teal-100',   text: 'text-teal-700',   border: 'border-teal-300' },
};

const TIER_TITLES: Record<string, string> = {
  Critical: "Critical Risk Detected",
  High: "High Risk Detected",
  Moderate: "Elevated Risk Detected",
};

const FLAG_BADGE: Record<string, string> = {
  HIGH: 'high',
  VERY_HIGH: 'very high',
  LOW: 'low',
  VERY_LOW: 'low',
  NORMAL: 'in range',
  BORDERLINE: 'borderline',
  ELEVATED: 'elevated',
  PREDIABETES_RANGE: 'prediabetes range',
  DIABETES_RANGE: 'diabetes range',
  CRITICAL_LOW: 'critical low',
};

interface Center {
  name?: string;
  code?: string;
  state?: string;
  lga?: string;
}

interface Finding {
  label: string;
  value: string;
  status: string;
}

const ClinicalReferralScreen = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [prediction, setPrediction] = useState<ComprehensivePrediction | null>(null);
  const [latestLab, setLatestLab] = useState<LabResultResponse | null>(null);
  const [cycleHistory, setCycleHistory] = useState<HistoryResponse['data'] | null>(null);
  const [profile, setProfile] = useState<{ full_name?: string; age?: number | null; gender?: string | null } | null>(null);
  const [centers, setCenters] = useState<Center[]>([]);
  const [copied, setCopied] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [predRes, labRes, cycleRes, profileRes] = await Promise.allSettled([
        predictionService.getComprehensive(),
        labResultService.list(),
        menstrualService.getCycleHistory(),
        settingsService.getProfile(),
      ]);

      if (predRes.status === 'fulfilled') {
        setPrediction(predRes.value.data ?? null);
      }
      if (labRes.status === 'fulfilled' && labRes.value.length > 0) {
        const sorted = [...labRes.value].sort((a, b) =>
          (b.created_at || '').localeCompare(a.created_at || '')
        );
        setLatestLab(sorted[0]);
      }
      if (cycleRes.status === 'fulfilled') {
        setCycleHistory(cycleRes.value.data ?? null);
      }
      if (profileRes.status === 'fulfilled') {
        setProfile(profileRes.value.data ?? null);
      }

      const state = user?.state_name || '';
      if (state) {
        try {
          const res = await apiClient.get(`/centers/phc/?state=${encodeURIComponent(state)}`);
          const body = res.data;
          const list = body?.data ?? body?.results ?? [];
          if (Array.isArray(list)) setCenters(list.slice(0, 3));
        } catch {
          // Centers are supplementary — referral still works without them.
        }
      }
    } catch (err: any) {
      if (err?.status === 401 || err?.response?.status === 401) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        navigate('/login');
        return;
      }
      setError('Unable to load referral data.');
    } finally {
      setLoading(false);
    }
  }, [navigate, user?.state_name]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-md border-b border-gray-200 px-4 py-3 flex items-center gap-3">
          <button className="p-1.5 rounded-lg hover:bg-gray-100">
            <ArrowLeft className="w-5 h-5 text-gray-700" />
          </button>
          <div>
            <h1 className="font-display text-lg font-bold text-gray-900">Clinical Referral</h1>
            <p className="text-xs text-gray-500">Specialist recommendation</p>
          </div>
        </header>
        <div className="p-4 space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="bg-white rounded-xl border border-gray-200 p-4 animate-pulse">
              <div className="h-32 bg-gray-100 rounded" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const riskTier = prediction?.risk_tier ?? null;
  const riskScore = prediction?.final_risk_score ?? 0;

  if (riskTier === 'Low' || riskTier === 'Moderate') {
    return (
      <div className="min-h-screen bg-gray-50">
        <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-md border-b border-gray-200 px-4 py-3 flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="p-1.5 rounded-lg hover:bg-gray-100">
            <ArrowLeft className="w-5 h-5 text-gray-700" />
          </button>
          <div>
            <h1 className="font-display text-lg font-bold text-gray-900">Clinical Referral</h1>
            <p className="text-xs text-gray-500">Specialist recommendation</p>
          </div>
        </header>
        <div className="p-4 flex flex-col items-center justify-center min-h-[60vh] text-center">
          <div className="text-6xl mb-4">✅</div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">No referral needed at this time</h2>
          <p className="text-sm text-gray-500 max-w-xs">
            Your risk score is within a manageable range. Continue with your regular check-ins.
          </p>
          <Button
            onClick={() => navigate('/risk-score')}
            className="mt-6 rounded-xl text-white"
            style={{ backgroundColor: TEAL }}
          >
            View My Risk Score
          </Button>
        </div>
      </div>
    );
  }

  // ── Derived values ──────────────────────────────────────────────────────
  const values = latestLab?.values ?? {};
  const params = latestLab?.interpretation?.parameters ?? {};
  const interp = latestLab?.interpretation ?? null;

  const num = (k: string) => {
    const v = values[k];
    return typeof v === 'number' && isFinite(v) ? v : null;
  };

  const lh = num('lh');
  const fsh = num('fsh');
  const lhFsh = lh != null && fsh != null && fsh !== 0 ? lh / fsh : null;
  const glu = num('glucose');
  const ins = num('fasting_insulin');
  const homaIr = glu != null && ins != null ? (glu * ins) / 405 : null;

  const paramBadge = (key: string): string => {
    const flag = params[key]?.flag;
    return flag ? (FLAG_BADGE[flag] ?? flag.toLowerCase().replace(/_/g, ' ')) : '—';
  };

  const finding = (
    label: string,
    value: string,
    statusKey: string,
  ): Finding => ({ label, value, status: statusKey });

  const keyFindings: Finding[] = [];
  if (lhFsh != null) {
    keyFindings.push(finding('LH/FSH Ratio', lhFsh.toFixed(2), lhFsh > 2 ? 'elevated' : 'normal'));
  }
  const labFindings: Array<[string, string, string, string]> = [
    ['testosterone', 'Free Testosterone', 'pg/mL', '1'],
    ['amh', 'AMH', 'ng/mL', '1'],
    ['dheas', 'DHEAS', 'µg/dL', '0'],
    ['lh', 'LH', 'IU/L', '0'],
    ['fsh', 'FSH', 'IU/L', '0'],
    ['glucose', 'Fasting Glucose', 'mg/dL', '0'],
    ['fasting_insulin', 'Fasting Insulin', 'µIU/mL', '0'],
    ['hba1c', 'HbA1c', '%', '1'],
    ['tsh', 'TSH', 'mIU/L', '1'],
    ['progesterone', 'Progesterone', 'ng/mL', '1'],
    ['prolactin', 'Prolactin', 'ng/mL', '1'],
    ['estradiol', 'Oestradiol', 'pg/mL', '0'],
  ];
  for (const [key, label, unit, digits] of labFindings) {
    const v = num(key);
    if (v == null) continue;
    keyFindings.push(finding(label, `${v.toFixed(Number(digits))} ${unit}`, paramBadge(key)));
  }
  if (homaIr != null) {
    const flag = interp?.derived?.homa_ir?.flag;
    const badge = flag ? (FLAG_BADGE[flag] ?? flag.toLowerCase()) : (homaIr > 2.5 ? 'elevated' : homaIr >= 1.9 ? 'borderline' : 'in range');
    keyFindings.push(finding('HOMA-IR', homaIr.toFixed(1), badge));
  }

  const agg = cycleHistory?.aggregates;
  if (agg && agg.n_cycles > 0) {
    const clv = agg.mean_cycle_len;
    keyFindings.push(finding(
      'Avg Cycle Length',
      `${clv.toFixed(0)} days`,
      clv >= 21 && clv <= 35 ? 'in range' : 'irregular',
    ));
    if (agg.anovulatory_rate > 0) {
      keyFindings.push(finding(
        'Anovulatory Rate',
        `${(agg.anovulatory_rate * 100).toFixed(0)}%`,
        agg.anovulatory_rate > 0.3 ? 'high' : 'borderline',
      ));
    }
  }

  // ── Evaluations: server-suggested tests first, then standard workup ─────
  const evaluations: string[] = [];
  const pushEval = (s: string) => {
    if (s && !evaluations.some(e => e.toLowerCase() === s.toLowerCase())) evaluations.push(s);
  };
  (interp?.suggested_tests ?? []).forEach(pushEval);
  (interp?.patterns ?? []).forEach(p => (p.next_steps ?? []).forEach(pushEval));
  pushEval('Pelvic ultrasound to assess ovarian morphology');
  pushEval('Lipid profile assessment');

  // ── Referral urgency & specialist ───────────────────────────────────────
  const urgency = riskTier === 'Critical' ? 'Urgent' : riskTier === 'High' ? 'Priority' : 'Routine';
  const urgencyColors = URGENCY_COLORS[urgency] ?? URGENCY_COLORS.Priority;
  const tierTitle = TIER_TITLES[riskTier ?? 'High'] ?? 'Elevated Risk Detected';
  const specialist = prediction?.highest_risk_disease
    ? 'Reproductive Endocrinologist'
    : 'Gynecologist';
  const specialistReason = prediction?.highest_risk_disease
    ? `Your assessment indicates elevated ${String(prediction.highest_risk_disease).replace(/_/g, ' ').toLowerCase()} risk, which is typically evaluated by a reproductive endocrinologist.`
    : 'Your assessment indicates findings that benefit from specialist evaluation.';

  const patientName = profile?.full_name || user?.full_name || 'Patient';
  const patientAge = profile?.age ?? null;
  const referralText = [
    'CLINICAL REFERRAL REQUEST',
    '',
    `Patient: ${patientName}`,
    patientAge != null ? `Age: ${patientAge}` : null,
    user?.unique_id ? `ID: ${user.unique_id}` : null,
    `Risk tier: ${riskTier ?? 'N/A'} (score ${riskScore.toFixed(2)})`,
    '',
    'Key findings:',
    ...keyFindings.map(f => `- ${f.label}: ${f.value} (${f.status})`),
    '',
    'Requested evaluation:',
    ...evaluations.slice(0, 6).map(e => `- ${e}`),
    '',
    'Please evaluate for underlying endocrine / gynecological causes.',
    '',
    'Generated by AI-MSHM — discuss with your primary care physician.',
  ].filter((l): l is string => l !== null).join('\n');

  const copyReferral = async () => {
    try {
      await navigator.clipboard.writeText(referralText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ title: 'Copy failed', description: 'Please copy the text manually.', variant: 'destructive' });
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-md border-b border-gray-200 px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="p-1.5 rounded-lg hover:bg-gray-100">
          <ArrowLeft className="w-5 h-5 text-gray-700" />
        </button>
        <div className="flex-1">
          <h1 className="font-display text-lg font-bold text-gray-900">Clinical Referral</h1>
          <p className="text-xs text-gray-500">Specialist recommendation</p>
        </div>
      </header>

      <div className="p-4 space-y-4">
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-center justify-between">
            <span className="text-sm text-red-700">{error}</span>
            <Button size="sm" variant="outline" onClick={fetchData}>Retry</Button>
          </div>
        )}

        {interp?.critical_alerts && interp.critical_alerts.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="border-2 border-red-300 bg-red-50">
              <CardContent className="p-4">
                {interp.critical_alerts.map((a, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
                    <p className="text-sm text-red-800">{a.message}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </motion.div>
        )}

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <Card className={`border-2 ${urgencyColors.border}`}>
            <CardContent className="p-4">
              <div className="flex items-start gap-4">
                <div className={`h-12 w-12 rounded-xl flex items-center justify-center shrink-0 ${urgencyColors.bg}`}>
                  <AlertTriangle className={`h-6 w-6 ${urgencyColors.text}`} />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge className={`border-0 ${urgencyColors.bg} ${urgencyColors.text}`}>
                      {urgency}
                    </Badge>
                    <span className="text-xs text-gray-500">Risk Score: {riskScore.toFixed(2)}</span>
                  </div>
                  <p className="font-display font-bold text-gray-900">{tierTitle}</p>
                  <p className="text-sm text-gray-500 mt-1">
                    Consultation recommended based on your latest assessment.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <h3 className="font-display font-semibold text-xs text-gray-400 uppercase tracking-wider mb-3">
            Recommended Specialist
          </h3>
          <Card className="border border-gray-200">
            <CardContent className="p-4">
              <div className="flex items-center gap-3 mb-3">
                <div className="h-10 w-10 rounded-lg flex items-center justify-center" style={{ background: `linear-gradient(135deg, ${TEAL}, #00695C)` }}>
                  <Stethoscope className="h-5 w-5 text-white" />
                </div>
                <div>
                  <p className="font-display font-bold text-gray-900">{specialist}</p>
                  <p className="text-xs text-gray-500">Based on your clinical profile</p>
                </div>
              </div>
              <p className="text-sm text-gray-500 leading-relaxed bg-gray-50 rounded-lg p-3">
                {specialistReason}
              </p>
            </CardContent>
          </Card>
        </motion.div>

        {keyFindings.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
            <h3 className="font-display font-semibold text-xs text-gray-400 uppercase tracking-wider mb-3">
              Key Clinical Findings
            </h3>
            <Card className="border border-gray-200">
              <CardContent className="p-4">
                <div className="grid grid-cols-2 gap-3">
                  {keyFindings.map((f) => {
                    const colors = STATUS_COLORS[f.status] ?? STATUS_COLORS.normal;
                    return (
                      <div key={f.label} className="p-3 rounded-lg bg-gray-50">
                        <p className="text-xs text-gray-500 mb-1">{f.label}</p>
                        <div className="flex items-center gap-2">
                          <p className="font-display font-bold text-gray-900">{f.value}</p>
                          <Badge className={`text-[10px] border-0 ${colors.bg} ${colors.text}`}>
                            {f.status}
                          </Badge>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {evaluations.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <h3 className="font-display font-semibold text-xs text-gray-400 uppercase tracking-wider mb-3">
              Recommended Evaluations
            </h3>
            <Card className="border border-gray-200">
              <CardContent className="p-4 space-y-2.5">
                {evaluations.map((action, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div className="h-5 w-5 rounded-full flex items-center justify-center shrink-0 mt-0.5" style={{ backgroundColor: TEAL + '20' }}>
                      <span className="text-xs font-bold" style={{ color: TEAL }}>{i + 1}</span>
                    </div>
                    <p className="text-sm text-gray-900">{action}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </motion.div>
        )}

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
          <h3 className="font-display font-semibold text-xs text-gray-400 uppercase tracking-wider mb-3">
            Partner Health Centres{user?.state_name ? ` — ${user.state_name}` : ''}
          </h3>
          {centers.length === 0 ? (
            <Card className="border border-gray-200">
              <CardContent className="p-4">
                <p className="text-sm text-gray-500">
                  No partner health centres found{user?.state_name ? ` in ${user.state_name}` : ''}. Your registered primary health centre can also receive this referral.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {centers.map((c, i) => (
                <Card key={i} className="border border-gray-200">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div className="h-10 w-10 rounded-lg bg-gray-100 flex items-center justify-center shrink-0">
                        <Building2 className="h-5 w-5" style={{ color: TEAL }} />
                      </div>
                      <div className="flex-1">
                        <p className="font-display font-bold text-gray-900">{c.name ?? 'Primary Health Centre'}</p>
                        <p className="text-xs text-gray-500">Primary Health Centre{c.code ? ` · ${c.code}` : ''}</p>
                        {(c.lga || c.state) && (
                          <div className="flex items-center gap-2 text-xs text-gray-500 mt-1">
                            <MapPin className="h-3.5 w-3.5 shrink-0" />
                            <span>{[c.lga, c.state].filter(Boolean).join(', ')}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <div className="grid grid-cols-2 gap-3">
            <Button
              variant="outline"
              size="lg"
              className="rounded-xl border-gray-300"
              onClick={() => navigate('/risk-score')}
            >
              <FileText className="h-4 w-4 mr-2" />
              View Score
            </Button>
            <Button
              size="lg"
              className="rounded-xl text-white"
              style={{ backgroundColor: TEAL }}
              onClick={copyReferral}
            >
              {copied ? (
                <><Check className="h-4 w-4 mr-2" />Copied</>
              ) : (
                <><Copy className="h-4 w-4 mr-2" />Copy Referral</>
              )}
            </Button>
          </div>
          <Button
            variant="outline"
            size="lg"
            className="rounded-xl border-gray-300 w-full mt-3"
            onClick={() => navigate('/clinical-summary')}
          >
            <FileText className="h-4 w-4 mr-2" />
            View Clinical Summary
          </Button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="bg-gray-100 rounded-xl p-4"
        >
          <div className="flex gap-3">
            <Shield className="w-5 h-5 text-gray-400 shrink-0 mt-0.5" />
            <p className="text-xs text-gray-500 leading-relaxed">
              This referral recommendation is based on AI analysis and should be discussed with your
              healthcare provider. The final decision on specialist consultation rests with you and
              your primary care physician.
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default ClinicalReferralScreen;
