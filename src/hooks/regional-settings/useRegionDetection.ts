
import { AppRegion } from '@/types/regional-settings';

/**
 * Detects the user's region based on browser data
 */
export const detectRegion = (): AppRegion => {
  // Try to detect region from the browser's language setting
  const userLanguage = navigator.language;
  
  // Try to get timezone
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  
  console.log('Detecting region from language:', userLanguage, 'and timezone:', timezone);
  
  // Map language codes and timezones to regions
  if (
    userLanguage.startsWith('en-US') || 
    userLanguage.startsWith('en-CA') ||
    timezone.includes('America')
  ) {
    return 'North America';
  }
  
  if (
    userLanguage.startsWith('es-') ||
    userLanguage.startsWith('pt-BR') ||
    timezone.includes('America/Sao_Paulo') ||
    timezone.includes('America/Mexico_City') ||
    timezone.includes('America/Argentina')
  ) {
    return 'South America';
  }
  
  if (
    userLanguage.startsWith('en-GB') ||
    userLanguage.startsWith('de') ||
    userLanguage.startsWith('fr') ||
    userLanguage.startsWith('es-ES') ||
    userLanguage.startsWith('it') ||
    timezone.includes('Europe')
  ) {
    return 'Europe';
  }
  
  if (
    userLanguage.startsWith('ar') ||
    timezone.includes('Asia/Riyadh') ||
    timezone.includes('Asia/Dubai') ||
    timezone.includes('Asia/Baghdad')
  ) {
    return 'Middle East';
  }
  
  if (
    userLanguage.startsWith('zh') ||
    userLanguage.startsWith('ja') ||
    userLanguage.startsWith('ko') ||
    userLanguage.startsWith('hi') ||
    userLanguage.startsWith('th') ||
    timezone.includes('Asia/Tokyo') ||
    timezone.includes('Asia/Shanghai') ||
    timezone.includes('Asia/Singapore') ||
    timezone.includes('Asia/Seoul') ||
    timezone.includes('Asia/Kolkata')
  ) {
    return 'Asia';
  }

  if (
    userLanguage.startsWith('en-AU') ||
    userLanguage.startsWith('en-NZ') ||
    timezone.includes('Australia') ||
    timezone.includes('Pacific/Auckland')
  ) {
    return 'Oceania';
  }
  
  if (
    timezone.includes('Africa')
  ) {
    return 'Africa';
  }
  
  // Default to North America if we can't determine region
  return 'North America';
};
