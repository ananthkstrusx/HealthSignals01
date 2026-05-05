
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { AppRegion, LanguageInfo, REGION_DEFAULT_LANGUAGES, COUNTRY_LANGUAGES } from '@/types/regional-settings';

/**
 * Hook for fetching available languages for a region
 */
export const useLanguages = () => {
  const [availableLanguages, setAvailableLanguages] = useState<LanguageInfo[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Fetch languages for a specific region
  const fetchLanguagesForRegion = useCallback(async (region: AppRegion, countryCode?: string) => {
    try {
      setIsLoading(true);
      console.log('Fetching languages for region:', region, 'country:', countryCode);
      
      // If country code is provided and we have specific languages for that country
      if (countryCode && COUNTRY_LANGUAGES[countryCode]) {
        console.log('Using country-specific languages for:', countryCode);
        setAvailableLanguages(COUNTRY_LANGUAGES[countryCode]);
        setIsLoading(false);
        return;
      }

      // Try to fetch from database function first
      const { data: dbLanguages, error } = await supabase
        .rpc('get_region_languages', {
          region_name: region
        });
      
      if (error) {
        console.error('Error fetching languages from DB:', error);
        throw error;
      }
      
      console.log('Got languages from database function:', dbLanguages);
      
      // If we have languages from the database, get their native names
      if (dbLanguages && dbLanguages.length > 0) {
        const { data: mappings, error: mappingError } = await supabase
          .from('language_mappings')
          .select('*')
          .in('code', dbLanguages.map((lang: {code: string}) => lang.code));
          
        if (mappingError) {
          console.error('Error fetching language mappings:', mappingError);
          throw mappingError;
        }
        
        if (mappings && mappings.length > 0) {
          console.log('Setting languages from database:', mappings);
          setAvailableLanguages(mappings as LanguageInfo[]);
          return;
        }
      }

      // Fallback to default languages if needed
      console.log('Using fallback languages');
      const fallbackLanguages: LanguageInfo[] = [
        { code: 'en', name: 'English', native_name: 'English' },
        { code: 'es', name: 'Spanish', native_name: 'Español' },
        { code: 'fr', name: 'French', native_name: 'Français' },
        { code: 'de', name: 'German', native_name: 'Deutsch' },
        { code: 'ja', name: 'Japanese', native_name: '日本語' },
        { code: 'zh', name: 'Chinese', native_name: '中文' },
      ];
      setAvailableLanguages(fallbackLanguages);
      
    } catch (error) {
      console.error('Error in fetchLanguagesForRegion:', error);
      // Set default languages on error
      setAvailableLanguages([
        { code: 'en', name: 'English', native_name: 'English' },
        { code: 'es', name: 'Spanish', native_name: 'Español' },
      ]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    availableLanguages,
    fetchLanguagesForRegion,
    isLoading
  };
};
