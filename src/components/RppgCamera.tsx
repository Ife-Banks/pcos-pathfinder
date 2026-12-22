import React, { useState, useRef, useEffect } from 'react';
import { RppgSampler } from '@/utils/rppgSampler';

export interface RppgSessionPayload {
  rmssd: number;
  mean_temp: number;
  mean_eda: number;
  asi: number | null;
  session_type: 'morning' | 'evening' | 'baseline' | 'checkin';
  session_quality: 'good' | 'poor' | 'motion_artifact' | null;
}

export interface ReadinessState {
  lighting: 'checking' | 'good' | 'too_dark' | 'too_bright';
  stability: 'checking' | 'steady' | 'unsteady';
  allReady: boolean;
}

interface RppgCameraProps {
  onCaptureComplete: (metrics: RppgSessionPayload) => void;
  onCaptureError: (error: string) => void;
  isCapturing: boolean;
  setIsCapturing: (capturing: boolean) => void;
  showPreview?: boolean;
  onReadinessChange?: (readiness: ReadinessState) => void;
}

// ─── Signal Processing Utilities ─────────────────────────────────────

function mean(arr: number[]): number {
  if (!arr.length) return 0;
  return arr.reduce((s, v) => s + v, 0) / arr.length;
}

function std(arr: number[]): number {
  if (arr.length < 2) return 0;
  const m = mean(arr);
  return Math.sqrt(arr.reduce((s, v) => s + (v - m) ** 2, 0) / (arr.length - 1));
}

/** Remove peaks that produce physiologically impossible RR intervals. */
function filterPeaks(peaks: number[], minRR = 300): number[] {
  if (peaks.length < 2) return peaks;
  const filtered: number[] = [];
  for (let i = 0; i < peaks.length; i++) {
    if (i === 0) {
      filtered.push(peaks[i]);
    } else {
      const rr = peaks[i] - peaks[i - 1];
      if (rr >= minRR && rr <= 2000) filtered.push(peaks[i]);
    }
  }
  return filtered;
}

/** Remove RR interval outliers — keep only intervals within 60–140% of median. */
function filterRRIntervals(rrIntervals: number[]): number[] {
  if (rrIntervals.length < 6) return rrIntervals;
  const sorted = [...rrIntervals].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length * 0.5)];
  const lower = median * 0.6;
  const upper = median * 1.4;
  return rrIntervals.filter(rr => rr >= lower && rr <= upper);
}

/** Remove statistical outliers beyond 1.0 standard deviation from mean. */
function rejectRRIntervalOutliers(rrIntervals: number[]): number[] {
  if (rrIntervals.length < 6) return rrIntervals;
  const meanRR = mean(rrIntervals);
  const stdRR = std(rrIntervals);
  if (stdRR === 0) return rrIntervals;
  const threshold = stdRR * 1.0;
  return rrIntervals.filter(rr => Math.abs(rr - meanRR) <= threshold);
}

// A phone camera cannot measure EDA or skin temperature. The backend schema
// requires the fields, so send fixed conservative sentinels (same values the
// mobile app uses) instead of simulated readings.
const UNMEASURABLE_EDA = 0.5;
const UNMEASURABLE_TEMP = 33.5;

/** Compute Autonomic Stress Index from RMSSD, EDA, temperature */
function computeASI(rmssd: number, meanEda: number, meanTemp: number): number {
  const normRMSSD = Math.min(1, Math.max(0, 1 - rmssd / 100));
  const normEDA = Math.min(1, Math.max(0, meanEda / 10));
  const normTemp = Math.min(1, Math.max(0, Math.abs(meanTemp - 36.5) / 3));
  return parseFloat((0.4 * normRMSSD + 0.3 * normEDA + 0.3 * normTemp).toFixed(4));
}

// ─── Component ───────────────────────────────────────────────────────

const RppgCamera: React.FC<RppgCameraProps> = ({
  onCaptureComplete,
  onCaptureError,
  isCapturing,
  setIsCapturing,
  showPreview = false,
  onReadinessChange,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [secondsRemaining, setSecondsRemaining] = useState(60);
  const [signalQuality, setSignalQuality] = useState(0);
  const [liveHeartRate, setLiveHeartRate] = useState<number | null>(null);
  const [liveRMSSD, setLiveRMSSD] = useState<number | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [hasVideoReady, setHasVideoReady] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const [readiness, setReadiness] = useState<ReadinessState>({
    lighting: 'checking',
    stability: 'checking',
    allReady: false,
  });

  const animationFrameRef = useRef<number | null>(null);
  const frameCountRef = useRef(0);
  const captureStartTimeRef = useRef(0);
  const hasCompletedRef = useRef(false);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Skin-chroma/POS pulse extraction — same pipeline as RppgV8Camera.
  const samplerRef = useRef<RppgSampler>(new RppgSampler());
  const peakTimesRef = useRef<number[]>([]);
  const lastPeakTimeRef = useRef<number | null>(null);
  const adaptiveThresholdRef = useRef<number>(0);

  const finalMetricsRef = useRef<RppgSessionPayload | null>(null);
  const signalQualityRef = useRef(0);

  const cleanup = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setHasVideoReady(false);
  };

  useEffect(() => {
    if (!showPreview && !isCapturing) {
      cleanup();
      setHasVideoReady(false);
      return;
    }

    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'user',
            width: { ideal: 1280 },
            height: { ideal: 720 },
            frameRate: { ideal: 30 },
          },
          audio: false,
        });
        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          try { await videoRef.current.play(); } catch (_) { /* blocked */ }

          const checkVideo = () => {
            if (videoRef.current && videoRef.current.videoWidth > 0 && videoRef.current.videoHeight > 0) {
              setHasVideoReady(true);
            } else {
              setTimeout(checkVideo, 100);
            }
          };
          checkVideo();
          setCameraError(null);
        }
      } catch (error) {
        setCameraError('Camera access denied');
        onCaptureError('Failed to access camera');
      }
    };

    startCamera();
    return cleanup;
  }, [showPreview, isCapturing, onCaptureError]);

  useEffect(() => {
    if (!hasVideoReady || (!showPreview && !isCapturing)) return;

    if (isCapturing) {
      frameCountRef.current = 0;
      samplerRef.current.reset();
      peakTimesRef.current = [];
      lastPeakTimeRef.current = null;
      adaptiveThresholdRef.current = 0;
      setLiveHeartRate(null);
      setLiveRMSSD(null);
      captureStartTimeRef.current = performance.now();
      hasCompletedRef.current = false;
    }

    const processFrame = () => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || !video.srcObject) {
        animationFrameRef.current = requestAnimationFrame(processFrame);
        return;
      }

      const w = video.videoWidth;
      const h = video.videoHeight;
      if (!w || !h) {
        animationFrameRef.current = requestAnimationFrame(processFrame);
        return;
      }

      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) {
        animationFrameRef.current = requestAnimationFrame(processFrame);
        return;
      }

      try {
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        ctx.drawImage(video, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);

        // ~30 Hz gated sampling with real timestamps (see RppgV8Camera).
        const sampled = samplerRef.current.processFrame(imageData, performance.now());
        if (!sampled) {
          animationFrameRef.current = requestAnimationFrame(processFrame);
          return;
        }

        frameCountRef.current++;

        if (isCapturing) {
          detectPeak();

          if (frameCountRef.current % 30 === 0) {
            updateLiveMetrics();
          }

          if (frameCountRef.current % 10 === 0) {
            updateSignalQuality();
          }
        } else if (showPreview) {
          if (frameCountRef.current % 10 === 0) {
            updateSignalQuality();
            updateReadiness();
          }
        }
      } catch (_) { /* frame error */ }

      if (showPreview || isCapturing) {
        animationFrameRef.current = requestAnimationFrame(processFrame);
      }
    };

    animationFrameRef.current = requestAnimationFrame(processFrame);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
    };
  }, [showPreview, isCapturing, hasVideoReady]);

  useEffect(() => {
    if (!isCapturing) return;

    setElapsedSeconds(0);
    captureStartTimeRef.current = performance.now();
    hasCompletedRef.current = false;

    timerRef.current = setInterval(() => {
      const elapsed = Math.floor((performance.now() - captureStartTimeRef.current) / 1000);
      setElapsedSeconds(elapsed);
      setSecondsRemaining(Math.max(0, 60 - elapsed));

      if (elapsed >= 60) {
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
        computeFinalMetrics();
        if (!hasCompletedRef.current) {
          hasCompletedRef.current = true;
          const payload = finalMetricsRef.current || buildFallbackPayload();
          onCaptureComplete(payload);
          setIsCapturing(false);
        }
      }
    }, 1000);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isCapturing, onCaptureComplete, setIsCapturing]);

  function detectPeak() {
    const { values: buffer, times } = samplerRef.current.getActiveTrace();
    const n = buffer.length;
    if (n < 10) return;
    if (signalQualityRef.current < 25) return;

    const now = times[n - 1];
    const recent = buffer.slice(-30);
    const minVal = Math.min(...recent);
    const maxVal = Math.max(...recent);
    const range = maxVal - minVal;
    if (range < 0.5) return;

    // Compute prominence to filter noise peaks
    const currentVal = buffer[n - 1];
    const prominence = currentVal - minVal;
    const prominenceThreshold = range * 0.3;
    const hasProminence = prominence >= prominenceThreshold;

    const normalized = (buffer[n - 1] - minVal) / range;
    adaptiveThresholdRef.current = minVal + 0.7 * range;

    if (hasProminence && normalized > 0.7 && buffer[n - 1] <= buffer[n - 2] && buffer[n - 2] > buffer[n - 3]) {
      const lastPeak = lastPeakTimeRef.current;
      const minRR = 300;
      if (lastPeak === null || (now - lastPeak) >= minRR) {
        peakTimesRef.current.push(now);
        lastPeakTimeRef.current = now;
      }
    }
  }

  function updateSignalQuality() {
    const q = Math.round(samplerRef.current.quality01 * 100);
    signalQualityRef.current = q;
    setSignalQuality(q);
  }

  function updateReadiness() {
    const sampler = samplerRef.current;
    if (sampler.sampleTimes.length < 30) return;

    const luma = sampler.luma;
    const lighting: ReadinessState['lighting'] =
      luma < 0 ? 'checking' :
      luma < 55 ? 'too_dark' :
      luma > 205 ? 'too_bright' : 'good';

    const stability: ReadinessState['stability'] =
      sampler.lumaStd < 3 ? 'steady' : 'unsteady';

    const newReadiness = {
      lighting,
      stability,
      allReady: lighting === 'good' && stability === 'steady',
    };

    setReadiness(newReadiness);
    onReadinessChange?.(newReadiness);
  }

  function updateLiveMetrics() {
    const peaks = peakTimesRef.current;
    if (peaks.length < 3) return;

    const cleanPeaks = filterPeaks(peaks, 300);
    const recentPeaks = cleanPeaks.slice(-15);
    const rrIntervals: number[] = [];
    for (let i = 0; i < recentPeaks.length - 1; i++) {
      rrIntervals.push(recentPeaks[i + 1] - recentPeaks[i]);
    }

    if (rrIntervals.length < 2) return;

    const validRR = filterRRIntervals(rrIntervals);
    if (validRR.length < 2) return;

    const avgRR = mean(validRR);
    const hr = 60000 / avgRR;
    setLiveHeartRate(Math.round(hr));

    const diffs = validRR.slice(1).map((v, i) => (v - validRR[i]) ** 2);
    let rmssdVal = Math.sqrt(mean(diffs));
    // Don't clamp or reset RMSSD - let backend handle artifact detection
    setLiveRMSSD(Math.round(rmssdVal * 100) / 100);
  }

  function computeFinalMetrics() {
    const peaks = peakTimesRef.current;
    const cleanPeaks = filterPeaks(peaks, 300);
    const rrIntervals: number[] = [];
    for (let i = 0; i < cleanPeaks.length - 1; i++) {
      const rr = cleanPeaks[i + 1] - cleanPeaks[i];
      if (rr >= 300 && rr <= 2000) rrIntervals.push(rr);
    }

    const medianFiltered = filterRRIntervals(rrIntervals);
    const validRR = rejectRRIntervalOutliers(medianFiltered);

    console.log('[rPPG] peaks:', peaks.length, 'cleanPeaks:', cleanPeaks.length, 'rawRR:', rrIntervals.length, 'filteredRR:', validRR.length);
    console.log('[rPPG] RR intervals:', validRR.slice(0, 20).map(r => Math.round(r)));

    samplerRef.current.refreshQuality();
    const finalQuality = Math.round(samplerRef.current.quality01 * 100);

    let rmssdVal = 35;
    if (validRR.length >= 3) {
      const diffs = validRR.slice(1).map((v, i) => (v - validRR[i]) ** 2);
      rmssdVal = Math.sqrt(mean(diffs));
      // Don't clamp or reset RMSSD - let backend handle artifact detection
    }

    const skinTemp = UNMEASURABLE_TEMP;
    const meanEda = UNMEASURABLE_EDA;
    const asi = computeASI(rmssdVal, meanEda, skinTemp);

    // Quality gate: only submit HRV metrics if the pulse trace is clean
    // (sampler autocorrelation/spectral quality, same scale as mobile).
    const hasValidHRV = finalQuality >= 50 && validRR.length >= 3;

    const payload: RppgSessionPayload = {
      rmssd: hasValidHRV ? Math.round(rmssdVal * 100) / 100 : 0,
      mean_temp: skinTemp,
      mean_eda: meanEda,
      asi: hasValidHRV ? parseFloat(asi.toFixed(4)) : null,
      session_type: 'checkin',
      session_quality: finalQuality >= 50 ? 'good' : finalQuality >= 25 ? 'poor' : 'motion_artifact',
    };
    finalMetricsRef.current = payload;
  }

  function buildFallbackPayload(): RppgSessionPayload {
    // No usable signal was captured — report an empty session honestly
    // rather than fabricating HRV values. The backend will reject rmssd=0
    // for the legacy schema, surfacing a capture error to the user.
    return {
      rmssd: 0,
      mean_temp: UNMEASURABLE_TEMP,
      mean_eda: UNMEASURABLE_EDA,
      asi: null,
      session_type: 'checkin',
      session_quality: 'motion_artifact',
    };
  }

  const formatTime = (s: number): string => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  return (
    <div className="rppg-camera">
      <div className="camera-container">
        <div className="camera-view">
          {cameraError ? (
            <div className="camera-placeholder">
              <p>{cameraError}</p>
            </div>
          ) : (
            <>
              <video ref={videoRef} autoPlay playsInline muted className="rppg-video" />
              <canvas ref={canvasRef} style={{ display: 'none' }} />
            </>
          )}
        </div>

        {isCapturing && (
          <div className="measurement-overlay">
            <div className="timer">
              <div className="time-display">{formatTime(elapsedSeconds)}</div>
              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{ width: `${(elapsedSeconds / 60) * 100}%` }}
                />
              </div>
              <div className="signal-quality">
                Signal: <span className={signalQuality > 40 ? 'good' : 'poor'}>{signalQuality}%</span>
              </div>
            </div>

            <div className="live-metrics" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
              <div>
                <div className="metric-label">HR</div>
                <div className="metric-value">{liveHeartRate ?? '--'}</div>
                <div className="metric-unit">bpm</div>
              </div>
              <div>
                <div className="metric-label">RMSSD</div>
                <div className="metric-value">{liveRMSSD ?? '--'}</div>
                <div className="metric-unit">ms</div>
              </div>
            </div>
          </div>
        )}
      </div>

        {showPreview && !isCapturing && (
          <div className="readiness-overlay">
            <div className="readiness-header">Check Conditions</div>
            <div className="readiness-item">
              <span className={`readiness-icon ${readiness.lighting === 'good' ? 'ready' : readiness.lighting === 'checking' ? 'checking' : 'not-ready'}`}>
                {readiness.lighting === 'good' ? '✓' : readiness.lighting === 'checking' ? '⋯' : '✗'}
              </span>
              <span className="readiness-label">
                {readiness.lighting === 'good' ? 'Good lighting' :
                 readiness.lighting === 'too_dark' ? 'Too dark — turn on lights' :
                 readiness.lighting === 'too_bright' ? 'Too bright — reduce glare' :
                 'Checking lighting...'}
              </span>
            </div>
            <div className="readiness-item">
              <span className={`readiness-icon ${readiness.stability === 'steady' ? 'ready' : readiness.stability === 'checking' ? 'checking' : 'not-ready'}`}>
                {readiness.stability === 'steady' ? '✓' : readiness.stability === 'checking' ? '⋯' : '✗'}
              </span>
              <span className="readiness-label">
                {readiness.stability === 'steady' ? 'Hold steady' :
                 'Hold still — reduce movement'}
              </span>
            </div>
            <div className="readiness-quality">
              Signal: <span className={signalQuality > 40 ? 'good' : 'poor'}>{signalQuality}%</span>
            </div>
          </div>
        )}

      <style>{`
        .rppg-camera { position: relative; width: 100%; max-width: 600px; margin: 0 auto; }
        .camera-container { position: relative; background: #000; border-radius: 12px; overflow: hidden; }
        .camera-view { position: relative; background: #000; }
        .rppg-video { width: 100%; height: 300px; object-fit: cover; background: #000; display: block; }
        .camera-placeholder { width: 100%; height: 300px; display: flex; align-items: center; justify-content: center; background: #111; color: #666; }
        .measurement-overlay { position: absolute; top: 0; left: 0; right: 0; padding: 12px; background: linear-gradient(to bottom, rgba(0,0,0,0.8), transparent); color: white; }
        .timer { text-align: center; margin-bottom: 8px; }
        .time-display { font-size: 22px; font-weight: bold; }
        .progress-bar { width: 100%; height: 3px; background: rgba(255,255,255,0.2); border-radius: 2px; overflow: hidden; margin-top: 4px; }
        .progress-fill { height: 100%; background: #4caf50; transition: width 1s linear; }
        .signal-quality { font-size: 11px; margin-top: 4px; }
        .signal-quality .good { color: #4caf50; font-weight: bold; }
        .signal-quality .poor { color: #ff9800; font-weight: bold; }
        .live-metrics { display: grid; gap: 4px; background: rgba(0,0,0,0.5); padding: 6px; border-radius: 4px; margin-top: 4px; }
        .live-metrics > div { text-align: center; }
        .metric-label { font-size: 9px; text-transform: uppercase; opacity: 0.7; }
        .metric-value { font-size: 16px; font-weight: bold; }
        .metric-unit { font-size: 8px; opacity: 0.6; }
        .readiness-overlay { position: absolute; top: 0; left: 0; right: 0; bottom: 0; display: flex; flex-direction: column; justify-content: center; align-items: center; background: rgba(0,0,0,0.6); color: white; gap: 6px; padding: 20px; }
        .readiness-header { font-size: 14px; font-weight: bold; margin-bottom: 4px; opacity: 0.9; }
        .readiness-item { display: flex; align-items: center; gap: 8px; font-size: 13px; }
        .readiness-icon { width: 18px; height: 18px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: bold; flex-shrink: 0; }
        .readiness-icon.ready { background: #4caf50; color: white; }
        .readiness-icon.not-ready { background: #f44336; color: white; }
        .readiness-icon.checking { background: rgba(255,255,255,0.2); color: #aaa; }
        .readiness-label { line-height: 1.3; }
        .readiness-quality { margin-top: 6px; font-size: 12px; opacity: 0.8; }
      `}</style>
    </div>
  );
};

export default RppgCamera;
