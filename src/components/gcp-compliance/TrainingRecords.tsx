import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Calendar, Award, FileText, AlertCircle, CheckCircle } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

interface TrainingRecord {
  id: string;
  training_type: string;
  training_title: string;
  completion_date: string | null;
  expiry_date: string | null;
  certificate_url: string | null;
  trainer_name: string | null;
  status: string;
}

const TrainingRecords: React.FC = () => {
  const [records, setRecords] = useState<TrainingRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

  useEffect(() => {
    loadTrainingRecords();
  }, []);

  const loadTrainingRecords = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('training_records')
        .select('*')
        .eq('user_id', user.id)
        .order('completion_date', { ascending: false });

      if (error) throw error;
      setRecords(data || []);
    } catch (error: any) {
      toast({
        title: 'Error loading training records',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const addTrainingRecord = async (formData: any) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { error } = await supabase.from('training_records').insert({
        ...formData,
        user_id: user.id,
      });

      if (error) throw error;

      toast({
        title: 'Training record added',
        description: 'Training record has been saved successfully',
      });

      await loadTrainingRecords();
      setIsCreateDialogOpen(false);
    } catch (error: any) {
      toast({
        title: 'Error adding training record',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const getStatusBadge = (record: TrainingRecord) => {
    if (record.status === 'expired') {
      return <Badge variant="destructive" className="gap-1">
        <AlertCircle className="h-3 w-3" />
        Expired
      </Badge>;
    }

    if (record.expiry_date) {
      const expiryDate = new Date(record.expiry_date);
      const today = new Date();
      const daysUntilExpiry = Math.floor((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

      if (daysUntilExpiry < 0) {
        return <Badge variant="destructive" className="gap-1">
          <AlertCircle className="h-3 w-3" />
          Expired
        </Badge>;
      }

      if (daysUntilExpiry < 30) {
        return <Badge variant="outline" className="gap-1 border-yellow-500 text-yellow-700">
          <AlertCircle className="h-3 w-3" />
          Expires in {daysUntilExpiry} days
        </Badge>;
      }
    }

    return <Badge variant="outline" className="gap-1 border-green-500 text-green-700">
      <CheckCircle className="h-3 w-3" />
      Valid
    </Badge>;
  };

  const getTrainingTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      gcp: 'bg-emerald-100 text-emerald-800',
      protocol: 'bg-blue-100 text-blue-800',
      device: 'bg-purple-100 text-purple-800',
      software: 'bg-indigo-100 text-indigo-800',
    };
    return colors[type] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Award className="h-5 w-5 text-amber-600" />
                Training Records & Certifications
              </CardTitle>
              <CardDescription>
                Track GCP, protocol, device, and software training completion
              </CardDescription>
            </div>
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button className="gap-2">
                  <FileText className="h-4 w-4" />
                  Add Training Record
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Training Record</DialogTitle>
                </DialogHeader>
                <TrainingRecordForm
                  onSubmit={addTrainingRecord}
                  onCancel={() => setIsCreateDialogOpen(false)}
                />
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {loading ? (
              <p className="text-center text-muted-foreground">Loading training records...</p>
            ) : records.length === 0 ? (
              <p className="text-center text-muted-foreground">No training records found</p>
            ) : (
              records.map((record) => (
                <Card key={record.id} className="border">
                  <CardContent className="p-4">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <Award className="h-5 w-5 text-amber-600" />
                            <h3 className="font-semibold">{record.training_title}</h3>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge className={getTrainingTypeColor(record.training_type)}>
                              {record.training_type.toUpperCase()}
                            </Badge>
                            {getStatusBadge(record)}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4 text-sm">
                        {record.completion_date && (
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                            <div>
                              <span className="font-medium">Completed: </span>
                              {new Date(record.completion_date).toLocaleDateString()}
                            </div>
                          </div>
                        )}

                        {record.expiry_date && (
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                            <div>
                              <span className="font-medium">Expires: </span>
                              {new Date(record.expiry_date).toLocaleDateString()}
                            </div>
                          </div>
                        )}
                      </div>

                      {record.trainer_name && (
                        <p className="text-sm text-muted-foreground">
                          Trainer: {record.trainer_name}
                        </p>
                      )}

                      {record.certificate_url && (
                        <Button variant="outline" size="sm" className="gap-2">
                          <FileText className="h-4 w-4" />
                          View Certificate
                        </Button>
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
          <h4 className="font-semibold mb-2">Required Training</h4>
          <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
            <li><strong>GCP Training:</strong> ICH Good Clinical Practice certification (valid 3 years)</li>
            <li><strong>Protocol Training:</strong> Study-specific protocol and procedures</li>
            <li><strong>Device Training:</strong> Forecura device operation and troubleshooting</li>
            <li><strong>Software Training:</strong> Validation module and data entry systems</li>
            <li>All training must be documented with certificates on file</li>
            <li>Expired training must be renewed before conducting study activities</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
};

interface TrainingRecordFormProps {
  onSubmit: (data: any) => void;
  onCancel: () => void;
}

const TrainingRecordForm: React.FC<TrainingRecordFormProps> = ({ onSubmit, onCancel }) => {
  const [formData, setFormData] = useState({
    training_type: 'gcp',
    training_title: '',
    completion_date: '',
    expiry_date: '',
    trainer_name: '',
    status: 'completed',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label>Training Type</Label>
        <Select
          value={formData.training_type}
          onValueChange={(value) => setFormData({ ...formData, training_type: value })}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="gcp">GCP Training</SelectItem>
            <SelectItem value="protocol">Protocol Training</SelectItem>
            <SelectItem value="device">Device Training</SelectItem>
            <SelectItem value="software">Software Training</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label>Training Title *</Label>
        <Input
          value={formData.training_title}
          onChange={(e) => setFormData({ ...formData, training_title: e.target.value })}
          placeholder="e.g., ICH-GCP Certification Course"
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Completion Date *</Label>
          <Input
            type="date"
            value={formData.completion_date}
            onChange={(e) => setFormData({ ...formData, completion_date: e.target.value })}
            required
          />
        </div>

        <div>
          <Label>Expiry Date</Label>
          <Input
            type="date"
            value={formData.expiry_date}
            onChange={(e) => setFormData({ ...formData, expiry_date: e.target.value })}
          />
        </div>
      </div>

      <div>
        <Label>Trainer Name</Label>
        <Input
          value={formData.trainer_name}
          onChange={(e) => setFormData({ ...formData, trainer_name: e.target.value })}
          placeholder="Name of training provider or instructor"
        />
      </div>

      <div className="flex gap-2 justify-end">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">Add Record</Button>
      </div>
    </form>
  );
};

export default TrainingRecords;
