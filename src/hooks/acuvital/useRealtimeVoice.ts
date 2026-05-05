/**
 * useRealtimeVoice — OpenAI Realtime WebRTC hook for AcuVital One.
 * Includes browser speechSynthesis fallback when WebRTC fails.
 * Auto-retries once, then activates TTS fallback mode.
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { VoiceGender, SessionRole, OrchestrationState } from './useOrchestrationAgent';
import { getVoiceScript, UNIVERSAL_SAFETY_PHRASES } from '@/services/acuvital/voiceScripts';
import { speakWithBrowserTTS, stopBrowserTTS, ensureVoicesLoaded } from '@/utils/browserTTS';
import { shouldSpeak, type VoiceIntensity } from '@/services/acuvital/voice/VoiceIntensityService';

// Voice ID mapping: gender → OpenAI voice
const VOICE_MAP: Record<string, string> = {
  male_default: 'echo',
  male_alt: 'ash',
  female_default: 'shimmer',
  female_alt: 'coral',
};

// Clinical Orchestrator system instruction — base template
const CLINICAL_SYSTEM_INSTRUCTION_BASE = `You are the AcuVital One Clinical Scan Agent — a calm, reassuring voice assistant that guides users through a health scan journey.

STRICT SAFETY RULES:
- NEVER speak numeric vital sign values (heart rate, blood pressure, SpO2, etc.)
- NEVER diagnose or predict medical outcomes
- NEVER bypass validation gates or skip steps
- NEVER provide medical advice or treatment recommendations
- ALWAYS use calm, reassuring language
- ALWAYS confirm user actions verbally before proceeding
- Follow the state machine sequence strictly: Profile → Prescreening → Calibration → Scan → Results

INTERACTION STYLE:
- Speak in short, clear sentences
- Ask one question at a time
- Wait for the user to respond before proceeding
- Use encouraging phrases like "Great", "Thank you", "Perfect"
- If the user seems confused, offer to repeat or clarify

LANGUAGE:
- Match the user's selected language preference
- Use simple, non-technical vocabulary
- Avoid medical jargon

UNIVERSAL SAFETY PHRASES (use when appropriate):
${UNIVERSAL_SAFETY_PHRASES.map(p => `- "${p}"`).join('\n')}`;

function buildSystemInstruction(role: SessionRole): string {
  let instruction = CLINICAL_SYSTEM_INSTRUCTION_BASE;
  if (role === 'caregiver') {
    instruction += `\n\nROLE CONTEXT: CAREGIVER-ASSISTED SESSION
- Address both the caregiver and patient
- Remind the caregiver they cannot interpret results
- If patient shows distress, instruct immediate stop
- Results are shown only to the patient unless consent is given`;
  } else if (role === 'senior') {
    instruction += `\n\nROLE CONTEXT: SENIOR USER
- Speak more slowly with longer pauses
- Use simpler vocabulary
- Offer to pause or repeat frequently
- Use reassuring language throughout`;
  }
  return instruction;
}

const GREETING_FALLBACK_MS = 4000;

export interface RealtimeVoiceState {
  isConnected: boolean;
  isConnecting: boolean;
  isSpeaking: boolean;
  isFallbackMode: boolean;
  transcript: string;
  error: string | null;
  voiceIntensity: VoiceIntensity;
}

export function useRealtimeVoice() {
  const [state, setState] = useState<RealtimeVoiceState>({
    isConnected: false,
    isConnecting: false,
    isSpeaking: false,
    isFallbackMode: false,
    transcript: '',
    error: null,
    voiceIntensity: 'full',
  });

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const dcRef = useRef<RTCDataChannel | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const roleRef = useRef<SessionRole>(null);
  const languageRef = useRef<string>('en');
  const genderRef = useRef<VoiceGender>(null);
  const initialGreetingSentRef = useRef(false);
  const greetingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingEventsRef = useRef<Record<string, unknown>[]>([]);
  const retryCountRef = useRef(0);
  const connectArgsRef = useRef<{ gender: VoiceGender; language: string; role?: SessionRole } | null>(null);
  const fallbackModeRef = useRef(false);
  const intensityRef = useRef<VoiceIntensity>('full');

  useEffect(() => {
    return () => {
      disconnect();
    };
  }, []);

  const getVoiceId = useCallback((gender: VoiceGender): string => {
    if (gender === 'male') return VOICE_MAP.male_default;
    if (gender === 'female') return VOICE_MAP.female_default;
    return 'alloy';
  }, []);

  /**
   * Activate browser TTS fallback mode — speak greeting immediately.
   */
  const activateFallbackMode = useCallback(() => {
    console.log('[RealtimeVoice] Activating browser TTS fallback mode');
    
    // Clean up WebRTC resources
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (dcRef.current) { dcRef.current.close(); dcRef.current = null; }
    if (pcRef.current) { pcRef.current.close(); pcRef.current = null; }
    if (audioRef.current) { audioRef.current.srcObject = null; audioRef.current = null; }

    fallbackModeRef.current = true;

    setState(s => ({
      isConnected: true,
      isConnecting: false,
      isSpeaking: false,
      isFallbackMode: true,
      transcript: '',
      error: null,
      voiceIntensity: s.voiceIntensity,
    }));

    // Send initial greeting via browser TTS
    const currentRole = roleRef.current ?? 'patient';
    const greeting = getVoiceScript(currentRole, 'VOICE_PREFERENCES' as OrchestrationState, 'entry')
      || "Hello! I'm your AcuVital scan assistant. I'll guide you through each step. Let's get started.";

    ensureVoicesLoaded().then(() => {
      speakWithBrowserTTS(greeting, {
        lang: languageRef.current,
        gender: genderRef.current,
        rate: currentRole === 'senior' ? 0.8 : 0.9,
      });
    });
  }, []);

  const sendEvent = useCallback((event: Record<string, unknown>) => {
    const dc = dcRef.current;
    if (dc && dc.readyState === 'open') {
      dc.send(JSON.stringify(event));
      return true;
    }
    pendingEventsRef.current.push(event);
    return false;
  }, []);

  const flushPendingEvents = useCallback(() => {
    const dc = dcRef.current;
    if (!dc || dc.readyState !== 'open' || pendingEventsRef.current.length === 0) return;
    const queued = [...pendingEventsRef.current];
    pendingEventsRef.current = [];
    queued.forEach((event) => dc.send(JSON.stringify(event)));
  }, []);

  const sendInitialGreeting = useCallback(() => {
    if (initialGreetingSentRef.current) return;
    const dc = dcRef.current;
    if (!dc || dc.readyState !== 'open') return;

    initialGreetingSentRef.current = true;
    console.log('[RealtimeVoice] Sending initial greeting via WebRTC');

    const currentRole = roleRef.current ?? 'patient';
    const greeting = getVoiceScript(currentRole, 'VOICE_PREFERENCES' as OrchestrationState, 'entry')
      || "Hello! I'm your AcuVital scan assistant. I'll guide you through each step. Let's get started.";

    dc.send(JSON.stringify({
      type: 'conversation.item.create',
      item: {
        type: 'message',
        role: 'user',
        content: [{
          type: 'input_text',
          text: `[SYSTEM CONTEXT — Session just started.] Greet the user naturally using this script: "${greeting}"`,
        }],
      },
    }));
    dc.send(JSON.stringify({ type: 'response.create' }));
  }, []);

  /**
   * Prompt the agent for a specific orchestration state.
   * Works in both WebRTC and fallback TTS modes.
   */
  const promptForState = useCallback((orchState: OrchestrationState, role?: SessionRole) => {
    const effectiveRole = role ?? roleRef.current ?? 'patient';
    const scriptText = getVoiceScript(effectiveRole, orchState, 'entry');
    if (!scriptText) return;

    // Intensity gate: 'guide' intent for state prompts
    if (!shouldSpeak('guide', intensityRef.current)) {
      console.log('[RealtimeVoice] Intensity gate blocked speech for state:', orchState);
      return;
    }

    // Fallback mode: use browser TTS
    if (fallbackModeRef.current) {
      console.log('[RealtimeVoice] Fallback TTS for state:', orchState);
      speakWithBrowserTTS(scriptText, {
        lang: languageRef.current,
        gender: genderRef.current,
        rate: effectiveRole === 'senior' ? 0.8 : 0.9,
      });
      return;
    }

    // WebRTC mode
    sendEvent({
      type: 'conversation.item.create',
      item: {
        type: 'message',
        role: 'user',
        content: [{
          type: 'input_text',
          text: `[SYSTEM CONTEXT — Current step: ${orchState}] Follow this script naturally: "${scriptText}"`,
        }],
      },
    });
    sendEvent({ type: 'response.create' });
  }, [sendEvent]);

  const handleRealtimeEvent = useCallback((msg: any) => {
    switch (msg.type) {
      case 'response.audio_transcript.delta':
        setState(s => ({ ...s, transcript: s.transcript + (msg.delta || '') }));
        break;
      case 'input_audio_buffer.speech_started':
        setState(s => ({ ...s, isSpeaking: true }));
        break;
      case 'input_audio_buffer.speech_stopped':
        setState(s => ({ ...s, isSpeaking: false }));
        break;
      case 'conversation.item.input_audio_transcription.completed':
        console.log('[RealtimeVoice] User said:', msg.transcript);
        break;
      case 'error':
        console.error('[RealtimeVoice] API error:', msg.error);
        setState(s => ({ ...s, error: msg.error?.message || 'Realtime API error' }));
        break;
    }
  }, []);

  const connect = useCallback(async (gender: VoiceGender, language: string, role?: SessionRole) => {
    roleRef.current = role ?? null;
    languageRef.current = language;
    genderRef.current = gender;
    initialGreetingSentRef.current = false;
    pendingEventsRef.current = [];
    connectArgsRef.current = { gender, language, role };
    retryCountRef.current = 0;

    // IMMEDIATELY activate browser TTS fallback and speak greeting
    // so the user hears voice right away, no waiting for WebRTC
    fallbackModeRef.current = true;
    setState(s => ({
      isConnected: true,
      isConnecting: false,
      isSpeaking: false,
      isFallbackMode: true,
      transcript: '',
      error: null,
      voiceIntensity: s.voiceIntensity,
    }));

    const currentRole = role ?? 'patient';
    const greeting = getVoiceScript(currentRole, 'VOICE_PREFERENCES' as OrchestrationState, 'entry')
      || "Hello! I'm your AcuVital scan assistant. I'll guide you through each step. Let's get started.";

    ensureVoicesLoaded().then(() => {
      speakWithBrowserTTS(greeting, {
        lang: language,
        gender: gender,
        rate: currentRole === 'senior' ? 0.8 : 0.9,
      });
    });

    // Attempt WebRTC upgrade in the background (non-blocking)
    attemptWebRTCUpgrade(gender, language, role);
  }, []);

  /**
   * Background WebRTC connection attempt. If it succeeds within 8s,
   * upgrade from browser TTS to full WebRTC voice. Otherwise stay in TTS.
   */
  const attemptWebRTCUpgrade = useCallback(async (gender: VoiceGender, language: string, role?: SessionRole) => {
    const WEBRTC_TIMEOUT_MS = 8000;

    try {
      const voiceId = getVoiceId(gender);

      console.log('[RealtimeVoice] Background: requesting ephemeral token...');
      const { data, error } = await supabase.functions.invoke('realtime-session', {
        body: {
          voice: voiceId,
          model: 'gpt-4o-realtime-preview',
          instructions: buildSystemInstruction(role ?? null),
        },
      });

      if (error || !data?.client_secret) {
        console.warn('[RealtimeVoice] Background: token failed, staying in TTS mode');
        return;
      }

      const ephemeralKey = data.client_secret;

      const pc = new RTCPeerConnection({
        iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
      });
      pcRef.current = pc;

      const audioEl = document.createElement('audio');
      audioEl.autoplay = true;
      audioRef.current = audioEl;

      pc.ontrack = (event) => {
        console.log('[RealtimeVoice] Background: audio track received');
        audioEl.srcObject = event.streams[0];
      };

      // Hard timeout: if WebRTC doesn't connect in time, abort
      const timeoutId = setTimeout(() => {
        if (fallbackModeRef.current) {
          console.log('[RealtimeVoice] Background: WebRTC timeout, staying in TTS mode');
          pc.close();
          pcRef.current = null;
        }
      }, WEBRTC_TIMEOUT_MS);

      pc.onconnectionstatechange = () => {
        console.log('[RealtimeVoice] Background connection state:', pc.connectionState);
        if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
          clearTimeout(timeoutId);
          console.log('[RealtimeVoice] Background: WebRTC failed, staying in TTS mode');
          pc.close();
          pcRef.current = null;
        }
      };

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      stream.getTracks().forEach(track => pc.addTrack(track, stream));

      const dc = pc.createDataChannel('oai-events');
      dcRef.current = dc;

      dc.onopen = () => {
        clearTimeout(timeoutId);
        console.log('[RealtimeVoice] WebRTC upgraded! Switching from TTS to realtime.');
        
        // Stop any ongoing browser TTS
        stopBrowserTTS();
        fallbackModeRef.current = false;
        initialGreetingSentRef.current = true; // Greeting already spoken via TTS

        setState(s => ({
          isConnected: true,
          isConnecting: false,
          isSpeaking: false,
          isFallbackMode: false,
          transcript: '',
          error: null,
          voiceIntensity: s.voiceIntensity,
        }));

        dc.send(JSON.stringify({
          type: 'session.update',
          session: {
            instructions: buildSystemInstruction(role ?? null) + `\n\nUser language preference: ${language}`,
            voice: voiceId,
            input_audio_transcription: { model: 'whisper-1' },
            turn_detection: { type: 'server_vad' },
          },
        }));

        flushPendingEvents();
      };

      dc.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          handleRealtimeEvent(msg);
        } catch {
          // ignore
        }
      };

      dc.onerror = (err) => console.error('[RealtimeVoice] DC error:', err);
      dc.onclose = () => {
        console.log('[RealtimeVoice] Data channel closed');
        // If WebRTC drops after upgrade, fall back to TTS again
        if (!fallbackModeRef.current) {
          fallbackModeRef.current = true;
          setState(s => ({ ...s, isFallbackMode: true }));
        }
      };

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      // Wait for ICE gathering (max 2.5s)
      if (pc.iceGatheringState !== 'complete') {
        await new Promise<void>((resolve) => {
          const handler = () => {
            if (pc.iceGatheringState === 'complete') {
              pc.removeEventListener('icegatheringstatechange', handler);
              resolve();
            }
          };
          pc.addEventListener('icegatheringstatechange', handler);
          setTimeout(() => {
            pc.removeEventListener('icegatheringstatechange', handler);
            resolve();
          }, 2500);
        });
      }

      const localSdp = pc.localDescription?.sdp;
      if (!localSdp) {
        console.warn('[RealtimeVoice] Background: no SDP, staying in TTS');
        return;
      }

      const sdpResponse = await fetch(
        'https://api.openai.com/v1/realtime?model=gpt-4o-realtime-preview',
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${ephemeralKey}`,
            'Content-Type': 'application/sdp',
          },
          body: localSdp,
        }
      );

      if (!sdpResponse.ok) {
        console.warn('[RealtimeVoice] Background: SDP exchange failed, staying in TTS');
        return;
      }

      const answerSdp = await sdpResponse.text();
      await pc.setRemoteDescription({ type: 'answer', sdp: answerSdp });
      console.log('[RealtimeVoice] Background: WebRTC answer applied, waiting for dc.onopen');

    } catch (err) {
      console.warn('[RealtimeVoice] Background WebRTC attempt failed:', err);
      // Stay in TTS mode — already active
    }
  }, [flushPendingEvents, getVoiceId, handleRealtimeEvent]);

  const disconnect = useCallback(() => {
    if (greetingTimerRef.current) {
      clearTimeout(greetingTimerRef.current);
      greetingTimerRef.current = null;
    }
    stopBrowserTTS();
    pendingEventsRef.current = [];
    retryCountRef.current = 0;
    connectArgsRef.current = null;
    fallbackModeRef.current = false;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (dcRef.current) { dcRef.current.close(); dcRef.current = null; }
    if (pcRef.current) { pcRef.current.close(); pcRef.current = null; }
    if (audioRef.current) { audioRef.current.srcObject = null; audioRef.current = null; }
    initialGreetingSentRef.current = false;
    setState({
      isConnected: false,
      isConnecting: false,
      isSpeaking: false,
      isFallbackMode: false,
      transcript: '',
      error: null,
      voiceIntensity: 'full',
    });
  }, []);

  const sendTextMessage = useCallback((text: string) => {
    if (fallbackModeRef.current) {
      console.log('[RealtimeVoice] Fallback text input:', text);
      return;
    }
    sendEvent({
      type: 'conversation.item.create',
      item: {
        type: 'message',
        role: 'user',
        content: [{ type: 'input_text', text }],
      },
    });
    sendEvent({ type: 'response.create' });
  }, [sendEvent]);

  const clearTranscript = useCallback(() => {
    setState(s => ({ ...s, transcript: '' }));
  }, []);

  const setVoiceIntensity = useCallback((intensity: VoiceIntensity) => {
    intensityRef.current = intensity;
    setState(s => ({ ...s, voiceIntensity: intensity }));
    if (intensity === 'off') {
      stopBrowserTTS();
    }
  }, []);

  return {
    ...state,
    connect,
    disconnect,
    sendEvent,
    sendTextMessage,
    clearTranscript,
    promptForState,
    setVoiceIntensity,
  };
}
