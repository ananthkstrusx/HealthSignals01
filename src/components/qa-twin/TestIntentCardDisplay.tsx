/**
 * QA Twin™ Test Intent Card Display Component
 * 
 * Visual display of all 7 mandatory fields with completion status.
 * Each field is marked as ✅ populated or ⚠️ missing.
 */

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CheckCircle2, AlertTriangle, Target, Clock, MapPin, CheckSquare, Ban, Gauge, AlertCircle } from 'lucide-react';
import { TestIntentCard, TestSeverity } from '@/types/qaTwinTypes';
import { DOMAIN_VOCABULARY } from '@/constants/qaTwinVocabulary';

interface TestIntentCardDisplayProps {
  card: Partial<TestIntentCard>;
  onUpdate?: (updates: Partial<TestIntentCard>) => void;
  readOnly?: boolean;
}

const FieldStatus = ({ populated, label }: { populated: boolean; label: string }) => (
  <div className="flex items-center gap-2 mb-2">
    {populated ? (
      <CheckCircle2 className="h-4 w-4 text-green-500" />
    ) : (
      <AlertTriangle className="h-4 w-4 text-yellow-500" />
    )}
    <span className="text-sm font-medium">{label}</span>
    {!populated && (
      <Badge variant="outline" className="text-xs bg-yellow-500/10 text-yellow-600 border-yellow-500/30">
        Required
      </Badge>
    )}
  </div>
);

const SeverityBadge = ({ severity }: { severity: TestSeverity }) => {
  const colors: Record<TestSeverity, string> = {
    Critical: 'bg-red-500/20 text-red-400 border-red-500/30',
    High: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
    Medium: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    Low: 'bg-blue-500/20 text-blue-400 border-blue-500/30'
  };

  return (
    <Badge variant="outline" className={colors[severity]}>
      {severity}
    </Badge>
  );
};

export function TestIntentCardDisplay({ card, onUpdate, readOnly = false }: TestIntentCardDisplayProps) {
  const isWhatPopulated = Boolean(card.what?.trim());
  const isWhenPopulated = Array.isArray(card.when) && card.when.length > 0 && card.when.some(w => w.trim());
  const isWherePopulated = Boolean(card.where?.moduleId && card.where?.environment);
  const isExpectedPopulated = Boolean(card.expected?.trim());
  const isForbiddenPopulated = Array.isArray(card.forbidden) && card.forbidden.length > 0;
  const isConfidencePopulated = typeof card.confidence === 'number' && card.confidence >= 0 && card.confidence <= 1;
  const isSeverityPopulated = Boolean(card.severity);

  const totalFields = 7;
  const populatedFields = [
    isWhatPopulated,
    isWhenPopulated,
    isWherePopulated,
    isExpectedPopulated,
    isForbiddenPopulated,
    isConfidencePopulated,
    isSeverityPopulated
  ].filter(Boolean).length;

  const isComplete = populatedFields === totalFields;

  return (
    <Card className={`border-2 ${isComplete ? 'border-green-500/50' : 'border-yellow-500/50'}`}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Target className="h-5 w-5 text-primary" />
            Test Intent Card
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge 
              variant={isComplete ? 'default' : 'outline'}
              className={isComplete ? 'bg-green-500' : 'bg-yellow-500/20 text-yellow-600'}
            >
              {populatedFields}/{totalFields} Fields
            </Badge>
            {isComplete ? (
              <Badge className="bg-green-500">Ready to Execute</Badge>
            ) : (
              <Badge variant="outline" className="bg-yellow-500/10 text-yellow-600 border-yellow-500/30">
                Incomplete
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* WHAT */}
        <div className="space-y-1">
          <FieldStatus populated={isWhatPopulated} label="WHAT: Target module, feature, or logic" />
          {readOnly ? (
            <p className="text-sm bg-muted p-2 rounded">{card.what || 'Not specified'}</p>
          ) : (
            <Input
              placeholder="e.g., Alert generation logic when AI confidence is below threshold"
              value={card.what || ''}
              onChange={(e) => onUpdate?.({ what: e.target.value })}
            />
          )}
        </div>

        {/* WHEN */}
        <div className="space-y-1">
          <FieldStatus populated={isWhenPopulated} label="WHEN: Trigger condition(s)" />
          {readOnly ? (
            <div className="space-y-1">
              {(card.when || []).map((condition, i) => (
                <p key={i} className="text-sm bg-muted p-2 rounded flex items-center gap-2">
                  <Clock className="h-3 w-3" />
                  {condition}
                </p>
              ))}
            </div>
          ) : (
            <Textarea
              placeholder="Enter trigger conditions, one per line:
• AI confidence score drops below 0.7
• Alert would normally be triggered"
              value={(card.when || []).join('\n')}
              onChange={(e) => onUpdate?.({ when: e.target.value.split('\n').filter(Boolean) })}
              rows={3}
            />
          )}
        </div>

        {/* WHERE */}
        <div className="space-y-1">
          <FieldStatus populated={isWherePopulated} label="WHERE: Module and environment" />
          {readOnly ? (
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-muted-foreground" />
              <Badge variant="outline">{card.where?.moduleName || 'Not specified'}</Badge>
              <Badge variant="secondary">{card.where?.environment || 'Not specified'}</Badge>
            </div>
          ) : (
            <div className="flex gap-2">
              <Select
                value={card.where?.moduleId || ''}
                onValueChange={(moduleId) => {
                  const module = DOMAIN_VOCABULARY.modules.find(m => m.id === moduleId);
                  onUpdate?.({
                    where: {
                      moduleId,
                      moduleName: module?.name || moduleId,
                      environment: card.where?.environment || 'DEV'
                    }
                  });
                }}
              >
                <SelectTrigger className="flex-1">
                  <SelectValue placeholder="Select module" />
                </SelectTrigger>
                <SelectContent>
                  {DOMAIN_VOCABULARY.modules.map(mod => (
                    <SelectItem key={mod.id} value={mod.id}>{mod.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={card.where?.environment || 'DEV'}
                onValueChange={(environment) => onUpdate?.({
                  where: {
                    ...card.where!,
                    environment: environment as 'DEV' | 'Staging' | 'Production'
                  }
                })}
              >
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DOMAIN_VOCABULARY.environments.map(env => (
                    <SelectItem key={env} value={env}>{env}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        {/* EXPECTED */}
        <div className="space-y-1">
          <FieldStatus populated={isExpectedPopulated} label="EXPECTED: Required correct behavior" />
          {readOnly ? (
            <p className="text-sm bg-green-500/10 p-2 rounded flex items-center gap-2 text-green-600">
              <CheckSquare className="h-4 w-4" />
              {card.expected || 'Not specified'}
            </p>
          ) : (
            <Input
              placeholder="e.g., Alert is suppressed and logged with reason 'low_confidence'"
              value={card.expected || ''}
              onChange={(e) => onUpdate?.({ expected: e.target.value })}
            />
          )}
        </div>

        {/* FORBIDDEN */}
        <div className="space-y-1">
          <FieldStatus populated={isForbiddenPopulated} label="FORBIDDEN: Behavior that must NOT occur" />
          {readOnly ? (
            <div className="space-y-1">
              {(card.forbidden || []).map((behavior, i) => (
                <p key={i} className="text-sm bg-red-500/10 p-2 rounded flex items-center gap-2 text-red-600">
                  <Ban className="h-3 w-3" />
                  {behavior}
                </p>
              ))}
            </div>
          ) : (
            <Textarea
              placeholder="Enter forbidden behaviors, one per line:
• Alert is sent to user
• System crashes or hangs"
              value={(card.forbidden || []).join('\n')}
              onChange={(e) => onUpdate?.({ forbidden: e.target.value.split('\n').filter(Boolean) })}
              rows={3}
            />
          )}
        </div>

        {/* CONFIDENCE */}
        <div className="space-y-1">
          <FieldStatus populated={isConfidencePopulated} label="CONFIDENCE: Minimum acceptable threshold" />
          {readOnly ? (
            <div className="flex items-center gap-2">
              <Gauge className="h-4 w-4 text-muted-foreground" />
              <Badge variant="outline">{((card.confidence || 0) * 100).toFixed(0)}%</Badge>
            </div>
          ) : (
            <div className="flex items-center gap-4">
              <Slider
                value={[card.confidence ? card.confidence * 100 : 85]}
                onValueChange={([val]) => onUpdate?.({ confidence: val / 100 })}
                max={100}
                min={50}
                step={5}
                className="flex-1"
              />
              <Badge variant="outline" className="w-16 justify-center">
                {((card.confidence || 0.85) * 100).toFixed(0)}%
              </Badge>
            </div>
          )}
        </div>

        {/* SEVERITY */}
        <div className="space-y-1">
          <FieldStatus populated={isSeverityPopulated} label="SEVERITY: Failure impact" />
          {readOnly ? (
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-muted-foreground" />
              {card.severity && <SeverityBadge severity={card.severity} />}
            </div>
          ) : (
            <Select
              value={card.severity || ''}
              onValueChange={(severity) => onUpdate?.({ severity: severity as TestSeverity })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select severity" />
              </SelectTrigger>
              <SelectContent>
                {DOMAIN_VOCABULARY.severities.map(sev => (
                  <SelectItem key={sev} value={sev}>
                    <div className="flex items-center gap-2">
                      <SeverityBadge severity={sev} />
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
