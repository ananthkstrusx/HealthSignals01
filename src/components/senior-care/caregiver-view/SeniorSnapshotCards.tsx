import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { User, MapPin } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { formatDistanceToNow } from 'date-fns';

interface Senior {
  id: string;
  name: string;
  age: number;
  location: string;
  riskLevel: 'low' | 'medium' | 'high';
  avatar?: string;
  lastUpdate: string;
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

interface SeniorSnapshotCardsProps {
  selectedPatientId: string;
  onSelectPatient: (id: string) => void;
}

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

export const SeniorSnapshotCards: React.FC<SeniorSnapshotCardsProps> = ({ 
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
      .channel('patient-snapshot-changes')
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
      
      // Fetch only approved seniors for the current caregiver
      const { data, error } = await supabase
        .from('senior_consent_management')
        .select('id, senior_name, date_of_birth, address, care_plan_type, created_at, updated_at')
        .eq('caregiver_id', user.id)
        .eq('consent_status', 'approved')
        .order('updated_at', { ascending: false });

      if (error) throw error;

      // Transform data to match Senior interface
      const transformedData: Senior[] = (data || []).map(senior => ({
        id: senior.id,
        name: senior.senior_name,
        age: senior.date_of_birth ? calculateAge(senior.date_of_birth) : 0,
        location: senior.address || 'No address provided',
        riskLevel: calculateRiskLevel(senior.care_plan_type || 'preventive'),
        lastUpdate: formatDistanceToNow(new Date(senior.updated_at || senior.created_at), { addSuffix: true })
      }));

      setSeniors(transformedData);
    } catch (error) {
      console.error('Error fetching authorized seniors:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-3">
        <h2 className="text-lg md:text-xl font-semibold text-slate-800 dark:text-slate-200">
          Your Patients
        </h2>
        <div className="text-center py-8 text-muted-foreground">
          Loading patients...
        </div>
      </div>
    );
  }

  if (seniors.length === 0) {
    return (
      <div className="space-y-3">
        <h2 className="text-lg md:text-xl font-semibold text-slate-800 dark:text-slate-200">
          Your Patients
        </h2>
        <Card>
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
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <h2 className="text-lg md:text-xl font-semibold text-slate-800 dark:text-slate-200">
        Your Patients
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
        {seniors.map((senior) => (
          <Card
            key={senior.id}
            onClick={() => onSelectPatient(senior.id)}
            className={`cursor-pointer hover:shadow-md transition-all duration-200 border-2 active:scale-95 touch-manipulation ${
              selectedPatientId === senior.id 
                ? 'border-blue-500 dark:border-blue-400 shadow-lg ring-2 ring-blue-200 dark:ring-blue-800' 
                : 'border-slate-200 dark:border-slate-700'
            }`}
          >
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <Avatar className="h-12 w-12 md:h-14 md:w-14 flex-shrink-0">
                  <AvatarImage src={senior.avatar} alt={senior.name} />
                  <AvatarFallback className="bg-gradient-to-br from-blue-100 to-indigo-100 dark:from-blue-900 dark:to-indigo-900">
                    <User className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-slate-800 dark:text-slate-200 truncate text-base md:text-lg">
                    {senior.name}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Age {senior.age}
                  </p>
                  <div className="flex items-center gap-1 mt-1 text-xs text-slate-500">
                    <MapPin className="h-3 w-3 flex-shrink-0" />
                    <span className="truncate">{senior.location}</span>
                  </div>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2 flex-wrap">
                <Badge className={`${getRiskColor(senior.riskLevel)} text-xs font-medium`}>
                  {senior.riskLevel.toUpperCase()} RISK
                </Badge>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {senior.lastUpdate}
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};
