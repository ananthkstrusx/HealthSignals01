/**
 * QA Twin™ NLP Slot-Filler Input Component
 * 
 * NLP input area with domain vocabulary validation.
 * Shows unknown terms and suggests valid options.
 */

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Brain, 
  Zap, 
  AlertTriangle, 
  CheckCircle2,
  Lightbulb,
  RefreshCw
} from 'lucide-react';
import { NLPParseResult, UnknownTerm } from '@/types/qaTwinTypes';

interface NLPSlotFillerInputProps {
  value: string;
  onChange: (value: string) => void;
  onParse: () => void;
  parseResult?: NLPParseResult;
  isLoading?: boolean;
}

const UnknownTermBadge = ({ term, onSuggestionClick }: { 
  term: UnknownTerm; 
  onSuggestionClick: (suggestion: string) => void;
}) => (
  <div className="p-2 bg-yellow-500/10 rounded-lg border border-yellow-500/30">
    <div className="flex items-center gap-2 mb-1">
      <AlertTriangle className="h-4 w-4 text-yellow-500" />
      <span className="font-medium text-sm">Unknown: "{term.term}"</span>
      <Badge variant="outline" className="text-xs">{term.category}</Badge>
    </div>
    {term.suggestions.length > 0 && (
      <div className="flex items-center gap-1 mt-2">
        <Lightbulb className="h-3 w-3 text-muted-foreground" />
        <span className="text-xs text-muted-foreground mr-1">Did you mean:</span>
        {term.suggestions.slice(0, 3).map((suggestion, i) => (
          <Badge
            key={i}
            variant="secondary"
            className="cursor-pointer hover:bg-primary hover:text-primary-foreground text-xs"
            onClick={() => onSuggestionClick(suggestion)}
          >
            {suggestion}
          </Badge>
        ))}
      </div>
    )}
  </div>
);

export function NLPSlotFillerInput({
  value,
  onChange,
  onParse,
  parseResult,
  isLoading = false
}: NLPSlotFillerInputProps) {
  const handleSuggestionClick = (suggestion: string) => {
    // Replace the unknown term with the suggestion in the input
    // This is a simplified implementation - could be enhanced
    onChange(value + ' ' + suggestion);
  };

  const examplePrompts = [
    "Test VitalFusion AI alert suppression when confidence drops below 70%",
    "Verify cross-tenant data isolation for patient records",
    "Check that deployment is blocked when QA validation fails",
    "Test heart rate out-of-range alert for values above 200 bpm"
  ];

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <Brain className="h-5 w-5 text-primary" />
          NLP Test Description
        </CardTitle>
        <CardDescription>
          Describe your test scenario. NLP will populate the Test Intent Card from locked vocabulary.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Input Area */}
        <Textarea
          placeholder="Describe your test in natural language using known modules and parameters:

• Known modules: VitalFusion AI, Alerts Engine, ACL, Deployment Orchestrator
• Known parameters: HR, RR, HRV, SpO2, Confidence Score
• Known actions: Alert, Suppress, Escalate, Block Deployment
• Known severities: Low, Medium, High, Critical"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={6}
          className="font-mono text-sm"
        />

        {/* Example Prompts */}
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <Lightbulb className="h-3 w-3" />
            Example prompts:
          </p>
          <div className="flex flex-wrap gap-1">
            {examplePrompts.map((prompt, i) => (
              <Badge
                key={i}
                variant="outline"
                className="cursor-pointer hover:bg-accent text-xs font-normal"
                onClick={() => onChange(prompt)}
              >
                {prompt.slice(0, 40)}...
              </Badge>
            ))}
          </div>
        </div>

        {/* Parse Result Feedback */}
        {parseResult && (
          <div className="space-y-3">
            {/* Success indicator */}
            {parseResult.success && parseResult.unknownTerms.length === 0 && (
              <Alert className="bg-green-500/10 border-green-500/50">
                <CheckCircle2 className="h-4 w-4 text-green-500" />
                <AlertDescription className="text-green-600">
                  Successfully parsed NLP input. All terms recognized.
                </AlertDescription>
              </Alert>
            )}

            {/* Unknown Terms */}
            {parseResult.unknownTerms.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium text-yellow-600 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4" />
                  Unknown terms detected - please use valid vocabulary:
                </p>
                {parseResult.unknownTerms.map((term, i) => (
                  <UnknownTermBadge
                    key={i}
                    term={term}
                    onSuggestionClick={handleSuggestionClick}
                  />
                ))}
              </div>
            )}

            {/* Validation Errors */}
            {parseResult.validationErrors.length > 0 && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  <ul className="list-disc list-inside space-y-1">
                    {parseResult.validationErrors.map((error, i) => (
                      <li key={i} className="text-sm">{error}</li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            )}
          </div>
        )}

        {/* Parse Button */}
        <Button
          onClick={onParse}
          disabled={!value.trim() || isLoading}
          className="w-full"
        >
          {isLoading ? (
            <>
              <RefreshCw className="h-4 w-4 animate-spin mr-2" />
              Parsing...
            </>
          ) : (
            <>
              <Zap className="h-4 w-4 mr-2" />
              Parse & Build Test Intent Card
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
