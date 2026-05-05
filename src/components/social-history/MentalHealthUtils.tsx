
import React from 'react';
import { Badge } from '@/components/ui/badge';
import { categoryOptions } from './category-options';
import { SocialHistoryEntry } from './data-models';

interface MentalHealthDisplayProps {
  entries: SocialHistoryEntry[];
}

export const MentalHealthDisplay: React.FC<MentalHealthDisplayProps> = ({ entries }) => {
  // Filter to just get mental health entries
  const mentalHealthEntries = entries.filter(entry => entry.category === 'mental_health');
  
  if (mentalHealthEntries.length === 0) {
    return <p className="text-muted-foreground">No mental health information recorded.</p>;
  }

  // Get the subcategories for mental health
  const mentalHealthSubcategories = categoryOptions['mental_health']?.options || [];
  
  return (
    <div className="space-y-4">
      {mentalHealthEntries.map(entry => {
        // Find the label for this subcategory
        const subcategoryOption = mentalHealthSubcategories.find(
          opt => opt.value === entry.subcategory
        );
        const label = subcategoryOption?.label || entry.subcategory;
        
        return (
          <div key={entry.id} className="border rounded-md p-4">
            <div className="flex justify-between items-center mb-2">
              <h4 className="font-medium">{label}</h4>
              <Badge variant="outline">{entry.status}</Badge>
            </div>
            {entry.details && (
              <p className="text-sm text-muted-foreground">{entry.details}</p>
            )}
          </div>
        );
      })}
    </div>
  );
};

export const calculateMentalWellbeingScore = (entries: SocialHistoryEntry[]): number => {
  // This is a placeholder for a more sophisticated scoring algorithm
  // In a real application, this would likely be more complex
  const mentalHealthEntries = entries.filter(entry => entry.category === 'mental_health');
  
  if (mentalHealthEntries.length === 0) return 0;
  
  // Count stress entries with high impact
  const highStressCount = mentalHealthEntries.filter(
    entry => entry.subcategory === 'stress' && entry.impact_level === 'High'
  ).length;
  
  // Count support entries with low impact
  const lowSupportCount = mentalHealthEntries.filter(
    entry => entry.subcategory === 'support' && entry.impact_level === 'Low'
  ).length;
  
  // Base score of 50, minus for stress, plus for support
  let score = 50 - (highStressCount * 10) + (lowSupportCount * 5);
  
  // Ensure score is between 0 and 100
  return Math.min(Math.max(score, 0), 100);
};

// Helper function to display formatted mental health values
export const getMentalHealthDisplayValue = (entry: SocialHistoryEntry): string => {
  if (entry.category !== 'mental_health') return '';
  
  let displayValue = '';
  
  switch (entry.subcategory) {
    case 'condition':
      displayValue = entry.status || 'Not specified';
      break;
    case 'stress':
    case 'support':
    case 'sleep':
    case 'trauma':
      displayValue = entry.impact_level || 'Not specified';
      break;
    default:
      displayValue = entry.details || 'Not specified';
  }
  
  return displayValue;
};
