
import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MapPin, Link, Trash2 } from 'lucide-react';
import { BodyAreaMapping } from '@/services/bodyAreaMappingService';

interface HistoryItemProps {
  mapping: BodyAreaMapping;
  onSelect?: (mapping: BodyAreaMapping) => void;
  onDelete: (id: string) => void;
  onLink?: (id: string) => void;
  showLinkOption?: boolean;
  canLink?: boolean;
}

export const HistoryItem: React.FC<HistoryItemProps> = ({
  mapping,
  onSelect,
  onDelete,
  onLink,
  showLinkOption = false,
  canLink = false
}) => {
  const formatAreaName = (text: string) => {
    return text.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  return (
    <div className="p-4 border rounded-lg space-y-3">
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Badge variant="outline">
              {formatAreaName(mapping.body_region)}
            </Badge>
            <Badge variant="secondary">
              {formatAreaName(mapping.specific_area)}
            </Badge>
          </div>
          
          {mapping.coordinates && Object.keys(mapping.coordinates).length > 0 && (
            <div className="flex items-center gap-1 text-sm text-gray-600">
              <MapPin className="h-3 w-3" />
              Coordinates: {mapping.coordinates.x}%, {mapping.coordinates.y}%
            </div>
          )}

          <div className="grid grid-cols-2 gap-4 text-sm text-gray-600">
            <div>Lesions: {mapping.lesion_count}</div>
            {mapping.area_size_cm2 && (
              <div>Size: {mapping.area_size_cm2} cm²</div>
            )}
          </div>

          {mapping.area_description && (
            <p className="text-sm text-gray-700">{mapping.area_description}</p>
          )}

          <div className="text-xs text-gray-500">
            Created: {new Date(mapping.created_at).toLocaleDateString()}
          </div>

          {mapping.dermatology_analysis_id && (
            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
              Linked to Analysis
            </Badge>
          )}
        </div>

        <div className="flex gap-2">
          {showLinkOption && canLink && onLink && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => onLink(mapping.id)}
            >
              <Link className="h-3 w-3" />
            </Button>
          )}
          
          {onSelect && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => onSelect(mapping)}
            >
              Select
            </Button>
          )}
          
          <Button
            size="sm"
            variant="outline"
            onClick={() => onDelete(mapping.id)}
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>
      </div>
    </div>
  );
};
