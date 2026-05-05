
import React from 'react';
import { format } from 'date-fns';
import { Card, CardContent } from '@/components/ui/card';
import { SocialHistoryEntry } from './data-models';
import { getCategoryLabel, getSubcategoryLabel } from './category-options';
import { Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface EntryItemProps {
  entry: SocialHistoryEntry;
  onEdit: () => void;
  onDelete: () => void;
}

const EntryItem: React.FC<EntryItemProps> = ({ entry, onEdit, onDelete }) => {
  // Format the date fields if they exist
  const formatDate = (dateString?: string) => {
    if (!dateString) return 'Not specified';
    try {
      return format(new Date(dateString), 'MMM dd, yyyy');
    } catch (e) {
      return dateString;
    }
  };

  return (
    <Card className="mb-4">
      <CardContent className="pt-4">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="text-lg font-medium">
              {getSubcategoryLabel(entry.category, entry.subcategory)}
            </h3>
            <p className="text-sm text-muted-foreground">
              {getCategoryLabel(entry.category)}
            </p>
          </div>
          <div className="flex space-x-2">
            <Button variant="outline" size="sm" onClick={onEdit}>
              <Pencil className="h-4 w-4 mr-1" />
              Edit
            </Button>
            <Button variant="outline" size="sm" onClick={onDelete} className="text-red-500 hover:text-red-700">
              <Trash2 className="h-4 w-4 mr-1" />
              Delete
            </Button>
          </div>
        </div>

        <div className="mt-4 space-y-1">
          {entry.status && (
            <p className="text-sm"><span className="font-medium">Status:</span> {entry.status}</p>
          )}
          {entry.details && (
            <p className="text-sm"><span className="font-medium">Details:</span> {entry.details}</p>
          )}
          {entry.quantity && (
            <p className="text-sm"><span className="font-medium">Quantity:</span> {entry.quantity}</p>
          )}
          {entry.frequency && (
            <p className="text-sm"><span className="font-medium">Frequency:</span> {entry.frequency}</p>
          )}
          {entry.impact_level && (
            <p className="text-sm"><span className="font-medium">Impact Level:</span> {entry.impact_level}</p>
          )}
          <div className="flex flex-wrap text-xs text-muted-foreground mt-2">
            {entry.started_on && (
              <p className="mr-4"><span className="font-medium">Started:</span> {formatDate(entry.started_on)}</p>
            )}
            {entry.ended_on && (
              <p><span className="font-medium">Ended:</span> {formatDate(entry.ended_on)}</p>
            )}
          </div>
          {entry.notes && (
            <p className="text-sm mt-2"><span className="font-medium">Notes:</span> {entry.notes}</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default EntryItem;
