
import { useState, useCallback } from 'react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { performOCR } from './useDocumentIntelligence/ocrService';
import { performAIAnalysis, extractStructuredData } from './useDocumentIntelligence/aiAnalysisService';
import { ProcessedDocument, DocumentMetadata } from './useDocumentIntelligence/types';

// Define proper types for extracted data
interface ExtractedData {
  textContent?: {
    confidence?: number;
    pages?: number;
    words?: number;
    fullText?: string;
  };
  actualCounts?: {
    pages?: number;
    words?: number;
    clinicalTerms?: number;
  };
  clinicalTerms?: Array<{
    term: string;
    confidence: number;
    context: string;
  }>;
  structuredData?: any;
  extractedEntities?: any;
  recommendations?: string[];
  documentType?: string;
}

export const useDocumentIntelligence = () => {
  const [documents, setDocuments] = useState<ProcessedDocument[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [extractedData, setExtractedData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);

  const uploadDocument = useCallback(async (file: File, metadata: DocumentMetadata) => {
    setIsProcessing(true);
    console.log('Starting document upload and processing...', { filename: file.name, metadata });

    try {
      // Step 1: Upload file to Supabase storage
      const fileName = `${Date.now()}-${file.name}`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('documents')
        .upload(fileName, file);

      if (uploadError) {
        console.error('File upload error:', uploadError);
        throw new Error(`Failed to upload file: ${uploadError.message}`);
      }

      console.log('File uploaded successfully:', uploadData);

      // Step 2: Perform OCR
      console.log('Starting OCR processing...');
      const ocrResult = await performOCR(file);
      console.log('OCR completed:', ocrResult);

      // Step 3: Perform AI Analysis
      console.log('Starting AI analysis...');
      const aiAnalysisResult = await performAIAnalysis(ocrResult, metadata);
      console.log('AI analysis completed:', aiAnalysisResult);

      // Step 4: Extract structured data
      console.log('Extracting structured data...');
      const structuredData = await extractStructuredData(aiAnalysisResult);
      console.log('Structured data extracted:', structuredData);

      // Add actual counts to structured data
      const enhancedStructuredData = {
        ...structuredData,
        actualCounts: {
          pages: ocrResult.estimatedPages || 1,
          words: ocrResult.wordCount || 0,
          clinicalTerms: aiAnalysisResult.clinicalTerms?.length || 0
        }
      };

      // Step 5: Save to database - Fixed TypeScript error by adding user_id
      const { data: dbData, error: dbError } = await supabase
        .from('ai_document_intelligence')
        .insert({
          user_id: (await supabase.auth.getUser()).data.user?.id || '',
          filename: file.name,
          file_path: uploadData.path,
          file_size: file.size,
          file_type: file.type,
          document_type: metadata.documentType,
          category: metadata.category,
          priority: metadata.priority,
          description: metadata.description,
          status: 'completed',
          ocr_text: ocrResult.text,
          ocr_confidence: ocrResult.confidence,
          extracted_data: enhancedStructuredData,
          processing_metadata: {
            ocrProcessingTime: ocrResult.processingTime || 0,
            aiProcessingTime: aiAnalysisResult.processingTime || 0,
            totalProcessingTime: (ocrResult.processingTime || 0) + (aiAnalysisResult.processingTime || 0)
          }
        })
        .select()
        .single();

      if (dbError) {
        console.error('Database save error:', dbError);
        throw new Error(`Failed to save document: ${dbError.message}`);
      }

      console.log('Document saved to database:', dbData);

      // Create processed document object
      const processedDoc: ProcessedDocument = {
        id: dbData.id,
        filename: file.name,
        uploadDate: new Date().toLocaleDateString(),
        status: 'completed',
        metadata: metadata,
        extractedData: enhancedStructuredData,
        confidence: ocrResult.confidence
      };

      // Update state
      setDocuments(prev => [processedDoc, ...prev]);
      setExtractedData(enhancedStructuredData);

      toast.success('Document processed successfully!');
      console.log('Document processing completed successfully');

    } catch (error) {
      console.error('Document processing failed:', error);
      toast.error(`Processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      
      // Create error document entry
      const errorDoc: ProcessedDocument = {
        id: `error-${Date.now()}`,
        filename: file.name,
        uploadDate: new Date().toLocaleDateString(),
        status: 'error',
        metadata: metadata,
        extractedData: null,
        confidence: 0
      };
      
      setDocuments(prev => [errorDoc, ...prev]);
    } finally {
      setIsProcessing(false);
    }
  }, []);

  const loadDocuments = useCallback(async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('ai_document_intelligence')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error loading documents:', error);
        toast.error('Failed to load documents');
        return;
      }

      const processedDocs: ProcessedDocument[] = data.map(doc => {
        // Safely parse the extracted data with proper type casting
        const extractedData = doc.extracted_data as ExtractedData | null;
        
        return {
          id: doc.id,
          filename: doc.filename,
          uploadDate: new Date(doc.created_at).toLocaleDateString(),
          status: doc.status as 'processing' | 'completed' | 'error',
          metadata: {
            documentType: doc.document_type,
            category: doc.category,
            priority: doc.priority as 'low' | 'medium' | 'high',
            description: doc.description || ''
          },
          extractedData: extractedData ? {
            ...extractedData,
            actualCounts: {
              pages: extractedData.actualCounts?.pages || extractedData.textContent?.pages || 1,
              words: extractedData.actualCounts?.words || extractedData.textContent?.words || 0,
              clinicalTerms: extractedData.actualCounts?.clinicalTerms || 
                          (Array.isArray(extractedData.clinicalTerms) ? extractedData.clinicalTerms.length : 0)
            }
          } : null,
          confidence: doc.ocr_confidence || 0
        };
      });

      setDocuments(processedDocs);
      console.log('Documents loaded successfully:', processedDocs);
    } catch (error) {
      console.error('Error loading documents:', error);
      toast.error('Failed to load documents');
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    documents,
    isProcessing,
    uploadDocument,
    extractedData,
    isLoading,
    loadDocuments
  };
};
