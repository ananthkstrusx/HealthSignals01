import { useState } from 'react';
import { ArrowLeft, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FamilySeniorList, type ConsentedSenior } from './FamilySeniorList';
import { FamilySeniorHeader } from './FamilySeniorHeader';
import { FamilyHealthSummary } from './FamilyHealthSummary';
import { FamilyTileNavigator, type FamilyTileId } from './FamilyTileNavigator';
import { FamilyTilePanels } from './FamilyTilePanels';

type View = 'senior-list' | 'dashboard' | 'others';

export default function HealthLensFamilyLayout() {
  const [view, setView] = useState<View>('senior-list');
  const [selectedSenior, setSelectedSenior] = useState<ConsentedSenior | null>(null);
  const [selectedTile, setSelectedTile] = useState<FamilyTileId | null>(null);

  const handleSelectSenior = (senior: ConsentedSenior) => {
    setSelectedSenior(senior);
    setSelectedTile(null);
    setView('dashboard');
  };

  const handleBack = () => {
    setView('senior-list');
    setSelectedSenior(null);
    setSelectedTile(null);
  };

  return (
    <div className="space-y-4 pb-8">
      {/* Header */}
      <div className="flex items-center gap-3">
        {view !== 'senior-list' && (
          <Button variant="ghost" size="icon" onClick={handleBack} className="shrink-0">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        )}
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-[hsl(var(--united-gold))]" />
          <h1 className="text-lg font-bold text-foreground">
            {view === 'senior-list' ? 'HealthLens — Family' : selectedSenior?.fullName || 'Senior Dashboard'}
          </h1>
        </div>
      </div>

      {/* Senior List */}
      {view === 'senior-list' && (
        <FamilySeniorList onSelectSenior={handleSelectSenior} />
      )}

      {/* Dashboard */}
      {view === 'dashboard' && selectedSenior && (
        <div className="space-y-4">
          <FamilySeniorHeader senior={selectedSenior} />
          <FamilyHealthSummary seniorId={selectedSenior.id} />
          <FamilyTileNavigator
            selected={selectedTile}
            onSelect={setSelectedTile}
          />
          {selectedTile && (
            <FamilyTilePanels tileId={selectedTile} senior={selectedSenior} />
          )}
        </div>
      )}
    </div>
  );
}
