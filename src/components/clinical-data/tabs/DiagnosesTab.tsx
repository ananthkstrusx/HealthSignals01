

import React, { useState, useEffect } from 'react';
import { ClipboardList, PlusCircle, Calendar } from 'lucide-react';
import DataCard from '../DataCard';
import AddNewCard from '../AddNewCard';
import { DataSource } from '../DataSourceBadge';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { format } from 'date-fns';
import DiagnosisPicker from '../DiagnosisPicker';
import { useToast } from '@/hooks/use-toast';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter,
  DialogDescription
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface Diagnosis {
  id: string;
  name: string;
  icdCode: string;
  status: string;
  onsetDate: string;
  source?: DataSource;
  notes?: string;
}

interface DiagnosisData {
  id: string;
  name: string;
  icd_code?: string;
  status?: string;
  diagnosed_on?: string;
  diagnosis_id: string;
  user_id: string;
  updated_at: string;
  created_at: string;
  date_detected?: string;
  date_cured?: string;
  present?: boolean;
  standard_diagnosis_id?: string;
  notes?: string;
  category?: string;
}

interface StandardDiagnosis {
  id: string;
  name: string;
  icd_code: string;
  category: string;
  description?: string;
}

interface DiagnosesTabProps {
  diagnoses?: Diagnosis[];
}

const DiagnosesTab = ({ diagnoses: propDiagnoses }: DiagnosesTabProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [diagnoses, setDiagnoses] = useState<Diagnosis[]>([]);
  const [recentDiagnoses, setRecentDiagnoses] = useState<Diagnosis[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedStandardDiagnosis, setSelectedStandardDiagnosis] = useState<StandardDiagnosis | null>(null);
  const [openDialog, setOpenDialog] = useState(false);
  const [newDiagnosis, setNewDiagnosis] = useState({
    name: '',
    icd_code: '',
    status: 'Active',
    diagnosed_on: format(new Date(), 'yyyy-MM-dd'),
    notes: '',
    diagnosis_id: ''
  });
  const [currentTab, setCurrentTab] = useState<'all' | 'recent'>('all');

  // Fetch diagnoses from the database
  useEffect(() => {
    if (propDiagnoses) {
      setDiagnoses(propDiagnoses);
      setRecentDiagnoses(propDiagnoses.slice(0, 3));
      setLoading(false);
      return;
    }

    if (!user) {
      setLoading(false);
      return;
    }

    const fetchDiagnoses = async () => {
      try {
        const { data, error } = await supabase
          .from('diagnoses')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });

        if (error) {
          throw error;
        }

        // Transform data to match Diagnosis interface
        const formattedDiagnoses: Diagnosis[] = data.map((item: DiagnosisData) => ({
          id: item.id,
          name: item.name,
          icdCode: item.icd_code || '',
          status: item.status || 'Active',
          onsetDate: item.diagnosed_on || format(new Date(), 'yyyy-MM-dd'),
          source: 'patient' as DataSource,
          notes: item.notes || undefined
        }));

        setDiagnoses(formattedDiagnoses);
        setRecentDiagnoses(formattedDiagnoses.slice(0, 3));
      } catch (error) {
        console.error('Error fetching diagnoses:', error);
        toast({
          title: "Error",
          description: "Failed to fetch diagnoses",
          variant: "destructive"
        });
      } finally {
        setLoading(false);
      }
    };

    fetchDiagnoses();
  }, [propDiagnoses, user, toast]);

  const handleSelectDiagnosis = (diagnosis: StandardDiagnosis) => {
    setSelectedStandardDiagnosis(diagnosis);
    setNewDiagnosis({
      ...newDiagnosis,
      name: diagnosis.name,
      icd_code: diagnosis.icd_code,
      diagnosis_id: diagnosis.id
    });
    setOpenDialog(true);
  };

  const handleAddNewDiagnosis = () => {
    setSelectedStandardDiagnosis(null);
    setNewDiagnosis({
      name: '',
      icd_code: '',
      status: 'Active',
      diagnosed_on: format(new Date(), 'yyyy-MM-dd'),
      notes: '',
      diagnosis_id: ''
    });
    setOpenDialog(true);
  };

  const handleSaveDiagnosis = async () => {
    if (!user) {
      toast({
        title: "Error",
        description: "User not authenticated",
        variant: "destructive"
      });
      return;
    }
    
    if (!newDiagnosis.name.trim()) {
      toast({
        title: "Error",
        description: "Diagnosis name is required",
        variant: "destructive"
      });
      return;
    }
    
    try {
      // Ensure we have a valid diagnosis_id
      const diagnosisId = newDiagnosis.diagnosis_id || `custom-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
      const diagnosisData = {
        name: newDiagnosis.name.trim(),
        icd_code: newDiagnosis.icd_code?.trim() || null,
        status: newDiagnosis.status || 'Active',
        diagnosed_on: newDiagnosis.diagnosed_on || format(new Date(), 'yyyy-MM-dd'),
        notes: newDiagnosis.notes?.trim() || null,
        user_id: user.id,
        standard_diagnosis_id: selectedStandardDiagnosis?.id || null,
        diagnosis_id: diagnosisId
      };

      console.log('Inserting diagnosis data:', diagnosisData);

      const { data, error } = await supabase
        .from('diagnoses')
        .insert([diagnosisData])
        .select();

      if (error) {
        console.error('Supabase error:', error);
        throw error;
      }

      // Update local state with new diagnosis
      if (data && data[0]) {
        const newDiagnosisItem: Diagnosis = {
          id: data[0].id,
          name: data[0].name,
          icdCode: data[0].icd_code || '',
          status: data[0].status || 'Active',
          onsetDate: data[0].diagnosed_on || format(new Date(), 'yyyy-MM-dd'),
          source: 'patient' as DataSource,
          notes: data[0].notes || undefined
        };

        setDiagnoses([newDiagnosisItem, ...diagnoses]);
        setRecentDiagnoses([newDiagnosisItem, ...recentDiagnoses].slice(0, 3));
        
        toast({
          title: "Success",
          description: "Diagnosis added successfully",
        });
      }

      setOpenDialog(false);
    } catch (error: any) {
      console.error('Error saving diagnosis:', error);
      toast({
        title: "Error",
        description: `Failed to add diagnosis: ${error.message || 'Unknown error'}`,
        variant: "destructive"
      });
    }
  };

  // Format date in a more readable format
  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), 'MMM d, yyyy');
    } catch (error) {
      return dateString;
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center p-8">
        <div className="text-muted-foreground">Loading diagnoses...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Tabs value={currentTab} onValueChange={(value) => setCurrentTab(value as 'all' | 'recent')} className="w-full">
        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setCurrentTab('recent')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${currentTab === 'recent' ? 'bg-united-navy text-white' : 'bg-white border border-gray-200 text-united-navy hover:bg-united-navy/5'}`}
          >
            Recent
          </button>
          <button
            onClick={() => setCurrentTab('all')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${currentTab === 'all' ? 'bg-united-navy text-white' : 'bg-white border border-gray-200 text-united-navy hover:bg-united-navy/5'}`}
          >
            All
          </button>
        </div>
        
        <TabsContent value="recent" className="w-full">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            {recentDiagnoses.map((diagnosis) => (
              <DataCard 
                key={diagnosis.id}
                id={diagnosis.id}
                title={diagnosis.name}
                description={`ICD-10: ${diagnosis.icdCode}`}
                source={diagnosis.source || 'patient'}
                footer={`Last updated: ${formatDate(diagnosis.onsetDate)}`}
              >
                <div className="flex justify-between">
                  <span className="text-sm font-medium">Status:</span>
                  <span className="text-sm">{diagnosis.status}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm font-medium">Onset Date:</span>
                  <span className="text-sm">{formatDate(diagnosis.onsetDate)}</span>
                </div>
                {diagnosis.notes && (
                  <div className="mt-2">
                    <span className="text-sm font-medium">Notes:</span>
                    <p className="text-sm text-muted-foreground mt-1">{diagnosis.notes}</p>
                  </div>
                )}
              </DataCard>
            ))}
            {recentDiagnoses.length === 0 && (
              <div className="col-span-1 md:col-span-3 text-center py-8 text-muted-foreground">
                <p>No diagnoses found.</p>
              </div>
            )}
            <div className="col-span-1 md:col-span-3 flex justify-center">
              <Button 
                variant="link" 
                className="text-sm" 
                onClick={() => setCurrentTab('all')}
              >
                View all diagnoses
              </Button>
            </div>
          </div>
        </TabsContent>
        
        <TabsContent value="all" className="w-full">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {diagnoses.map((diagnosis) => (
              <DataCard 
                key={diagnosis.id}
                id={diagnosis.id}
                title={diagnosis.name}
                description={`ICD-10: ${diagnosis.icdCode}`}
                source={diagnosis.source || 'patient'}
                footer={`Last updated: ${formatDate(diagnosis.onsetDate)}`}
              >
                <div className="flex justify-between">
                  <span className="text-sm font-medium">Status:</span>
                  <span className="text-sm">{diagnosis.status}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm font-medium">Onset Date:</span>
                  <span className="text-sm">{formatDate(diagnosis.onsetDate)}</span>
                </div>
                {diagnosis.notes && (
                  <div className="mt-2">
                    <span className="text-sm font-medium">Notes:</span>
                    <p className="text-sm text-muted-foreground mt-1">{diagnosis.notes}</p>
                  </div>
                )}
              </DataCard>
            ))}
            
            <div className="border border-dashed rounded-lg p-4 flex flex-col items-center justify-center space-y-4 min-h-[200px]">
              <DiagnosisPicker onSelectDiagnosis={handleSelectDiagnosis} />
              <p className="text-sm text-gray-500 text-center mt-2">or</p>
              <Button variant="ghost" onClick={handleAddNewDiagnosis} className="text-united-navy hover:bg-united-navy/5">
                Add Custom Diagnosis
              </Button>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Dialog for adding a new diagnosis */}
      <Dialog open={openDialog} onOpenChange={setOpenDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{selectedStandardDiagnosis ? 'Add Selected Diagnosis' : 'Add Custom Diagnosis'}</DialogTitle>
            <DialogDescription>
              {selectedStandardDiagnosis 
                ? 'Review and add details for this diagnosis' 
                : 'Enter details for a custom diagnosis'}
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="name" className="text-right">
                Diagnosis
              </Label>
              <Input
                id="name"
                value={newDiagnosis.name}
                onChange={(e) => setNewDiagnosis({ ...newDiagnosis, name: e.target.value })}
                className="col-span-3"
                placeholder="Enter diagnosis name"
              />
            </div>
            
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="icd_code" className="text-right">
                ICD-10 Code
              </Label>
              <Input
                id="icd_code"
                value={newDiagnosis.icd_code}
                onChange={(e) => setNewDiagnosis({ ...newDiagnosis, icd_code: e.target.value })}
                className="col-span-3"
                placeholder="Optional ICD-10 code"
              />
            </div>
            
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="status" className="text-right">
                Status
              </Label>
              <Select
                value={newDiagnosis.status}
                onValueChange={(value) => setNewDiagnosis({ ...newDiagnosis, status: value })}
              >
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Resolved">Resolved</SelectItem>
                  <SelectItem value="Chronic">Chronic</SelectItem>
                  <SelectItem value="Inactive">Inactive</SelectItem>
                  <SelectItem value="Recurrent">Recurrent</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="diagnosed_on" className="text-right">
                Diagnosed On
              </Label>
              <Input
                id="diagnosed_on"
                type="date"
                value={newDiagnosis.diagnosed_on}
                onChange={(e) => setNewDiagnosis({ ...newDiagnosis, diagnosed_on: e.target.value })}
                className="col-span-3"
              />
            </div>
            
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="notes" className="text-right">
                Notes
              </Label>
              <Input
                id="notes"
                value={newDiagnosis.notes}
                onChange={(e) => setNewDiagnosis({ ...newDiagnosis, notes: e.target.value })}
                className="col-span-3"
                placeholder="Optional notes"
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenDialog(false)}>Cancel</Button>
            <Button onClick={handleSaveDiagnosis} className="bg-united-navy hover:bg-united-navy/90 text-white">Save Diagnosis</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DiagnosesTab;
