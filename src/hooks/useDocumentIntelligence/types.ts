
export interface DocumentMetadata {
  documentType: string;
  description: string;
  priority: 'low' | 'medium' | 'high';
  category: string;
}

export interface ProcessedDocument {
  id: string;
  filename: string;
  uploadDate: string;
  status: 'processing' | 'completed' | 'error';
  metadata: DocumentMetadata;
  extractedData?: any;
  confidence?: number;
}
