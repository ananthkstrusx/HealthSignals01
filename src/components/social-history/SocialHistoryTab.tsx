import React, { useState } from 'react';
import { useSocialHistory } from '@/hooks/useSocialHistory';
import { Button } from '@/components/ui/button';
import { Plus, Heart, Utensils, Wine, LayoutGrid } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { CategoryType, SubcategoryType, SocialHistoryCategory } from '@/components/social-history/data-models'; 
import SocialHistoryItem from './SocialHistoryItem';
import CategoryCard from './CategoryCard';
import AddEntryDialog from './AddEntryDialog';
import EditEntryDialog from './EditEntryDialog';
import DeleteConfirmationDialog from './DeleteConfirmationDialog';
import { cn } from '@/lib/utils';

interface SocialHistoryTabProps {
  userId?: string;
}

const SocialHistoryTab: React.FC<SocialHistoryTabProps> = ({ userId }) => {
  const { entries, isLoading, error, addEntry, updateEntry, deleteEntry, entriesByCategory } = useSocialHistory();
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({
    substance_use: true,
    lifestyle: true,
    mental_health: true,
    social_relationships: true,
    cultural_factors: true,
    safety_issues: true,
    diet_nutrition: true
  });
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [currentEntry, setCurrentEntry] = useState<any>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [selectedTab, setSelectedTab] = useState('all');
  const { toast } = useToast();

  const toggleCategory = (category: string | SocialHistoryCategory) => {
    setExpandedCategories(prev => ({
      ...prev,
      [category]: !prev[category]
    }));
  };

  if (isLoading) {
    return <div className="p-4">Loading social history...</div>;
  }

  if (error) {
    return <div className="p-4 text-red-500">Error: {error.message}</div>;
  }

  const handleAddEntry = async (entry: any): Promise<boolean> => {
    setIsSubmitting(true);
    try {
      const success = await addEntry(entry);
      if (success) {
        toast({ title: 'Success', description: 'Social history entry added successfully' });
        setAddDialogOpen(false);
        return true;
      } else {
        toast({ title: 'Error', description: 'Failed to add social history entry', variant: 'destructive' });
        return false;
      }
    } catch (error: any) {
      toast({ title: 'Error', description: error.message || 'Failed to add social history entry', variant: 'destructive' });
      return false;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditEntry = async (data: any): Promise<boolean> => {
    if (!currentEntry) return false;
    setIsSubmitting(true);
    try {
      const success = await updateEntry(currentEntry.id, data);
      if (success) {
        toast({ title: 'Success', description: 'Social history entry updated successfully' });
        setEditDialogOpen(false);
        return true;
      } else {
        toast({ title: 'Error', description: 'Failed to update social history entry', variant: 'destructive' });
        return false;
      }
    } catch (error: any) {
      toast({ title: 'Error', description: error.message || 'Failed to update social history entry', variant: 'destructive' });
      return false;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteEntry = async (): Promise<boolean> => {
    if (!currentEntry) return false;
    setIsDeleting(true);
    try {
      const success = await deleteEntry(currentEntry.id);
      if (success) {
        toast({ title: 'Success', description: 'Social history entry deleted successfully' });
        setDeleteDialogOpen(false);
        return true;
      } else {
        toast({ title: 'Error', description: 'Failed to delete social history entry', variant: 'destructive' });
        return false;
      }
    } catch (error: any) {
      toast({ title: 'Error', description: error.message || 'Failed to delete social history entry', variant: 'destructive' });
      return false;
    } finally {
      setIsDeleting(false);
    }
  };

  const organizedEntries = entriesByCategory();

  const filteredEntries = Object.entries(organizedEntries).reduce((acc, [category, categoryEntries]) => {
    if (category === 'occupation_environment' || category === 'living_situation') return acc;
    acc[category] = categoryEntries;
    return acc;
  }, {} as any);

  const getEntryDescription = () => {
    if (!currentEntry) return '';
    return `${currentEntry.category} - ${currentEntry.subcategory}`;
  };

  const tiles = [
    { value: 'all', label: 'All', icon: LayoutGrid },
    { value: 'lifestyle', label: 'Lifestyle', icon: Heart },
    { value: 'diet_nutrition', label: 'Diet & Nutrition', icon: Utensils },
    { value: 'substance_use', label: 'Substance Use', icon: Wine },
  ];

  const renderContent = () => {
    if (selectedTab === 'all') {
      return Object.entries(filteredEntries).length === 0 ? (
        <div className="text-center p-8 border rounded-lg">
          <p className="text-muted-foreground mb-4">No social history entries found.</p>
          <Button onClick={() => setAddDialogOpen(true)} variant="outline" className="border-united-navy text-united-navy hover:bg-united-navy/10">
            <Plus className="mr-1 h-4 w-4" /> Add your first entry
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {Object.entries(filteredEntries).map(([category, categoryEntries]) => (
            <CategoryCard 
              key={category}
              title={category as SocialHistoryCategory}
              entries={categoryEntries as any[]}
              onEdit={(entry) => { setCurrentEntry(entry); setEditDialogOpen(true); }}
              onDelete={(entry) => { setCurrentEntry(entry); setDeleteDialogOpen(true); }}
              isExpanded={expandedCategories[category] || false}
              toggleCategory={() => toggleCategory(category)}
            />
          ))}
        </div>
      );
    }

    // Specific category
    const categoryEntries = filteredEntries[selectedTab];
    if (categoryEntries && categoryEntries.length > 0) {
      return (
        <CategoryCard 
          title={selectedTab as SocialHistoryCategory}
          entries={categoryEntries as any[]}
          onEdit={(entry) => { setCurrentEntry(entry); setEditDialogOpen(true); }}
          onDelete={(entry) => { setCurrentEntry(entry); setDeleteDialogOpen(true); }}
          isExpanded={true}
        />
      );
    }
    return (
      <div className="text-center p-8 border rounded-lg">
        <p className="text-muted-foreground mb-4">No {selectedTab.replace('_', ' ')} entries found.</p>
        <Button onClick={() => setAddDialogOpen(true)} variant="outline" className="border-united-navy text-united-navy hover:bg-united-navy/10">
          <Plus className="mr-1 h-4 w-4" /> Add {selectedTab.replace('_', ' ')} entry
        </Button>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-united-navy dark:text-white">Social History</h2>
        <Button onClick={() => setAddDialogOpen(true)} className="bg-united-navy hover:bg-united-navy/90 text-white">
          <Plus className="mr-1 h-4 w-4" /> Add Entry
        </Button>
      </div>

      {/* UA-themed tile grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {tiles.map((tile) => {
          const isSelected = selectedTab === tile.value;
          const Icon = tile.icon;
          return (
            <button
              key={tile.value}
              onClick={() => setSelectedTab(tile.value)}
              className={cn(
                "relative flex flex-col items-center justify-center gap-1.5 rounded-xl border-2 p-3 min-h-[80px] transition-all duration-200",
                "focus:outline-none focus-visible:ring-2 focus-visible:ring-united-gold focus-visible:ring-offset-2",
                isSelected
                  ? "bg-united-navy border-united-gold text-white shadow-lg scale-[1.02]"
                  : "bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 text-united-navy dark:text-white hover:border-united-navy/50 hover:shadow-md"
              )}
            >
              <Icon className={cn(
                "h-5 w-5 flex-shrink-0",
                isSelected ? "text-united-gold" : "text-united-navy dark:text-white"
              )} />
              <span className={cn(
                "text-xs sm:text-sm font-semibold text-center leading-tight",
                isSelected ? "text-white" : ""
              )}>
                {tile.label}
              </span>
              {isSelected && (
                <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-6 h-1 bg-united-gold rounded-full" />
              )}
            </button>
          );
        })}
      </div>

      {/* Content */}
      <div className="mt-4">
        {renderContent()}
      </div>

      <AddEntryDialog
        open={addDialogOpen}
        onOpenChange={setAddDialogOpen}
        onSubmit={handleAddEntry}
        isSubmitting={isSubmitting}
      />

      {currentEntry && (
        <EditEntryDialog
          entry={currentEntry as any}
          onSubmit={handleEditEntry}
          open={editDialogOpen}
          onOpenChange={setEditDialogOpen}
          isSubmitting={isSubmitting}
        />
      )}

      <DeleteConfirmationDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={handleDeleteEntry}
        isDeleting={isDeleting}
        itemDescription={getEntryDescription()}
        itemType="Social History Entry"
      />
    </div>
  );
};

export default SocialHistoryTab;
