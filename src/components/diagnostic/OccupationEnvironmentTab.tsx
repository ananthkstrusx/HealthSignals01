import React, { memo,  useState  } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Plus, Briefcase, Edit, Trash2, Database } from 'lucide-react';
import { useOccupationEnvironment, OccupationEnvironmentEntry } from '@/hooks/useOccupationEnvironment';
import OccupationEnvironmentForm from './forms/OccupationEnvironmentForm';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger} from '@/components/ui/alert-dialog';

const OccupationEnvironmentTab = () => {
  const { entries, isLoading, addEntry, updateEntry, deleteEntry, addSampleData } = useOccupationEnvironment();
  const [showForm, setShowForm] = useState(false);
  const [editingEntry, setEditingEntry] = useState<OccupationEnvironmentEntry | undefined>();

  const handleAddEntry = async (entryData: Omit<OccupationEnvironmentEntry, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
    return await addEntry(entryData);
  };

  const handleEditEntry = async (entryData: Omit<OccupationEnvironmentEntry, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
    if (editingEntry) {
      const success = await updateEntry(editingEntry.id, entryData);
      if (success) setEditingEntry(undefined);
      return success;
    }
    return false;
  };

  const handleDeleteEntry = async (id: string) => {
    return await deleteEntry(id);
  };

  const handleAddSampleData = async () => {
    await addSampleData();
  };

  const currentEntries = entries.filter(entry => entry.is_current);
  const formerEntries = entries.filter(entry => !entry.is_current);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-united-navy mx-auto"></div>
          <p className="text-muted-foreground mt-2">Loading occupation and environment data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-united-navy dark:text-white">Occupation & Environment</h2>
          <p className="text-muted-foreground">Track your work history and environmental exposures</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={handleAddSampleData} variant="outline" className="flex items-center gap-2 border-united-navy text-united-navy hover:bg-united-navy/10">
            <Database className="h-4 w-4" />
            Add Sample Data
          </Button>
          <Button onClick={() => setShowForm(true)} className="flex items-center gap-2 bg-united-navy hover:bg-united-navy/90 text-white">
            <Plus className="h-4 w-4" />
            Add Entry
          </Button>
        </div>
      </div>

      {entries.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Briefcase className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No occupation data recorded</h3>
            <p className="text-muted-foreground text-center mb-4">
              Start tracking your work history and environmental exposures to build a comprehensive health profile.
            </p>
            <div className="flex gap-2">
              <Button onClick={handleAddSampleData} variant="outline" className="flex items-center gap-2 border-united-navy text-united-navy hover:bg-united-navy/10">
                <Database className="h-4 w-4" />
                Add Sample Data
              </Button>
              <Button onClick={() => setShowForm(true)} className="flex items-center gap-2 bg-united-navy hover:bg-united-navy/90 text-white">
                <Plus className="h-4 w-4" />
                Add First Entry
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {currentEntries.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2 text-united-navy dark:text-white">
                Current Positions
                <Badge variant="outline">{currentEntries.length}</Badge>
              </h3>
              <div className="grid gap-4">
                {currentEntries.map((entry) => (
                  <Card key={entry.id}>
                    <CardHeader>
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-lg">{entry.occupation_title}</CardTitle>
                          {entry.industry && <p className="text-muted-foreground">{entry.industry}</p>}
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge className="bg-united-navy text-white">Current</Badge>
                          <Button variant="ghost" size="sm" onClick={() => { setEditingEntry(entry); setShowForm(true); }} className="text-united-navy hover:text-united-navy/80">
                            <Edit className="h-4 w-4" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="sm"><Trash2 className="h-4 w-4" /></Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete Entry</AlertDialogTitle>
                                <AlertDialogDescription>Are you sure you want to delete this occupation entry? This action cannot be undone.</AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleDeleteEntry(entry.id)}>Delete</AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                        {entry.work_hours && (<div><span className="text-sm font-medium text-muted-foreground">Work Hours:</span><p className="text-sm">{entry.work_hours}</p></div>)}
                        {entry.shift_type && (<div><span className="text-sm font-medium text-muted-foreground">Shift Type:</span><p className="text-sm">{entry.shift_type}</p></div>)}
                        {entry.stress_level && (<div><span className="text-sm font-medium text-muted-foreground">Stress Level:</span><p className="text-sm">{entry.stress_level}</p></div>)}
                        {entry.start_date && (<div><span className="text-sm font-medium text-muted-foreground">Started:</span><p className="text-sm">{new Date(entry.start_date).toLocaleDateString()}</p></div>)}
                      </div>
                      {entry.environmental_conditions && entry.environmental_conditions.length > 0 && (
                        <div className="mb-4"><span className="text-sm font-medium text-muted-foreground">Environmental Conditions:</span><div className="flex flex-wrap gap-1 mt-1">{entry.environmental_conditions.map((condition) => (<Badge key={condition} variant="secondary" className="text-xs">{condition}</Badge>))}</div></div>
                      )}
                      {entry.occupational_risk_factors && entry.occupational_risk_factors.length > 0 && (
                        <div className="mb-4"><span className="text-sm font-medium text-muted-foreground">Risk Factors:</span><div className="flex flex-wrap gap-1 mt-1">{entry.occupational_risk_factors.map((factor) => (<Badge key={factor} variant="outline" className="text-xs">{factor}</Badge>))}</div></div>
                      )}
                      {entry.exposure_types && entry.exposure_types.length > 0 && (
                        <div className="mb-4"><span className="text-sm font-medium text-muted-foreground">Exposure Types:</span><div className="flex flex-wrap gap-1 mt-1">{entry.exposure_types.map((exposure) => (<Badge key={exposure} variant="destructive" className="text-xs">{exposure}</Badge>))}</div></div>
                      )}
                      {entry.work_environment_description && (<div className="mb-4"><span className="text-sm font-medium text-muted-foreground">Work Environment:</span><p className="text-sm mt-1">{entry.work_environment_description}</p></div>)}
                      {entry.notes && (<div><span className="text-sm font-medium text-muted-foreground">Notes:</span><p className="text-sm mt-1">{entry.notes}</p></div>)}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {formerEntries.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2 text-united-navy dark:text-white">
                Former Positions
                <Badge variant="outline">{formerEntries.length}</Badge>
              </h3>
              <div className="grid gap-4">
                {formerEntries.map((entry) => (
                  <Card key={entry.id} className="opacity-80">
                    <CardHeader>
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-lg">{entry.occupation_title}</CardTitle>
                          {entry.industry && <p className="text-muted-foreground">{entry.industry}</p>}
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge className="bg-united-navy/20 text-united-navy dark:bg-united-navy/40 dark:text-white">Former</Badge>
                          <Button variant="ghost" size="sm" onClick={() => { setEditingEntry(entry); setShowForm(true); }} className="text-united-navy hover:text-united-navy/80">
                            <Edit className="h-4 w-4" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="sm"><Trash2 className="h-4 w-4" /></Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete Entry</AlertDialogTitle>
                                <AlertDialogDescription>Are you sure you want to delete this occupation entry? This action cannot be undone.</AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleDeleteEntry(entry.id)}>Delete</AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                        {entry.start_date && (<div><span className="text-sm font-medium text-muted-foreground">Started:</span><p className="text-sm">{new Date(entry.start_date).toLocaleDateString()}</p></div>)}
                        {entry.end_date && (<div><span className="text-sm font-medium text-muted-foreground">Ended:</span><p className="text-sm">{new Date(entry.end_date).toLocaleDateString()}</p></div>)}
                        {entry.work_hours && (<div><span className="text-sm font-medium text-muted-foreground">Work Hours:</span><p className="text-sm">{entry.work_hours}</p></div>)}
                        {entry.stress_level && (<div><span className="text-sm font-medium text-muted-foreground">Stress Level:</span><p className="text-sm">{entry.stress_level}</p></div>)}
                      </div>
                      {entry.environmental_conditions && entry.environmental_conditions.length > 0 && (
                        <div className="mb-4"><span className="text-sm font-medium text-muted-foreground">Environmental Conditions:</span><div className="flex flex-wrap gap-1 mt-1">{entry.environmental_conditions.map((condition) => (<Badge key={condition} variant="secondary" className="text-xs">{condition}</Badge>))}</div></div>
                      )}
                      {entry.work_environment_description && (<div className="mb-4"><span className="text-sm font-medium text-muted-foreground">Work Environment:</span><p className="text-sm mt-1">{entry.work_environment_description}</p></div>)}
                      {entry.notes && (<div><span className="text-sm font-medium text-muted-foreground">Notes:</span><p className="text-sm mt-1">{entry.notes}</p></div>)}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <OccupationEnvironmentForm
        open={showForm}
        onOpenChange={(open) => { setShowForm(open); if (!open) setEditingEntry(undefined); }}
        onSubmit={editingEntry ? handleEditEntry : handleAddEntry}
        initialData={editingEntry}
        mode={editingEntry ? 'edit' : 'add'}
      />
    </div>
  );
};

export default OccupationEnvironmentTab;
