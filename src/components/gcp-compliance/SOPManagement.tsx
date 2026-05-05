import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { FileText, Download, Upload, CheckCircle, Clock, XCircle } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

interface SOPDocument {
  id: string;
  sop_code: string;
  title: string;
  version: string;
  effective_date: string | null;
  status: string;
  file_path: string | null;
  qa_approval_date: string | null;
  pi_approval_date: string | null;
  created_at: string;
}

const SOPManagement: React.FC = () => {
  const [documents, setDocuments] = useState<SOPDocument[]>([]);
  const [loading, setLoading] = useState(false);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

  useEffect(() => {
    loadSOPDocuments();
  }, []);

  const loadSOPDocuments = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('sop_documents')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setDocuments(data || []);
    } catch (error: any) {
      toast({
        title: 'Error loading SOPs',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const createSOP = async (formData: any) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { error } = await supabase.from('sop_documents').insert({
        ...formData,
        author_id: user.id,
        change_history: [
          {
            version: formData.version,
            changed_by: user.id,
            timestamp: new Date().toISOString(),
            description: 'Initial creation',
          },
        ],
      });

      if (error) throw error;

      toast({
        title: 'SOP Created',
        description: 'SOP document created successfully',
      });

      await loadSOPDocuments();
      setIsCreateDialogOpen(false);
    } catch (error: any) {
      toast({
        title: 'Error creating SOP',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'under_review':
        return <Clock className="h-4 w-4 text-yellow-600" />;
      case 'draft':
        return <FileText className="h-4 w-4 text-blue-600" />;
      case 'obsolete':
        return <XCircle className="h-4 w-4 text-gray-600" />;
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
                <FileText className="h-5 w-5 text-blue-600" />
                SOP Document Management
              </CardTitle>
              <CardDescription>
                Version-controlled Standard Operating Procedures with approval workflow
              </CardDescription>
            </div>
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button className="gap-2">
                  <Upload className="h-4 w-4" />
                  Create New SOP
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New SOP Document</DialogTitle>
                </DialogHeader>
                <SOPCreateForm onSubmit={createSOP} onCancel={() => setIsCreateDialogOpen(false)} />
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {loading ? (
              <p className="text-center text-muted-foreground">Loading SOPs...</p>
            ) : documents.length === 0 ? (
              <p className="text-center text-muted-foreground">No SOP documents found</p>
            ) : (
              documents.map((doc) => (
                <Card key={doc.id} className="border">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          {getStatusIcon(doc.status)}
                          <h3 className="font-semibold">{doc.title}</h3>
                          <Badge variant="outline">{doc.sop_code}</Badge>
                          <Badge>v{doc.version}</Badge>
                        </div>
                        <div className="text-sm text-muted-foreground space-y-1">
                          <p>Status: <span className="capitalize">{doc.status.replace('_', ' ')}</span></p>
                          {doc.effective_date && (
                            <p>Effective: {new Date(doc.effective_date).toLocaleDateString()}</p>
                          )}
                          {doc.qa_approval_date && doc.pi_approval_date && (
                            <div className="flex gap-4 mt-2">
                              <Badge variant="secondary" className="gap-1">
                                <CheckCircle className="h-3 w-3" />
                                QA Approved
                              </Badge>
                              <Badge variant="secondary" className="gap-1">
                                <CheckCircle className="h-3 w-3" />
                                PI Approved
                              </Badge>
                            </div>
                          )}
                        </div>
                      </div>
                      <Button variant="outline" size="sm" className="gap-2">
                        <Download className="h-4 w-4" />
                        Download
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

interface SOPCreateFormProps {
  onSubmit: (data: any) => void;
  onCancel: () => void;
}

const SOPCreateForm: React.FC<SOPCreateFormProps> = ({ onSubmit, onCancel }) => {
  const [formData, setFormData] = useState({
    sop_code: '',
    title: '',
    version: '1.0',
    effective_date: '',
    status: 'draft',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="sop_code">SOP Code</Label>
        <Input
          id="sop_code"
          value={formData.sop_code}
          onChange={(e) => setFormData({ ...formData, sop_code: e.target.value })}
          placeholder="e.g., SOP-GCP-001"
          required
        />
      </div>
      <div>
        <Label htmlFor="title">Title</Label>
        <Input
          id="title"
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          placeholder="Forecura Validation Module – GCP Compliance & Certification SOP"
          required
        />
      </div>
      <div>
        <Label htmlFor="version">Version</Label>
        <Input
          id="version"
          value={formData.version}
          onChange={(e) => setFormData({ ...formData, version: e.target.value })}
          placeholder="1.0"
          required
        />
      </div>
      <div>
        <Label htmlFor="effective_date">Effective Date</Label>
        <Input
          id="effective_date"
          type="date"
          value={formData.effective_date}
          onChange={(e) => setFormData({ ...formData, effective_date: e.target.value })}
        />
      </div>
      <div className="flex gap-2 justify-end">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">Create SOP</Button>
      </div>
    </form>
  );
};

export default SOPManagement;
