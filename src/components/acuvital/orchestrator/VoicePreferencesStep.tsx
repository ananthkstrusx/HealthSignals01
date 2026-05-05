/**
 * VoicePreferencesStep — Select voice gender and regional language.
 * Uses profile-driven country detection with manual override.
 * Covers IN, SG, MY, TH, ID, US, CA regions.
 */

import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { User, UserRound, Check, Globe } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { VoiceGender } from '@/hooks/acuvital/useOrchestrationAgent';

// Phase 1 voice languages — curated subset for voice agent
const PHASE1_VOICE_LANGUAGES: Record<string, Array<{ code: string; name: string; native: string }>> = {
  IN: [
    { code: 'en', name: 'English', native: 'English' },
    { code: 'hi', name: 'Hindi', native: 'हिन्दी' },
    { code: 'ta', name: 'Tamil', native: 'தமிழ்' },
    { code: 'te', name: 'Telugu', native: 'తెలుగు' },
    { code: 'mr', name: 'Marathi', native: 'मराठी' },
  ],
  SG: [
    { code: 'en', name: 'English', native: 'English' },
    { code: 'ms', name: 'Malay', native: 'Bahasa Melayu' },
    { code: 'zh', name: 'Chinese', native: '中文' },
    { code: 'ta', name: 'Tamil', native: 'தமிழ்' },
  ],
  MY: [
    { code: 'en', name: 'English', native: 'English' },
    { code: 'ms', name: 'Malay', native: 'Bahasa Melayu' },
    { code: 'zh', name: 'Chinese', native: '中文' },
    { code: 'ta', name: 'Tamil', native: 'தமிழ்' },
  ],
  TH: [
    { code: 'th', name: 'Thai', native: 'ไทย' },
    { code: 'en', name: 'English', native: 'English' },
  ],
  ID: [
    { code: 'id', name: 'Indonesian', native: 'Bahasa Indonesia' },
    { code: 'en', name: 'English', native: 'English' },
  ],
  US: [
    { code: 'en', name: 'English', native: 'English' },
    { code: 'es', name: 'Spanish', native: 'Español' },
  ],
  CA: [
    { code: 'en', name: 'English', native: 'English' },
    { code: 'fr', name: 'French', native: 'Français' },
  ],
  FALLBACK: [
    { code: 'en', name: 'English', native: 'English' },
  ],
};

// Supported country labels for the override dropdown
const SUPPORTED_COUNTRIES: Array<{ code: string; name: string }> = [
  { code: 'IN', name: 'India' },
  { code: 'SG', name: 'Singapore' },
  { code: 'MY', name: 'Malaysia' },
  { code: 'TH', name: 'Thailand' },
  { code: 'ID', name: 'Indonesia' },
  { code: 'US', name: 'United States' },
  { code: 'CA', name: 'Canada' },
];

/**
 * Resolve profile country to a supported voice country code.
 * Maps full country names and codes to our supported set.
 */
function resolveCountry(profileCountry?: string): string {
  if (!profileCountry) return 'FALLBACK';
  
  const upper = profileCountry.toUpperCase().trim();
  
  // Direct code match
  if (PHASE1_VOICE_LANGUAGES[upper]) return upper;
  
  // Name-based matching
  const nameMap: Record<string, string> = {
    'INDIA': 'IN',
    'SINGAPORE': 'SG',
    'MALAYSIA': 'MY',
    'THAILAND': 'TH',
    'INDONESIA': 'ID',
    'UNITED STATES': 'US',
    'USA': 'US',
    'CANADA': 'CA',
  };
  
  return nameMap[upper] || 'FALLBACK';
}

interface VoicePreferencesStepProps {
  onConfirm: (gender: VoiceGender, language: string) => void;
  onBack: () => void;
  /** Country from user's regional profile settings */
  userCountry?: string;
}

export function VoicePreferencesStep({ onConfirm, onBack, userCountry }: VoicePreferencesStepProps) {
  const [gender, setGender] = useState<VoiceGender>(null);
  const [language, setLanguage] = useState<string | null>(null);
  
  // Profile-driven country with manual override
  const detectedCountry = useMemo(() => resolveCountry(userCountry), [userCountry]);
  const [selectedCountry, setSelectedCountry] = useState<string>(detectedCountry);

  const availableLanguages = PHASE1_VOICE_LANGUAGES[selectedCountry] || PHASE1_VOICE_LANGUAGES.FALLBACK;

  // Reset language when country changes
  React.useEffect(() => {
    setLanguage(null);
  }, [selectedCountry]);

  // Auto-select if only one language
  React.useEffect(() => {
    if (availableLanguages.length === 1 && !language) {
      setLanguage(availableLanguages[0].code);
    }
  }, [availableLanguages, language]);

  const canContinue = gender !== null && language !== null;

  return (
    <Card className="border-[hsl(var(--united-gold))]/30">
      <CardHeader>
        <div>
          <CardTitle className="text-lg text-foreground">
            Voice Preferences
          </CardTitle>
          <CardDescription>
            Choose your preferred voice and language for the scan agent
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Gender Selection */}
        <div>
          <p className="text-sm font-medium text-foreground mb-3">
            Voice Gender
          </p>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => setGender('male')}
              className={cn(
                "flex flex-col items-center justify-center p-4 rounded-lg border-2 transition-all duration-200",
                "min-h-[100px] touch-manipulation",
                gender === 'male'
                  ? "bg-primary text-primary-foreground border-accent shadow-lg"
                  : "bg-card border-border hover:border-accent"
              )}
            >
              <User className={cn(
                "h-8 w-8 mb-2",
                gender === 'male' ? "text-accent" : "text-foreground"
              )} />
              <span className="font-semibold text-sm">Male Voice</span>
              <span className={cn(
                "text-xs mt-1",
                gender === 'male' ? "text-primary-foreground/70" : "text-muted-foreground"
              )}>
                Deep, calm guidance
              </span>
            </button>

            <button
              onClick={() => setGender('female')}
              className={cn(
                "flex flex-col items-center justify-center p-4 rounded-lg border-2 transition-all duration-200",
                "min-h-[100px] touch-manipulation",
                gender === 'female'
                  ? "bg-primary text-primary-foreground border-accent shadow-lg"
                  : "bg-card border-border hover:border-accent"
              )}
            >
              <UserRound className={cn(
                "h-8 w-8 mb-2",
                gender === 'female' ? "text-accent" : "text-foreground"
              )} />
              <span className="font-semibold text-sm">Female Voice</span>
              <span className={cn(
                "text-xs mt-1",
                gender === 'female' ? "text-primary-foreground/70" : "text-muted-foreground"
              )}>
                Warm, clear guidance
              </span>
            </button>
          </div>
        </div>

        {/* Country / Region Override */}
        <div>
          <p className="text-sm font-medium text-foreground mb-2 flex items-center gap-1.5">
            <Globe className="h-3.5 w-3.5" />
            Region
          </p>
          <Select value={selectedCountry} onValueChange={(v) => setSelectedCountry(v)}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select your region" />
            </SelectTrigger>
            <SelectContent>
              {SUPPORTED_COUNTRIES.map((c) => (
                <SelectItem key={c.code} value={c.code}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Regional Language */}
        <div>
          <p className="text-sm font-medium text-foreground mb-3">
            Language
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {availableLanguages.map((lang) => (
              <button
                key={lang.code}
                onClick={() => setLanguage(lang.code)}
                className={cn(
                  "flex flex-col items-center justify-center p-3 rounded-lg border-2 transition-all duration-200",
                  "min-h-[64px] touch-manipulation",
                  language === lang.code
                    ? "bg-primary text-primary-foreground border-accent shadow-lg"
                    : "bg-card border-border hover:border-accent"
                )}
              >
                <span className="font-semibold text-sm">{lang.native}</span>
                <span className={cn(
                  "text-xs mt-0.5",
                  language === lang.code ? "text-primary-foreground/70" : "text-muted-foreground"
                )}>
                  {lang.name}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Continue */}
        <Button
          onClick={() => canContinue && onConfirm(gender!, language!)}
          disabled={!canContinue}
          className="w-full"
          size="lg"
        >
          <Check className="h-4 w-4 mr-2" />
          Continue with {gender === 'male' ? 'Male' : gender === 'female' ? 'Female' : ''} Voice
        </Button>
      </CardContent>
    </Card>
  );
}
