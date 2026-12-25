export interface PitchContourProfile {
  /** Duration of trimmed voiced speech in seconds */
  durationSec: number;
  /** Raw sample duration before silence trimming in seconds */
  rawDurationSec: number;
  /** Frame-by-frame fundamental frequency (Hz), 0 for unvoiced frames */
  f0Hz: number[];
  /** Relative pitch in semitones from the speaker's median voiced pitch (null if unvoiced) */
  semitones: (number | null)[];
  /** Normalized RMS energy envelope (0..1) per frame */
  energy: number[];
  /** Median voiced pitch in Hz */
  medianHz: number;
  /** Count of voiced frames */
  voicedFrames: number;
  /** Source label describing how the contour was obtained */
  sourceLabel: string;
}

export interface PronunciationComparison {
  /** Overall blended score (0..100) from real acoustic signals */
  overallScore: number;
  /** Pitch/intonation contour match (0..100), or null if not enough voiced audio */
  intonationScore: number | null;
  /** Rhythm & RMS energy envelope match (0..100) */
  rhythmScore: number;
  /** Speech pace ratio (learner duration / native duration) */
  durationRatio: number;
  /** Pace assessment label */
  paceLabel: 'Too fast' | 'Balanced' | 'Too slow';
  /** Optional kk-KZ speech-recognition transcript match (0..100) */
  transcriptScore: number | null;
  /** Resampled native semitone contour (fixed length) for chart overlay */
  nativeSemitonesResampled: (number | null)[];
  /** Resampled learner semitone contour (fixed length) for chart overlay */
  learnerSemitonesResampled: (number | null)[];
  /** Resampled native RMS energy envelope (fixed length) */
  nativeEnergyResampled: number[];
  /** Resampled learner RMS energy envelope (fixed length) */
  learnerEnergyResampled: number[];
  /** Actionable coaching tips derived from the comparison & Kazakh phonetics */
  tips: string[];
}

const MIN_F0_HZ = 65;
const MAX_F0_HZ = 460;
const FRAME_MS = 32;
const HOP_MS = 12;
const RESAMPLE_POINTS = 64;

/**
 * Estimates fundamental frequency (Hz) of a mono audio frame using
 * normalized autocorrelation (McLeod-style clarity weighting).
 */
export function estimatePitchHz(frame: Float32Array, sampleRate: number): { hz: number; clarity: number } {
  let rmsSum = 0;
  for (let i = 0; i < frame.length; i++) {
    rmsSum += frame[i] * frame[i];
  }
  const rms = Math.sqrt(rmsSum / frame.length);
  if (rms < 0.012) {
    return { hz: 0, clarity: 0 };
  }

  const minLag = Math.max(2, Math.floor(sampleRate / MAX_F0_HZ));
  const maxLag = Math.min(Math.floor(frame.length * 0.65), Math.floor(sampleRate / MIN_F0_HZ));
  if (maxLag <= minLag) {
    return { hz: 0, clarity: 0 };
  }

  // Compute normalized square difference function (NSDF-lite)
  let bestLag = -1;
  let bestClarity = 0;
  const nsdf = new Float32Array(maxLag + 1);

  for (let lag = minLag; lag <= maxLag; lag++) {
    let acf = 0;
    let norm = 0;
    const limit = frame.length - lag;
    for (let i = 0; i < limit; i++) {
      const a = frame[i];
      const b = frame[i + lag];
      acf += a * b;
      norm += a * a + b * b;
    }
    const val = norm > 1e-8 ? (2 * acf) / norm : 0;
    nsdf[lag] = val;
  }

  // Pick the first strong positive peak (reduces octave-halving errors)
  const threshold = 0.58;
  let peakStart = -1;
  for (let lag = minLag + 1; lag < maxLag; lag++) {
    if (nsdf[lag] > 0 && nsdf[lag - 1] <= 0) {
      peakStart = lag;
    }
    if (peakStart > 0 && nsdf[lag] >= nsdf[lag - 1] && nsdf[lag] >= nsdf[lag + 1]) {
      const val = nsdf[lag];
      if (val > bestClarity) {
        bestClarity = val;
        bestLag = lag;
      }
      if (val >= threshold && val > 0.72) {
        // Refine with parabolic interpolation
        const s0 = nsdf[lag - 1];
        const s1 = nsdf[lag];
        const s2 = nsdf[lag + 1];
        const denom = s0 - 2 * s1 + s2;
        const shift = Math.abs(denom) > 1e-6 ? (0.5 * (s0 - s2)) / denom : 0;
        const refinedLag = Math.max(minLag, Math.min(maxLag, lag + shift));
        return { hz: sampleRate / refinedLag, clarity: Math.min(1, val) };
      }
    }
  }

  if (bestLag > 0 && bestClarity >= 0.48) {
    const s0 = bestLag > minLag ? nsdf[bestLag - 1] : nsdf[bestLag];
    const s1 = nsdf[bestLag];
    const s2 = bestLag < maxLag ? nsdf[bestLag + 1] : nsdf[bestLag];
    const denom = s0 - 2 * s1 + s2;
    const shift = Math.abs(denom) > 1e-6 ? (0.5 * (s0 - s2)) / denom : 0;
    const refinedLag = Math.max(minLag, Math.min(maxLag, bestLag + shift));
    return { hz: sampleRate / refinedLag, clarity: Math.min(1, bestClarity) };
  }

  return { hz: 0, clarity: 0 };
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

/** Smooth out single-frame pitch glitches with a 3-point median filter */
function smoothF0(raw: number[]): number[] {
  if (raw.length < 3) return raw;
  const out = [...raw];
  for (let i = 1; i < raw.length - 1; i++) {
    const window = [raw[i - 1], raw[i], raw[i + 1]].filter((v) => v > 0);
    if (window.length >= 2) {
      out[i] = median(window);
    } else if (raw[i] > 0 && window.length === 1) {
      out[i] = 0; // isolated spike
    }
  }
  return out;
}

/** Mix an AudioBuffer down to mono Float32Array */
function getMonoSamples(buffer: AudioBuffer): Float32Array {
  if (buffer.numberOfChannels === 1) {
    return buffer.getChannelData(0);
  }
  const len = buffer.length;
  const mono = new Float32Array(len);
  const chCount = buffer.numberOfChannels;
  for (let ch = 0; ch < chCount; ch++) {
    const data = buffer.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      mono[i] += data[i] / chCount;
    }
  }
  return mono;
}

/** Trim leading and trailing silence using RMS thresholding */
function trimSilence(samples: Float32Array, sampleRate: number): Float32Array {
  const win = Math.max(64, Math.floor((sampleRate * 15) / 1000));
  const numWins = Math.floor(samples.length / win);
  if (numWins <= 2) return samples;

  const winRms: number[] = new Array(numWins);
  let maxRms = 0;
  for (let w = 0; w < numWins; w++) {
    let sum = 0;
    const start = w * win;
    for (let i = 0; i < win; i++) {
      const s = samples[start + i];
      sum += s * s;
    }
    const r = Math.sqrt(sum / win);
    winRms[w] = r;
    if (r > maxRms) maxRms = r;
  }

  const thresh = Math.max(0.01, maxRms * 0.12);
  let first = 0;
  while (first < numWins && winRms[first] < thresh) first++;
  let last = numWins - 1;
  while (last > first && winRms[last] < thresh) last--;

  const pad = Math.min(4, first);
  const endPad = Math.min(4, numWins - 1 - last);
  const startIdx = Math.max(0, (first - pad) * win);
  const endIdx = Math.min(samples.length, (last + 1 + endPad) * win);
  if (endIdx <= startIdx + win) return samples;
  return samples.subarray(startIdx, endIdx);
}

/**
 * Extracts normalized pitch (semitones relative to median) and energy envelope
 * from a decoded AudioBuffer.
 */
export function extractPitchProfile(
  buffer: AudioBuffer,
  sourceLabel = 'Audio'
): PitchContourProfile {
  const sampleRate = buffer.sampleRate;
  const mono = getMonoSamples(buffer);
  const rawDurationSec = buffer.duration;
  const trimmed = trimSilence(mono, sampleRate);
  const durationSec = Math.max(0.05, trimmed.length / sampleRate);

  const frameSize = Math.max(256, Math.floor((sampleRate * FRAME_MS) / 1000));
  const hopSize = Math.max(128, Math.floor((sampleRate * HOP_MS) / 1000));

  const rawF0: number[] = [];
  const rawEnergy: number[] = [];

  for (let start = 0; start + frameSize <= trimmed.length; start += hopSize) {
    const frame = trimmed.subarray(start, start + frameSize);
    let rmsSum = 0;
    for (let i = 0; i < frame.length; i++) rmsSum += frame[i] * frame[i];
    const rms = Math.sqrt(rmsSum / frame.length);
    rawEnergy.push(rms);

    const { hz } = estimatePitchHz(frame, sampleRate);
    rawF0.push(hz);
  }

  if (rawEnergy.length === 0) {
    return {
      durationSec,
      rawDurationSec,
      f0Hz: [],
      semitones: [],
      energy: [],
      medianHz: 0,
      voicedFrames: 0,
      sourceLabel,
    };
  }

  const maxE = Math.max(1e-4, ...rawEnergy);
  const energy = rawEnergy.map((e) => Math.min(1, e / maxE));

  const f0Hz = smoothF0(rawF0);
  const voicedValues = f0Hz.filter((hz) => hz > 0);
  const medHz = median(voicedValues);

  const semitones = f0Hz.map((hz) => {
    if (hz <= 0 || medHz <= 0) return null;
    const st = 12 * Math.log2(hz / medHz);
    return Math.max(-10, Math.min(10, st));
  });

  return {
    durationSec,
    rawDurationSec,
    f0Hz,
    semitones,
    energy,
    medianHz: medHz,
    voicedFrames: voicedValues.length,
    sourceLabel,
  };
}

/** Decode any audio Blob/ArrayBuffer using a temporary or shared AudioContext */
export async function decodeAudioBytesToProfile(
  bytes: ArrayBuffer,
  sourceLabel: string
): Promise<PitchContourProfile> {
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) {
    throw new Error('Web Audio API is unavailable on this browser.');
  }
  const ctx = new Ctor();
  try {
    const copy = bytes.slice(0);
    const decoded = await ctx.decodeAudioData(copy);
    return extractPitchProfile(decoded, sourceLabel);
  } finally {
    void ctx.close().catch(() => {});
  }
}

export async function decodeBlobToProfile(
  blob: Blob,
  sourceLabel = 'Your recording'
): Promise<PitchContourProfile> {
  const bytes = await blob.arrayBuffer();
  return decodeAudioBytesToProfile(bytes, sourceLabel);
}

/** Resample a numeric array to a fixed length using linear interpolation */
function resampleNumeric(arr: number[], targetLen: number): number[] {
  if (arr.length === 0) return new Array(targetLen).fill(0);
  if (arr.length === 1) return new Array(targetLen).fill(arr[0]);
  const out: number[] = new Array(targetLen);
  const maxIdx = arr.length - 1;
  for (let i = 0; i < targetLen; i++) {
    const pos = (i / (targetLen - 1)) * maxIdx;
    const lo = Math.floor(pos);
    const hi = Math.min(maxIdx, lo + 1);
    const frac = pos - lo;
    out[i] = arr[lo] * (1 - frac) + arr[hi] * frac;
  }
  return out;
}

/** Resample nullable semitones preserving unvoiced gaps cleanly */
function resampleNullable(arr: (number | null)[], targetLen: number): (number | null)[] {
  if (arr.length === 0) return new Array(targetLen).fill(null);
  if (arr.length === 1) return new Array(targetLen).fill(arr[0]);
  const out: (number | null)[] = new Array(targetLen);
  const maxIdx = arr.length - 1;
  for (let i = 0; i < targetLen; i++) {
    const pos = (i / (targetLen - 1)) * maxIdx;
    const lo = Math.floor(pos);
    const hi = Math.min(maxIdx, lo + 1);
    const a = arr[lo];
    const b = arr[hi];
    if (a !== null && b !== null) {
      const frac = pos - lo;
      out[i] = a * (1 - frac) + b * frac;
    } else if (a !== null) {
      out[i] = pos - lo < 0.5 ? a : null;
    } else if (b !== null) {
      out[i] = pos - lo >= 0.5 ? b : null;
    } else {
      out[i] = null;
    }
  }
  return out;
}

function pearsonCorrelation(a: number[], b: number[]): number {
  const n = Math.min(a.length, b.length);
  if (n < 3) return 0;
  let sumA = 0;
  let sumB = 0;
  for (let i = 0; i < n; i++) {
    sumA += a[i];
    sumB += b[i];
  }
  const meanA = sumA / n;
  const meanB = sumB / n;
  let num = 0;
  let denA = 0;
  let denB = 0;
  for (let i = 0; i < n; i++) {
    const da = a[i] - meanA;
    const db = b[i] - meanB;
    num += da * db;
    denA += da * da;
    denB += db * db;
  }
  const den = Math.sqrt(denA * denB);
  if (den < 1e-6) return 0;
  return num / den;
}

/** Normalized Levenshtein similarity between Kazakh text and kk-KZ transcript */
export function scoreTranscriptSimilarity(target: string, spoken: string): number {
  const normalize = (s: string) =>
    s
      .toLowerCase()
      .replace(/[.,!?;:"'«»()\-—]/g, '')
      .replace(/\s+/g, ' ')
      .trim();

  const a = normalize(target);
  const b = normalize(spoken);
  if (!a || !b) return 0;
  if (a === b) return 100;

  const dp: number[][] = Array.from({ length: a.length + 1 }, () =>
    new Array(b.length + 1).fill(0)
  );
  for (let i = 0; i <= a.length; i++) dp[i][0] = i;
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  const dist = dp[a.length][b.length];
  const maxLen = Math.max(a.length, b.length);
  return Math.max(0, Math.round((1 - dist / maxLen) * 100));
}

const SPECIAL_LETTER_TIPS: { letter: string; tip: string }[] = [
  { letter: 'ә', tip: 'Ә (ä): Keep your tongue forward and mouth slightly wider than English "a" in "cat".' },
  { letter: 'ғ', tip: 'Ғ (gh): Soft voiced uvular fricative — like a gentle French "r" far back in the throat.' },
  { letter: 'қ', tip: 'Қ (q): Crisp uvular "k" produced further back than regular К; avoid softening it.' },
  { letter: 'ң', tip: 'Ң (ng): Hold the nasal "ng" sound like the end of "sing" — never add a hard "g".' },
  { letter: 'ө', tip: 'Ө (ö): Round your lips firmly while saying an "e"-like vowel (similar to German "ö").' },
  { letter: 'ұ', tip: 'Ұ (u): Short, deep back "oo" vowel — tighter and shorter than English "pool".' },
  { letter: 'ү', tip: 'Ү (ü): Front rounded vowel — say "ee" while rounding your lips tightly.' },
  { letter: 'һ', tip: 'Һ (h): Light breathy "h" exhale from the throat, softer than Kazakh Х.' },
  { letter: 'і', tip: 'І (i): Very short, relaxed front vowel — closer to English "i" in "sit" than "ee".' },
];

export function getKazakhPhoneticTips(targetKazakh: string): string[] {
  const lower = targetKazakh.toLowerCase();
  const tips: string[] = [];
  for (const item of SPECIAL_LETTER_TIPS) {
    if (lower.includes(item.letter)) {
      tips.push(item.tip);
      if (tips.length >= 2) break;
    }
  }
  return tips;
}

/**
 * Generates an honest syllable-based energy/stress fallback profile when offline
 * and the native WAV isn't cached yet. Marked clearly via `sourceLabel`.
 */
export function buildSyllableGuideProfile(syllables: string, targetKazakh: string): PitchContourProfile {
  const parts = syllables
    .split(/[\-·\s]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const count = Math.max(1, parts.length || targetKazakh.length > 5 ? 3 : 2);
  const pointsPerSyl = 16;
  const total = count * pointsPerSyl;
  const energy: number[] = [];
  const semitones: (number | null)[] = [];
  const f0Hz: number[] = [];

  for (let i = 0; i < total; i++) {
    const sylIdx = Math.floor(i / pointsPerSyl);
    const local = (i % pointsPerSyl) / pointsPerSyl;
    const isFinal = sylIdx === count - 1;
    // Kazakh primary stress typically lands on the final syllable
    const peak = Math.sin(local * Math.PI);
    const amp = isFinal ? 0.96 * peak : 0.68 * peak;
    energy.push(Math.max(0.08, amp));
    const st = isFinal ? 1.8 * peak - 0.5 : -0.6 + 0.8 * peak;
    semitones.push(st);
    f0Hz.push(200 * Math.pow(2, st / 12));
  }

  return {
    durationSec: Math.max(0.65, count * 0.34),
    rawDurationSec: Math.max(0.65, count * 0.34),
    f0Hz,
    semitones,
    energy,
    medianHz: 200,
    voicedFrames: total,
    sourceLabel: 'Syllable stress guide (connect once for native WAV contour)',
  };
}

/**
 * Compares learner pitch/energy profiles against the native Kazakh reference.
 */
export function comparePronunciationContours(
  native: PitchContourProfile,
  learner: PitchContourProfile,
  targetKazakh: string,
  transcript?: string
): PronunciationComparison {
  const nativeSemitonesResampled = resampleNullable(native.semitones, RESAMPLE_POINTS);
  const learnerSemitonesResampled = resampleNullable(learner.semitones, RESAMPLE_POINTS);
  const nativeEnergyResampled = resampleNumeric(native.energy, RESAMPLE_POINTS);
  const learnerEnergyResampled = resampleNumeric(learner.energy, RESAMPLE_POINTS);

  // Pairwise voiced points for intonation comparison (allow small offset search for alignment)
  let bestPitchScore: number | null = null;
  if (native.voicedFrames >= 4 && learner.voicedFrames >= 4) {
    let bestCombined = -Infinity;
    for (let shift = -6; shift <= 6; shift++) {
      const aVals: number[] = [];
      const bVals: number[] = [];
      let absDiffSum = 0;
      for (let i = 0; i < RESAMPLE_POINTS; i++) {
        const j = i + shift;
        if (j < 0 || j >= RESAMPLE_POINTS) continue;
        const nVal = nativeSemitonesResampled[i];
        const lVal = learnerSemitonesResampled[j];
        if (nVal !== null && lVal !== null) {
          aVals.push(nVal);
          bVals.push(lVal);
          absDiffSum += Math.abs(nVal - lVal);
        }
      }
      if (aVals.length >= 6) {
        const corr = pearsonCorrelation(aVals, bVals);
        const corrScore = Math.max(0, Math.min(100, ((corr + 1) / 2) * 100));
        const mae = absDiffSum / aVals.length;
        const proximityScore = Math.max(0, Math.min(100, 100 - mae * 11.5));
        const blended = 0.52 * corrScore + 0.48 * proximityScore;
        if (blended > bestCombined) {
          bestCombined = blended;
        }
      }
    }
    if (bestCombined > -Infinity) {
      bestPitchScore = Math.round(Math.max(18, Math.min(99, bestCombined)));
    }
  }

  // Rhythm / RMS energy envelope match (allow small lag alignment)
  let bestEnergyCorr = -1;
  for (let shift = -5; shift <= 5; shift++) {
    const a: number[] = [];
    const b: number[] = [];
    for (let i = 0; i < RESAMPLE_POINTS; i++) {
      const j = i + shift;
      if (j < 0 || j >= RESAMPLE_POINTS) continue;
      a.push(nativeEnergyResampled[i]);
      b.push(learnerEnergyResampled[j]);
    }
    if (a.length >= 16) {
      const c = pearsonCorrelation(a, b);
      if (c > bestEnergyCorr) bestEnergyCorr = c;
    }
  }
  const durationRatio = learner.durationSec / Math.max(0.25, native.durationSec);
  const pacePenalty =
    durationRatio >= 0.78 && durationRatio <= 1.32
      ? 0
      : Math.min(32, Math.abs(Math.log2(durationRatio)) * 28);
  const rawRhythm = ((Math.max(-0.5, bestEnergyCorr) + 1) / 2) * 100;
  const rhythmScore = Math.round(Math.max(20, Math.min(99, rawRhythm - pacePenalty * 0.45)));

  const paceLabel: 'Too fast' | 'Balanced' | 'Too slow' =
    durationRatio < 0.76 ? 'Too fast' : durationRatio > 1.36 ? 'Too slow' : 'Balanced';

  const transcriptScore =
    transcript && transcript.trim().length > 0
      ? scoreTranscriptSimilarity(targetKazakh, transcript)
      : null;

  // Weighted honest overall score
  let weightedSum = 0;
  let weightTotal = 0;
  if (bestPitchScore !== null) {
    weightedSum += bestPitchScore * 0.45;
    weightTotal += 0.45;
  }
  weightedSum += rhythmScore * (transcriptScore !== null ? 0.25 : 0.55);
  weightTotal += transcriptScore !== null ? 0.25 : 0.55;
  if (transcriptScore !== null) {
    weightedSum += transcriptScore * 0.3;
    weightTotal += 0.3;
  }
  const overallScore = weightTotal > 0 ? Math.round(weightedSum / weightTotal) : rhythmScore;

  // Build actionable tips
  const tips: string[] = [];
  if (learner.voicedFrames < 4) {
    tips.push('Speak slightly closer to the microphone so your pitch contour can be tracked clearly.');
  } else if (bestPitchScore !== null && bestPitchScore >= 82) {
    tips.push('Strong intonation curve! Your relative pitch closely mirrors the native Kazakh stress pattern.');
  } else if (bestPitchScore !== null && bestPitchScore >= 60) {
    tips.push('Good melody overall — listen to the final syllable and land your pitch closer to the gold dashed line.');
  } else if (bestPitchScore !== null) {
    tips.push('Try exaggerating the rise and fall once at slow speed, remembering Kazakh usually stresses the final syllable.');
  }

  if (paceLabel === 'Too fast') {
    tips.push('Slow down slightly and give each Kazakh vowel its full natural beat.');
  } else if (paceLabel === 'Too slow') {
    tips.push('Smooth the pauses between syllables so the word flows in one natural breath.');
  }

  if (transcriptScore !== null && transcriptScore < 75) {
    tips.push(`Speech recognition heard "${transcript}" — double-check consonants unique to Kazakh.`);
  }

  tips.push(...getKazakhPhoneticTips(targetKazakh));

  return {
    overallScore,
    intonationScore: bestPitchScore,
    rhythmScore,
    durationRatio,
    paceLabel,
    transcriptScore,
    nativeSemitonesResampled,
    learnerSemitonesResampled,
    nativeEnergyResampled,
    learnerEnergyResampled,
    tips: tips.slice(0, 4),
  };
}
