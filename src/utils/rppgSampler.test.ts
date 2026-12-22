import { describe, it, expect } from 'vitest';
import { RppgSampler } from './rppgSampler';

/**
 * Synthetic webcam frame: gray background + a skin-tone "face" rectangle
 * whose green channel pulses at ~1.2 Hz (72 bpm) — enough structure to
 * verify the extractor locks onto skin, samples at ~30 Hz, and scores the
 * pulse trace as clean.
 */
function makeFrame(tSec: number, width = 320, height = 240): ImageData {
  const data = new Uint8ClampedArray(width * height * 4);
  const pulse = 1 + 0.03 * Math.sin(2 * Math.PI * 1.2 * tSec);
  // Face box: x 35-65%, y 25-75% of frame.
  const fx0 = Math.floor(width * 0.35);
  const fx1 = Math.floor(width * 0.65);
  const fy0 = Math.floor(height * 0.25);
  const fy1 = Math.floor(height * 0.75);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const inFace = x >= fx0 && x < fx1 && y >= fy0 && y < fy1;
      if (inFace) {
        // Skin tone with a green-channel cardiac pulse.
        data[idx] = 200;                    // R
        data[idx + 1] = Math.min(255, 150 * pulse); // G — pulsates
        data[idx + 2] = 120;                // B
      } else {
        data[idx] = 110;                    // neutral gray background
        data[idx + 1] = 110;
        data[idx + 2] = 110;
      }
      data[idx + 3] = 255;
    }
  }
  return { data, width, height } as ImageData;
}

describe('RppgSampler', () => {
  it('samples at ~30 Hz and extracts a clean pulse trace', () => {
    const s = new RppgSampler();
    const N = 330; // 11 s at 30 Hz
    let sampled = 0;
    for (let i = 0; i < N * 2; i++) {
      // Call at ~60 Hz; the sampler should keep every other call.
      if (s.processFrame(makeFrame(i / 60), i * (1000 / 60))) sampled++;
    }
    expect(sampled).toBeGreaterThanOrEqual(300);
    expect(sampled).toBeLessThanOrEqual(340);

    s.refreshQuality();
    expect(s.quality01).toBeGreaterThan(0.3);

    const trace = s.getActiveTrace();
    expect(trace.values.length).toBe(trace.times.length);
    expect(trace.values.length).toBeGreaterThan(300);
  });

  it('tracks the face ROI onto the skin region', () => {
    const s = new RppgSampler();
    for (let i = 0; i < 240; i++) {
      s.processFrame(makeFrame(i / 60), i * (1000 / 60));
    }
    // Extraction ROI should have tightened around the face box
    // (private field — verify indirectly via green trace being skin-level).
    const green = s.greenTrace;
    const avgGreen = green.reduce((a, b) => a + b, 0) / green.length;
    // Skin G ≈ 150 pulsing ±3%; background G = 110. A tracked ROI lands
    // clearly above the background level.
    expect(avgGreen).toBeGreaterThan(130);
  });
});
