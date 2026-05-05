import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { User, Users, ChevronDown } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { formatDistanceToNow } from 'date-fns';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

interface Senior {
  id: string;
  name: string;
  age: number;
  location: string;
  riskLevel: 'low' | 'medium' | 'high';
  lastUpdate: string;
}

interface PatientSelectorProps {
  selectedPatientId: string;
  onSelectPatient: (id: string, name?: string) => void;
}

const getRiskColor = (level: string) => {
  switch (level) {
    case 'low':
      return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300 border-emerald-300';
    case 'medium':
      return 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300 border-amber-300';
    case 'high':
      return 'bg-rose-100 text-rose-700 dark:bg-rose-900 dark:text-rose-300 border-rose-300';
    default:
      return 'bg-slate-100 text-slate-700';
  }
};

const calculateAge = (dateOfBirth: string): number => {
  const today = new Date();
  const birthDate = new Date(dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  
  return age;
};

const calculateRiskLevel = (carePlanType: string): 'low' | 'medium' | 'high' => {
  switch (carePlanType) {
    case 'chronic':
      return 'high';
    case 'transitional':
      return 'medium';
    case 'preventive':
    default:
      return 'low';
  }
};

export const PatientSelector: React.FC<PatientSelectorProps> = ({ 
  selectedPatientId, 
  onSelectPatient 
}) => {
  const [seniors, setSeniors] = useState<Senior[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    fetchAuthorizedSeniors();
    
    // Real-time subscription
    const channel = supabase
      .channel('patient-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'senior_consent_management'
        },
        () => {
          fetchAuthorizedSeniors();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const fetchAuthorizedSeniors = async () => {
    if (!user) return;

    try {
      setLoading(true);
      
      const { data, error } = await supabase
        .from('senior_consent_management')
        .select('id, senior_id, senior_name, date_of_birth, address, care_plan_type, created_at, updated_at')
        .eq('caregiver_id', user.id)
        .eq('consent_status', 'approved')
        .order('senior_name', { ascending: true });

      if (error) throw error;

      const transformedData: Senior[] = (data || []).map(senior => ({
        id: senior.senior_id || senior.id, // Use senior_id (actual user ID) for care operations
        name: senior.senior_name,
        age: senior.date_of_birth ? calculateAge(senior.date_of_birth) : 0,
        location: senior.address || 'No address provided',
        riskLevel: calculateRiskLevel(senior.care_plan_type || 'preventive'),
        lastUpdate: formatDistanceToNow(new Date(senior.updated_at || senior.created_at), { addSuffix: true })
      }));

      setSeniors(transformedData);
      
      // Auto-select first patient if none selected
      if (transformedData.length > 0 && !selectedPatientId) {
        onSelectPatient(transformedData[0].id, transformedData[0].name);
      }
    } catch (error) {
      console.error('Error fetching authorized seniors:', error);
    } finally {
      setLoading(false);
    }
  };

  const selectedSenior = seniors.find(s => s.id === selectedPatientId);

  if (loading) {
    return (
      <Card className="bg-gradient-to-r from-blue-50/50 to-indigo-50/50 dark:from-blue-950/30 dark:to-indigo-950/30 border-blue-200 dark:border-blue-800">
        <CardContent className="pt-6">
          <div className="text-center py-4 text-muted-foreground">
            Loading patients...
          </div>
        </CardContent>
      </Card>
    );
  }

  if (seniors.length === 0) {
    return (
      <Card className="bg-gradient-to-r from-blue-50/50 to-indigo-50/50 dark:from-blue-950/30 dark:to-indigo-950/30 border-blue-200 dark:border-blue-800">
        <CardContent className="pt-6">
          <div className="text-center py-8">
            <User className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">No approved patients yet</h3>
            <p className="text-muted-foreground text-sm">
              Patients will appear here once they've been enrolled and approved for care.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-gradient-to-r from-blue-50/50 to-indigo-50/50 dark:from-blue-950/30 dark:to-indigo-950/30 border-blue-200 dark:border-blue-800">
      <CardContent className="pt-6">
        <div className="flex items-center gap-3 mb-4">
          <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">
            Select Patient (Alphabetical)
          </h3>
        </div>
        
        <Accordion type="single" collapsible value={selectedPatientId} onValueChange={(id) => {
          const senior = seniors.find(s => s.id === id);
          onSelectPatient(id, senior?.name);
        }}>
          {seniors.map((senior) => (
            <AccordionItem key={senior.id} value={senior.id} className="border rounded-lg mb-2 bg-background">
              <AccordionTrigger className="px-4 py-3 hover:no-underline hover:bg-accent rounded-lg transition-colors">
                <div className="flex items-center justify-between w-full pr-2">
                  <div className="flex flex-col items-start gap-1 text-left">
                    <span className="font-semibold text-base">{senior.name}</span>
                    <span className="text-sm text-muted-foreground">
                      Age {senior.age} • {senior.location}
                    </span>
                  </div>
                  <Badge className={`${getRiskColor(senior.riskLevel)} text-xs font-medium ml-2`}>
                    {senior.riskLevel.toUpperCase()}
                  </Badge>
                </div>
              </AccordionTrigger>
              <AccordionContent className="px-4 pb-3 pt-1">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Last Update:</span>
                    <span className="font-medium">{senior.lastUpdate}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Care Plan:</span>
                    <Badge variant="outline" className="text-xs">
                      {senior.riskLevel === 'high' ? 'Chronic' : senior.riskLevel === 'medium' ? 'Transitional' : 'Preventive'}
                    </Badge>
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </CardContent>
    </Card>
  );
};
