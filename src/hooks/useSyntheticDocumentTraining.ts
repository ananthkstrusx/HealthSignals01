
import { useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';

interface SyntheticTrainingData {
  id: string;
  country: string;
  document_type: string;
  synthetic_content: any;
  ocr_text: string;
  extracted_entities: any;
  training_metadata: any;
  confidence_score: number;
  language_code: string;
  created_at: string;
}

// Sample training data for demonstration
const createSampleData = (): SyntheticTrainingData[] => [
  {
    id: '1',
    country: 'United States',
    document_type: 'lab_report',
    synthetic_content: { patient_name: 'John Smith', test_type: 'Blood Panel' },
    ocr_text: 'LABORATORY REPORT\nPatient: John Smith\nGlucose: 95 mg/dL\nCholesterol: 180 mg/dL',
    extracted_entities: { glucose: 95, cholesterol: 180 },
    training_metadata: { source: 'synthetic', region: 'North America' },
    confidence_score: 0.95,
    language_code: 'en',
    created_at: new Date().toISOString()
  },
  {
    id: '2',
    country: 'India',
    document_type: 'prescription',
    synthetic_content: { patient_name: 'Priya Sharma', medication: 'Metformin' },
    ocr_text: 'PRESCRIPTION\nPatient: Priya Sharma\nMedication: Metformin 500mg\nDosage: Twice daily',
    extracted_entities: { medication: 'Metformin', dosage: '500mg' },
    training_metadata: { source: 'synthetic', region: 'Asia', multilingual: true },
    confidence_score: 0.92,
    language_code: 'en',
    created_at: new Date().toISOString()
  },
  {
    id: '3',
    country: 'Germany',
    document_type: 'medical_report',
    synthetic_content: { patient_name: 'Hans Mueller', diagnosis: 'Hypertension' },
    ocr_text: 'MEDICAL REPORT\nPatient: Hans Mueller\nDiagnosis: Hypertension\nBlood Pressure: 140/90 mmHg',
    extracted_entities: { diagnosis: 'Hypertension', systolic: 140, diastolic: 90 },
    training_metadata: { source: 'synthetic', region: 'Europe', language: 'german' },
    confidence_score: 0.88,
    language_code: 'de',
    created_at: new Date().toISOString()
  },
  {
    id: '4',
    country: 'Brazil',
    document_type: 'discharge_summary',
    synthetic_content: { patient_name: 'Maria Silva', procedure: 'Surgery' },
    ocr_text: 'DISCHARGE SUMMARY\nPatient: Maria Silva\nProcedure: Appendectomy\nRecovery: Normal',
    extracted_entities: { procedure: 'Appendectomy', outcome: 'Normal' },
    training_metadata: { source: 'synthetic', region: 'South America', language: 'portuguese' },
    confidence_score: 0.91,
    language_code: 'pt',
    created_at: new Date().toISOString()
  }
];

export const useSyntheticDocumentTraining = () => {
  const [trainingData, setTrainingData] = useState<SyntheticTrainingData[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const loadTrainingData = async () => {
    setIsLoading(true);
    
    try {
      console.log('Loading synthetic training data...');
      
      // Use sample data since the database table doesn't exist
      const sampleData = createSampleData();
      setTrainingData(sampleData);
      
      console.log('Sample training data loaded:', sampleData.length, 'records');
      
    } catch (error) {
      console.error('Error loading synthetic training data:', error);
      toast({
        title: "Training data unavailable",
        description: "Using sample training data for demonstration",
        variant: "default"
      });
      
      // Fallback to sample data
      const fallbackData = createSampleData();
      setTrainingData(fallbackData);
    } finally {
      setIsLoading(false);
    }
  };

  const generateMoreData = async (country: string, documentType: string) => {
    setIsLoading(true);
    try {
      console.log('Generating more training data for:', country, documentType);
      
      // Create synthetic entry
      const newEntry: SyntheticTrainingData = {
        id: `generated-${Date.now()}`,
        country,
        document_type: documentType,
        synthetic_content: { 
          generated: true, 
          timestamp: new Date().toISOString(),
          country,
          type: documentType
        },
        ocr_text: `Generated synthetic ${documentType} for ${country} - Sample medical text content`,
        extracted_entities: { 
          synthetic: true,
          generated_for: country,
          document_type: documentType
        },
        training_metadata: { 
          generated_by: 'system', 
          country, 
          document_type: documentType,
          timestamp: new Date().toISOString()
        },
        confidence_score: 0.85 + Math.random() * 0.1, // Random confidence between 0.85-0.95
        language_code: 'en',
        created_at: new Date().toISOString()
      };

      // Add to current data
      setTrainingData(prev => [newEntry, ...prev]);

      toast({
        title: "Training data generated",
        description: `New ${documentType} for ${country} has been generated`,
      });

      console.log('Generated new training entry:', newEntry.id);
    } catch (error) {
      console.error('Error generating training data:', error);
      toast({
        title: "Generation failed",
        description: "Failed to generate new training data",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadTrainingData();
  }, []);

  return {
    trainingData,
    isLoading,
    loadTrainingData,
    generateMoreData
  };
};
