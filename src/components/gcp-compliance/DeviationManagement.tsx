import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { AlertTriangle, FileText, CheckCircle, Clock, XCircle } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

interface Deviation {
  id: string;
  deviation_type: string;
  severity: string;
  description: string;
  identified_date: string | null;
  status: string;
  corrective_action: string | null;
  preventive_action: string | null;
  resolution_date: string | null;
}

const DeviationManagement: React.FC = () => {
  const [deviations, setDeviations] = useState<Deviation[]>([]);
  const [loading, setLoading] = useState(false);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

  useEffect(() => {
    loadDeviations();
  }, []);

  const loadDeviations = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('deviation_reports')
        .select('*')
        .order('identified_date', { ascending: false });

      if (error) throw error;
      setDeviations(data || []);
    } catch (error: any) {
      toast({
        title: 'Error loading deviations',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const createDeviation = async (formData: any) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { error } = await supabase.from('deviation_reports').insert({
        ...formData,
        identified_by: user.id,
        identified_date: new Date().toISOString(),
      });

      if (error) throw error;

      toast({
        title: 'Deviation reported',
        description: 'Deviation has been documented successfully',
      });

      await loadDeviations();
      setIsCreateDialogOpen(false);
    } catch (error: any) {
      toast({
        title: 'Error creating deviation',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'major':
        return 'bg-orange-100 text-orange-800 border-orange-300';
      case 'minor':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'closed':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'resolved':
        return <CheckCircle className="h-4 w-4 text-blue-600" />;
      case 'under_review':
        return <Clock className="h-4 w-4 text-yellow-600" />;
      case 'open':
        return <AlertTriangle className="h-4 w-4 text-red-600" />;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-red-600" />
                Deviation & CAPA Management
              </CardTitle>
              <CardDescription>
                Track protocol deviations and corrective/preventive actions
              </CardDescription>
            </div>
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button className="gap-2">
                  <FileText className="h-4 w-4" />
                  Report Deviation
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Report New Deviation</DialogTitle>
                </DialogHeader>
                <DeviationCreateForm
                  onSubmit={createDeviation}
                  onCancel={() => setIsCreateDialogOpen(false)}
                />
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {loading ? (
              <p className="text-center text-muted-foreground">Loading deviations...</p>
            ) : deviations.length === 0 ? (
              <p className="text-center text-muted-foreground">No deviations reported</p>
            ) : (
              deviations.map((deviation) => (
                <Card key={deviation.id} className="border">
                  <CardContent className="p-4">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2">
                          {getStatusIcon(deviation.status)}
                          <h3 className="font-semibold capitalize">
                            {deviation.deviation_type.replace(/_/g, ' ')} Deviation
                          </h3>
                        </div>
                        <Badge className={getSeverityColor(deviation.severity)}>
                          {deviation.severity.toUpperCase()}
                        </Badge>
                      </div>

                      <p className="text-sm">{deviation.description}</p>

                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="font-medium">Status: </span>
                          <span className="capitalize">{deviation.status.replace(/_/g, ' ')}</span>
                        </div>
                        {deviation.identified_date && (
                          <div>
                            <span className="font-medium">Identified: </span>
                            {new Date(deviation.identified_date).toLocaleDateString()}
                          </div>
                        )}
                      </div>

                      {deviation.corrective_action && (
                        <div className="text-sm">
                          <span className="font-medium">Corrective Action: </span>
                          {deviation.corrective_action}
                        </div>
                      )}

                      {deviation.preventive_action && (
                        <div className="text-sm">
                          <span className="font-medium">Preventive Action: </span>
                          {deviation.preventive_action}
                        </div>
                      )}

                      {deviation.resolution_date && (
                        <div className="text-sm text-green-700">
                          <CheckCircle className="h-4 w-4 inline mr-1" />
                          Resolved on {new Date(deviation.resolution_date).toLocaleDateString()}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="border-dashed">
        <CardContent className="p-4">
          <h4 className="font-semibold mb-2">CAPA Process</h4>
          <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
            <li>Identify and document deviations (protocol, GCP, regulatory)</li>
            <li>Classify severity (minor, major, critical)</li>
            <li>Determine root cause through investigation</li>
            <li>Implement corrective actions to address current issues</li>
            <li>Implement preventive actions to prevent recurrence</li>
            <li>Verify effectiveness of actions taken</li>
            <li>Close deviation with PI approval</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
};

interface DeviationCreateFormProps {
  onSubmit: (data: any) => void;
  onCancel: () => void;
}

const DeviationCreateForm: React.FC<DeviationCreateFormProps> = ({ onSubmit, onCancel }) => {
  const [formData, setFormData] = useState({
    deviation_type: 'protocol',
    severity: 'minor',
    description: '',
    corrective_action: '',
    preventive_action: '',
    status: 'open',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Deviation Type</Label>
          <Select
            value={formData.deviation_type}
            onValueChange={(value) => setFormData({ ...formData, deviation_type: value })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="protocol">Protocol</SelectItem>
              <SelectItem value="gcp">GCP</SelectItem>
              <SelectItem value="regulatory">Regulatory</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label>Severity</Label>
          <Select
            value={formData.severity}
            onValueChange={(value) => setFormData({ ...formData, severity: value })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="minor">Minor</SelectItem>
              <SelectItem value="major">Major</SelectItem>
              <SelectItem value="critical">Critical</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div>
        <Label>Description *</Label>
        <Textarea
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          placeholder="Describe the deviation in detail..."
          rows={4}
          required
        />
      </div>

      <div>
        <Label>Corrective Action</Label>
        <Textarea
          value={formData.corrective_action}
          onChange={(e) => setFormData({ ...formData, corrective_action: e.target.value })}
          placeholder="What actions will be taken to correct this deviation?"
          rows={3}
        />
      </div>

      <div>
        <Label>Preventive Action</Label>
        <Textarea
          value={formData.preventive_action}
          onChange={(e) => setFormData({ ...formData, preventive_action: e.target.value })}
          placeholder="What measures will prevent this from happening again?"
          rows={3}
        />
      </div>

      <div className="flex gap-2 justify-end">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">Report Deviation</Button>
      </div>
    </form>
  );
};

export default DeviationManagement;
