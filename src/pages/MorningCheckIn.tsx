import { useState, useEffect, useCallback, useRef } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Sun, Info, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { useCheckinSession } from "@/hooks/useCheckinSession";
import { useUserGender } from "@/hooks/useUserGender";
import VASSlider from "@/components/VASSlider";
import { cn } from "@/lib/utils";

const TEAL_PRIMARY = '#00897B';

// Banding must match MorningCheckin.HyperalgesiaLabel on the backend:
// 0 = None, 0.1–3.9 = Mild, 4–6.9 = Moderate, 7–10 = Severe.
const getHyperalgesiaBand = (score: number): { color: string; label: string } => {
  if (score <= 0) return { color: '#27AE60', label: 'None' };
  if (score <= 3.9) return { color: '#F39C12', label: 'Mild' };
  if (score <= 6.9) return { color: '#E67E22', label: 'Moderate' };
  return { color: '#E74C3C', label: 'Severe' };
};

const useDebounce = <T,>(value: T, delay: number): T => {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
};

const MorningCheckInFemale = () => {
  const navigate = useNavigate();
  const { isMale } = useUserGender();
  const { loading, error, todayStatus, sessionId, isAlreadyComplete, retrySession, submitMorningData, submitHRV, completeSession, autosave } = useCheckinSession('morning');
  const [step, setStep] = useState<'form' | 'done' | 'error' | 'blocked'>('form');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [predictionsTriggered, setPredictionsTriggered] = useState(false);

  const [fatigue, setFatigue] = useState(0);
  const [pelvicPressure, setPelvicPressure] = useState(0);
  const [psqSkin, setPsqSkin] = useState(0);
  const [psqMuscle, setPsqMuscle] = useState(0);
  const [psqBody, setPsqBody] = useState(0);

  // Male block — core symptom sliders
  const [genitalDiscomfort, setGenitalDiscomfort] = useState(0);
  const [urinarySymptoms, setUrinarySymptoms] = useState(0);
  const [lowerBackHip, setLowerBackHip] = useState(0);
  const [nocturia, setNocturia] = useState('');

  // Male vitality trio — optional, null until the user rates them (10 = best)
  const [vitalityLibido, setVitalityLibido] = useState<number | null>(null);
  const [vitalityMentalDrive, setVitalityMentalDrive] = useState<number | null>(null);
  const [vitalityErection, setVitalityErection] = useState<number | null>(null);

  const hyperalgesiaIndex = (psqSkin + psqMuscle + psqBody) / 3;
  const hyperalgesiaSeverity = getHyperalgesiaBand(hyperalgesiaIndex);

  // Morning window mirrors the backend _checkin_window_error rule and the
  // dashboard's greyed-out tap: 5:00 AM – 11:59 AM local.
  const currentHour = new Date().getHours();
  const isMorningOpen = currentHour >= 5 && currentHour < 12;
  const isBlocked = !isMorningOpen;

  const vitalityValues = [vitalityLibido, vitalityMentalDrive, vitalityErection].filter(
    (v): v is number => v !== null
  );
  const vitalityDeficit =
    vitalityValues.length > 0
      ? Math.max(0, 10 - vitalityValues.reduce((a, b) => a + b, 0) / vitalityValues.length)
      : null;

  const malePayload = isMale
    ? {
        genital_discomfort_vas: genitalDiscomfort,
        urinary_symptoms_vas: urinarySymptoms,
        lower_back_hip_pain_vas: lowerBackHip,
        ...(nocturia !== '' ? { nocturia_count: Math.min(10, Math.max(0, parseInt(nocturia, 10) || 0)) } : {}),
        // Optional vitality items are omitted until rated so they never
        // overwrite a previously saved value with null.
        ...(vitalityLibido !== null ? { vitality_libido: vitalityLibido } : {}),
        ...(vitalityMentalDrive !== null ? { vitality_mental_drive: vitalityMentalDrive } : {}),
        ...(vitalityErection !== null ? { vitality_morning_erection: vitalityErection } : {}),
      }
    : {};

  const autosavePayload = useDebounce(
    { fatigue_vas: fatigue, pelvic_pressure_vas: pelvicPressure, psq_skin_sensitivity: psqSkin, psq_muscle_pressure_pain: psqMuscle, psq_body_tenderness: psqBody, ...malePayload },
    2000
  );

  const prevPayloadRef = useRef<string>('');

  useEffect(() => {
    const payloadStr = JSON.stringify(autosavePayload);
    if (payloadStr !== prevPayloadRef.current && sessionId) {
      prevPayloadRef.current = payloadStr;
      autosave(autosavePayload as Record<string, unknown>);
    }
  }, [autosavePayload, sessionId, autosave]);

  useEffect(() => {
    if (isAlreadyComplete || todayStatus?.morning_status === 'complete') {
      setStep('done');
    } else if (isBlocked) {
      setStep('blocked');
    }
  }, [isAlreadyComplete, todayStatus, isBlocked]);

  useEffect(() => {
    if (error && !loading && !isBlocked) {
      setStep('error');
    }
  }, [error, loading, isBlocked]);

  const handleSubmit = async () => {
    if (!sessionId) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      await submitMorningData({
        fatigue_vas: fatigue,
        pelvic_pressure_vas: pelvicPressure,
        psq_skin_sensitivity: psqSkin,
        psq_muscle_pressure_pain: psqMuscle,
        psq_body_tenderness: psqBody,
        ...malePayload,
      });
    } catch (err: any) {
      setSubmitError(err.message || 'Failed to save. Please try again.');
      toast({ title: 'Error', description: err.message || 'Failed to save. Please try again.', variant: 'destructive' });
      setSubmitting(false);
      return;
    }

    try {
      await submitHRV(null);
    } catch {
      // HRV skip failure is non-blocking
    }

    try {
      const result = await completeSession();
      setPredictionsTriggered(result.predictions_triggered);
      toast({ title: 'Morning check-in complete ✓', description: 'See you this evening!' });
      navigate('/dashboard');
    } catch (err: any) {
      setSubmitError(err.message || 'Submission failed. Please try again.');
      toast({ title: 'Submission failed', description: 'Please try again.', variant: 'destructive' });
      setSubmitting(false);
    }
  };

  const handleHRVSkip = async () => {
    if (!sessionId) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      await submitHRV(null);
    } catch {
      // Non-blocking
    }

    try {
      const result = await completeSession();
      setPredictionsTriggered(result.predictions_triggered);
      toast({ title: 'Morning check-in complete ✓', description: 'See you this evening!' });
      navigate('/dashboard');
    } catch (err: any) {
      setSubmitError(err.message || 'Submission failed. Please try again.');
      toast({ title: 'Submission failed', description: 'Please try again.', variant: 'destructive' });
      setSubmitting(false);
    }
  };

  const renderForm = () => (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <VASSlider
        label="Physical Fatigue"
        description="How tired or physically drained do you feel?"
        value={fatigue}
        onChange={setFatigue}
        min={0}
        max={10}
        lowLabel="Energized"
        highLabel="Exhausted"
      />

      <div className="mt-8">
        <VASSlider
          label={isMale ? "Pelvic / Perineal Pressure" : "Pelvic Pressure"}
          description={isMale
            ? "Any pressure, heaviness or discomfort between the scrotum and anus, or in the lower abdomen?"
            : "Any lower abdominal pressure or discomfort?"}
          value={pelvicPressure}
          onChange={setPelvicPressure}
          min={0}
          max={10}
          lowLabel="No pressure"
          highLabel="Intense"
        />
      </div>

      {isMale && (
        <>
          <div className="mt-8">
            <VASSlider
              label="Genital / Testicular Discomfort"
              description="Any pain or aching in the testicles, penis or groin?"
              value={genitalDiscomfort}
              onChange={setGenitalDiscomfort}
              min={0}
              max={10}
              lowLabel="No pain"
              highLabel="Severe"
            />
          </div>

          <div className="mt-8">
            <VASSlider
              label="Urinary Symptoms"
              description="Any burning, urgency or weak flow this morning?"
              value={urinarySymptoms}
              onChange={setUrinarySymptoms}
              min={0}
              max={10}
              lowLabel="None"
              highLabel="Severe"
            />
          </div>

          <div className="mt-8">
            <VASSlider
              label="Lower Back / Hip Pain"
              description="How stiff or painful is your lower back or hips on waking?"
              value={lowerBackHip}
              onChange={setLowerBackHip}
              min={0}
              max={10}
              lowLabel="No pain"
              highLabel="Severe"
            />
          </div>

          <div className="mt-8 rounded-xl border border-gray-200 bg-white p-4">
            <label className="text-sm font-medium text-gray-700 block mb-1">Night-time voids (nocturia)</label>
            <p className="text-xs text-gray-500 mb-3">How many times did you wake to urinate last night?</p>
            <Input
              type="number"
              min={0}
              max={10}
              placeholder="e.g. 1"
              value={nocturia}
              onChange={(e) => setNocturia(e.target.value)}
              className="w-24"
            />
          </div>
        </>
      )}

      <div className="mt-8 rounded-xl border border-gray-200 bg-teal-50 p-4">
        <div className="flex items-center gap-2 mb-3">
          <Info className="w-4 h-4 text-teal-600" />
          <p className="font-semibold text-teal-800 text-sm">Painful Touch / Hyperalgesia</p>
        </div>
        <p className="text-xs text-teal-700 mb-4">Pain Sensitivity Questionnaire (PSQ-3)</p>

        <div className="space-y-4">
          <VASSlider
            label="Skin Sensitivity"
            description="How sensitive is your skin to light touch today?"
            value={psqSkin}
            onChange={setPsqSkin}
            min={0}
            max={10}
            lowLabel="No pain"
            highLabel="Severe"
          />

          <VASSlider
            label="Muscle Pressure Pain"
            description="Does pressure on your muscles feel painful today?"
            value={psqMuscle}
            onChange={setPsqMuscle}
            min={0}
            max={10}
            lowLabel="No pain"
            highLabel="Severe"
          />

          <VASSlider
            label="Overall Body Tenderness"
            description="How would you rate your overall body tenderness?"
            value={psqBody}
            onChange={setPsqBody}
            min={0}
            max={10}
            lowLabel="No pain"
            highLabel="Severe"
          />
        </div>

        <div className="mt-4 p-3 bg-white rounded-lg border border-teal-100">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-700">Hyperalgesia Index</span>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold" style={{ color: hyperalgesiaSeverity.color }}>
                {hyperalgesiaIndex.toFixed(1)}
              </span>
              <span className="text-xs text-gray-500">/10</span>
              <span
                className="px-2 py-0.5 rounded-full text-xs font-medium text-white"
                style={{ backgroundColor: hyperalgesiaSeverity.color }}
              >
                {hyperalgesiaSeverity.label}
              </span>
            </div>
          </div>
        </div>
      </div>

      {isMale && (
        <div className="mt-8 rounded-xl border border-gray-200 bg-white p-4">
          <div className="flex items-center gap-2 mb-1">
            <Info className="w-4 h-4 text-teal-600" />
            <p className="font-semibold text-teal-800 text-sm">Vitality (optional)</p>
          </div>
          <p className="text-xs text-gray-500 mb-4">
            Morning hormonal & vitality check — higher is better. Skip any you don't want to rate.
          </p>

          <div className="space-y-4">
            <VASSlider
              label="Morning Erection Quality"
              description="Firmness and presence on waking"
              value={vitalityErection ?? 0}
              onChange={setVitalityErection}
              min={0}
              max={10}
              lowLabel="None"
              highLabel="Strong"
            />
            <VASSlider
              label="Libido / Drive"
              description="Interest in intimacy today"
              value={vitalityLibido ?? 0}
              onChange={setVitalityLibido}
              min={0}
              max={10}
              lowLabel="None"
              highLabel="High"
            />
            <VASSlider
              label="Mental Drive / Mood"
              description="Motivation and mood on waking"
              value={vitalityMentalDrive ?? 0}
              onChange={setVitalityMentalDrive}
              min={0}
              max={10}
              lowLabel="Low"
              highLabel="High"
            />
          </div>

          {vitalityDeficit !== null && (
            <div className="mt-4 p-3 bg-teal-50 rounded-lg border border-teal-100">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700">Vitality Deficit Index</span>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold text-teal-700">{vitalityDeficit.toFixed(1)}</span>
                  <span className="text-xs text-gray-500">/10</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {submitError && (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm text-red-700">{submitError}</p>
        </div>
      )}

      <div className="mt-8 space-y-3">
        <Button
          onClick={handleSubmit}
          disabled={submitting || !sessionId}
          className="w-full h-12 rounded-xl text-white font-semibold"
          style={{ backgroundColor: TEAL_PRIMARY }}
        >
          {submitting ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Saving...</> : 'Complete Morning Check-In'}
        </Button>

        <Button
          variant="outline"
          onClick={handleHRVSkip}
          disabled={submitting || !sessionId}
          className="w-full h-10 rounded-xl"
        >
          Skip HRV & Complete
        </Button>
      </div>
    </motion.div>
  );

  const renderDone = () => (
    <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center py-12">
      <div className="h-20 w-20 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
        <Check className="h-10 w-10 text-green-600" />
      </div>
      <h3 className="text-lg font-bold text-gray-900 mb-2">Morning Check-In Complete!</h3>
      <p className="text-sm text-gray-500">Your data has been recorded.</p>
      {predictionsTriggered && (
        <p className="text-xs text-teal-600 mt-2">Risk score is being updated...</p>
      )}
    </motion.div>
  );

  const renderBlocked = () => (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-8">
      <div className="h-16 w-16 rounded-full bg-orange-100 flex items-center justify-center mx-auto mb-4">
        <Sun className="h-8 w-8 text-orange-600" />
      </div>
      <h3 className="text-lg font-bold text-gray-900 mb-2">Morning Check-In Not Available</h3>
      <p className="text-sm text-gray-500 mb-4">
        Morning check-in is available from 5:00 AM until 12:00 PM.
      </p>
      <Button
        onClick={() => navigate('/dashboard')}
        className="w-full h-12 rounded-xl text-white font-semibold"
        style={{ backgroundColor: TEAL_PRIMARY }}
      >
        Go to Dashboard
      </Button>
    </motion.div>
  );

  const renderError = () => (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-8">
      <div className="h-16 w-16 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
        <span className="text-3xl">!</span>
      </div>
      <h3 className="text-lg font-bold text-gray-900 mb-2">Unable to Start Check-In</h3>
      <p className="text-sm text-gray-500 mb-6">{error || 'Could not start your check-in session. Tap to try again.'}</p>
      <Button
        onClick={retrySession}
        className="w-full h-12 rounded-xl text-white font-semibold"
        style={{ backgroundColor: TEAL_PRIMARY }}
      >
        Try Again
      </Button>
    </motion.div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="px-6 pt-8 pb-4" style={{ backgroundColor: TEAL_PRIMARY }}>
        <div className="flex items-center justify-between mb-4">
          <button onClick={() => navigate('/dashboard')} className="flex items-center gap-1 rounded-full px-3 py-2 text-white/80 transition duration-200 ease-in-out hover:bg-white hover:text-green-600 focus:outline-none focus:ring-2 focus:ring-white focus:ring-opacity-50">
            <ArrowLeft className="w-5 h-5" />
            <span className="text-sm">Back</span>
          </button>
          <div className="flex items-center gap-2 text-white text-sm">
            <div className="h-2 w-2 rounded-full bg-amber-400" />
            Morning Check-In
          </div>
        </div>
        <div className="inline-flex flex-col rounded-xl px-3 py-2">
          <h1 className="text-xl font-bold text-white font-[var(--font-display)] flex items-center gap-2">
            <Sun className="w-5 h-5" />
            Symptom Intensity Logging
          </h1>
          <p className="text-white/70 text-sm mt-1">How are you feeling this morning?</p>
        </div>
      </div>

      <div className="px-6 py-6 max-w-lg mx-auto">
        {(loading && !sessionId && !error) ? (
          <div className="text-center py-8">
            <div className="h-8 w-8 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-500">Loading...</p>
          </div>
        ) : step === 'error' ? renderError() : step === 'blocked' ? renderBlocked() : step === 'form' ? renderForm() : renderDone()}
      </div>
    </div>
  );
};

export default MorningCheckInFemale;
