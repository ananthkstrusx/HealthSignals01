import React, { memo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar, FileText, Download, Eye } from 'lucide-react';
import { ProcessedDocument } from '@/hooks/useDocumentIntelligence/types';

interface DocumentHistoryProps {
  documents: ProcessedDocument[];
}

const DocumentHistory = ({ documents }: DocumentHistoryProps) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'default';
      case 'processing':
        return 'secondary';
      case 'error':
        return 'destructive';
      default:
        return 'outline';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'destructive';
      case 'medium':
        return 'secondary';
      case 'low':
        return 'outline';
      default:
        return 'outline';
    }
  };

  // Helper function to display confidence as percentage
  const displayConfidence = (confidence: number) => {
    if (confidence <= 1) {
      return Math.round(confidence * 100);
    }
    return Math.round(confidence);
  };

  // Generate a 5-line summary for each document
  const generateDocumentSummary = (doc: ProcessedDocument): string[] => {
    const summary: string[] = [];
    
    // Use actual counts from extracted data
    const actualWords = doc.extractedData?.actualCounts?.words || doc.extractedData?.textContent?.words || 0;
    const actualPages = doc.extractedData?.actualCounts?.pages || doc.extractedData?.textContent?.pages || 1;
    const actualClinicalTerms = doc.extractedData?.actualCounts?.clinicalTerms || doc.extractedData?.clinicalTerms?.length || 0;
    
    // Line 1: Document type and confidence
    summary.push(`${doc.metadata.documentType} processed with ${displayConfidence(doc.confidence || 0)}% confidence`);
    
    // Line 2: Key extracted data summary
    if (doc.extractedData?.structuredData?.labResults?.length > 0) {
      const labCount = doc.extractedData.structuredData.labResults.length;
      summary.push(`Contains ${labCount} lab result${labCount > 1 ? 's' : ''} with structured medical data`);
    } else if (actualWords > 0) {
      summary.push(`Extracted ${actualWords} words from ${actualPages} page${actualPages > 1 ? 's' : ''}`);
    } else {
      summary.push(`Text extraction completed for document analysis`);
    }
    
    // Line 3: Clinical terms or key findings
    if (actualClinicalTerms > 0) {
      summary.push(`Identified ${actualClinicalTerms} clinical term${actualClinicalTerms > 1 ? 's' : ''} and medical entities`);
    } else if (doc.extractedData?.extractedEntities?.dates?.length > 0) {
      summary.push(`Found key dates and temporal information in document`);
    } else {
      summary.push(`Document structure and layout successfully analyzed`);
    }
    
    // Line 4: Category and priority information
    const categoryInfo = doc.metadata.category || 'General';
    const priorityInfo = doc.metadata.priority || 'standard';
    summary.push(`Categorized as ${categoryInfo} with ${priorityInfo} priority level`);
    
    // Line 5: Processing status and recommendations
    if (doc.extractedData?.recommendations?.length > 0) {
      summary.push(`Generated ${doc.extractedData.recommendations.length} AI recommendation${doc.extractedData.recommendations.length > 1 ? 's' : ''} for follow-up`);
    } else if (doc.status === 'completed') {
      summary.push(`Processing completed successfully and ready for health record integration`);
    } else {
      summary.push(`Document processing ${doc.status} - awaiting further analysis`);
    }
    
    return summary;
  };

  if (documents.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Document History
          </CardTitle>
          <CardDescription>Your processed documents will appear here</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No documents processed yet</p>
            <p className="text-sm">Upload a document to get started</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Document History ({documents.length})
          </CardTitle>
          <CardDescription>View and manage your processed documents</CardDescription>
        </CardHeader>
      </Card>

      {documents.map((doc) => (
        <Card key={doc.id}>
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <CardTitle className="text-lg">{doc.filename}</CardTitle>
                <CardDescription className="flex items-center gap-4">
                  <span>Uploaded: {doc.uploadDate}</span>
                  <span>•</span>
                  <span>Type: {doc.metadata.documentType}</span>
                  {doc.confidence && (
                    <>
                      <span>•</span>
                      <span>Confidence: {displayConfidence(doc.confidence)}%</span>
                    </>
                  )}
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={getStatusColor(doc.status)}>
                  {doc.status}
                </Badge>
                <Badge variant={getPriorityColor(doc.metadata.priority)}>
                  {doc.metadata.priority}
                </Badge>
              </div>
            </div>
          </CardHeader>
          
          <CardContent>
            <div className="space-y-4">
              {/* Document Summary */}
              <div className="bg-muted/50 p-4 rounded-lg">
                <h4 className="font-semibold text-sm mb-2 text-muted-foreground">Document Summary</h4>
                <div className="space-y-1">
                  {generateDocumentSummary(doc).map((line, index) => (
                    <p key={index} className="text-sm">
                      • {line}
                    </p>
                  ))}
                </div>
              </div>

              {doc.metadata.description && (
                <p className="text-sm text-muted-foreground">
                  {doc.metadata.description}
                </p>
              )}

              {/* Quick Stats - Updated to use actual counts */}
              {doc.extractedData && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Pages:</span>
                    <div className="font-medium">
                      {doc.extractedData.actualCounts?.pages || doc.extractedData.textContent?.pages || 1}
                    </div>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Words:</span>
                    <div className="font-medium">
                      {doc.extractedData.actualCounts?.words || doc.extractedData.textContent?.words || 0}
                    </div>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Clinical Terms:</span>
                    <div className="font-medium">
                      {doc.extractedData.actualCounts?.clinicalTerms || doc.extractedData.clinicalTerms?.length || 0}
                    </div>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Category:</span>
                    <div className="font-medium">{doc.metadata.category}</div>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center gap-2 pt-2 border-t">
                <Button variant="outline" size="sm" className="flex items-center gap-2">
                  <Eye className="h-4 w-4" />
                  View Details
                </Button>
                <Button variant="outline" size="sm" className="flex items-center gap-2">
                  <Download className="h-4 w-4" />
                  Export Results
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default DocumentHistory;
