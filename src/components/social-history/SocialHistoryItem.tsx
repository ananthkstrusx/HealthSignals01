
import React from 'react';
import { Button } from '@/components/ui/button';
import { Edit2, Trash2, AlertTriangle } from 'lucide-react';
import { SocialHistoryEntry } from './data-models';
import { Badge } from '@/components/ui/badge';

interface SocialHistoryItemProps {
  entry: SocialHistoryEntry;
  onEdit: () => void;
  onDelete: () => void;
}

// Function to format subcategory name for display
const formatSubcategoryName = (subcategory: string): string => {
  return subcategory
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

const SocialHistoryItem: React.FC<SocialHistoryItemProps> = ({ entry, onEdit, onDelete }) => {
  const subcategoryName = formatSubcategoryName(entry.subcategory);
  
  // Special handling for tobacco subcategories
  const displaySubcategory = entry.subcategory === 'tobacco_smoking' ? 
    'Tobacco (Smoking)' : entry.subcategory === 'tobacco_chewing' ? 
    'Tobacco (Chewing)' : subcategoryName;
  
  // Determine what primary information to display
  const primaryInfo = entry.details || displaySubcategory;
  
  // Determine what secondary information to display
  const secondaryInfoParts = [];
  
  if (entry.status) secondaryInfoParts.push(entry.status);
  if (entry.quantity) secondaryInfoParts.push(entry.quantity);
  if (entry.frequency) secondaryInfoParts.push(entry.frequency);
  if (entry.impact_level) secondaryInfoParts.push(`Impact: ${entry.impact_level}`);
  
  // Add structured data display
  if (entry.structured_data) {
    // Add lifestyle-specific info
    if (entry.category === 'lifestyle') {
      const sd = entry.structured_data;
      if (sd.activity_level) secondaryInfoParts.push(`Activity: ${sd.activity_level}`);
      if (sd.sleep_hours) secondaryInfoParts.push(`Sleep: ${sd.sleep_hours} hrs/night`);
      if (sd.sleep_quality) secondaryInfoParts.push(`Quality: ${sd.sleep_quality}`);
      if (sd.sexual_partners !== undefined) secondaryInfoParts.push(`Partners: ${sd.sexual_partners}`);
      if (sd.tobacco_type) secondaryInfoParts.push(`Type: ${sd.tobacco_type}`);
    }
    
    // Add diet & nutrition specific info
    if (entry.category === 'diet_nutrition') {
      const sd = entry.structured_data;
      if (sd.diet_type) secondaryInfoParts.push(sd.diet_type);
      if (sd.meals_per_day) secondaryInfoParts.push(`${sd.meals_per_day} meals/day`);
    }
    
    // Add occupation specific info
    if (entry.category === 'occupation_environment') {
      const sd = entry.structured_data;
      if (sd.occupation_title) secondaryInfoParts.push(sd.occupation_title);
      if (sd.industry) secondaryInfoParts.push(sd.industry);
      if (sd.work_hours) secondaryInfoParts.push(sd.work_hours);
    }
    
    // Add living situation specific info
    if (entry.category === 'living_situation') {
      const sd = entry.structured_data;
      if (sd.living_arrangement) secondaryInfoParts.push(sd.living_arrangement);
      if (sd.support_level) secondaryInfoParts.push(`Support: ${sd.support_level}`);
      if (sd.marital_status) secondaryInfoParts.push(sd.marital_status);
    }
  }
  
  const secondaryInfo = secondaryInfoParts.join(' • ');
  
  // Handle dates
  let dateInfo = null;
  if (entry.started_on && entry.ended_on) {
    dateInfo = `From ${new Date(entry.started_on).toLocaleDateString()} to ${new Date(entry.ended_on).toLocaleDateString()}`;
  } else if (entry.started_on) {
    dateInfo = `Since ${new Date(entry.started_on).toLocaleDateString()}`;
  } else if (entry.ended_on) {
    dateInfo = `Until ${new Date(entry.ended_on).toLocaleDateString()}`;
  }

  // Check if this entry should be flagged as high risk
  const isHighRisk = entry.high_risk || 
    (entry.category === 'substance_use' && (entry.subcategory === 'tobacco' || entry.subcategory === 'tobacco_smoking' || entry.subcategory === 'tobacco_chewing') && entry.status === 'Current') ||
    (entry.category === 'substance_use' && entry.subcategory === 'recreational_drugs' && entry.status === 'Current') ||
    (entry.category === 'safety_issues') ||
    (entry.category === 'living_situation' && entry.structured_data?.living_arrangement === 'Homeless');

  return (
    <div className="border rounded-lg p-3 hover:bg-muted/50 transition-colors relative">
      <div className="absolute top-2 right-2 flex space-x-1">
        <Button variant="ghost" size="icon" onClick={onEdit} className="h-7 w-7">
          <Edit2 className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" onClick={onDelete} className="h-7 w-7 text-destructive">
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
      
      <div className="pr-16">
        <div className="flex items-center gap-2">
          <h4 className="font-medium text-foreground">{primaryInfo}</h4>
          {isHighRisk && (
            <Badge variant="destructive" className="flex items-center gap-1">
              <AlertTriangle className="h-3 w-3" />
              <span>High Risk</span>
            </Badge>
          )}
        </div>
        
        {secondaryInfo && (
          <p className="text-sm text-muted-foreground mt-1">{secondaryInfo}</p>
        )}
        
        {dateInfo && (
          <p className="text-xs text-muted-foreground mt-1">{dateInfo}</p>
        )}
        
        {entry.notes && (
          <p className="text-sm mt-2 border-t pt-2">{entry.notes}</p>
        )}
      </div>
    </div>
  );
};

export default SocialHistoryItem;
