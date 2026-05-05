/**
 * Voice module barrel export.
 */

export { generateNextUtterance, type SessionState, type VoiceOutput, type VoiceIntent, type AcuVitalOutputs, type PhysioTraceOutputs, type AcuRhythmOutputs, type CPHIOutputs, type ValidationOutputs } from './GenerativeVoiceAgent';
export { shouldSpeak, loadIntensity, saveIntensity, type VoiceIntensity } from './VoiceIntensityService';
export { tick, stopSpeech, type VoiceOrchestratorCallbacks } from './VoiceOrchestrator';
