/**
 * CTMDataSeeder Component
 * UI for seeding demo data in TwinSphere CTM module
 * Only visible to authorized users when no protocols exist
 */

import { useState } from 'react';
import { Database, Trash2, Loader2, CheckCircle, FlaskConical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useCTMDataSeeder } from '@/hooks/useCTMDataSeeder';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

interface CTMDataSeederProps {
  onDataSeeded?: () => void;
  hasExistingData?: boolean;
}

export const CTMDataSeeder = ({ onDataSeeded, hasExistingData = false }: CTMDataSeederProps) => {
  const { seedDemoData, clearDemoData, isSeeding, seedResult } = useCTMDataSeeder();
  const [showClearDialog, setShowClearDialog] = useState(false);

  const handleSeed = async () => {
    const result = await seedDemoData();
    if (result && onDataSeeded) {
      onDataSeeded();
    }
  };

  const handleClear = async () => {
    const success = await clearDemoData();
    if (success) {
      setShowClearDialog(false);
      if (onDataSeeded) {
        onDataSeeded();
      }
    }
  };

  const demoDataItems = [
    { label: 'Trial Protocol', description: 'FCR-CTM-2025-001 - Phase II validation study' },
    { label: 'Observation Windows', description: '3 windows: Baseline, Intervention, Follow-up' },
    { label: 'Data Quality Metrics', description: 'Completeness, coverage, adherence rates' },
    { label: 'Version-Locked Analyses', description: '3 analyses with VF-2.1.4-STABLE' },
    { label: 'Cohort Summary', description: '150 participants across 3 sites' },
  ];

  return (
    <Card className="border-dashed border-primary/30 bg-primary/5">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-primary/10 rounded">
              <FlaskConical className="h-4 w-4 text-primary" />
            </div>
            <div>
              <CardTitle className="text-sm font-medium">CTM Demo Data Seeder</CardTitle>
              <CardDescription className="text-xs">
                {hasExistingData 
                  ? 'Demo data is loaded. Clear to reset.'
                  : 'Seed sample data for testing TwinSphere CTM'
                }
              </CardDescription>
            </div>
          </div>
          {seedResult && (
            <Badge variant="secondary" className="text-xs gap-1">
              <CheckCircle className="h-3 w-3" />
              Seeded
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Data items preview */}
        <div className="grid grid-cols-1 gap-2">
          {demoDataItems.map((item, index) => (
            <div 
              key={index} 
              className="flex items-center gap-2 text-xs p-2 rounded bg-background/50 border border-border/30"
            >
              <Database className="h-3 w-3 text-muted-foreground shrink-0" />
              <span className="font-medium text-foreground">{item.label}:</span>
              <span className="text-muted-foreground truncate">{item.description}</span>
            </div>
          ))}
        </div>

        {/* Action buttons */}
        <div className="flex gap-2">
          {!hasExistingData ? (
            <Button 
              onClick={handleSeed} 
              disabled={isSeeding}
              size="sm"
              className="flex-1"
            >
              {isSeeding ? (
                <>
                  <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                  Seeding...
                </>
              ) : (
                <>
                  <Database className="h-3 w-3 mr-1" />
                  Seed Demo Data
                </>
              )}
            </Button>
          ) : (
            <AlertDialog open={showClearDialog} onOpenChange={setShowClearDialog}>
              <AlertDialogTrigger asChild>
                <Button 
                  variant="outline" 
                  size="sm"
                  className="flex-1 border-destructive/30 text-destructive hover:bg-destructive/10"
                  disabled={isSeeding}
                >
                  <Trash2 className="h-3 w-3 mr-1" />
                  Clear Demo Data
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Clear Demo Data?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently delete all CTM demo data including protocols, 
                    observation windows, analyses, and cohort summaries. This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction 
                    onClick={handleClear}
                    className="bg-destructive hover:bg-destructive/90"
                  >
                    {isSeeding ? (
                      <>
                        <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                        Clearing...
                      </>
                    ) : (
                      'Clear All Data'
                    )}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>

        {/* Disclaimer */}
        <p className="text-[10px] text-muted-foreground/70 text-center">
          Demo data is for testing purposes only. All data follows CTM governance constraints.
        </p>
      </CardContent>
    </Card>
  );
};

export default CTMDataSeeder;
