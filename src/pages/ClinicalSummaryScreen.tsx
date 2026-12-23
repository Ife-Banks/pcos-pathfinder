import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Printer,
  Copy,
  Check,
  FileText,
  User,
  Calendar,
  Activity,
  TrendingUp,
  TrendingDown,
  Shield,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  BarChart3,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { predictionService, ComprehensivePrediction, SHAPDriver } from "@/services/predictionService";
import { labResultService, LabResultResponse } from "@/services/labResultService";
import { menstrualService, HistoryResponse } from "@/services/menstrualService";
import { settingsService } from "@/services/settingsService";
import { useAuth } from "@/context/AuthContext";
import { toast } from "@/hooks/use-toast";

const getTierColor = (tier: string) => {
  switch (tier) {
    case "Critical": return "bg-[hsl(var(--destructive))]/10 text-[hsl(var(--destructive))]";
    case "High": return "bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))]";
    case "Moderate": return "bg-[hsl(38_90%_55%)]/10 text-[hsl(38_90%_55%)]";
    default: return "bg-[hsl(var(--success))]/10 text-[hsl(var(--success))]";
  }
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

const flagBadge = (flag?: string | null) =>
  flag ? (FLAG_BADGE[flag] ?? flag.toLowerCase().replace(/_/g, ' ')) : null;

const ClinicalSummaryScreen = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [prediction, setPrediction] = useState<ComprehensivePrediction | null>(null);
  const [previousScore, setPreviousScore] = useState<number | null>(null);
  const [latestLab, setLatestLab] = useState<LabResultResponse | null>(null);
  const [cycleHistory, setCycleHistory] = useState<HistoryResponse['data'] | null>(null);
  const [profile, setProfile] = useState<{ full_name?: string; age?: number | null; gender?: string | null; date_of_birth?: string } | null>(null);
  const [expandedSections, setExpandedSections] = useState<string[]>(["risk", "shap"]);
  const [copied, setCopied] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [predRes, histRes, labRes, cycleRes, profileRes] = await Promise.allSettled([
        predictionService.getComprehensive(),
        predictionService.getComprehensiveHistory(1, 5),
        labResultService.list(),
        menstrualService.getCycleHistory(),
        settingsService.getProfile(),
      ]);

      const latestId = predRes.status === 'fulfilled' ? predRes.value.data?.id : undefined;
      if (predRes.status === 'fulfilled') {
        setPrediction(predRes.value.data ?? null);
      } else {
        setError('Unable to load your risk assessment.');
      }

      if (histRes.status === 'fulfilled') {
        const records = histRes.value.data ?? [];
        const prev = records.find(r => r.id !== latestId) ?? records[1];
        if (prev && Number.isFinite(prev.final_risk_score)) {
          setPreviousScore(prev.final_risk_score);
        }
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
    } catch (err: any) {
      if (err?.status === 401 || err?.response?.status === 401) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        navigate('/login');
        return;
      }
      setError('Unable to load clinical summary.');
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const toggleSection = (section: string) => {
    setExpandedSections(prev =>
      prev.includes(section) ? prev.filter(s => s !== section) : [...prev, section]
    );
  };

  const SectionHeader = ({ id, title, icon: Icon }: { id: string; title: string; icon: React.ElementType }) => (
    <button
      onClick={() => toggleSection(id)}
      className="w-full flex items-center justify-between p-4 hover:bg-secondary/50 transition-colors"
    >
      <div className="flex items-center gap-3">
        <Icon className="h-5 w-5 text-primary" />
        <span className="font-display font-semibold text-foreground">{title}</span>
      </div>
      {expandedSections.includes(id) ? (
        <ChevronUp className="h-4 w-4 text-muted-foreground" />
      ) : (
        <ChevronDown className="h-4 w-4 text-muted-foreground" />
      )}
    </button>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-10 bg-background/80 backdrop-blur-md border-b border-border px-4 py-3 flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="p-1.5 rounded-lg hover:bg-secondary">
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <div>
            <h1 className="font-display text-lg font-bold text-foreground">Clinical Summary</h1>
            <p className="text-xs text-muted-foreground">PDF Preview</p>
          </div>
        </header>
        <div className="p-4 space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="bg-white rounded-xl border border-border p-4 animate-pulse">
              <div className="h-32 bg-secondary rounded" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const currentScore = prediction?.final_risk_score ?? null;
  const tier = prediction?.risk_tier ?? 'Unknown';
  const drivers: SHAPDriver[] = prediction?.shap_drivers ?? [];
  const generatedDate = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const patientName = profile?.full_name || user?.full_name || 'Patient';
  const patientAge = profile?.age ?? null;
  const patientId = user?.unique_id ?? prediction?.id ?? 'N/A';

  const values = latestLab?.values ?? {};
  const params = latestLab?.interpretation?.parameters ?? {};
  const interp = latestLab?.interpretation ?? null;

  const hormoneKeys = ['lh', 'fsh', 'amh', 'testosterone', 'dheas', 'tsh', 'progesterone', 'prolactin', 'estradiol'];
  const metabolicKeys = ['glucose', 'fasting_insulin', 'hba1c'];
  const lhFsh = (() => {
    const lh = values['lh'], fsh = values['fsh'];
    return typeof lh === 'number' && typeof fsh === 'number' && fsh !== 0 ? lh / fsh : null;
  })();
  const homaIr = (() => {
    const g = values['glucose'], i = values['fasting_insulin'];
    return typeof g === 'number' && typeof i === 'number' ? (g * i) / 405 : null;
  })();

  const labRow = (key: string, label: string, unit: string, digits = 1) => {
    const v = values[key];
    if (typeof v !== 'number') return null;
    const badge = flagBadge(params[key]?.flag);
    return { key, label, value: `${v.toFixed(digits)} ${unit}`, badge };
  };

  const hormoneRows = [
    ...hormoneKeys.map(k => labRow(k, params[k]?.label ?? k, params[k]?.unit ?? '', 1)),
    lhFsh != null ? { key: 'lh_fsh', label: 'LH/FSH Ratio', value: lhFsh.toFixed(2), badge: lhFsh > 2 ? 'high' : 'in range' } : null,
    homaIr != null ? { key: 'homa', label: 'HOMA-IR', value: homaIr.toFixed(1), badge: interp?.derived?.homa_ir?.flag ? flagBadge(interp.derived.homa_ir.flag) : null } : null,
  ].filter(Boolean) as Array<{ key: string; label: string; value: string; badge: string | null }>;

  const metabolicRows = [
    ...metabolicKeys.map(k => labRow(k, params[k]?.label ?? k, params[k]?.unit ?? '', k === 'hba1c' ? 1 : 0)),
  ].filter(Boolean) as Array<{ key: string; label: string; value: string; badge: string | null }>;

  const agg = cycleHistory?.aggregates;
  const referralText = [
    'CLINICAL REFERRAL REQUEST',
    '',
    `Patient: ${patientName}`,
    patientAge != null ? `Age: ${patientAge}` : null,
    `ID: ${patientId}`,
    `Risk tier: ${tier}${currentScore != null ? ` (score ${currentScore.toFixed(2)})` : ''}`,
    '',
    'Key findings:',
    ...drivers.slice(0, 5).map(d => `- ${d.display_name || d.feature}: ${d.explanation || d.shap_value}`),
    ...(latestLab ? [`- Labs on file: ${latestLab.result_date ?? latestLab.created_at.slice(0, 10)}`] : []),
    ...(agg && agg.n_cycles > 0 ? [`- ${agg.n_cycles} cycles logged; avg length ${agg.mean_cycle_len.toFixed(0)} days`] : []),
    '',
    'Requested evaluation: specialist assessment of findings above.',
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

  const trend = currentScore != null && previousScore != null
    ? currentScore - previousScore
    : null;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-background/80 backdrop-blur-md border-b border-border px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="p-1.5 rounded-lg hover:bg-secondary">
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
        <div className="flex-1">
          <h1 className="font-display text-lg font-bold text-foreground">Clinical Summary</h1>
          <p className="text-xs text-muted-foreground">Report Preview</p>
        </div>
        <Button variant="clinical" size="sm" onClick={() => window.print()}>
          <Printer className="h-4 w-4 mr-1.5" />
          Print / PDF
        </Button>
      </header>

      <div className="p-4 space-y-4">
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-center justify-between">
            <span className="text-sm text-red-700">{error}</span>
            <Button size="sm" variant="outline" onClick={fetchData}>Retry</Button>
          </div>
        )}

        {/* Document Header Preview */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="border-2 border-dashed border-border">
            <CardContent className="p-6">
              <div className="flex items-start justify-between mb-6">
                <div>
                  <h2 className="font-display font-bold text-xl text-foreground">AI-MSHM Clinical Report</h2>
                  <p className="text-sm text-muted-foreground">Health Risk Assessment Summary</p>
                </div>
                <div className="text-right text-xs text-muted-foreground">
                  <p>Generated: {generatedDate}</p>
                  <p>Ref: {patientId}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 p-4 bg-secondary/30 rounded-lg">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Patient</p>
                    <p className="font-display font-semibold text-foreground text-sm">{patientName}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Age</p>
                    <p className="font-display font-semibold text-foreground text-sm">
                      {patientAge != null ? `${patientAge} years` : '—'}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Risk Score Section */}
        {prediction && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <Card>
              <SectionHeader id="risk" title="Risk Assessment" icon={Activity} />
              {expandedSections.includes("risk") && (
                <CardContent className="px-4 pb-4 pt-0">
                  <div className="flex items-center justify-between p-4 bg-secondary/30 rounded-lg mb-4">
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Current Risk Score</p>
                      <div className="flex items-center gap-3">
                        <span className="text-3xl font-bold font-display text-foreground">
                          {currentScore != null ? currentScore.toFixed(2) : '—'}
                        </span>
                        <Badge className={getTierColor(tier)}>
                          {tier} Risk
                        </Badge>
                      </div>
                    </div>
                    {trend != null && Math.abs(trend) > 0.001 && (
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground mb-1">vs Previous</p>
                        <div className="flex items-center gap-1">
                          {trend > 0 ? (
                            <TrendingUp className="h-4 w-4 text-[hsl(var(--destructive))]" />
                          ) : (
                            <TrendingDown className="h-4 w-4 text-[hsl(var(--success))]" />
                          )}
                          <span className={`font-display font-semibold ${
                            trend > 0
                              ? "text-[hsl(var(--destructive))]"
                              : "text-[hsl(var(--success))]"
                          }`}>
                            {trend > 0 ? "+" : ""}{trend.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Shield className="h-3.5 w-3.5" />
                    <span>
                      Data completeness: {prediction.data_completeness_pct != null
                        ? `${prediction.data_completeness_pct}%`
                        : '—'}
                      {prediction.computed_at
                        ? ` · Computed ${new Date(prediction.computed_at).toLocaleDateString()}`
                        : ''}
                    </span>
                  </div>
                  {interp?.critical_alerts && interp.critical_alerts.length > 0 && (
                    <div className="mt-3 bg-red-50 border border-red-200 rounded-lg p-3 space-y-1.5">
                      {interp.critical_alerts.map((a, i) => (
                        <div key={i} className="flex items-start gap-2">
                          <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                          <p className="text-xs text-red-800">{a.message}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              )}
            </Card>
          </motion.div>
        )}

        {/* SHAP Drivers Section */}
        {drivers.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
            <Card>
              <SectionHeader id="shap" title="Risk Drivers (SHAP Analysis)" icon={BarChart3} />
              {expandedSections.includes("shap") && (
                <CardContent className="px-4 pb-4 pt-0">
                  <div className="space-y-3">
                    {drivers.map((driver, i) => {
                      const positive = driver.direction === 'increases_risk';
                      const pct = Math.min(100, Math.abs(driver.shap_value) * 500);
                      return (
                        <div key={driver.feature || i} className="flex items-center gap-3">
                          <div className="flex-1">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-sm font-medium text-foreground">
                                {driver.display_name || driver.feature}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {typeof driver.value === 'number' ? driver.value.toFixed(2) : ''}
                              </span>
                            </div>
                            <div className="h-2 bg-secondary rounded-full overflow-hidden">
                              <motion.div
                                className={`h-full rounded-full ${
                                  positive
                                    ? "bg-[hsl(var(--destructive))]"
                                    : "bg-[hsl(var(--success))]"
                                }`}
                                initial={{ width: 0 }}
                                animate={{ width: `${pct}%` }}
                                transition={{ delay: 0.3 + i * 0.1, duration: 0.5 }}
                              />
                            </div>
                          </div>
                          <span className={`text-sm font-bold font-display min-w-[50px] text-right ${
                            positive
                              ? "text-[hsl(var(--destructive))]"
                              : "text-[hsl(var(--success))]"
                          }`}>
                            {positive ? "+" : ""}{driver.shap_value.toFixed(2)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              )}
            </Card>
          </motion.div>
        )}

        {/* Clinical Data Section */}
        {(hormoneRows.length > 0 || metabolicRows.length > 0 || (agg && agg.n_cycles > 0)) && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <Card>
              <SectionHeader id="labs" title="Clinical Data" icon={FileText} />
              {expandedSections.includes("labs") && (
                <CardContent className="px-4 pb-4 pt-0 space-y-4">
                  {latestLab && (
                    <p className="text-[10px] text-muted-foreground">
                      Lab panel{latestLab.result_date ? ` from ${latestLab.result_date}` : ''}
                      {latestLab.created_at ? ` · entered ${new Date(latestLab.created_at).toLocaleDateString()}` : ''}
                    </p>
                  )}
                  {hormoneRows.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Hormones</p>
                      <div className="grid grid-cols-2 gap-2">
                        {hormoneRows.map(item => (
                          <div key={item.key} className="p-2 bg-secondary/30 rounded-lg">
                            <p className="text-[10px] text-muted-foreground">{item.label}</p>
                            <div className="flex items-center gap-1.5">
                              <span className="font-display font-semibold text-foreground text-sm">{item.value}</span>
                              {item.badge && item.badge !== 'in range' && (
                                <span className="text-[9px] px-1 rounded bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))]">
                                  {item.badge.toUpperCase()}
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {metabolicRows.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Metabolic</p>
                      <div className="grid grid-cols-2 gap-2">
                        {metabolicRows.map(item => (
                          <div key={item.key} className="p-2 bg-secondary/30 rounded-lg">
                            <p className="text-[10px] text-muted-foreground">{item.label}</p>
                            <div className="flex items-center gap-1.5">
                              <span className="font-display font-semibold text-foreground text-sm">{item.value}</span>
                              {item.badge && item.badge !== 'in range' && (
                                <span className="text-[9px] px-1 rounded bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))]">
                                  {item.badge.toUpperCase()}
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {agg && agg.n_cycles > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Cycle History</p>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="p-2 bg-secondary/30 rounded-lg">
                          <p className="text-[10px] text-muted-foreground">Cycles Logged</p>
                          <span className="font-display font-semibold text-foreground text-sm">{agg.n_cycles}</span>
                        </div>
                        <div className="p-2 bg-secondary/30 rounded-lg">
                          <p className="text-[10px] text-muted-foreground">Avg Cycle Length</p>
                          <span className="font-display font-semibold text-foreground text-sm">{agg.mean_cycle_len.toFixed(0)} days</span>
                        </div>
                        <div className="p-2 bg-secondary/30 rounded-lg">
                          <p className="text-[10px] text-muted-foreground">Cycle Variability (CLV)</p>
                          <span className="font-display font-semibold text-foreground text-sm">{agg.CLV?.toFixed(1) ?? '—'}</span>
                        </div>
                        <div className="p-2 bg-secondary/30 rounded-lg">
                          <p className="text-[10px] text-muted-foreground">Anovulatory Rate</p>
                          <span className="font-display font-semibold text-foreground text-sm">{(agg.anovulatory_rate * 100).toFixed(0)}%</span>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              )}
            </Card>
          </motion.div>
        )}

        {/* Referral Template Section */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
          <Card>
            <SectionHeader id="referral" title="Referral Template" icon={AlertTriangle} />
            {expandedSections.includes("referral") && (
              <CardContent className="px-4 pb-4 pt-0">
                <pre className="text-xs text-muted-foreground bg-secondary/30 rounded-lg p-4 whitespace-pre-wrap font-mono leading-relaxed overflow-x-auto">
                  {referralText}
                </pre>
              </CardContent>
            )}
          </Card>
        </motion.div>

        {/* Action Buttons */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <div className="grid grid-cols-2 gap-3">
            <Button variant="outline" onClick={copyReferral}>
              {copied ? <Check className="h-4 w-4 mr-1.5" /> : <Copy className="h-4 w-4 mr-1.5" />}
              {copied ? 'Copied' : 'Copy Text'}
            </Button>
            <Button variant="outline" onClick={() => window.print()}>
              <Printer className="h-4 w-4 mr-1.5" />
              Print
            </Button>
          </div>
          <Button
            variant="outline"
            className="w-full mt-3"
            onClick={() => navigate('/lab-results')}
          >
            <FileText className="h-4 w-4 mr-1.5" />
            {latestLab ? 'Update Lab Results' : 'Add Lab Results'}
          </Button>
        </motion.div>

        {/* Disclaimer */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="bg-secondary/50 rounded-xl p-4"
        >
          <p className="text-[10px] text-muted-foreground leading-relaxed">
            This report is generated by AI-MSHM for informational purposes. Risk scores are model predictions
            and should be interpreted alongside clinical judgment. This document does not constitute a medical
            diagnosis. Always consult qualified healthcare providers for diagnosis and treatment decisions.
          </p>
        </motion.div>
      </div>
    </div>
  );
};

export default ClinicalSummaryScreen;
