
import { SocialHistoryEntry } from '@/components/social-history/data-models';

/**
 * Groups social history entries by category for easier display
 */
export function groupEntriesByCategory(entries: SocialHistoryEntry[]) {
  const grouped: Record<string, SocialHistoryEntry[]> = {};
  
  entries.forEach(entry => {
    if (!grouped[entry.category]) {
      grouped[entry.category] = [];
    }
    grouped[entry.category].push(entry);
  });
  
  return grouped;
}
