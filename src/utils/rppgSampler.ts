/**
 * rppgSampler — camera → pulse-signal extraction for web rPPG capture.
 *
 * Port of the mobile app's extraction pipeline (ai-mshm-1
 * rppg_capture_screen.dart) to browser canvas ImageData:
 *
 *  - Skin-weighted ROI means: pixels are weighted by a YCbCr skin-chroma
 *    score so background/hair/clothing contribute less to the average.
 *  - Face ROI tracking: a coarse skin-density scan re-anchors the
 *    extraction box onto the face every ~12 samples.
 *  - CHROM-lite pulse trace: green normalised against red/blue — rejects
 *    illumination flicker and bulk-motion brightness shifts.
 *  - POS projection traces (Wang et al. 2017): two chrominance projections
 *    combined with the paper's α = σ(s1)/σ(s2) weighting — cancels the
 *    skin-tone direction that carries lighting/motion artefacts.
 *  - Fixed ~30 Hz sampling with real timestamps (callers gate on rAF, so
 *    the effective rate stays stable even on 60/120 Hz displays).
 *  - Signal-source selection: chrom vs POS are scored with the same
 *    bandpass + autocorrelation/spectral-quality metric the mobile app
 *    uses; the cleaner trace feeds peak detection and HRV metrics.
 */

export type RppgSource = 'chrom' | 'pos';

const SAMPLE_MS = 1000 / 30;
const MAX_SAMPLES = 1800; // ~60 s at 30 Hz — rolling window
const EMA_K = 0.03;

// POS projection plane (Wang et al. 2017), orthogonal to the skin-tone
// direction in normalized-RGB space.
const POS_P = [
  [-0.2104, 0.7323, -1.1339],
  [-1.9699, 1.0383, 1.0192],
] as const;

function mean(arr: number[]): number {
  return arr.length ? arr.reduce((s, v) => s + v, 0) / arr.length : 0;
}

function std(arr: number[]): number {
  if (arr.length < 2) return 0;
  const m = mean(arr);
  return Math.sqrt(arr.reduce((s, v) => s + (v - m) ** 2, 0) / (arr.length - 1));
}

/** YCbCr skin-chroma weight for one RGB pixel (0..1). */
function skinWeight(r: number, g: number, b: number): number {
  const y = 0.299 * r + 0.587 * g + 0.114 * b;
  if (y < 35 || y > 235) return 0;
  const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
  const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
  // Skin reflects red → Cr sits well above Cb; neutral backgrounds,
  // blue clothing and gray walls score ~0.
  return Math.min(1, Math.max(0, (cr - cb - 8) / 24));
}

function bandpassFilter(signal: number[], fs: number): number[] {
  const dt = 1 / fs;
  const rcHp = 1 / (2 * Math.PI * 0.7);
  const alphaHp = rcHp / (rcHp + dt);
  const rcLp = 1 / (2 * Math.PI * 4.0);
  const alphaLp = dt / (rcLp + dt);
  const hp = new Array<number>(signal.length);
  let prev = signal[0];
  let prevHp = 0;
  for (let i = 0; i < signal.length; i++) {
    const hpVal = alphaHp * (prevHp + signal[i] - prev);
    hp[i] = hpVal;
    prev = signal[i];
    prevHp = hpVal;
  }
  const lp = new Array<number>(signal.length);
  let prevLp = hp[0];
  for (let i = 0; i < signal.length; i++) {
    prevLp += alphaLp * (hp[i] - prevLp);
    lp[i] = prevLp;
  }
  return lp;
}

function normalise(s: number[]): number[] {
  const m = mean(s);
  const v = s.reduce((acc, x) => acc + (x - m) * (x - m), 0) / s.length;
  const sd = Math.sqrt(v);
  if (sd < 1e-6) return s.map(() => 0);
  return s.map((x) => (x - m) / sd);
}

/** Fraction of in-band power concentrated at the HR peak + first harmonic. */
function spectralQuality(x: number[], fs: number): number {
  const n = x.length;
  if (n < 90 || fs <= 0) return 0;
  const freqs: number[] = [];
  const power: number[] = [];
  for (let f = 0.7; f <= 4.0; f += 0.02) {
    const w = (2 * Math.PI * f) / fs;
    let re = 0;
    let im = 0;
    for (let i = 0; i < n; i++) {
      re += x[i] * Math.cos(w * i);
      im -= x[i] * Math.sin(w * i);
    }
    freqs.push(f);
    power.push(re * re + im * im);
  }
  let total = 0;
  let peak = 0;
  for (let i = 0; i < power.length; i++) {
    total += power[i];
    if (freqs[i] <= 3.0 && power[i] > power[peak]) peak = i;
  }
  if (total <= 0) return 0;
  const f0 = freqs[peak];
  let sig = 0;
  for (let i = 0; i < power.length; i++) {
    if (Math.abs(freqs[i] - f0) <= 0.1 || Math.abs(freqs[i] - 2 * f0) <= 0.1) {
      sig += power[i];
    }
  }
  return Math.min(1, Math.max(0, (sig / total - 0.15) / 0.45));
}

/** Best normalised-autocorrelation peak at a plausible beat lag, or spectral. */
function traceQuality(sig: number[], fs: number): number {
  const r = sig.length > 300 ? sig.slice(sig.length - 300) : sig;
  const x = normalise(bandpassFilter(r, fs));
  const minLag = Math.round(fs * 0.4);
  const maxLag = Math.round(fs * 1.5);
  if (x.length <= maxLag + 10) return 0;
  let c0 = 0;
  for (const v of x) c0 += v * v;
  if (c0 < 1e-6) return 0;
  let best = 0;
  for (let lag = minLag; lag <= maxLag; lag++) {
    let c = 0;
    for (let i = 0; i < x.length - lag; i++) c += x[i] * x[i + lag];
    const value = c / c0;
    if (value > best) best = value;
  }
  return Math.max(best, spectralQuality(x, fs));
}

export interface ActiveTrace {
  values: number[];
  times: number[];
}

export class RppgSampler {
  private times: number[] = [];
  private green: number[] = [];
  private chrom: number[] = [];
  private pos1: number[] = [];
  private pos2: number[] = [];
  private lumaBuf: number[] = [];

  // Skin-weighted ROI means' EMAs (slow normalization for chrominance).
  private emaR: number | null = null;
  private emaG: number | null = null;
  private emaB: number | null = null;

  // Face ROI as frame fractions.
  private roi = { top: 0.2, bottom: 0.8, left: 0.25, right: 0.75 };
  private scanCounter = 0;
  private lumaEma = -1;

  private source: RppgSource = 'chrom';
  private lastSampleT = 0;
  private lastEvalT = 0;

  /** Last measured signal quality, 0..1 (autocorrelation/spectral). */
  quality01 = 0;

  /** Effective sampling rate measured from timestamps. */
  estimateFps(): number {
    const n = this.times.length;
    if (n < 2) return 30;
    const elapsed = this.times[n - 1] - this.times[0];
    return elapsed > 0 ? ((n - 1) / elapsed) * 1000 : 30;
  }

  get sampleTimes(): number[] {
    return this.times;
  }

  /** Raw green-channel trace (DC/AC waveform metrics). */
  get greenTrace(): number[] {
    return this.green;
  }

  /** EMA luma inside the ROI; -1 until the first sample. */
  get luma(): number {
    return this.lumaEma;
  }

  /** Short-window luma stats for the stability readiness check. */
  get lumaStd(): number {
    const recent = this.lumaBuf.slice(-30);
    return std(recent);
  }

  /** The trace that currently feeds peak detection / quality scoring. */
  getActiveTrace(): ActiveTrace {
    const values = this.source === 'pos' ? this.combinedPos() : this.chrom;
    return { values, times: this.times };
  }

  /** pos1 + α·pos2 with α = σ(s1)/σ(s2) over the recent window (paper eq.). */
  private combinedPos(): number[] {
    const n = this.pos1.length;
    if (n === 0) return this.chrom;
    // α from the last ~10 s so early drift doesn't dominate.
    const w = Math.min(n, 300);
    const off = n - w;
    let m1 = 0;
    let m2 = 0;
    for (let i = off; i < n; i++) {
      m1 += this.pos1[i];
      m2 += this.pos2[i];
    }
    m1 /= w;
    m2 /= w;
    let v1 = 0;
    let v2 = 0;
    for (let i = off; i < n; i++) {
      const d1 = this.pos1[i] - m1;
      const d2 = this.pos2[i] - m2;
      v1 += d1 * d1;
      v2 += d2 * d2;
    }
    const alpha = v2 > 1e-12 ? Math.sqrt(v1 / v2) : 1;
    const out = new Array<number>(n);
    for (let i = 0; i < n; i++) out[i] = this.pos1[i] + alpha * this.pos2[i];
    return out;
  }

  /**
   * Feed one video frame. Returns true when a ~30 Hz sample was recorded.
   * Cheap to call every animation frame — internally gated.
   */
  processFrame(imageData: ImageData, now: number): boolean {
    if (now - this.lastSampleT < SAMPLE_MS * 0.75) return false;
    this.lastSampleT = now;

    this.scanCounter++;
    if (this.scanCounter % 12 === 1) this.scanFaceRoi(imageData);

    const { data, width, height } = imageData;
    const r0 = Math.round(height * this.roi.top);
    const r1 = Math.round(height * this.roi.bottom);
    const c0 = Math.round(width * this.roi.left);
    const c1 = Math.round(width * this.roi.right);

    let sumW = 0;
    let sumWR = 0;
    let sumWG = 0;
    let sumWB = 0;
    let cnt = 0;
    let uR = 0;
    let uG = 0;
    let uB = 0;
    const step = 4;
    for (let y = r0; y < r1; y += step) {
      for (let x = c0; x < c1; x += step) {
        const idx = (y * width + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const w = skinWeight(r, g, b);
        sumW += w;
        sumWR += w * r;
        sumWG += w * g;
        sumWB += w * b;
        uR += r;
        uG += g;
        uB += b;
        cnt++;
      }
    }
    if (cnt === 0) return false;

    // Fall back to the unweighted mean when the ROI holds little skin.
    const useSkin = sumW > cnt * 0.05;
    const denom = useSkin ? sumW : cnt;
    const mR = (useSkin ? sumWR : uR) / denom;
    const mG = (useSkin ? sumWG : uG) / denom;
    const mB = (useSkin ? sumWB : uB) / denom;

    this.emaR = this.emaR === null ? mR : this.emaR + EMA_K * (mR - this.emaR);
    this.emaG = this.emaG === null ? mG : this.emaG + EMA_K * (mG - this.emaG);
    this.emaB = this.emaB === null ? mB : this.emaB + EMA_K * (mB - this.emaB);

    let chromVal = 0;
    let p1 = 0;
    let p2 = 0;
    if (this.emaR > 1 && this.emaG > 1 && this.emaB > 1) {
      const cnr = mR / this.emaR;
      const cng = mG / this.emaG;
      const cnb = mB / this.emaB;
      chromVal = (cng - 0.5 * (cnr + cnb)) * 1000;
      p1 = POS_P[0][0] * cnr + POS_P[0][1] * cng + POS_P[0][2] * cnb;
      p2 = POS_P[1][0] * cnr + POS_P[1][1] * cng + POS_P[1][2] * cnb;
    }

    const luma = (mR + mG + mB) / 3;
    this.lumaEma = this.lumaEma < 0 ? luma : this.lumaEma + EMA_K * (luma - this.lumaEma);
    this.lumaBuf.push(luma);
    if (this.lumaBuf.length > 60) this.lumaBuf.splice(0, this.lumaBuf.length - 60);

    this.times.push(now);
    this.green.push(mG);
    this.chrom.push(chromVal);
    this.pos1.push(p1);
    this.pos2.push(p2);

    if (this.times.length > MAX_SAMPLES) {
      const excess = this.times.length - MAX_SAMPLES;
      this.times.splice(0, excess);
      this.green.splice(0, excess);
      this.chrom.splice(0, excess);
      this.pos1.splice(0, excess);
      this.pos2.splice(0, excess);
    }

    if (now - this.lastEvalT > 2000) {
      this.lastEvalT = now;
      this.evaluateSource();
    }
    return true;
  }

  /** Force a source/quality re-evaluation (call before final metrics). */
  refreshQuality() {
    this.evaluateSource();
  }

  /** Score chrom vs POS on the recent window; switch when clearly better. */
  private evaluateSource() {
    const fs = this.estimateFps();
    const win = (arr: number[]) => arr.slice(-300);
    const qChrom = this.chrom.length >= 90 ? traceQuality(win(this.chrom), fs) : 0;
    const pos = this.combinedPos().slice(-300);
    const qPos = pos.length >= 90 ? traceQuality(pos, fs) : 0;
    this.quality01 = Math.max(qChrom, qPos);
    const next: RppgSource = qPos > qChrom + 0.05 ? 'pos' : 'chrom';
    if (next !== this.source) this.source = next;
  }

  /**
   * Coarse whole-frame scan: accumulate mean skin weight per grid cell and
   * move the extraction ROI onto the densest skin region (the face).
   */
  private scanFaceRoi(imageData: ImageData) {
    const { data, width, height } = imageData;
    const cols = 8;
    const rows = 10;
    const cellW = width / cols;
    const cellH = height / rows;
    const sum = new Array<number>(cols * rows).fill(0);
    const cnt = new Array<number>(cols * rows).fill(0);
    const step = Math.max(6, Math.round(height / 90));
    for (let y = 0; y < height; y += step) {
      for (let x = 0; x < width; x += step) {
        const idx = (y * width + x) * 4;
        const w = skinWeight(data[idx], data[idx + 1], data[idx + 2]);
        if (w <= 0) continue;
        const ci =
          Math.min(rows - 1, Math.floor(y / cellH)) * cols +
          Math.min(cols - 1, Math.floor(x / cellW));
        sum[ci] += w;
        cnt[ci]++;
      }
    }
    const avg = sum.map((s, i) => (cnt[i] > 0 ? s / cnt[i] : 0));
    const maxAvg = Math.max(...avg);
    if (maxAvg < 0.15) return; // no confident face in frame
    const thresh = Math.max(0.12, maxAvg * 0.35);
    let minCx = cols;
    let maxCx = -1;
    let minCy = rows;
    let maxCy = -1;
    for (let cy = 0; cy < rows; cy++) {
      for (let cx = 0; cx < cols; cx++) {
        if (avg[cy * cols + cx] >= thresh) {
          minCx = Math.min(minCx, cx);
          maxCx = Math.max(maxCx, cx);
          minCy = Math.min(minCy, cy);
          maxCy = Math.max(maxCy, cy);
        }
      }
    }
    if (maxCx < 0) return;
    // Expand ~20% so hair/forehead edges stay inside the box.
    this.roi = {
      left: Math.max(0, minCx / cols - (0.2 / cols) * 2),
      right: Math.min(1, (maxCx + 1) / cols + (0.2 / cols) * 2),
      top: Math.max(0, minCy / rows - (0.2 / rows) * 2),
      bottom: Math.min(1, (maxCy + 1) / rows + (0.2 / rows) * 2),
    };
  }

  reset() {
    this.times = [];
    this.green = [];
    this.chrom = [];
    this.pos1 = [];
    this.pos2 = [];
    this.lumaBuf = [];
    this.emaR = this.emaG = this.emaB = null;
    this.roi = { top: 0.2, bottom: 0.8, left: 0.25, right: 0.75 };
    this.lumaEma = -1;
    this.source = 'chrom';
    this.lastSampleT = 0;
    this.lastEvalT = 0;
    this.scanCounter = 0;
    this.quality01 = 0;
  }
}
