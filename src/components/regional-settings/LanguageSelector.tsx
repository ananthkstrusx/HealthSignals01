
import React from 'react';
import { Label } from "@/components/ui/label";
import { Languages } from 'lucide-react';
import { LanguageInfo } from '@/types/regional-settings';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface LanguageSelectorProps {
  selectedLanguage: string | undefined;
  onLanguageChange: (value: string) => void;
  disabled: boolean;
  availableLanguages: LanguageInfo[];
}

const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  selectedLanguage,
  onLanguageChange,
  disabled,
  availableLanguages
}) => {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Languages className="h-4 w-4 text-muted-foreground" />
        <Label htmlFor="language">Language</Label>
      </div>
      <Select
        value={selectedLanguage}
        onValueChange={onLanguageChange}
        disabled={disabled}
      >
        <SelectTrigger className="w-full">
          <SelectValue placeholder="Select a language" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectLabel>Languages</SelectLabel>
            {availableLanguages.length > 0 ? (
              availableLanguages.map((lang) => (
                <SelectItem key={lang.code} value={lang.code}>
                  {lang.native_name} ({lang.name})
                </SelectItem>
              ))
            ) : (
              <SelectItem value="en">English</SelectItem>
            )}
          </SelectGroup>
        </SelectContent>
      </Select>
      <div className="text-sm text-muted-foreground">
        Select your preferred language
      </div>
    </div>
  );
};

export default LanguageSelector;
