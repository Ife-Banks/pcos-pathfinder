import { AlertTriangle, Info, Stethoscope } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { LabInterpretation, LabPattern } from "@/services/labResultService";

const CONFIDENCE_LABEL: Record<string, string> = {
  strong_signal: "Strong signal",
  likely: "Likely pattern",
  possible: "Possible pattern",
};

const CONFIDENCE_CLASS: Record<string, string> = {
  strong_signal: "bg-red-100 text-red-700 border-red-200",
  likely: "bg-amber-100 text-amber-700 border-amber-200",
  possible: "bg-sky-100 text-sky-700 border-sky-200",
};

const FLAG_LABEL: Record<string, string> = {
  LOW: "Low",
  NORMAL: "Normal",
  HIGH: "High",
  VERY_HIGH: "Very high",
  VERY_LOW: "Very low",
  CRITICAL_LOW: "Critically low",
  PREDIABETES_RANGE: "Prediabetes range",
  DIABETES_RANGE: "Diabetes range",
  BORDERLINE: "Borderline",
  ELEVATED: "Elevated",
};

const FLAG_CLASS: Record<string, string> = {
  LOW: "bg-red-100 text-red-700 border-red-200",
  CRITICAL_LOW: "bg-red-200 text-red-800 border-red-300",
  VERY_LOW: "bg-red-100 text-red-700 border-red-200",
  HIGH: "bg-amber-100 text-amber-700 border-amber-200",
  VERY_HIGH: "bg-red-100 text-red-700 border-red-200",
  DIABETES_RANGE: "bg-red-200 text-red-800 border-red-300",
  PREDIABETES_RANGE: "bg-amber-100 text-amber-700 border-amber-200",
  BORDERLINE: "bg-amber-50 text-amber-700 border-amber-200",
  ELEVATED: "bg-amber-100 text-amber-700 border-amber-200",
  NORMAL: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

const PCOS_TIER_LABEL: Record<string, string> = {
  no_strong_pattern: "No strong PCOS pattern",
  some_features: "Some features consistent with PCOS",
  consistent: "Pattern consistent with PCOS",
};

function FlagBadge({ flag }: { flag: string | null }) {
  if (!flag) return null;
  return (
    <Badge variant="outline" className={`text-[10px] font-semibold whitespace-nowrap ${FLAG_CLASS[flag] || "bg-secondary text-muted-foreground border-border"}`}>
      {FLAG_LABEL[flag] || flag}
    </Badge>
  );
}

function PatternRow({ pattern }: { pattern: LabPattern }) {
  if (pattern.suppressed) {
    return (
      <div className="rounded-lg border border-dashed border-border bg-secondary/40 px-3 py-2">
        <p className="text-xs font-semibold text-muted-foreground">{pattern.name}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{pattern.suppression_note || "Not evaluated with the information provided."}</p>
      </div>
    );
  }
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2.5 space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-foreground">{pattern.name}</p>
        <Badge variant="outline" className={`text-[10px] font-semibold ${CONFIDENCE_CLASS[pattern.confidence] || CONFIDENCE_CLASS.possible}`}>
          {CONFIDENCE_LABEL[pattern.confidence] || pattern.confidence}
        </Badge>
      </div>
      <p className="text-xs leading-relaxed text-foreground">{pattern.message}</p>
      {pattern.reason && <p className="text-[11px] text-muted-foreground">{pattern.reason}</p>}
      {pattern.missing_inputs && pattern.missing_inputs.length > 0 && (
        <p className="text-[11px] text-muted-foreground">
          To improve this result, add: {pattern.missing_inputs.join(", ")}.
        </p>
      )}
      {pattern.next_steps && pattern.next_steps.length > 0 && (
        <p className="text-[11px] text-muted-foreground">
          Next step: {pattern.next_steps.join(" · ")}
        </p>
      )}
    </div>
  );
}

/**
 * Renders the server-computed lab interpretation verbatim.
 * Thresholds and wording live on the backend — this component only displays.
 */
export function LabInterpretationCard({ interpretation }: { interpretation: LabInterpretation }) {
  const active = interpretation.patterns.filter((p) => !p.suppressed);
  const suppressed = interpretation.patterns.filter((p) => p.suppressed);

  return (
    <Card className="border-primary/25 bg-card">
      <CardContent className="p-4 space-y-4">
        <div className="flex items-center gap-2">
          <Stethoscope className="w-4 h-4 text-primary" />
          <h3 className="font-display font-semibold text-sm text-foreground">What your results may suggest</h3>
        </div>

        {interpretation.critical_alerts.length > 0 && (
          <div className="space-y-2">
            {interpretation.critical_alerts.map((alert, i) => (
              <div
                key={i}
                className={`flex gap-2 rounded-lg border px-3 py-2 text-xs leading-relaxed ${
                  alert.severity === "urgent"
                    ? "border-red-300 bg-red-50 text-red-800"
                    : "border-amber-300 bg-amber-50 text-amber-800"
                }`}
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{alert.message}</span>
              </div>
            ))}
          </div>
        )}

        {interpretation.pcos_pattern && (
          <div className="rounded-lg border border-primary/30 bg-primary/5 px-3 py-2.5 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-foreground">PCOS pattern score</p>
              <Badge variant="outline" className="text-[10px] font-semibold bg-primary/10 text-primary border-primary/30">
                {interpretation.pcos_pattern.score}/6
              </Badge>
            </div>
            <p className="text-[11px] font-medium text-primary">
              {PCOS_TIER_LABEL[interpretation.pcos_pattern.tier] || interpretation.pcos_pattern.tier}
            </p>
            <p className="text-xs leading-relaxed text-foreground">{interpretation.pcos_pattern.message}</p>
          </div>
        )}

        {(interpretation.parameters || interpretation.derived) && (
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Your values
            </p>
            <div className="rounded-lg border border-border divide-y divide-border">
              {Object.entries(interpretation.parameters || {}).map(([key, p]) => (
                <div key={key} className="flex items-center justify-between gap-2 px-3 py-2">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-foreground truncate">{p.label}</p>
                    <p className="text-[10px] text-muted-foreground">
                      {p.value} {p.unit} · ref {p.reference}
                    </p>
                    {!p.flag && p.flag_meaning && (
                      <p className="text-[10px] text-amber-600 dark:text-amber-400 mt-0.5">
                        no flag — ranges not validated for this profile
                      </p>
                    )}
                  </div>
                  <FlagBadge flag={p.flag} />
                </div>
              ))}
              {Object.entries(interpretation.derived || {}).map(([key, d]) => (
                <div key={key} className="flex items-center justify-between gap-2 px-3 py-2 bg-secondary/30">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-foreground">
                      {key === "homa_ir" ? "HOMA-IR (insulin resistance index)" : "LH:FSH ratio"}
                    </p>
                    <p className="text-[10px] text-muted-foreground">calculated from your results</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-foreground">{d.value}</span>
                    <FlagBadge flag={d.flag} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {active.length > 0 ? (
          <div className="space-y-2">
            {active.map((p) => <PatternRow key={p.id} pattern={p} />)}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            No strong patterns stood out in these results. This does not rule out a condition —
            discuss any symptoms with your doctor.
          </p>
        )}

        {suppressed.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Not evaluated</p>
            {suppressed.slice(0, 4).map((p) => <PatternRow key={p.id} pattern={p} />)}
          </div>
        )}

        {interpretation.context_notes.length > 0 && (
          <div className="space-y-1.5 rounded-lg bg-secondary/60 px-3 py-2.5">
            {interpretation.context_notes.map((note, i) => (
              <p key={i} className="flex gap-2 text-[11px] leading-relaxed text-muted-foreground">
                <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{note}</span>
              </p>
            ))}
          </div>
        )}

        {interpretation.suggested_tests.length > 0 && (
          <p className="text-[11px] text-muted-foreground">
            Tests that could add confidence: {interpretation.suggested_tests.join(", ")}.
          </p>
        )}

        <p className="border-t border-border pt-3 text-[11px] leading-relaxed text-muted-foreground">
          {interpretation.disclaimer}
        </p>
      </CardContent>
    </Card>
  );
}
