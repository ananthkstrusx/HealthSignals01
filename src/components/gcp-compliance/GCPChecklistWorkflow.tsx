import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { CheckCircle, XCircle, FileText, Download, Upload } from 'lucide-react';

interface ChecklistItem {
  id: string;
  category: string;
  item_code: string;
  item_description: string;
  mandatory: boolean;
}

interface ChecklistResponse {
  id: string;
  status: string;
  notes: string;
  checked_role: string;
}

const GCPChecklistWorkflow: React.FC = () => {
  const [checklistItems, setChecklistItems] = useState<ChecklistItem[]>([]);
  const [responses, setResponses] = useState<Map<string, ChecklistResponse>>(new Map());
  const [loading, setLoading] = useState(false);
  const [selectedSite, setSelectedSite] = useState<string | null>(null);
  const [completionPercentage, setCompletionPercentage] = useState(0);

  useEffect(() => {
    loadChecklistItems();
  }, []);

  useEffect(() => {
    if (selectedSite) {
      loadChecklistResponses();
    }
  }, [selectedSite]);

  useEffect(() => {
    calculateCompletion();
  }, [responses]);

  const loadChecklistItems = async () => {
    try {
      const { data, error } = await supabase
        .from('gcp_checklist_items')
        .select('*')
        .order('category', { ascending: true })
        .order('item_code', { ascending: true });

      if (error) throw error;
      setChecklistItems(data || []);
    } catch (error: any) {
      toast({
        title: 'Error loading checklist',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const loadChecklistResponses = async () => {
    if (!selectedSite) return;

    try {
      const { data, error } = await supabase
        .from('gcp_checklist_responses')
        .select('*')
        .eq('study_site_id', selectedSite);

      if (error) throw error;

      const responseMap = new Map();
      data?.forEach((response) => {
        responseMap.set(response.checklist_item_id, response);
      });
      setResponses(responseMap);
    } catch (error: any) {
      toast({
        title: 'Error loading responses',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const calculateCompletion = () => {
    if (checklistItems.length === 0) return;
    
    const compliant = Array.from(responses.values()).filter(
      (r) => r.status === 'compliant'
    ).length;
    const percentage = (compliant / checklistItems.length) * 100;
    setCompletionPercentage(Math.round(percentage));
  };

  const handleStatusChange = async (itemId: string, status: string, role: string, notes: string) => {
    if (!selectedSite) {
      toast({
        title: 'No study site selected',
        description: 'Please select a study site first',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const responseData = {
        study_site_id: selectedSite,
        checklist_item_id: itemId,
        status,
        checked_by: user.id,
        checked_role: role,
        checked_at: new Date().toISOString(),
        notes,
        audit_trail: [
          {
            user_id: user.id,
            role,
            timestamp: new Date().toISOString(),
            action: 'status_update',
            notes,
          },
        ],
      };

      const { error } = await supabase
        .from('gcp_checklist_responses')
        .upsert(responseData, { onConflict: 'study_site_id,checklist_item_id' });

      if (error) throw error;

      toast({
        title: 'Checklist updated',
        description: 'Item status updated successfully',
      });

      await loadChecklistResponses();
    } catch (error: any) {
      toast({
        title: 'Error updating checklist',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const exportChecklistPDF = () => {
    toast({
      title: 'Export initiated',
      description: 'Generating PDF with digital signature fields...',
    });
    // PDF generation logic would be implemented here
  };

  const groupedItems = checklistItems.reduce((acc, item) => {
    if (!acc[item.category]) {
      acc[item.category] = [];
    }
    acc[item.category].push(item);
    return acc;
  }, {} as Record<string, ChecklistItem[]>);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-emerald-600" />
            GCP Compliance Checklist
          </CardTitle>
          <CardDescription>
            Digital version of the ICH-GCP compliance checklist with audit trail
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <Label>Completion Progress</Label>
              <Progress value={completionPercentage} className="mt-2" />
              <p className="text-sm text-muted-foreground mt-1">
                {completionPercentage}% Complete ({Array.from(responses.values()).filter(r => r.status === 'compliant').length} / {checklistItems.length})
              </p>
            </div>
            <Button onClick={exportChecklistPDF} className="gap-2">
              <Download className="h-4 w-4" />
              Export PDF
            </Button>
          </div>
        </CardContent>
      </Card>

      {Object.entries(groupedItems).map(([category, items]) => (
        <Card key={category}>
          <CardHeader>
            <CardTitle className="capitalize text-lg">
              {category.replace(/_/g, ' ')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {items.map((item) => {
              const response = responses.get(item.id);
              return (
                <ChecklistItemRow
                  key={item.id}
                  item={item}
                  response={response}
                  onUpdate={handleStatusChange}
                  loading={loading}
                />
              );
            })}
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

interface ChecklistItemRowProps {
  item: ChecklistItem;
  response?: ChecklistResponse;
  onUpdate: (itemId: string, status: string, role: string, notes: string) => void;
  loading: boolean;
}

const ChecklistItemRow: React.FC<ChecklistItemRowProps> = ({ item, response, onUpdate, loading }) => {
  const [status, setStatus] = useState(response?.status || 'pending');
  const [role, setRole] = useState(response?.checked_role || 'cra');
  const [notes, setNotes] = useState(response?.notes || '');
  const [expanded, setExpanded] = useState(false);

  const getStatusIcon = () => {
    switch (status) {
      case 'compliant':
        return <CheckCircle className="h-5 w-5 text-green-600" />;
      case 'non_compliant':
        return <XCircle className="h-5 w-5 text-red-600" />;
      default:
        return null;
    }
  };

  return (
    <div className="border rounded-lg p-4 space-y-3">
      <div className="flex items-start gap-3">
        {getStatusIcon()}
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <Badge variant="outline">{item.item_code}</Badge>
            {item.mandatory && <Badge variant="destructive">Mandatory</Badge>}
          </div>
          <p className="text-sm mt-1">{item.item_description}</p>
        </div>
        <Button variant="ghost" size="sm" onClick={() => setExpanded(!expanded)}>
          {expanded ? 'Collapse' : 'Expand'}
        </Button>
      </div>

      {expanded && (
        <div className="space-y-3 pt-3 border-t">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Status</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="compliant">Compliant</SelectItem>
                  <SelectItem value="non_compliant">Non-Compliant</SelectItem>
                  <SelectItem value="not_applicable">Not Applicable</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Checked By (Role)</Label>
              <Select value={role} onValueChange={setRole}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cra">CRA</SelectItem>
                  <SelectItem value="qa">QA</SelectItem>
                  <SelectItem value="pi">PI</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label>Notes</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add notes or observations..."
              rows={3}
            />
          </div>

          <Button
            onClick={() => onUpdate(item.id, status, role, notes)}
            disabled={loading}
            className="w-full"
          >
            Save Changes
          </Button>
        </div>
      )}
    </div>
  );
};

export default GCPChecklistWorkflow;
