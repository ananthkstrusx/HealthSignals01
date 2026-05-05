
import { RegionalSettings, AppRegion, LanguageInfo, StateInfo, CityInfo } from '@/types/regionalSettings';

export interface UseRegionalSettingsResult {
  settings: RegionalSettings | null;
  loading: boolean;
  updating: boolean;
  availableLanguages: LanguageInfo[];
  updateSettings: (settings: Partial<RegionalSettings>) => Promise<void>;
  detectRegion: () => AppRegion;
  fetchLanguagesForRegion: (region: AppRegion) => Promise<void>;
  reloadSettings: () => Promise<void>;
}
