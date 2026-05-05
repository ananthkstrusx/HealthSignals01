import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { MessageSquare, Clock, User, ArrowUpRight, Brain, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useTicketEscalation } from '@/hooks/useTicketEscalation';
import { useAITriage } from '@/hooks/useAITriage';
import { SupportTicket } from '@/hooks/useITSMData';

interface TicketDetailsDialogProps {
  ticket: SupportTicket;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdate: (ticketId: string, updates: any) => Promise<void>;
}

const TicketDetailsDialog: React.FC<TicketDetailsDialogProps> = ({ ticket, open, onOpenChange, onUpdate }) => {
  const { toast } = useToast();
  const { escalateTicket, ESCALATION_LABELS } = useTicketEscalation();
  const { triageTicket, triaging } = useAITriage();
  const [loading, setLoading] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [statusUpdate, setStatusUpdate] = useState(ticket.status);
  const [triageResult, setTriageResult] = useState<any>(null);

  const handleStatusUpdate = async () => {
    if (statusUpdate === ticket.status) return;
    setLoading(true);
    try {
      await onUpdate(ticket.id, { status: statusUpdate });
      toast({ title: 'Updated', description: 'Ticket status updated' });
    } catch {
      toast({ title: 'Error', description: 'Failed to update', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleEscalate = async () => {
    await escalateTicket(ticket.id, ticket.escalation_level, 'Manual escalation');
    await onUpdate(ticket.id, { escalation_level: ticket.escalation_level + 1, status: 'Escalated' });
  };

  const handleAITriage = async () => {
    const result = await triageTicket({
      title: ticket.title, description: ticket.description,
      category: ticket.category, priority: ticket.priority,
      lovable_module: ticket.lovable_module || undefined,
      environment: ticket.environment,
    });
    setTriageResult(result);
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'Highest': case 'critical': return 'destructive';
      case 'High': return 'destructive';
      default: return 'secondary';
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div>
            <DialogTitle className="text-xl">{ticket.title}</DialogTitle>
            <DialogDescription className="sr-only">Ticket details and actions</DialogDescription>
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <Badge className={ticket.status === 'Open' ? 'bg-yellow-100 text-yellow-800' : ticket.status === 'In Progress' ? 'bg-united-navy text-white' : ticket.status === 'Escalated' ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}>
                {ticket.status}
              </Badge>
              <Badge variant={getPriorityColor(ticket.priority)}>{ticket.priority}</Badge>
              <Badge variant="outline">{ticket.issue_type}</Badge>
              {ticket.category && <Badge variant="outline" className="capitalize text-xs">{ticket.category.replace(/_/g, ' ')}</Badge>}
              {ticket.escalation_level > 0 && <Badge variant="destructive" className="text-xs">{ESCALATION_LABELS[ticket.escalation_level]}</Badge>}
            </div>
          </div>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <Card>
              <CardContent className="p-4">
                <h3 className="font-semibold mb-2 text-sm">Description</h3>
                <p className="whitespace-pre-wrap text-sm">{ticket.description}</p>
              </CardContent>
            </Card>

            {/* AI Triage */}
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-sm flex items-center gap-2">
                    <Brain className="h-4 w-4 text-united-navy" /> AI Triage
                  </h3>
                  <Button size="sm" variant="outline" onClick={handleAITriage} disabled={triaging}>
                    {triaging ? <><Loader2 className="h-3 w-3 mr-1 animate-spin" /> Analyzing...</> : 'Run Triage'}
                  </Button>
                </div>
                {triageResult ? (
                  <div className="space-y-3 text-sm">
                    <div><span className="font-medium text-xs text-muted-foreground">Summary</span><p>{triageResult.summary}</p></div>
                    <div><span className="font-medium text-xs text-muted-foreground">Probable Causes</span>
                      <ul className="list-disc list-inside mt-1">{triageResult.probable_causes?.map((c: string, i: number) => <li key={i}>{c}</li>)}</ul>
                    </div>
                    <div><span className="font-medium text-xs text-muted-foreground">Steps</span>
                      <ol className="list-decimal list-inside mt-1">{triageResult.troubleshooting_steps?.map((s: string, i: number) => <li key={i}>{s}</li>)}</ol>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">Click Run Triage for AI analysis.</p>
                )}
              </CardContent>
            </Card>

            {/* Comments */}
            <Card>
              <CardContent className="p-4">
                <h3 className="font-semibold mb-3 text-sm flex items-center gap-2">
                  <MessageSquare className="h-4 w-4" /> Comments
                </h3>
                <div className="space-y-3 mb-4">
                  <Textarea value={newComment} onChange={e => setNewComment(e.target.value)} placeholder="Add a comment..." rows={3} />
                  <Button disabled={!newComment.trim()} className="bg-united-navy hover:bg-united-navy/90 text-white" size="sm">Add Comment</Button>
                </div>
                <Separator className="my-3" />
                <div className="p-3 bg-muted/50 rounded-lg flex items-start gap-3">
                  <User className="h-5 w-5 mt-0.5 text-muted-foreground" />
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-xs">System</span>
                      <span className="text-xs text-muted-foreground">{new Date(ticket.created_at).toLocaleString()}</span>
                    </div>
                    <p className="text-xs">Ticket created</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            <Card>
              <CardContent className="p-4 space-y-3">
                <h3 className="font-semibold text-sm">Actions</h3>
                <div>
                  <label className="text-xs font-medium mb-1 block">Status</label>
                  <Select value={statusUpdate} onValueChange={setStatusUpdate}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Open">Open</SelectItem>
                      <SelectItem value="Acknowledged">Acknowledged</SelectItem>
                      <SelectItem value="In Progress">In Progress</SelectItem>
                      <SelectItem value="Waiting for Customer">Waiting for Customer</SelectItem>
                      <SelectItem value="Escalated">Escalated</SelectItem>
                      <SelectItem value="Resolved">Resolved</SelectItem>
                      <SelectItem value="Closed">Closed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {statusUpdate !== ticket.status && (
                  <Button onClick={handleStatusUpdate} disabled={loading} className="w-full bg-united-navy hover:bg-united-navy/90 text-white" size="sm">Update Status</Button>
                )}
                <Button onClick={handleEscalate} variant="outline" className="w-full" size="sm" disabled={ticket.escalation_level >= 3}>
                  <ArrowUpRight className="h-3 w-3 mr-1" /> Escalate
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <h3 className="font-semibold text-sm mb-3">Details</h3>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between"><span className="text-muted-foreground">Created:</span><span>{new Date(ticket.created_at).toLocaleString()}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Updated:</span><span>{new Date(ticket.updated_at).toLocaleString()}</span></div>
                  {ticket.lovable_module && <div className="flex justify-between"><span className="text-muted-foreground">Module:</span><span>{ticket.lovable_module}</span></div>}
                  {ticket.assigned_team && <div className="flex justify-between"><span className="text-muted-foreground">Team:</span><span className="capitalize">{ticket.assigned_team.replace(/_/g, ' ')}</span></div>}
                  {ticket.environment && <div className="flex justify-between"><span className="text-muted-foreground">Environment:</span><span className="capitalize">{ticket.environment}</span></div>}
                  {ticket.source && <div className="flex justify-between"><span className="text-muted-foreground">Source:</span><span className="capitalize">{ticket.source}</span></div>}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><Clock className="h-4 w-4" /> SLA</h3>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Deadline:</span>
                    <span>{ticket.sla_deadline ? new Date(ticket.sla_deadline).toLocaleString() : 'Not set'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Status:</span>
                    <Badge variant="secondary" className="text-xs">
                      {ticket.sla_deadline && new Date() > new Date(ticket.sla_deadline) ? 'Breached' : 'On Track'}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default TicketDetailsDialog;
