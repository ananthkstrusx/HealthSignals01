/**
 * VitalFusion AI - Kalman Filter Heart Rate Tracker
 * Smooths HR estimates over time, rejecting noise-induced frequency spikes.
 * Max allowed HR change: 5 bpm/s.
 */

export interface KalmanState {
  hr: number;        // estimated HR in bpm
  hrRate: number;    // rate of change (bpm/s)
  timestamp: number; // last update time (ms)
}

const DEFAULT_PROCESS_NOISE = 0.5;   // HR changes slowly
const DEFAULT_MEASUREMENT_NOISE = 4; // raw HR is noisy
const MAX_HR_CHANGE_PER_SEC = 5;     // physiological constraint
const MIN_HR = 40;
const MAX_HR = 200;

export class KalmanHRTracker {
  private x: [number, number]; // state: [hr, hrRate]
  private P: [[number, number], [number, number]]; // covariance
  private Q: [[number, number], [number, number]]; // process noise
  private R: number; // measurement noise
  private lastTimestamp: number;
  private initialized: boolean;

  constructor(
    processNoise: number = DEFAULT_PROCESS_NOISE,
    measurementNoise: number = DEFAULT_MEASUREMENT_NOISE
  ) {
    this.x = [72, 0]; // initial estimate: 72 bpm, no change
    this.P = [[100, 0], [0, 10]]; // high initial uncertainty
    this.Q = [
      [processNoise, 0],
      [0, processNoise * 0.1]
    ];
    this.R = measurementNoise;
    this.lastTimestamp = 0;
    this.initialized = false;
  }

  /**
   * Update with a new raw HR measurement.
   * @param rawHR - raw heart rate from FFT/peak detection (bpm)
   * @param snr - optional signal SNR to scale measurement noise
   * @returns smoothed heart rate (bpm)
   */
  update(rawHR: number, snr?: number): number {
    // Clamp to physiological range
    if (rawHR < MIN_HR || rawHR > MAX_HR) {
      return this.x[0]; // reject, return current estimate
    }

    const now = performance.now();

    if (!this.initialized) {
      this.x = [rawHR, 0];
      this.lastTimestamp = now;
      this.initialized = true;
      return rawHR;
    }

    const dt = Math.max(0.01, (now - this.lastTimestamp) / 1000); // seconds
    this.lastTimestamp = now;

    // --- Predict ---
    // State transition: hr += hrRate * dt
    const xPred: [number, number] = [
      this.x[0] + this.x[1] * dt,
      this.x[1]
    ];

    // Covariance prediction: P = F*P*F' + Q
    const F00 = 1, F01 = dt;
    const pPred: [[number, number], [number, number]] = [
      [
        F00 * this.P[0][0] * F00 + F01 * this.P[1][0] * F00 + F00 * this.P[0][1] * F01 + F01 * this.P[1][1] * F01 + this.Q[0][0],
        F00 * this.P[0][1] + F01 * this.P[1][1] + this.Q[0][1]
      ],
      [
        this.P[1][0] * F00 + this.P[1][1] * F01 + this.Q[1][0],
        this.P[1][1] + this.Q[1][1]
      ]
    ];

    // --- Physiological constraint: reject if change too large ---
    const hrChange = Math.abs(rawHR - xPred[0]);
    const maxAllowed = MAX_HR_CHANGE_PER_SEC * dt;

    // Dynamically scale measurement noise based on SNR and spike magnitude
    let R = this.R;
    if (snr !== undefined && snr > 0) {
      // Lower SNR → higher measurement noise
      R = this.R * Math.max(0.5, 10 / snr);
    }
    if (hrChange > maxAllowed) {
      // Increase measurement noise for physiologically unlikely jumps
      R *= (hrChange / maxAllowed) ** 2;
    }

    // --- Update ---
    // Innovation
    const y = rawHR - xPred[0];

    // Innovation covariance: S = H*P*H' + R (H = [1, 0])
    const S = pPred[0][0] + R;

    // Kalman gain: K = P*H' / S
    const K: [number, number] = [pPred[0][0] / S, pPred[1][0] / S];

    // State update
    this.x = [
      xPred[0] + K[0] * y,
      xPred[1] + K[1] * y
    ];

    // Covariance update: P = (I - K*H) * P
    this.P = [
      [(1 - K[0]) * pPred[0][0], (1 - K[0]) * pPred[0][1]],
      [-K[1] * pPred[0][0] + pPred[1][0], -K[1] * pPred[0][1] + pPred[1][1]]
    ];

    // Clamp output
    this.x[0] = Math.max(MIN_HR, Math.min(MAX_HR, this.x[0]));

    return this.x[0];
  }

  /** Get current estimated HR without new measurement */
  getEstimate(): number {
    return this.x[0];
  }

  /** Get current uncertainty (std dev in bpm) */
  getUncertainty(): number {
    return Math.sqrt(this.P[0][0]);
  }

  /** Reset tracker */
  reset(): void {
    this.x = [72, 0];
    this.P = [[100, 0], [0, 10]];
    this.lastTimestamp = 0;
    this.initialized = false;
  }
}
