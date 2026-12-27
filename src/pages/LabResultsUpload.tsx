import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Upload, FileText, Check, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { LabInterpretationCard } from "@/components/LabInterpretationCard";
import { settingsService } from "@/services/settingsService";
import {
  labResultService,
  type LabContext,
  type LabInterpretation,
  type LabResultResponse,
} from "@/services/labResultService";

interface Biomarker {
  key: string;
  label: string;
  unit: string;
  placeholder: string;
  reference: string;
}

const BIOMARKERS: Biomarker[] = [
  { key: "lh", label: "LH", unit: "IU/L", placeholder: "Enter value", reference: "2–15" },
  { key: "fsh", label: "FSH", unit: "IU/L", placeholder: "Enter value", reference: "3–10" },
  { key: "amh", label: "AMH", unit: "ng/mL", placeholder: "Enter value", reference: "1–3.5" },
  { key: "testosterone", label: "Free Testosterone", unit: "pg/mL", placeholder: "Enter value", reference: "0.1–6.4" },
  { key: "dheas", label: "DHEAS", unit: "µg/dL", placeholder: "Enter value", reference: "35–430" },
  { key: "glucose", label: "Fasting Glucose", unit: "mg/dL", placeholder: "Enter value", reference: "70–99" },
  { key: "fasting_insulin", label: "Fasting Insulin", unit: "µIU/mL", placeholder: "Enter value", reference: "2–25" },
  { key: "hba1c", label: "HbA1c", unit: "%", placeholder: "Enter value", reference: "<5.7" },
  { key: "tsh", label: "TSH", unit: "mIU/L", placeholder: "Enter value", reference: "0.4–4.0" },
  { key: "progesterone", label: "Progesterone", unit: "ng/mL", placeholder: "Enter value", reference: "1.0–15" },
  { key: "prolactin", label: "Prolactin", unit: "ng/mL", placeholder: "Enter value", reference: "1.0–13" },
  { key: "estradiol", label: "Oestradiol", unit: "pg/mL", placeholder: "Enter value", reference: "50–140" },
];

const SYMPTOM_OPTIONS = [
  { key: "acne", label: "Acne" },
  { key: "hirsutism", label: "Excess hair growth" },
  { key: "hair_loss", label: "Hair loss" },
  { key: "weight_gain", label: "Weight gain" },
  { key: "missed_periods", label: "Missed periods" },
];

const LabResultsUpload = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isFemale, setIsFemale] = useState(false);
  const [values, setValues] = useState<Record<string, string>>({});
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [documentId, setDocumentId] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savedResults, setSavedResults] = useState<LabResultResponse[]>([]);
  const [activeTab, setActiveTab] = useState<"manual" | "upload">("manual");
  const [lastInterpretation, setLastInterpretation] = useState<LabInterpretation | null>(null);
  const [expandedResultId, setExpandedResultId] = useState<string | null>(null);

  // Optional per-test context — improves interpretation accuracy.
  const [resultDate, setResultDate] = useState("");
  const [cycleDay, setCycleDay] = useState("");
  const [fasting, setFasting] = useState<"" | "yes" | "no">("");
  const [pregnant, setPregnant] = useState<"" | "yes" | "no">("");
  const [contraception, setContraception] = useState<"" | "yes" | "no">("");
  const [metformin, setMetformin] = useState<"" | "yes" | "no">("");
  const [symptoms, setSymptoms] = useState<string[]>([]);

  const toggleSymptom = (key: string) =>
    setSymptoms((prev) => (prev.includes(key) ? prev.filter((s) => s !== key) : [...prev, key]));

  const buildContext = (): LabContext | undefined => {
    const ctx: LabContext = {};
    const day = parseInt(cycleDay, 10);
    if (isFemale && Number.isFinite(day) && day > 0) ctx.cycle_day = day;
    if (fasting) ctx.fasting_confirmed = fasting === "yes";
    if (isFemale && pregnant) ctx.pregnant = pregnant === "yes";
    if (isFemale && contraception) ctx.hormonal_contraception = contraception === "yes";
    if (metformin) ctx.metformin = metformin === "yes";
    const applicableSymptoms = symptoms.filter(s => isFemale || s !== "missed_periods");
    if (applicableSymptoms.length > 0) ctx.symptoms = applicableSymptoms;
    return Object.keys(ctx).length > 0 ? ctx : undefined;
  };

  const filledCount = Object.values(values).filter((v) => v.trim() !== "").length;

  useEffect(() => {
    let active = true;
    settingsService.getProfile().then(res => {
      if (active) setIsFemale((res.data?.gender || '').trim().toLowerCase() === 'female');
    }).catch(() => {
      // Keep female-specific context hidden if the profile is unavailable.
    });
    labResultService.list().then(setSavedResults).catch(() => {
      // Keep the add form usable if history cannot be loaded.
    });
    return () => { active = false; };
  }, []);

  const handleChange = (key: string, val: string) => {
    if (val !== "" && !/^\d*\.?\d*$/.test(val)) return;
    setValues((prev) => ({ ...prev, [key]: val }));
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validTypes = ["application/pdf", "image/jpeg", "image/png"];
    if (!validTypes.includes(file.type)) {
      e.target.value = "";
      toast({ title: "Unsupported file", description: "Choose a PDF, JPG, or PNG image.", variant: "destructive" });
      return;
    }
    setUploadFile(file);
    setDocumentId(null);
    setIsUploading(true);
    try {
      const document = await labResultService.upload(file);
      setDocumentId(document.id);
      const suggestions = Object.fromEntries(Object.entries(document.extracted_values || {}).map(([key, value]) => [key, String(value)]));
      setValues((previous) => ({ ...suggestions, ...previous }));
      setActiveTab("manual");
      toast({
        title: document.extraction_status === "review" ? "Review extracted values" : "Report uploaded securely",
        description: document.extraction_status === "review"
          ? "Check the suggested values and correct them before saving."
          : "This file needs manual entry. Add the lab values and save them when ready.",
      });
    } catch (error: any) {
      const message = error?.response?.data?.message || error?.response?.data?.errors?.file?.[0] || error?.message || "The report could not be uploaded.";
      toast({ title: "Upload failed", description: message, variant: "destructive" });
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  };

  const handleSubmit = async () => {
    setIsSaving(true);
    try {
      const numericValues = Object.fromEntries(
        Object.entries(values)
          .filter(([, value]) => value.trim() !== "")
          .map(([key, value]) => [key, Number(value)]),
      );
      const saved = await labResultService.save({
        values: numericValues,
        ...(resultDate ? { result_date: resultDate } : {}),
        ...(documentId ? { document_id: documentId } : {}),
        ...(buildContext() ? { context: buildContext() } : {}),
      });
      setSavedResults((previous) => [saved, ...previous]);
      setLastInterpretation(saved.interpretation ?? null);
      toast({ title: "Lab results saved", description: `${Object.keys(numericValues).length} result${Object.keys(numericValues).length === 1 ? "" : "s"} saved to your account.` });
      setValues({});
      setDocumentId(null);
      setUploadFile(null);
    } catch (error: any) {
      const message = error?.response?.data?.message || error?.message || "Your lab results could not be saved.";
      toast({ title: "Could not save results", description: message, variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#eef5f5]">
      <header className="sticky top-0 z-10 bg-background/80 backdrop-blur-md border-b border-border px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="p-1.5 rounded-lg hover:bg-secondary">
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
        <div className="flex-1">
          <h1 className="font-display text-lg font-bold text-foreground">Add Lab Results</h1>
          <p className="text-xs text-muted-foreground">{filledCount}/12 biomarkers entered</p>
        </div>
      </header>

      <div className="p-4 space-y-4 pb-28">
        {/* Tab Switcher */}
        <div className="sticky top-[57px] z-[9] -mx-4 flex border-b border-border bg-background">
          {(["manual", "upload"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`relative flex-1 py-4 text-sm font-semibold font-display transition-colors ${
                activeTab === tab
                  ? "text-primary after:absolute after:bottom-0 after:left-1/2 after:h-1 after:w-1/2 after:-translate-x-1/2 after:rounded-t-full after:bg-primary"
                  : "text-foreground"
              }`}
            >
              {tab === "manual" ? "Manual Entry" : "Upload PDF"}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {activeTab === "manual" ? (
            <motion.div
              key="manual"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-5 pt-5"
            >
              <div className="space-y-5">
                {BIOMARKERS.map((bm) => (
                  <div key={bm.key} className="space-y-2">
                    <label htmlFor={`lab-${bm.key}`} className="font-display font-semibold text-sm text-foreground">{bm.label} ({bm.unit})</label>
                    <div className="relative">
                      <Input
                        id={`lab-${bm.key}`}
                        inputMode="decimal"
                        placeholder={bm.placeholder}
                        value={values[bm.key] || ""}
                        onChange={(e) => handleChange(bm.key, e.target.value)}
                        className="h-12 rounded-xl border-2 border-[#d8e5e7] bg-card px-4 pr-20 text-base placeholder:text-[#b5caca]"
                      />
                      <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">{bm.reference}</span>
                      {values[bm.key]?.trim() && <Check className="absolute right-[4.5rem] top-1/2 h-4 w-4 -translate-y-1/2 text-accent" />}
                    </div>
                  </div>
                ))}
              </div>
              {/* Optional test context — improves interpretation accuracy */}
              <div className="rounded-xl border border-border bg-secondary/40 p-4 space-y-4">
                <div>
                  <p className="font-display font-semibold text-sm text-foreground">About this test (optional)</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Helps the interpretation account for timing and medications.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-foreground" htmlFor="lab-date">Test date</label>
                    <Input id="lab-date" type="date" value={resultDate} max={new Date().toISOString().slice(0, 10)}
                      onChange={(e) => setResultDate(e.target.value)}
                      className="h-10 rounded-lg border-border bg-card text-sm" />
                  </div>
                  {isFemale && <div className="space-y-1.5">
                    <label className="text-xs font-medium text-foreground" htmlFor="lab-cycle-day">Cycle day</label>
                    <Input id="lab-cycle-day" inputMode="numeric" placeholder="e.g. 3"
                      value={cycleDay} onChange={(e) => { if (/^\d{0,2}$/.test(e.target.value)) setCycleDay(e.target.value); }}
                      className="h-10 rounded-lg border-border bg-card text-sm" />
                  </div>}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {([
                    ["Fasting sample", fasting, setFasting],
                    ["Currently pregnant", pregnant, setPregnant],
                    ["On hormonal contraception", contraception, setContraception],
                    ["Taking metformin", metformin, setMetformin],
                  ] as const).filter(([label]) => isFemale || (label !== "Currently pregnant" && label !== "On hormonal contraception")).map(([label, val, setter]) => (
                    <div key={label} className="space-y-1.5">
                      <p className="text-xs font-medium text-foreground">{label}</p>
                      <div className="flex rounded-lg border border-border overflow-hidden">
                        {(["yes", "no"] as const).map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setter(val === opt ? "" : opt)}
                            className={`flex-1 py-1.5 text-xs font-medium capitalize transition-colors ${
                              val === opt ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:bg-secondary"
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-foreground">Symptoms (optional)</p>
                  <div className="flex flex-wrap gap-1.5">
                    {SYMPTOM_OPTIONS.filter(s => isFemale || s.key !== "missed_periods").map((s) => (
                      <button
                        key={s.key}
                        type="button"
                        onClick={() => toggleSymptom(s.key)}
                        className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                          symptoms.includes(s.key)
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border bg-card text-muted-foreground hover:bg-secondary"
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <p className="px-1 text-xs leading-relaxed text-muted-foreground">
                Reference ranges can vary by laboratory and individual circumstances. Use the range printed on your report and discuss results with your clinician.
              </p>

              {lastInterpretation && (
                <LabInterpretationCard interpretation={lastInterpretation} />
              )}

              {savedResults.length > 0 && (
                <section className="space-y-3 pt-3" aria-label="Saved lab results">
                  <h2 className="font-display font-semibold text-sm text-foreground">Recently saved</h2>
                  {savedResults.slice(0, 3).map((result) => (
                    <Card key={result.id} className="border-border bg-card shadow-none">
                      <CardContent className="p-4">
                        <p className="mb-2 text-xs text-muted-foreground">
                          {result.result_date ? new Date(`${result.result_date}T00:00:00`).toLocaleDateString() : new Date(result.created_at).toLocaleDateString()}
                        </p>
                        <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                          {Object.entries(result.values).map(([key, value]) => {
                            const marker = BIOMARKERS.find((item) => item.key === key);
                            return <p key={key} className="text-xs text-foreground">{marker?.label || key}: {value} {marker?.unit}</p>;
                          })}
                        </div>
                        {result.interpretation && (
                          <button
                            type="button"
                            onClick={() => setExpandedResultId(expandedResultId === result.id ? null : result.id)}
                            className="mt-3 text-xs font-semibold text-primary hover:underline"
                          >
                            {expandedResultId === result.id
                              ? "Hide interpretation"
                              : `View interpretation (${result.interpretation.patterns.filter((p) => !p.suppressed).length} finding${result.interpretation.patterns.filter((p) => !p.suppressed).length === 1 ? "" : "s"})`}
                          </button>
                        )}
                        {expandedResultId === result.id && result.interpretation && (
                          <div className="mt-3">
                            <LabInterpretationCard interpretation={result.interpretation} />
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </section>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="upload"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-4 pt-5"
            >
              <Card className="relative mt-8 cursor-pointer border-2 border-primary/30 bg-card">
                <input
                  type="file"
                  aria-label="Choose a lab report"
                  accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                  className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
                  onChange={handleFileChange}
                />
                <CardContent className="min-h-[21rem] p-8 flex flex-col items-center justify-center text-center gap-3">
                  <div className="w-14 h-14 flex items-center justify-center text-primary">
                    <Upload className="w-10 h-10" />
                  </div>
                  <div>
                    <p className="font-display font-bold text-foreground">Tap to upload PDF, JPG, or PNG</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Text-based PDFs are checked for lab values. Images and scanned reports need manual entry.
                    </p>
                  </div>
                  <Button variant="outline-clinical" size="sm" tabIndex={-1} aria-hidden="true">
                    Tap to choose file
                  </Button>
                </CardContent>
              </Card>

              {uploadFile && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                  <Card className="border-accent/30 bg-accent/5">
                    <CardContent className="p-4 flex items-center gap-3">
                      <FileText className="w-5 h-5 text-accent" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-foreground truncate">{uploadFile.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {(uploadFile.size / 1024).toFixed(0)} KB
                        </p>
                      </div>
                      <Badge className="bg-accent/10 text-accent border-0">{isUploading ? "Uploading…" : documentId ? "Uploaded securely" : "Selected"}</Badge>
                    </CardContent>
                  </Card>
                </motion.div>
              )}

              <div className="bg-secondary/50 rounded-xl p-4 flex gap-3">
                <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <p className="text-sm text-amber-700 leading-relaxed">
                  Reports are stored privately with your account. Text in PDFs may be suggested as values; images and scanned PDFs are saved for manual entry. Review every suggested value before saving.
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom CTA */}
      {activeTab === "manual" && <div className="fixed bottom-0 left-0 right-0 bg-background/80 backdrop-blur-md border-t border-border p-4">
        <Button
          variant="clinical"
          size="lg"
          className="w-full"
          onClick={handleSubmit}
          disabled={filledCount === 0 || isSaving || isUploading}
        >
          {isSaving ? "Saving…" : "Save Lab Results"}
        </Button>
      </div>}
    </div>
  );
};

export default LabResultsUpload;
