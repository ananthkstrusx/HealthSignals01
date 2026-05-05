/**
 * browserTTS.ts — Browser speechSynthesis wrapper for voice fallback.
 * Used when WebRTC connection to OpenAI fails.
 */

// Language code → BCP-47 tags for voice matching
const LANG_TO_BCP47: Record<string, string[]> = {
  en: ['en-US', 'en-GB', 'en-AU', 'en-IN', 'en'],
  hi: ['hi-IN', 'hi'],
  ta: ['ta-IN', 'ta'],
  te: ['te-IN', 'te'],
  mr: ['mr-IN', 'mr'],
  ms: ['ms-MY', 'ms'],
  zh: ['zh-CN', 'zh-TW', 'zh-HK', 'zh'],
  th: ['th-TH', 'th'],
  id: ['id-ID', 'id'],
  fr: ['fr-CA', 'fr-FR', 'fr'],
  es: ['es-US', 'es-MX', 'es-ES', 'es'],
  ar: ['ar-SA', 'ar'],
};

export interface BrowserTTSOptions {
  lang?: string;
  gender?: 'male' | 'female' | null;
  rate?: number;
  pitch?: number;
  volume?: number;
}

let cachedVoices: SpeechSynthesisVoice[] = [];
let voicesLogged = false;

function loadVoices(): SpeechSynthesisVoice[] {
  cachedVoices = speechSynthesis.getVoices();
  if (cachedVoices.length > 0 && !voicesLogged) {
    voicesLogged = true;
    console.log('[BrowserTTS] Available voices:', cachedVoices.map(v => `${v.name} (${v.lang}) ${v.localService ? 'local' : 'remote'}`));
  }
  return cachedVoices;
}

// Pre-load voices (some browsers need this async)
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  speechSynthesis.onvoiceschanged = () => {
    loadVoices();
  };
  speechSynthesis.getVoices();
}

/**
 * Wait for voices to be available (handles async loading in Chrome/Edge).
 */
export function ensureVoicesLoaded(): Promise<SpeechSynthesisVoice[]> {
  const voices = loadVoices();
  if (voices.length > 0) return Promise.resolve(voices);

  return new Promise((resolve) => {
    const prev = speechSynthesis.onvoiceschanged;
    const timeout = setTimeout(() => {
      resolve(loadVoices());
    }, 150);

    speechSynthesis.onvoiceschanged = () => {
      clearTimeout(timeout);
      if (prev && typeof prev === 'function') (prev as () => void)();
      resolve(loadVoices());
    };
    // Trigger again
    speechSynthesis.getVoices();
  });
}

// Expanded gender heuristics for global voice names
const FEMALE_HINTS = /female|woman|zira|samantha|karen|moira|fiona|alice|anna|helena|sabina|joanna|ivy|kendra|salli|aditi|raveena|lekha|veena|kalpana|chitra|heera|meena|priya|sita|amala|neerja|swara|lakshmi|google.*female/i;
const MALE_HINTS = /\bmale\b|man|david|daniel|james|mark|thomas|richard|matthew|joey|justin|brian|rishi|hemant|madhur|arvind|vijay|ganesh|google.*male/i;

function matchesGender(voice: SpeechSynthesisVoice, gender: 'male' | 'female'): boolean {
  const name = voice.name;
  if (gender === 'female') {
    // Positive female match OR no male match (prefer female by exclusion)
    if (FEMALE_HINTS.test(name)) return true;
    if (MALE_HINTS.test(name)) return false;
  } else {
    if (MALE_HINTS.test(name)) return true;
    if (FEMALE_HINTS.test(name)) return false;
  }
  return false;
}

/**
 * Find the best matching voice for a language code and optional gender.
 */
export function getVoiceForLanguage(
  langCode: string,
  gender?: 'male' | 'female' | null
): SpeechSynthesisVoice | null {
  const voices = loadVoices();
  if (voices.length === 0) return null;

  const bcp47Tags = LANG_TO_BCP47[langCode] || [langCode];

  // Try exact BCP-47 match first
  for (const tag of bcp47Tags) {
    const matches = voices.filter(v => v.lang.toLowerCase().startsWith(tag.toLowerCase()));
    
    if (matches.length > 0) {
      // Try gender matching
      if (gender) {
        const genderMatch = matches.find(v => matchesGender(v, gender));
        if (genderMatch) return genderMatch;
      }
      
      // Prefer local voices over remote
      const localVoice = matches.find(v => v.localService);
      return localVoice || matches[0];
    }
  }

  // Fallback to English — but still respect gender preference
  const enVoices = voices.filter(v => v.lang.startsWith('en'));
  if (enVoices.length > 0 && gender) {
    const genderMatch = enVoices.find(v => matchesGender(v, gender));
    if (genderMatch) return genderMatch;
  }

  const fallback = enVoices[0];
  return fallback || voices[0] || null;
}

/**
 * Speak text using browser speechSynthesis.
 * Returns a promise that resolves when speech ends.
 */
export async function speakWithBrowserTTS(
  text: string,
  options: BrowserTTSOptions = {}
): Promise<void> {
  if (!('speechSynthesis' in window)) {
    console.warn('[BrowserTTS] speechSynthesis not available');
    return;
  }

  // Ensure voices are loaded before first speak
  await ensureVoicesLoaded();

  // Cancel any ongoing speech
  speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  
  const voice = getVoiceForLanguage(options.lang || 'en', options.gender);
  if (voice) {
    utterance.voice = voice;
    utterance.lang = voice.lang;
  }
  
  // Always set the target language even if no matching voice was found
  // Some browsers/OS can still render via system fallback
  if (options.lang) {
    const tags = LANG_TO_BCP47[options.lang];
    const targetLang = tags?.[0] || options.lang;
    if (!voice || !voice.lang.toLowerCase().startsWith(options.lang.toLowerCase())) {
      utterance.lang = targetLang;
    }
  }

  utterance.rate = options.rate ?? 0.9;
  utterance.pitch = options.pitch ?? 1.0;
  utterance.volume = options.volume ?? 1.0;

  return new Promise<void>((resolve) => {
    utterance.onend = () => resolve();
    utterance.onerror = (e) => {
      console.warn('[BrowserTTS] Speech error:', e.error);
      resolve();
    };

    console.log('[BrowserTTS] Speaking:', text.substring(0, 60) + '...', 'voice:', voice?.name, 'lang:', utterance.lang, 'requested:', options.lang, options.gender);
    speechSynthesis.speak(utterance);
  });
}

/**
 * Stop any current browser TTS speech.
 */
export function stopBrowserTTS(): void {
  if ('speechSynthesis' in window) {
    speechSynthesis.cancel();
  }
}
