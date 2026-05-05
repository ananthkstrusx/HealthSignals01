
import { AppRegion } from './baseTypes';

// Region specific languages mapping
export const REGION_DEFAULT_LANGUAGES: Record<AppRegion, string> = {
  'Asia': 'en',
  'Middle East': 'ar',
  'North America': 'en',
  'South America': 'es',
  'Europe': 'en',
  'Africa': 'en',
  'Oceania': 'en'
};

// Country specific languages mapping
export const COUNTRY_LANGUAGES: Record<string, Array<{code: string, name: string, native_name: string}>> = {
  'MY': [
    { code: 'ms', name: 'Malay', native_name: 'Bahasa Melayu' },
    { code: 'en', name: 'English', native_name: 'English' },
    { code: 'zh', name: 'Chinese', native_name: '中文' },
    { code: 'ta', name: 'Tamil', native_name: 'தமிழ்' },
    { code: 'te', name: 'Telugu', native_name: 'తెలుగు' },
    { code: 'ml', name: 'Malayalam', native_name: 'മലയാളം' },
    { code: 'pa', name: 'Punjabi', native_name: 'ਪੰਜਾਬੀ' },
    { code: 'th', name: 'Thai', native_name: 'ไทย' },
    { code: 'ar', name: 'Arabic', native_name: 'العربية' }
  ],
  'ID': [
    { code: 'id', name: 'Indonesian', native_name: 'Bahasa Indonesia' },
    { code: 'jv', name: 'Javanese', native_name: 'Basa Jawa' },
    { code: 'su', name: 'Sundanese', native_name: 'Basa Sunda' },
    { code: 'mad', name: 'Madurese', native_name: 'Bhâsa Mâdhurâ' },
    { code: 'min', name: 'Minangkabau', native_name: 'Baso Minangkabau' },
    { code: 'btk', name: 'Batak', native_name: 'Hata Batak' },
    { code: 'ban', name: 'Balinese', native_name: 'ᬩᬲᬩᬮᬶ' },
    { code: 'bug', name: 'Buginese', native_name: 'ᨅᨔ ᨕᨘᨁᨗ' },
    { code: 'ace', name: 'Acehnese', native_name: 'Bahsa Acèh' },
    { code: 'en', name: 'English', native_name: 'English' },
    { code: 'ar', name: 'Arabic', native_name: 'العربية' },
    { code: 'zh', name: 'Chinese', native_name: '中文' },
    { code: 'ms', name: 'Malay', native_name: 'Bahasa Melayu' }
  ],
  // Add global language support
  'GLOBAL': [
    { code: 'en', name: 'English', native_name: 'English' },
    { code: 'ms', name: 'Malay', native_name: 'Bahasa Melayu' },
    { code: 'ar', name: 'Arabic', native_name: 'العربية' },
    { code: 'zh', name: 'Chinese', native_name: '中文' },
    { code: 'es', name: 'Spanish', native_name: 'Español' },
    { code: 'fr', name: 'French', native_name: 'Français' },
    { code: 'de', name: 'German', native_name: 'Deutsch' },
    { code: 'ja', name: 'Japanese', native_name: '日本語' },
    { code: 'ko', name: 'Korean', native_name: '한국어' },
    { code: 'hi', name: 'Hindi', native_name: 'हिन्दी' },
    { code: 'ru', name: 'Russian', native_name: 'Русский' },
    { code: 'pt', name: 'Portuguese', native_name: 'Português' },
    { code: 'it', name: 'Italian', native_name: 'Italiano' },
    { code: 'nl', name: 'Dutch', native_name: 'Nederlands' },
    { code: 'sv', name: 'Swedish', native_name: 'Svenska' },
    { code: 'da', name: 'Danish', native_name: 'Dansk' },
    { code: 'no', name: 'Norwegian', native_name: 'Norsk' },
    { code: 'fi', name: 'Finnish', native_name: 'Suomi' }
  ]
};
