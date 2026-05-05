/**
 * Guardrails Panel
 * Configure and view physiological bounds enforcement
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Shield, AlertTriangle } from 'lucide-react';
import { useVFSQI } from '@/hooks/useVFSQI';
import { GuardrailRule } from '@/services/vitalfusion/sqi/guardrails';

export const GuardrailsPanel: React.FC = () => {
  const { getGuardrailRules } = useVFSQI();
  const [rules, setRules] = useState<GuardrailRule[]>([]);

  useEffect(() => {
    setRules(getGuardrailRules());
  }, [getGuardrailRules]);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Biomarker Guardrails
          </CardTitle>
          <CardDescription>
            Physiological bounds to prevent impossible or negative biomarker values
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {rules.map((rule) => (
              <Card key={rule.biomarker} className="border-muted">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm capitalize flex items-center justify-between">
                    {rule.biomarker.replace(/_/g, ' ')}
                    <Badge variant="outline" className="text-xs">{rule.unit}</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Minimum:</span>
                      <span className="font-semibold">{rule.min}</span>
                    </div>
                    {rule.max && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Maximum:</span>
                        <span className="font-semibold">{rule.max}</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="border-yellow-200 bg-yellow-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <AlertTriangle className="h-5 w-5 text-yellow-600" />
            Guardrail Behavior
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p><strong>When a value violates bounds:</strong></p>
          <ul className="list-disc list-inside space-y-1 text-xs ml-2">
            <li>Value is automatically clamped to the minimum or maximum</li>
            <li>Correction event is logged for diagnostics</li>
            <li>Original value is preserved in metadata</li>
            <li>Reason for correction is documented</li>
          </ul>
          <div className="mt-3 p-2 bg-white rounded border border-yellow-200">
            <code className="text-xs">
              {`{ value: 3.5, corrected: true, originalValue: -2.3, reason: "Value below minimum" }`}
            </code>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
