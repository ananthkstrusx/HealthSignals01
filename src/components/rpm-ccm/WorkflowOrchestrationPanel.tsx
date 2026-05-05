
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { PlayCircle, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';

const WORKFLOW_NODES = [
  { id: 'ReferralParserNode', name: 'Referral Parser', description: 'Extract FHIR-compliant fields' },
  { id: 'EligibilityCheckNode', name: 'Eligibility Check', description: 'Validate payer eligibility and RPM/CCM criteria' },
  { id: 'CarePlanTriggerNode', name: 'Care Plan Trigger', description: 'Map diagnosis to care plan templates' },
  { id: 'ThoroughCareSyncNode', name: 'ThoroughCare Sync', description: 'Push patient and care plan data' },
  { id: 'DeviceProvisionNode', name: 'Device Provision', description: 'Assign RPM devices via registry' },
  { id: 'BillingPrepNode', name: 'Billing Prep', description: 'Prepare CPT codes for billing' },
  { id: 'AuditTrailNode', name: 'Audit Trail', description: 'Log all transitions for compliance' }
];

export const WorkflowOrchestrationPanel: React.FC = () => {
  const [workflows, setWorkflows] = useState<any[]>([]);
  const [isCreatingWorkflow, setIsCreatingWorkflow] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadWorkflows();
  }, []);

  const loadWorkflows = async () => {
    try {
      const { data, error } = await supabase
        .from('langgraph_workflows')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setWorkflows(data || []);
    } catch (error) {
      console.error('Error loading workflows:', error);
    }
  };

  const createNewWorkflow = async () => {
    setIsCreatingWorkflow(true);
    try {
      const { data: referrals } = await supabase
        .from('rpm_ccm_referrals')
        .select('*')
        .eq('status', 'processed')
        .limit(1);

      if (!referrals?.length) {
        toast({
          title: 'No referrals available',
          description: 'Please process a referral first',
          variant: 'destructive',
        });
        return;
      }

      const { data, error } = await supabase
        .from('langgraph_workflows')
        .insert({
          referral_id: referrals[0].id,
          workflow_name: 'RPM/CCM Integration Workflow',
          current_node: 'ReferralParserNode',
          nodes_completed: ['ReferralParserNode'],
          workflow_data: {
            referral_data: referrals[0].parsed_data,
            node_results: {}
          },
          status: 'running'
        })
        .select()
        .single();

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'New workflow created successfully',
      });

      loadWorkflows();
    } catch (error) {
      console.error('Error creating workflow:', error);
      toast({
        title: 'Error',
        description: 'Failed to create workflow',
        variant: 'destructive',
      });
    } finally {
      setIsCreatingWorkflow(false);
    }
  };

  const executeNextNode = async (workflowId: string, currentNode: string) => {
    try {
      const currentIndex = WORKFLOW_NODES.findIndex(node => node.id === currentNode);
      const nextIndex = currentIndex + 1;
      
      if (nextIndex >= WORKFLOW_NODES.length) {
        // Complete workflow
        await supabase
          .from('langgraph_workflows')
          .update({
            status: 'completed',
            completed_at: new Date().toISOString()
          })
          .eq('id', workflowId);
      } else {
        const nextNode = WORKFLOW_NODES[nextIndex];
        const completedNodes = WORKFLOW_NODES.slice(0, nextIndex + 1).map(n => n.id);
        
        await supabase
          .from('langgraph_workflows')
          .update({
            current_node: nextNode.id,
            nodes_completed: completedNodes
          })
          .eq('id', workflowId);
      }

      toast({
        title: 'Node Executed',
        description: `Successfully executed ${currentNode}`,
      });

      loadWorkflows();
    } catch (error) {
      console.error('Error executing node:', error);
      toast({
        title: 'Error',
        description: 'Failed to execute node',
        variant: 'destructive',
      });
    }
  };

  const getNodeStatus = (workflow: any, nodeId: string) => {
    const completedNodes = workflow.nodes_completed || [];
    if (completedNodes.includes(nodeId)) return 'completed';
    if (workflow.current_node === nodeId) return 'running';
    return 'pending';
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'running': return <Clock className="h-4 w-4 text-blue-500" />;
      default: return <AlertCircle className="h-4 w-4 text-gray-400" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const variants = {
      completed: 'default',
      running: 'secondary',
      pending: 'outline'
    } as const;
    
    return <Badge variant={variants[status as keyof typeof variants] || 'outline'}>{status}</Badge>;
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            LangGraph Workflow Orchestration
            <Button onClick={createNewWorkflow} disabled={isCreatingWorkflow}>
              <PlayCircle className="h-4 w-4 mr-2" />
              {isCreatingWorkflow ? 'Creating...' : 'New Workflow'}
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {workflows.map((workflow) => {
              const completedCount = (workflow.nodes_completed || []).length;
              const progress = (completedCount / WORKFLOW_NODES.length) * 100;
              
              return (
                <Card key={workflow.id} className="p-4">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h4 className="font-semibold">{workflow.workflow_name}</h4>
                      <p className="text-sm text-muted-foreground">
                        Created: {new Date(workflow.created_at).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {getStatusBadge(workflow.status)}
                      <span className="text-sm text-muted-foreground">
                        {completedCount}/{WORKFLOW_NODES.length} nodes
                      </span>
                    </div>
                  </div>
                  
                  <Progress value={progress} className="mb-4" />
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {WORKFLOW_NODES.map((node) => {
                      const status = getNodeStatus(workflow, node.id);
                      const isCurrentNode = workflow.current_node === node.id && workflow.status === 'running';
                      
                      return (
                        <div
                          key={node.id}
                          className={`p-3 border rounded-lg ${isCurrentNode ? 'border-blue-500 bg-blue-50' : ''}`}
                        >
                          <div className="flex items-center gap-2 mb-2">
                            {getStatusIcon(status)}
                            <h5 className="font-medium text-sm">{node.name}</h5>
                          </div>
                          <p className="text-xs text-muted-foreground mb-2">{node.description}</p>
                          {isCurrentNode && (
                            <Button
                              size="sm"
                              onClick={() => executeNextNode(workflow.id, node.id)}
                              className="w-full"
                            >
                              Execute
                            </Button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </Card>
              );
            })}
            
            {workflows.length === 0 && (
              <div className="text-center py-8">
                <p className="text-muted-foreground">No workflows found. Create a new workflow to get started.</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
