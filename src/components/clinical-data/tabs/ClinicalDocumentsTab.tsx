
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { FileText, Calendar, Eye, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ClinicalDocument {
  id: string;
  title: string;
  document_type: string;
  category: string;
  priority: string;
  file_size?: number;
  file_type?: string;
  content?: string;
  confidence_score?: number;
  upload_date: string;
  source: string;
}

interface ClinicalDocumentsTabProps {
  documents: ClinicalDocument[];
}

const ClinicalDocumentsTab: React.FC<ClinicalDocumentsTabProps> = ({ documents }) => {
  const formatFileSize = (bytes?: number) => {
    if (!bytes) return 'Unknown size';
    const kb = bytes / 1024;
    const mb = kb / 1024;
    if (mb >= 1) return `${mb.toFixed(1)} MB`;
    return `${kb.toFixed(1)} KB`;
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'destructive';
      case 'medium': return 'default';
      case 'low': return 'secondary';
      default: return 'default';
    }
  };

  const getTypeIcon = (fileType?: string) => {
    if (fileType?.includes('pdf')) return '📄';
    if (fileType?.includes('image')) return '🖼️';
    return '📋';
  };

  if (documents.length === 0) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center py-10">
            <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Clinical Documents</h3>
            <p className="text-muted-foreground">
              Clinical documents will appear here when processed through AI Document Intelligence.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {documents.map((document) => (
        <Card key={document.id}>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-2xl">{getTypeIcon(document.file_type)}</span>
                <div>
                  <CardTitle className="text-base">{document.title}</CardTitle>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="outline">{document.document_type}</Badge>
                    <Badge variant={getPriorityColor(document.priority)}>{document.priority}</Badge>
                    <Badge variant="secondary">{document.category}</Badge>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm">
                  <Eye className="h-4 w-4 mr-2" />
                  View
                </Button>
                <Button variant="outline" size="sm">
                  <Download className="h-4 w-4 mr-2" />
                  Download
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">Upload Date:</span>
                <div className="flex items-center gap-1 mt-1">
                  <Calendar className="h-3 w-3" />
                  {new Date(document.upload_date).toLocaleDateString()}
                </div>
              </div>
              <div>
                <span className="text-muted-foreground">File Size:</span>
                <div className="mt-1">{formatFileSize(document.file_size)}</div>
              </div>
              <div>
                <span className="text-muted-foreground">Source:</span>
                <div className="mt-1 capitalize">{document.source.replace('_', ' ')}</div>
              </div>
              {document.confidence_score && (
                <div>
                  <span className="text-muted-foreground">Confidence:</span>
                  <div className="mt-1">{Math.round(document.confidence_score * 100)}%</div>
                </div>
              )}
            </div>
            {document.content && (
              <div className="mt-4">
                <span className="text-muted-foreground text-sm">Content Preview:</span>
                <div className="mt-1 p-2 bg-muted rounded text-sm max-h-20 overflow-hidden">
                  {document.content.substring(0, 200)}
                  {document.content.length > 200 && '...'}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default ClinicalDocumentsTab;
