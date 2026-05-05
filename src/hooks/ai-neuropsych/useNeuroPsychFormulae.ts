
import { useMemo } from 'react';

export interface EEGData {
  theta: number[];
  alpha: number[];
  beta: number[];
}

export interface ECGData {
  lf: number;
  hf: number;
  sdnn: number;
}

export interface SpeechData {
  negativeWords: number;
  totalWords: number;
  speechRate: number;
}

export interface FacialData {
  deltaFau: number[];
  baselineFau: number[];
}

export interface NPRSWeights {
  w1: number;
  w2: number;
  w3: number;
  w4: number;
}

export interface RealTimeNeuroPsychInputs {
  eeg: EEGData;
  ecg: ECGData;
  speech: SpeechData;
  facial: FacialData;
  weights: NPRSWeights;
}

interface NeuroPsychInputs {
  eeg: {
    theta: number[];
    alpha: number[];
    beta: number[];
  };
  ecg: {
    lf: number;
    hf: number;
    sdnn: number;
  };
  speech: {
    negativeWords: number;
    totalWords: number;
    speechRate: number;
  };
  facial: {
    deltaFau: number[];
    baselineFau: number[];
  };
  weights: {
    w1: number;
    w2: number;
    w3: number;
    w4: number;
  };
}

export const useNeuroPsychFormulae = (inputs: NeuroPsychInputs) => {
  return useMemo(() => {
    const { eeg, ecg, speech, facial, weights } = inputs;

    // Cognitive Load Index (CLI)
    const thetaSum = eeg.theta.reduce((a, b) => a + b, 0);
    const alphaSum = eeg.alpha.reduce((a, b) => a + b, 0);
    const betaSum = eeg.beta.reduce((a, b) => a + b, 0);
    const cli = thetaSum + alphaSum + betaSum > 0 ? (thetaSum + betaSum) / (alphaSum + 1) : 0;

    // Emotional State Index (ESI)
    const lfHfRatio = ecg.hf > 0 ? ecg.lf / ecg.hf : 0;
    const esi = (lfHfRatio + (100 - ecg.sdnn)) / 2;

    // Speech Sentiment Index (SSI)
    const negativeRatio = speech.totalWords > 0 ? speech.negativeWords / speech.totalWords : 0;
    const speechRateDeviation = Math.abs(speech.speechRate - 137.5) / 12.5; // Deviation from normal 125-150 wpm
    const ssi = (negativeRatio * 100 + speechRateDeviation * 10);

    // Facial Micro-Expression Index (FMI)
    const deltaSum = facial.deltaFau.reduce((a, b) => a + b, 0);
    const baselineSum = facial.baselineFau.reduce((a, b) => a + b, 0);
    const fmi = baselineSum > 0 ? Math.abs(deltaSum / baselineSum) * 100 : 0;

    // Neuropsychiatric Risk Score (NPRS)
    const nprs = (cli * weights.w1 + esi * weights.w2 + ssi * weights.w3 + fmi * weights.w4) / 
                 (weights.w1 + weights.w2 + weights.w3 + weights.w4);

    return {
      cli: Number(cli.toFixed(3)),
      esi: Number(esi.toFixed(3)),
      ssi: Number(ssi.toFixed(3)),
      fmi: Number(fmi.toFixed(3)),
      nprs: Number(nprs.toFixed(3))
    };
  }, [inputs]);
};
