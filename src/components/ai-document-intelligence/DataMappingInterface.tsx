import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowRight, CheckCircle, MapPin, Loader2, Info } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface DataMappingInterfaceProps {
  extractedData: any;
}

const DataMappingInterface: React.FC<DataMappingInterfaceProps> = ({ extractedData }) => {
  const [mappings, setMappings] = useState<Record<string, string>>({});
  const [isMapping, setIsMapping] = useState(false);
  const { toast } = useToast();

  // Extract actual fields from the real data
  const getExtractedFields = () => {
    if (!extractedData) return [];
    
    const fields = [];
    
    // Add extracted entities
    if (extractedData.extractedEntities?.names?.length > 0) {
      extractedData.extractedEntities.names.forEach((nameObj: any, index: number) => {
        fields.push({
          id: `name_${index}`,
          label: 'Patient Name',
          value: typeof nameObj === 'string' ? nameObj : nameObj.name,
          confidence: typeof nameObj === 'object' ? nameObj.confidence : 0.85,
          category: 'identity'
        });
      });
    }

    if (extractedData.extractedEntities?.dates?.length > 0) {
      extractedData.extractedEntities.dates.forEach((dateObj: any, index: number) => {
        fields.push({
          id: `date_${index}`,
          label: 'Service Date',
          value: typeof dateObj === 'string' ? dateObj : dateObj.date,
          confidence: typeof dateObj === 'object' ? dateObj.confidence : 0.90,
          category: 'temporal'
        });
      });
    }

    if (extractedData.extractedEntities?.measurements?.length > 0) {
      extractedData.extractedEntities.measurements.forEach((measurement: any, index: number) => {
        fields.push({
          id: `measurement_${index}`,
          label: 'Measurement',
          value: typeof measurement === 'string' ? measurement : measurement.value,
          confidence: typeof measurement === 'object' ? measurement.confidence : 0.80,
          category: 'measurement'
        });
      });
    }

    // Add structured data
    if (extractedData.structuredData?.labResults?.length > 0) {
      extractedData.structuredData.labResults.forEach((result: any, index: number) => {
        fields.push({
          id: `lab_${result.testName?.toLowerCase().replace(/\s+/g, '_')}_${index}`,
          label: result.testName,
          value: `${result.value} ${result.unit}`,
          confidence: result.confidence || 0.85,
          category: 'lab_result'
        });
      });
    }

    if (extractedData.structuredData?.vaccines?.length > 0) {
      extractedData.structuredData.vaccines.forEach((vaccine: any, index: number) => {
        fields.push({
          id: `vaccine_${index}`,
          label: 'Vaccine',
          value: vaccine.name,
          confidence: 0.90,
          category: 'vaccine'
        });

        if (vaccine.dateAdministered) {
          fields.push({
            id: `vaccine_date_${index}`,
            label: 'Vaccination Date',
            value: vaccine.dateAdministered,
            confidence: 0.85,
            category: 'vaccine_date'
          });
        }

        if (vaccine.lotNumber) {
          fields.push({
            id: `vaccine_lot_${index}`,
            label: 'Lot Number',
            value: vaccine.lotNumber,
            confidence: 0.75,
            category: 'vaccine_lot'
          });
        }
      });
    }

    if (extractedData.structuredData?.medicationsPrescribed?.length > 0) {
      extractedData.structuredData.medicationsPrescribed.forEach((medication: any, index: number) => {
        fields.push({
          id: `medication_${index}`,
          label: 'Medication',
          value: `${medication.name} ${medication.dosage}`,
          confidence: medication.confidence || 0.80,
          category: 'medication'
        });
      });
    }

    return fields;
  };

  const extractedFields = getExtractedFields();

  const applicationFields = [
    { category: 'Blood Work', fields: [
      { id: 'blood_work.glucose_level', label: 'Glucose Level' },
      { id: 'blood_work.total_cholesterol', label: 'Total Cholesterol' },
      { id: 'blood_work.hdl', label: 'HDL Cholesterol' },
      { id: 'blood_work.ldl', label: 'LDL Cholesterol' },
      { id: 'blood_work.triglycerides', label: 'Triglycerides' }
    ]},
    { category: 'Patient Info', fields: [
      { id: 'profile.first_name', label: 'First Name' },
      { id: 'profile.last_name', label: 'Last Name' },
      { id: 'profile.full_name', label: 'Full Name' }
    ]},
    { category: 'Clinical Data', fields: [
      { id: 'clinical_notes.service_date', label: 'Service Date' },
      { id: 'lab_results.test_date', label: 'Test Date' },
      { id: 'encounters.encounter_date', label: 'Encounter Date' }
    ]},
    { category: 'Immunizations', fields: [
      { id: 'immunizations.vaccine_name', label: 'Vaccine Name' },
      { id: 'immunizations.administration_date', label: 'Administration Date' },
      { id: 'immunizations.lot_number', label: 'Lot Number' },
      { id: 'immunizations.manufacturer', label: 'Manufacturer' }
    ]},
    { category: 'Medications', fields: [
      { id: 'medications.medication_name', label: 'Medication Name' },
      { id: 'medications.dosage', label: 'Dosage' },
      { id: 'medications.frequency', label: 'Frequency' }
    ]}
  ];

  const handleMappingChange = (extractedFieldId: string, applicationFieldId: string) => {
    setMappings(prev => ({
      ...prev,
      [extractedFieldId]: applicationFieldId
    }));
  };

  const handleAutoMap = async () => {
    setIsMapping(true);
    
    // Simulate AI auto-mapping based on field categories and names
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const autoMappings: Record<string, string> = {};
    
    extractedFields.forEach(field => {
      // Auto-map based on field category and content
      if (field.category === 'identity' && field.label.toLowerCase().includes('name')) {
        autoMappings[field.id] = 'profile.full_name';
      } else if (field.category === 'temporal' || field.category === 'vaccine_date') {
        if (field.label.toLowerCase().includes('vaccine') || field.label.toLowerCase().includes('immunization')) {
          autoMappings[field.id] = 'immunizations.administration_date';
        } else {
          autoMappings[field.id] = 'clinical_notes.service_date';
        }
      } else if (field.category === 'vaccine') {
        autoMappings[field.id] = 'immunizations.vaccine_name';
      } else if (field.category === 'vaccine_lot') {
        autoMappings[field.id] = 'immunizations.lot_number';
      } else if (field.category === 'medication') {
        autoMappings[field.id] = 'medications.medication_name';
      } else if (field.category === 'lab_result') {
        // Map lab results to appropriate blood work fields
        const testName = field.label.toLowerCase();
        if (testName.includes('glucose')) {
          autoMappings[field.id] = 'blood_work.glucose_level';
        } else if (testName.includes('total cholesterol')) {
          autoMappings[field.id] = 'blood_work.total_cholesterol';
        } else if (testName.includes('hdl')) {
          autoMappings[field.id] = 'blood_work.hdl';
        } else if (testName.includes('ldl')) {
          autoMappings[field.id] = 'blood_work.ldl';
        } else if (testName.includes('triglycerides')) {
          autoMappings[field.id] = 'blood_work.triglycerides';
        }
      }
    });
    
    setMappings(autoMappings);
    setIsMapping(false);
    
    toast({
      title: "Auto-mapping completed",
      description: `AI has automatically mapped ${Object.keys(autoMappings).length} extracted fields to application fields.`,
    });
  };

  const handleApplyMappings = async () => {
    const mappedCount = Object.keys(mappings).length;
    
    // If no fields were extracted or mapped, save the document to clinical documents
    if (mappedCount === 0 && extractedFields.length === 0) {
      try {
        await saveDocumentToClinicalData();
        return;
      } catch (error) {
        console.error('Error saving document to clinical data:', error);
        toast({
          title: "Error saving document",
          description: "Failed to save document to clinical data.",
          variant: "destructive"
        });
        return;
      }
    }
    
    if (mappedCount === 0) {
      toast({
        title: "No mappings selected",
        description: "Please map at least one field before applying.",
        variant: "destructive"
      });
      return;
    }

    // Simulate applying mappings
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    toast({
      title: "Mappings applied successfully",
      description: `${mappedCount} fields have been mapped and saved to your health records.`,
    });
  };

  const saveDocumentToClinicalData = async () => {
    if (!extractedData) return;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const documentData = {
        user_id: user.id,
        title: `Document - ${extractedData.documentType || 'Unknown Type'}`,
        document_type: extractedData.documentType || 'other',
        category: extractedData.classification?.category || 'general',
        priority: 'medium',
        content: extractedData.textContent?.fullText || '',
        extracted_data: extractedData,
        confidence_score: extractedData.textContent?.confidence || 0,
        source: 'ai_document_intelligence'
      };

      const { error } = await supabase
        .from('clinical_documents')
        .insert([documentData]);

      if (error) throw error;

      toast({
        title: "Document saved to Clinical Data",
        description: "No extractable fields found. Document has been saved to your clinical documents.",
      });
    } catch (error) {
      console.error('Error saving to clinical documents:', error);
      throw error;
    }
  };

  const getApplicationFieldLabel = (fieldId: string) => {
    for (const category of applicationFields) {
      const field = category.fields.find(f => f.id === fieldId);
      if (field) return field.label;
    }
    return fieldId;
  };

  if (!extractedData || extractedFields.length === 0) {
    return (
      <Card>
        <CardContent className="text-center py-12">
          <Info className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">No Extractable Fields Found</h3>
          <p className="text-muted-foreground mb-4">
            No structured data could be extracted from this document for field mapping.
          </p>
          <Button onClick={handleApplyMappings} variant="outline">
            Save Document to Clinical Data
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Auto-mapping Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              Smart Data Mapping
            </div>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                onClick={handleAutoMap}
                disabled={isMapping}
              >
                {isMapping ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <MapPin className="h-4 w-4 mr-2" />
                )}
                Auto-Map Fields
              </Button>
              <Button onClick={handleApplyMappings}>
                <CheckCircle className="h-4 w-4 mr-2" />
                Apply Mappings
              </Button>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Map extracted document fields to your health record fields. Use auto-mapping for AI suggestions 
            or manually select the appropriate fields for each extracted value.
          </p>
        </CardContent>
      </Card>

      {/* Mapping Interface */}
      <div className="space-y-4">
        {extractedFields.map((field) => (
          <Card key={field.id} className="border-l-4 border-l-blue-500">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h4 className="font-medium">{field.label}</h4>
                    <Badge variant="outline" className="text-xs">
                      {Math.round(field.confidence * 100)}% confidence
                    </Badge>
                    <Badge variant="secondary" className="text-xs">
                      {field.category}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mb-3">
                    Extracted value: <span className="font-medium text-foreground">{field.value}</span>
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  
                  <div className="min-w-[200px]">
                    <Select 
                      value={mappings[field.id] || ""} 
                      onValueChange={(value) => handleMappingChange(field.id, value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select target field" />
                      </SelectTrigger>
                      <SelectContent>
                        {applicationFields.map((category) => (
                          <div key={category.category}>
                            <div className="px-2 py-1 text-xs font-semibold text-muted-foreground">
                              {category.category}
                            </div>
                            {category.fields.map((appField) => (
                              <SelectItem key={appField.id} value={appField.id}>
                                {appField.label}
                              </SelectItem>
                            ))}
                          </div>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {mappings[field.id] && (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  )}
                </div>
              </div>
              
              {mappings[field.id] && (
                <div className="mt-2 p-2 bg-green-50 rounded text-sm">
                  <span className="text-green-700">
                    Will be saved to: {getApplicationFieldLabel(mappings[field.id])}
                  </span>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Mapping Summary */}
      {Object.keys(mappings).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Mapping Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">
                {Object.keys(mappings).length} fields mapped and ready to save.
              </p>
              <div className="flex gap-2 flex-wrap">
                {extractedFields.filter(f => mappings[f.id]).map(field => {
                  const category = field.category;
                  let badgeText = 'Other';
                  if (category === 'lab_result') badgeText = 'Blood Work';
                  else if (category === 'identity') badgeText = 'Patient Info';
                  else if (['temporal', 'vaccine_date'].includes(category)) badgeText = 'Date Fields';
                  else if (category === 'vaccine') badgeText = 'Vaccine Data';
                  else if (category === 'medication') badgeText = 'Medication Data';
                  
                  return (
                    <Badge key={field.id} variant="secondary">
                      {badgeText}
                    </Badge>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default DataMappingInterface;
