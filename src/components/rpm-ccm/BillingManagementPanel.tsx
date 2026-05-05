
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CreditCard, Calculator, DollarSign, Clock } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';

const CPT_CODES = {
  '99453': { description: 'RPM Setup & Patient Education', rate: 62.15, category: 'RPM' },
  '99454': { description: 'RPM Data Collection (16+ days)', rate: 89.24, category: 'RPM' },
  '99458': { description: 'RPM Clinical Staff Time (20+ min)', rate: 51.48, category: 'RPM' },
  '99490': { description: 'CCM Initial (20+ minutes)', rate: 126.83, category: 'CCM' },
  '99491': { description: 'CCM Additional (30+ minutes)', rate: 89.45, category: 'CCM' },
  '99487': { description: 'Complex CCM Initial (60+ minutes)', rate: 180.92, category: 'Complex CCM' },
  '99489': { description: 'Complex CCM Additional (30+ minutes)', rate: 102.67, category: 'Complex CCM' }
};

export const BillingManagementPanel: React.FC = () => {
  const [billingRecords, setBillingRecords] = useState<any[]>([]);
  const [selectedCodes, setSelectedCodes] = useState<string[]>([]);
  const [billingMonth, setBillingMonth] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadBillingRecords();
  }, []);

  const loadBillingRecords = async () => {
    try {
      const { data, error } = await supabase
        .from('billing_prep')
        .select(`
          *,
          care_plans!inner(
            patient_id,
            care_plan_type,
            diagnosis_codes
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setBillingRecords(data || []);
    } catch (error) {
      console.error('Error loading billing records:', error);
    }
  };

  const handleCodeToggle = (code: string) => {
    setSelectedCodes(prev => 
      prev.includes(code) 
        ? prev.filter(c => c !== code)
        : [...prev, code]
    );
  };

  const calculateTotal = () => {
    return selectedCodes.reduce((total, code) => {
      return total + (CPT_CODES[code as keyof typeof CPT_CODES]?.rate || 0);
    }, 0);
  };

  const createBillingRecord = async () => {
    if (selectedCodes.length === 0 || !billingMonth) {
      toast({
        title: 'Error',
        description: 'Please select CPT codes and billing month',
        variant: 'destructive',
      });
      return;
    }

    setIsCreating(true);
    try {
      // Get existing care plans to link billing to
      const { data: carePlans } = await supabase
        .from('care_plans')
        .select('*')
        .eq('status', 'active')
        .limit(1);

      if (!carePlans?.length) {
        toast({
          title: 'Error',
          description: 'No active care plans found. Create a care plan first.',
          variant: 'destructive',
        });
        return;
      }

      const cptCodesData = selectedCodes.map(code => ({
        code,
        description: CPT_CODES[code as keyof typeof CPT_CODES].description,
        rate: CPT_CODES[code as keyof typeof CPT_CODES].rate,
        category: CPT_CODES[code as keyof typeof CPT_CODES].category
      }));

      const timeLogs = selectedCodes.reduce((logs, code) => {
        logs[code] = code.includes('99490') ? '22 minutes' : 
                     code.includes('99454') ? '16 days monitoring' : 
                     code.includes('99453') ? '15 minutes setup' : '20 minutes';
        return logs;
      }, {} as Record<string, string>);

      const { data, error } = await supabase
        .from('billing_prep')
        .insert({
          patient_id: carePlans[0].patient_id,
          care_plan_id: carePlans[0].id,
          cpt_codes: cptCodesData,
          time_logs: timeLogs,
          billing_month: billingMonth,
          amount_billable: calculateTotal(),
          status: 'ready'
        })
        .select()
        .single();

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Billing record created successfully',
      });

      setSelectedCodes([]);
      setBillingMonth('');
      loadBillingRecords();
    } catch (error) {
      console.error('Error creating billing record:', error);
      toast({
        title: 'Error',
        description: 'Failed to create billing record',
        variant: 'destructive',
      });
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calculator className="h-5 w-5" />
              Billing Preparation - BillingPrepNode
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="month">Billing Month</Label>
              <Input
                id="month"
                type="month"
                value={billingMonth}
                onChange={(e) => setBillingMonth(e.target.value)}
                placeholder="Select billing month"
              />
            </div>

            <div className="space-y-3">
              <Label>Select CPT Codes</Label>
              <div className="grid grid-cols-1 gap-2 max-h-64 overflow-y-auto">
                {Object.entries(CPT_CODES).map(([code, info]) => (
                  <Button
                    key={code}
                    variant={selectedCodes.includes(code) ? "default" : "outline"}
                    onClick={() => handleCodeToggle(code)}
                    className="justify-between h-auto p-3 text-left"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-sm">{code}</div>
                      <div className="text-xs opacity-80 truncate">{info.description}</div>
                      <Badge variant="secondary" className="mt-1 text-xs">{info.category}</Badge>
                    </div>
                    <div className="flex-shrink-0 ml-2">
                      <Badge variant="outline">${info.rate}</Badge>
                    </div>
                  </Button>
                ))}
              </div>
            </div>

            {selectedCodes.length > 0 && (
              <div className="bg-muted p-3 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold">Selected Codes:</span>
                  <span className="font-bold text-primary">${calculateTotal().toFixed(2)}</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {selectedCodes.map(code => (
                    <Badge key={code} variant="secondary" className="text-xs">
                      {code}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <Button 
              onClick={createBillingRecord} 
              disabled={isCreating || selectedCodes.length === 0 || !billingMonth}
              className="w-full"
            >
              <DollarSign className="h-4 w-4 mr-2" />
              {isCreating ? 'Creating...' : 'Create Billing Record'}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              Billing Records
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4 max-h-96 overflow-y-auto">
              {billingRecords.map((record) => (
                <Card key={record.id} className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h4 className="font-semibold text-sm">Month: {record.billing_month}</h4>
                      <p className="text-xs text-muted-foreground">
                        Created: {new Date(record.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <Badge variant={record.status === 'ready' ? 'default' : 'secondary'}>
                        {record.status}
                      </Badge>
                      <p className="font-bold text-primary mt-1">
                        ${record.amount_billable?.toFixed(2) || '0.00'}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <strong className="text-sm">CPT Codes:</strong>
                      <div className="grid grid-cols-1 gap-1 mt-1">
                        {(record.cpt_codes as any[])?.map((cpt, index) => (
                          <div key={index} className="flex items-center justify-between bg-muted p-2 rounded text-xs">
                            <div className="flex-1 min-w-0">
                              <Badge variant="outline" className="mr-2 text-xs">{cpt.code}</Badge>
                              <span className="text-xs truncate">{String(cpt.description)}</span>
                            </div>
                            <span className="font-semibold text-xs flex-shrink-0">${cpt.rate}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {record.time_logs && Object.keys(record.time_logs).length > 0 && (
                      <div>
                        <strong className="text-sm">Time Logs:</strong>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {Object.entries(record.time_logs).map(([code, time]) => (
                            <Badge key={code} variant="secondary" className="text-xs">
                              {code}: {String(time)}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </Card>
              ))}

              {billingRecords.length === 0 && (
                <div className="text-center py-8">
                  <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">No billing records found. Create your first billing record above.</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
