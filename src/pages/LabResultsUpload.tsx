import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Upload, FileText, Check, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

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
];

const LabResultsUpload = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [values, setValues] = useState<Record<string, string>>({});
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [activeTab, setActiveTab] = useState<"manual" | "upload">("manual");

  const filledCount = Object.values(values).filter((v) => v.trim() !== "").length;

  const handleChange = (key: string, val: string) => {
    if (val !== "" && !/^\d*\.?\d*$/.test(val)) return;
    setValues((prev) => ({ ...prev, [key]: val }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validTypes = ["application/pdf", "image/jpeg", "image/png"];
    if (validTypes.includes(file.type)) {
      setUploadFile(file);
    } else {
      e.target.value = "";
      toast({ title: "Unsupported file", description: "Choose a PDF, JPG, or PNG image.", variant: "destructive" });
    }
  };

  const handleSubmit = () => {
    toast({
      title: "Lab results aren’t connected yet",
      description: "Your entries have not been saved. Connect the lab-results service to enable secure saving and document extraction.",
      variant: "destructive",
    });
  };

  return (
    <div className="min-h-screen bg-[#eef5f5]">
      <header className="sticky top-0 z-10 bg-background/80 backdrop-blur-md border-b border-border px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="p-1.5 rounded-lg hover:bg-secondary">
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
        <div className="flex-1">
          <h1 className="font-display text-lg font-bold text-foreground">Add Lab Results</h1>
          <p className="text-xs text-muted-foreground">{filledCount}/9 biomarkers entered</p>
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
              <p className="px-1 text-xs leading-relaxed text-muted-foreground">
                Reference ranges can vary by laboratory and individual circumstances. Use the range printed on your report and discuss results with your clinician.
              </p>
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
                      AI extraction is not connected yet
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
                      <Badge className="bg-accent/10 text-accent border-0">Ready</Badge>
                    </CardContent>
                  </Card>
                </motion.div>
              )}

              <div className="bg-secondary/50 rounded-xl p-4 flex gap-3">
                <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <p className="text-sm text-amber-700 leading-relaxed">
                  Extracted values will be shown for your review before saving. Extraction and saving are not available yet; selecting a file does not upload or store it.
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
          disabled={filledCount === 0}
        >
          Save Lab Results
        </Button>
      </div>}
    </div>
  );
};

export default LabResultsUpload;
