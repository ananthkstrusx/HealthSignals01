import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Brain, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAITriage } from '@/hooks/useAITriage';

interface CreateTicketDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (ticketData: any) => Promise<void>;
}

const MODULES = [
  'AI Biomarkers', 'AI Disease Progression', 'AI Well Being Score', 'AI Document Intelligence',
  'AI Imaging', 'AI ECG', 'AI Cognitive', 'AI Dermatology', 'AI Symptoms', 'AI Lifestyle',
  'AI Nudging & Rewards', 'AI Neuro Psychiatry', 'PhysioTrace', 'AcuVital One',
  'TwinSphere', 'Senior Care', 'Overall Platform',
];

const CreateTicketDialog: React.FC<CreateTicketDialogProps> = ({ open, onOpenChange, onSubmit }) => {
  const { toast } = useToast();
  const { classifyTicket, classifying } = useAITriage();
  const [loading, setLoading] = useState(false);
  const [aiResult, setAiResult] = useState<any>(null);
  const [formData, setFormData] = useState({
    title: '', description: '', issue_type: 'Bug', priority: 'Medium',
    lovable_module: '', category: 'technical_issue', source: 'portal',
    application: '', environment: 'production', assigned_team: '',
  });

  const handleAIClassify = async () => {
    if (!formData.title || !formData.description) return;
    const result = await classifyTicket({ title: formData.title, description: formData.description, lovable_module: formData.lovable_module });
    if (result) {
      setAiResult(result);
      setFormData(prev => ({
        ...prev,
        category: result.category,
        priority: result.priority === 'critical' ? 'Highest' : result.priority.charAt(0).toUpperCase() + result.priority.slice(1),
        assigned_team: result.assigned_team,
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.description.trim()) {
      toast({ title: 'Error', description: 'Please fill in all required fields', variant: 'destructive' });
      return;
    }
    setLoading(true);
    try {
      await onSubmit({ ...formData, ai_classification: aiResult });
      setFormData({ title: '', description: '', issue_type: 'Bug', priority: 'Medium', lovable_module: '', category: 'technical_issue', source: 'portal', application: '', environment: 'production', assigned_team: '' });
      setAiResult(null);
      toast({ title: 'Success', description: 'Ticket created successfully' });
    } catch {
      toast({ title: 'Error', description: 'Failed to create ticket', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Support Ticket</DialogTitle>
          <DialogDescription>Fill in the details to submit a new support request.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Title *</Label>
              <Input value={formData.title} onChange={e => setFormData(p => ({ ...p, title: e.target.value }))} placeholder="Brief issue description" required />
            </div>
            <div className="space-y-2">
              <Label>Module</Label>
              <Select value={formData.lovable_module} onValueChange={v => setFormData(p => ({ ...p, lovable_module: v }))}>
                <SelectTrigger><SelectValue placeholder="Select module" /></SelectTrigger>
                <SelectContent>
                  {MODULES.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Issue Type</Label>
              <Select value={formData.issue_type} onValueChange={v => setFormData(p => ({ ...p, issue_type: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Bug">Bug</SelectItem>
                  <SelectItem value="Incident">Incident</SelectItem>
                  <SelectItem value="Service Request">Service Request</SelectItem>
                  <SelectItem value="Feature Request">Feature Request</SelectItem>
                  <SelectItem value="Task">Task</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Priority</Label>
              <Select value={formData.priority} onValueChange={v => setFormData(p => ({ ...p, priority: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Low">Low</SelectItem>
                  <SelectItem value="Medium">Medium</SelectItem>
                  <SelectItem value="High">High</SelectItem>
                  <SelectItem value="Highest">Highest (Critical)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Environment</Label>
              <Select value={formData.environment} onValueChange={v => setFormData(p => ({ ...p, environment: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="production">Production</SelectItem>
                  <SelectItem value="staging">Staging</SelectItem>
                  <SelectItem value="development">Development</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={formData.category} onValueChange={v => setFormData(p => ({ ...p, category: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="technical_issue">Technical Issue</SelectItem>
                  <SelectItem value="application_bug">Application Bug</SelectItem>
                  <SelectItem value="api_failure">API Failure</SelectItem>
                  <SelectItem value="infrastructure_incident">Infrastructure</SelectItem>
                  <SelectItem value="device_connectivity">Device Connectivity</SelectItem>
                  <SelectItem value="integration_failure">Integration Failure</SelectItem>
                  <SelectItem value="account_issue">Account Issue</SelectItem>
                  <SelectItem value="security_incident">Security Incident</SelectItem>
                  <SelectItem value="compliance_issue">Compliance</SelectItem>
                  <SelectItem value="feature_request">Feature Request</SelectItem>
                  <SelectItem value="operational_request">Operational Request</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Source</Label>
              <Select value={formData.source} onValueChange={v => setFormData(p => ({ ...p, source: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="portal">Portal</SelectItem>
                  <SelectItem value="in-app">In-App</SelectItem>
                  <SelectItem value="email">Email</SelectItem>
                  <SelectItem value="api">API</SelectItem>
                  <SelectItem value="monitoring">Monitoring</SelectItem>
                  <SelectItem value="device_telemetry">Device Telemetry</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Description *</Label>
            <Textarea value={formData.description} onChange={e => setFormData(p => ({ ...p, description: e.target.value }))} placeholder="Detailed description..." rows={4} required />
          </div>

          {/* AI Classification */}
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-medium text-sm flex items-center gap-2">
                  <Brain className="h-4 w-4 text-united-navy" /> AI Classification
                </h4>
                <Button type="button" size="sm" variant="outline" onClick={handleAIClassify} disabled={classifying || !formData.title || !formData.description}>
                  {classifying ? <><Loader2 className="h-3 w-3 mr-1 animate-spin" /> Analyzing...</> : 'Auto-Classify'}
                </Button>
              </div>
              {aiResult ? (
                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline" className="capitalize">{aiResult.category?.replace(/_/g, ' ')}</Badge>
                  <Badge variant="outline">{aiResult.priority}</Badge>
                  <Badge variant="outline" className="capitalize">{aiResult.assigned_team?.replace(/_/g, ' ')}</Badge>
                  <Badge variant="secondary">{Math.round(aiResult.confidence * 100)}% confidence</Badge>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">Click Auto-Classify to let AI categorize and route your ticket.</p>
              )}
            </CardContent>
          </Card>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={loading} className="bg-united-navy hover:bg-united-navy/90 text-white">
              {loading ? 'Creating...' : 'Create Ticket'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default CreateTicketDialog;
