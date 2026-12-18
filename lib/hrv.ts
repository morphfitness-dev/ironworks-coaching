// Pure, framework-free helpers: parsing the standard Bluetooth GATT Heart
// Rate Measurement characteristic (0x2A37), and computing RMSSD — the
// standard, well-validated time-domain HRV metric for short resting-state
// recordings. Accurate HRV needs real beat-to-beat RR intervals, not
// averaged BPM: BPM is already a smoothed derivative, so no formula can
// reconstruct accurate beat-to-beat timing from it. This only works with
// devices (e.g. Polar H10/H9, Wahoo TICKR) that include RR intervals in
// that characteristic — most wrist-based optical monitors don't, or are
// too noisy to trust even when they claim to.

export type HeartRateMeasurement = {
  heartRate: number;
  rrIntervalsMs: number[];
};

/**
 * Parses a Heart Rate Measurement characteristic value per the Bluetooth
 * GATT spec: a flags byte, then an 8- or 16-bit heart rate value, then
 * (optionally) a 16-bit Energy Expended field, then (optionally) zero or
 * more 16-bit RR-Interval values, each in units of 1/1024 second.
 */
export function parseHeartRateMeasurement(data: DataView): HeartRateMeasurement {
  const flags = data.getUint8(0);
  let index = 1;

  const is16Bit = (flags & 0x01) !== 0;
  let heartRate: number;
  if (is16Bit) {
    heartRate = data.getUint16(index, true);
    index += 2;
  } else {
    heartRate = data.getUint8(index);
    index += 1;
  }

  const energyExpendedPresent = (flags & 0x08) !== 0;
  if (energyExpendedPresent) {
    index += 2;
  }

  const rrIntervalPresent = (flags & 0x10) !== 0;
  const rrIntervalsMs: number[] = [];
  if (rrIntervalPresent) {
    while (index + 1 < data.byteLength) {
      const rr1024 = data.getUint16(index, true);
      rrIntervalsMs.push((rr1024 / 1024) * 1000);
      index += 2;
    }
  }

  return { heartRate, rrIntervalsMs };
}

const MIN_PLAUSIBLE_RR_MS = 300; // ~200 bpm
const MAX_PLAUSIBLE_RR_MS = 2000; // ~30 bpm
const MAX_SUCCESSIVE_CHANGE_RATIO = 0.2; // reject a >20% jump vs the previous beat

/**
 * Strips obvious artifacts out of a raw RR-interval stream: implausible
 * absolute values (dropped/doubled packets), and implausibly large jumps
 * between consecutive beats (a lightweight version of the widely-used
 * Malik filtering rule for ectopic beats and motion artifacts).
 */
export function filterRrIntervals(raw: number[]): number[] {
  const plausible = raw.filter((rr) => rr >= MIN_PLAUSIBLE_RR_MS && rr <= MAX_PLAUSIBLE_RR_MS);
  const filtered: number[] = [];
  for (const rr of plausible) {
    if (filtered.length === 0) {
      filtered.push(rr);
      continue;
    }
    const prev = filtered[filtered.length - 1];
    const change = Math.abs(rr - prev) / prev;
    if (change <= MAX_SUCCESSIVE_CHANGE_RATIO) {
      filtered.push(rr);
    }
    // else: drop this sample as a likely artifact/ectopic beat.
  }
  return filtered;
}

export type HrvResult = {
  rmssdMs: number;
  meanRrMs: number;
  meanHrBpm: number;
  sampleCount: number;
};

const MIN_CLEAN_SAMPLES = 10;

/**
 * RMSSD: root mean square of successive differences between adjacent RR
 * intervals. Returns null when there isn't enough clean data for a
 * meaningful result (e.g. a short or poor-contact recording).
 */
export function computeHrv(rawRrIntervalsMs: number[]): HrvResult | null {
  const rr = filterRrIntervals(rawRrIntervalsMs);
  if (rr.length < MIN_CLEAN_SAMPLES) return null;

  let sumSquaredDiffs = 0;
  for (let i = 1; i < rr.length; i++) {
    const diff = rr[i] - rr[i - 1];
    sumSquaredDiffs += diff * diff;
  }
  const rmssdMs = Math.sqrt(sumSquaredDiffs / (rr.length - 1));
  const meanRrMs = rr.reduce((a, b) => a + b, 0) / rr.length;
  const meanHrBpm = 60000 / meanRrMs;

  return { rmssdMs, meanRrMs, meanHrBpm, sampleCount: rr.length };
}
