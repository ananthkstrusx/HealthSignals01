
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { SocialHistoryCategory, SocialHistoryEntry } from './data-models';
import SocialHistoryItem from './SocialHistoryItem';

export interface CategoryCardProps {
  title: string | SocialHistoryCategory;
  entries: SocialHistoryEntry[];
  onEdit: (entry: SocialHistoryEntry) => void;
  onDelete: (entry: SocialHistoryEntry) => void;
  isExpanded?: boolean;
  toggleCategory?: (category: string | SocialHistoryCategory) => void;
}

const CategoryCard: React.FC<CategoryCardProps> = ({
  title,
  entries,
  onEdit,
  onDelete,
  isExpanded = true,
  toggleCategory = () => {}
}) => {
  const getCategoryName = (cat: string | SocialHistoryCategory): string => {
    switch(cat) {
      case 'substance_use': return 'Substance Use';
      case 'mental_health': return 'Mental Health';
      case 'social_relationships': return 'Social Relationships';
      case 'cultural_factors': return 'Cultural Factors';
      case 'safety_issues': return 'Safety Issues';
      case 'lifestyle': return 'Lifestyle';
      case 'diet_nutrition': return 'Diet & Nutrition';
      case 'occupation_environment': return 'Occupation & Environment';
      case 'living_situation': return 'Living Situation & Support';
      default: return cat.toString();
    }
  };

  return (
    <Card>
      <CardHeader 
        className="flex flex-row items-center justify-between cursor-pointer py-3"
        onClick={() => toggleCategory(title)}
      >
        <CardTitle className="text-base font-medium">
          {getCategoryName(title)} ({entries.length})
        </CardTitle>
        {isExpanded ? (
          <ChevronUp className="h-4 w-4" />
        ) : (
          <ChevronDown className="h-4 w-4" />
        )}
      </CardHeader>
      
      {isExpanded && (
        <CardContent className="pt-0">
          {entries.length === 0 ? (
            <p className="text-sm text-muted-foreground">No entries found for this category.</p>
          ) : (
            <div className="space-y-2">
              {entries.map(entry => (
                <SocialHistoryItem
                  key={entry.id}
                  entry={entry}
                  onEdit={() => onEdit(entry)}
                  onDelete={() => onDelete(entry)}
                />
              ))}
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
};

export default CategoryCard;
