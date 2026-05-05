import React, { useState } from 'react';
import { UserCheck, CheckCircle, AlertTriangle, Flag } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface MockOutput {
  id: string;
  product: 'acuvital_one' | 'physiotrace' | 'twinsphere';
  outputType: string;
  description: string;
  originalOutput: Record<string, unknown>;
  status: 'pending' | 'accepted' | 'overridden' | 'flagged';
}

const mockOutputs: MockOutput[] = [
  { id: '1', product: 'acuvital_one', outputType: 'Signal Interpretation', description: 'Heart rate variability pattern indicates elevated autonomic stress.', originalOutput: { hrv_sdnn: 32, stress_level: 'elevated' }, status: 'pending' },
  { id: '2', product: 'physiotrace', outputType: 'Recovery Score', description: 'Functional recovery trajectory shows 72% milestone achievement at week 6.', originalOutput: { recovery_pct: 72, week: 6 }, status: 'pending' },
  { id: '3', product: 'twinsphere', outputType: 'Simulation Assumption', description: 'Projected cardiovascular risk trajectory assumes stable medication adherence.', originalOutput: { assumption: 'stable_adherence', risk_delta: 0.15 }, status: 'pending' },
];

const productLabels = { acuvital_one: 'AcuVital One', physiotrace: 'PhysioTrace™', twinsphere: 'TwinSphere' };

const HumanOverridePage: React.FC = () => {
  const { toast } = useToast();
  const { user } = useAuth();
  const [outputs, setOutputs] = useState(mockOutputs);
  const [justifications, setJustifications] = useState<Record<string, string>>({});
  const [showJustification, setShowJustification] = useState<string | null>(null);

  const handleDecision = async (output: MockOutput, decision: 'accept' | 'override' | 'flag_for_review') => {
    if (decision === 'override' && !justifications[output.id]?.trim()) {
      setShowJustification(output.id);
      toast({ title: 'Justification required', description: 'Please provide a brief reason for overriding this AI output.', variant: 'destructive' });
      return;
    }

    try {
      const { error } = await supabase.from('governance_overrides').insert({
        product: output.product,
        output_type: output.outputType,
        original_output: output.originalOutput as any,
        human_decision: decision,
        justification: justifications[output.id] || null,
        overridden_by: user?.id || '',
        role: 'super_user',
      } as any);

      if (error) throw error;

      setOutputs((prev) => prev.map((o) => o.id === output.id ? { ...o, status: decision === 'accept' ? 'accepted' : decision === 'override' ? 'overridden' : 'flagged' } : o));
      setShowJustification(null);
      toast({ title: 'Decision recorded', description: `Output ${decision === 'accept' ? 'accepted' : decision === 'override' ? 'overridden' : 'flagged for review'}.` });
    } catch {
      toast({ title: 'Error', description: 'Failed to record decision.', variant: 'destructive' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <UserCheck className="h-5 w-5 text-[hsl(var(--united-navy))]" />
        <h2 className="text-xl font-bold text-foreground">Human Override & Contestability</h2>
      </div>

      <p className="text-sm text-muted-foreground">Every AI output must be reviewed by a human. Accept, override with justification, or flag for further review.</p>

      {outputs.map((output) => (
        <Card key={output.id} className={`border-[hsl(var(--united-navy)/0.15)] ${output.status === 'overridden' ? 'border-l-4 border-l-amber-500' : ''}`}>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CardTitle className="text-sm">{output.outputType}</CardTitle>
                <Badge variant="outline" className="text-[10px]">{productLabels[output.product]}</Badge>
              </div>
              {output.status !== 'pending' && (
                <Badge variant={output.status === 'accepted' ? 'default' : output.status === 'overridden' ? 'destructive' : 'secondary'}>
                  {output.status}
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">{output.description}</p>

            {showJustification === output.id && (
              <Textarea
                placeholder="Provide justification for override..."
                value={justifications[output.id] || ''}
                onChange={(e) => setJustifications((prev) => ({ ...prev, [output.id]: e.target.value }))}
                className="text-sm"
              />
            )}

            {output.status === 'pending' && (
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => handleDecision(output, 'accept')}>
                  <CheckCircle className="mr-1 h-3 w-3" /> Accept
                </Button>
                <Button size="sm" variant="outline" className="text-amber-600 border-amber-300" onClick={() => { setShowJustification(output.id); handleDecision(output, 'override'); }}>
                  <AlertTriangle className="mr-1 h-3 w-3" /> Override
                </Button>
                <Button size="sm" variant="outline" onClick={() => handleDecision(output, 'flag_for_review')}>
                  <Flag className="mr-1 h-3 w-3" /> Flag for Review
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default HumanOverridePage;
