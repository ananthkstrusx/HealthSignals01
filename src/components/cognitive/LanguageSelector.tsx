
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Globe, Check } from 'lucide-react';

interface LanguageSelectorProps {
  selectedLanguage: string;
  onLanguageSelect: (language: string) => void;
}

const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिंदी' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية' },
  { code: 'ms', name: 'Malay', nativeName: 'Bahasa Melayu' },
  { code: 'zh', name: 'Chinese', nativeName: '中文' },
];

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  selectedLanguage,
  onLanguageSelect
}) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Globe className="h-5 w-5" />
          Select Assessment Language
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4">
          {SUPPORTED_LANGUAGES.map((lang) => (
            <Button
              key={lang.code}
              variant={selectedLanguage === lang.code ? "default" : "outline"}
              className="justify-start h-auto p-4"
              onClick={() => onLanguageSelect(lang.code)}
            >
              <div className="flex items-center justify-between w-full">
                <div className="text-left">
                  <div className="font-medium">{lang.name}</div>
                  <div className="text-sm opacity-70">{lang.nativeName}</div>
                </div>
                {selectedLanguage === lang.code && (
                  <Check className="h-4 w-4" />
                )}
              </div>
            </Button>
          ))}
        </div>
        
        <div className="mt-6 flex justify-center">
          <Button 
            onClick={() => onLanguageSelect(selectedLanguage)}
            disabled={!selectedLanguage}
            className="bg-blue-600 hover:bg-blue-700"
          >
            Continue with {SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage)?.name}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
