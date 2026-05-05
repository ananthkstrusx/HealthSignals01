import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';
import { User, Heart } from 'lucide-react';

interface Senior {
  senior_id: string;
  senior_name: string;
  age?: number;
  faith?: string;
  consent_status: string;
}

interface SeniorSelectorProps {
  selectedSeniorIds: string[];
  onSelectionChange: (seniorIds: string[]) => void;
  filterByFaith?: string; // Only show seniors with specific faith
}

const FAITH_ICONS: Record<string, string> = {
  islam: '☪️',
  christianity: '✝️',
  hinduism: '🕉️',
  buddhism: '☸️',
  judaism: '✡️',
  sikhism: '☬',
  other: '🙏',
  prefer_not_to_say: '🤐',
};

const FAITH_LABELS: Record<string, string> = {
  islam: 'Islam',
  christianity: 'Christianity',
  hinduism: 'Hinduism',
  buddhism: 'Buddhism',
  judaism: 'Judaism',
  sikhism: 'Sikhism',
  other: 'Other',
  prefer_not_to_say: 'Prefer not to say',
};

export const SeniorSelector: React.FC<SeniorSelectorProps> = ({
  selectedSeniorIds,
  onSelectionChange,
  filterByFaith,
}) => {
  const [seniors, setSeniors] = useState<Senior[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    loadEnrolledSeniors();
  }, [filterByFaith]);

  const loadEnrolledSeniors = async () => {
    try {
      setLoading(true);

      // 1) Fetch all approved seniors from consent management
      const { data: consentRows, error: consentError } = await supabase
        .from('senior_consent_management')
        .select('senior_id, senior_name, consent_status, date_of_birth')
        .eq('consent_status', 'approved')
        .not('senior_id', 'is', null)
        .order('senior_name', { ascending: true });

      if (consentError) throw consentError;

      if (!consentRows || consentRows.length === 0) {
        setSeniors([]);
        return;
      }

      const seniorIds = consentRows.map((row: any) => row.senior_id);

      // 2) Try to load faith (and DOB fallback) from senior_patient_profiles
      const { data: profileRows, error: profileError } = await supabase
        .from('senior_patient_profiles')
        .select('senior_id, faith, date_of_birth')
        .in('senior_id', seniorIds);

      if (profileError) {
        // Don't block listing seniors if profiles query fails
        console.error('Error loading senior profiles for faith:', profileError);
      }

      const profileBySeniorId = new Map<string, { faith?: string | null; date_of_birth?: string | null }>();
      (profileRows || []).forEach((p: any) => {
        profileBySeniorId.set(p.senior_id, {
          faith: p.faith,
          date_of_birth: p.date_of_birth,
        });
      });

      const mappedSeniors: Senior[] = (consentRows || [])
        .map((row: any) => {
          const profile = profileBySeniorId.get(row.senior_id) || {};
          const dob = profile.date_of_birth || row.date_of_birth;

          let age: number | undefined;
          if (dob) {
            const birth = new Date(dob);
            const today = new Date();
            age = today.getFullYear() - birth.getFullYear();
            const m = today.getMonth() - birth.getMonth();
            if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
              age--;
            }
          }

          return {
            senior_id: row.senior_id,
            senior_name: row.senior_name,
            age,
            faith: (profile as any).faith || undefined,
            consent_status: row.consent_status,
          } as Senior;
        })
        .filter((s: Senior) => s.senior_id);

      // Apply faith filter if specified (e.g., Noor Guide: islam only)
      const filteredSeniors = filterByFaith
        ? mappedSeniors.filter((s: Senior) => s.faith === filterByFaith)
        : mappedSeniors;

      setSeniors(filteredSeniors);
    } catch (error: any) {
      console.error('Error loading seniors:', error);
      toast({
        title: 'Error',
        description: 'Failed to load enrolled seniors',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = (seniorId: string) => {
    const isSelected = selectedSeniorIds.includes(seniorId);
    if (isSelected) {
      onSelectionChange(selectedSeniorIds.filter((id) => id !== seniorId));
    } else {
      onSelectionChange([...selectedSeniorIds, seniorId]);
    }
  };

  const handleSelectAll = () => {
    if (selectedSeniorIds.length === seniors.length) {
      onSelectionChange([]);
    } else {
      onSelectionChange(seniors.map((s) => s.senior_id));
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Select Seniors</CardTitle>
          <CardDescription>Loading enrolled seniors...</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (seniors.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Select Seniors</CardTitle>
          <CardDescription>
            {filterByFaith
              ? `No enrolled seniors with faith: ${FAITH_LABELS[filterByFaith] || filterByFaith}`
              : 'No enrolled seniors found'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Seniors must be enrolled and have approved consent to receive AI nudges.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Select Seniors ({selectedSeniorIds.length} selected)</CardTitle>
            <CardDescription>
              {filterByFaith && (
                <span>
                  Showing seniors with faith: <strong>{FAITH_LABELS[filterByFaith]}</strong>
                </span>
              )}
            </CardDescription>
          </div>
          <button
            onClick={handleSelectAll}
            className="text-sm text-primary hover:underline"
          >
            {selectedSeniorIds.length === seniors.length ? 'Deselect All' : 'Select All'}
          </button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3 max-h-80 overflow-y-auto">
          {seniors.map((senior) => (
            <div
              key={senior.senior_id}
              className="flex items-center space-x-3 p-3 rounded-md border hover:bg-accent cursor-pointer"
              onClick={() => handleToggle(senior.senior_id)}
            >
              <Checkbox
                checked={selectedSeniorIds.includes(senior.senior_id)}
                onCheckedChange={() => handleToggle(senior.senior_id)}
              />
              <User className="h-5 w-5 text-muted-foreground" />
              <div className="flex-1">
                <Label className="cursor-pointer font-medium">
                  {senior.senior_name}
                </Label>
                <div className="flex gap-2 items-center mt-1">
                  {senior.age && (
                    <Badge variant="secondary" className="text-xs">
                      Age {senior.age}
                    </Badge>
                  )}
                  {senior.faith && (
                    <Badge variant="outline" className="text-xs">
                      {FAITH_ICONS[senior.faith] || '🙏'} {FAITH_LABELS[senior.faith] || senior.faith}
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground mt-4">
          💡 Faith information is optional and used only to provide culturally appropriate health nudges
        </p>
      </CardContent>
    </Card>
  );
};
