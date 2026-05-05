import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Brain, Loader2, CheckCircle, AlertTriangle, Lightbulb, ArrowUpRight } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import { useAITriage, AIClassification, AITriageResult, AIResolutionSuggestion } from '@/hooks/useAITriage';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const AITriagePanel: React.FC = () => {
  const { classifyTicket, triageTicket, suggestResolution, classifying, triaging, suggesting } = useAITriage();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [classification, setClassification] = useState<AIClassification | null>(null);
  const [triageResult, setTriageResult] = useState<AITriageResult | null>(null);
  const [resolution, setResolution] = useState<AIResolutionSuggestion | null>(null);

  const handleClassify = async () => {
    if (!title || !description) return;
    const result = await classifyTicket({ title, description });
    setClassification(result);
  };

  const handleTriage = async () => {
    if (!title || !description) return;
    const result = await triageTicket({ title, description, category: classification?.category });
    setTriageResult(result);
  };

  const handleSuggestResolution = async () => {
    if (!title || !description) return;
    const result = await suggestResolution({ title, description, category: classification?.category });
    setResolution(result);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Brain className="h-5 w-5 text-united-navy" />
            AI Triage Engine
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Ticket Title</Label>
            <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="Brief issue title" />
          </div>
          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Describe the issue..." rows={4} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={handleClassify} disabled={classifying || !title || !description} className="bg-united-navy hover:bg-united-navy/90 text-white">
              {classifying ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Classifying...</> : <><Brain className="h-4 w-4 mr-2" /> Classify</>}
            </Button>
            <Button onClick={handleTriage} disabled={triaging || !title || !description} variant="outline">
              {triaging ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Triaging...</> : <><Lightbulb className="h-4 w-4 mr-2" /> Triage</>}
            </Button>
            <Button onClick={handleSuggestResolution} disabled={suggesting || !title || !description} variant="outline">
              {suggesting ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Analyzing...</> : <><CheckCircle className="h-4 w-4 mr-2" /> Suggest Resolution</>}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Classification Result */}
      {classification && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Brain className="h-4 w-4" /> AI Classification
              <Badge variant="outline" className="ml-auto">{Math.round(classification.confidence * 100)}% confidence</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <span className="text-xs text-muted-foreground">Category</span>
                <p className="font-medium capitalize text-sm">{classification.category.replace(/_/g, ' ')}</p>
              </div>
              <div>
                <span className="text-xs text-muted-foreground">Priority</span>
                <Badge variant={classification.priority === 'critical' ? 'destructive' : 'secondary'} className="mt-1">{classification.priority}</Badge>
              </div>
              <div>
                <span className="text-xs text-muted-foreground">Assigned Team</span>
                <p className="font-medium capitalize text-sm">{classification.assigned_team.replace(/_/g, ' ')}</p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground border-t pt-3">{classification.reasoning}</p>
          </CardContent>
        </Card>
      )}

      {/* Triage Result */}
      {triageResult && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Lightbulb className="h-4 w-4" /> Triage Analysis
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <span className="text-xs font-medium text-muted-foreground">Summary</span>
              <p className="text-sm">{triageResult.summary}</p>
            </div>
            <div>
              <span className="text-xs font-medium text-muted-foreground">Probable Causes</span>
              <ul className="list-disc list-inside text-sm space-y-1 mt-1">
                {triageResult.probable_causes.map((c, i) => <li key={i}>{c}</li>)}
              </ul>
            </div>
            <div>
              <span className="text-xs font-medium text-muted-foreground">Troubleshooting Steps</span>
              <ol className="list-decimal list-inside text-sm space-y-1 mt-1">
                {triageResult.troubleshooting_steps.map((s, i) => <li key={i}>{s}</li>)}
              </ol>
            </div>
            <div className="flex items-center gap-2">
              <ArrowUpRight className="h-4 w-4" />
              <span className="text-sm font-medium">Escalation: </span>
              <Badge variant="outline" className="capitalize">{triageResult.escalation_recommendation.replace(/_/g, ' ')}</Badge>
            </div>
            {triageResult.can_auto_resolve && triageResult.auto_resolution_steps && (
              <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded-lg">
                <span className="text-xs font-medium text-green-700 dark:text-green-400">✓ Auto-Resolution Available</span>
                <ol className="list-decimal list-inside text-sm space-y-1 mt-1">
                  {triageResult.auto_resolution_steps.map((s, i) => <li key={i}>{s}</li>)}
                </ol>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Resolution Suggestion */}
      {resolution && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <CheckCircle className="h-4 w-4" /> Resolution Suggestion
              <Badge variant="outline" className="ml-auto">{Math.round(resolution.confidence * 100)}% confidence</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-2 text-sm">
              <span>Estimated Time:</span>
              <Badge variant="secondary">{resolution.estimated_resolution_time}</Badge>
            </div>
            <div className="space-y-2">
              {resolution.resolution_steps.map((step, i) => (
                <div key={i} className="flex items-start gap-3 p-2 rounded-lg bg-muted/50">
                  <span className="text-xs font-bold text-muted-foreground mt-0.5">{i + 1}</span>
                  <div className="flex-1">
                    <p className="text-sm">{step.step}</p>
                    <div className="flex gap-2 mt-1">
                      <Badge variant={step.is_automated ? 'default' : 'outline'} className="text-xs">
                        {step.is_automated ? 'Automated' : 'Manual'}
                      </Badge>
                      <Badge variant={step.risk_level === 'high' ? 'destructive' : step.risk_level === 'medium' ? 'secondary' : 'outline'} className="text-xs">
                        {step.risk_level} risk
                      </Badge>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default AITriagePanel;
