
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Brain, FileText, Globe, Plus, Eye, Download } from 'lucide-react';
import { useSyntheticDocumentTraining } from '@/hooks/useSyntheticDocumentTraining';

const countries = [
  'United States', 'Canada', 'United Kingdom', 'India', 
  'Malaysia', 'Singapore', 'Indonesia', 'China'
];

const documentTypes = [
  'lab_report', 'prescription', 'medical_record', 'imaging_report',
  'vaccination_record', 'discharge_summary', 'consultation_notes'
];

const MLTrainingTab: React.FC = () => {
  const { trainingData, isLoading, generateMoreData } = useSyntheticDocumentTraining();
  const [selectedCountry, setSelectedCountry] = useState<string>('');
  const [selectedDocType, setSelectedDocType] = useState<string>('');
  const [viewingData, setViewingData] = useState<any>(null);

  const getCountryFlag = (country: string) => {
    const flags: { [key: string]: string } = {
      'United States': '🇺🇸',
      'Canada': '🇨🇦',
      'United Kingdom': '🇬🇧',
      'India': '🇮🇳',
      'Malaysia': '🇲🇾',
      'Singapore': '🇸🇬',
      'Indonesia': '🇮🇩',
      'China': '🇨🇳'
    };
    return flags[country] || '🌍';
  };

  const getDocumentTypeLabel = (type: string) => {
    const labels: { [key: string]: string } = {
      'lab_report': 'Lab Report',
      'prescription': 'Prescription',
      'medical_record': 'Medical Record',
      'imaging_report': 'Imaging Report',
      'vaccination_record': 'Vaccination Record',
      'discharge_summary': 'Discharge Summary',
      'consultation_notes': 'Consultation Notes'
    };
    return labels[type] || type;
  };

  const handleGenerateData = async () => {
    if (selectedCountry && selectedDocType) {
      await generateMoreData(selectedCountry, selectedDocType);
      setSelectedCountry('');
      setSelectedDocType('');
    }
  };

  const groupedData = trainingData.reduce((acc, item) => {
    const key = item.country;
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {} as { [key: string]: typeof trainingData });

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-purple-500" />
            ML Training Data - Synthetic Medical Reports
          </CardTitle>
          <CardDescription>
            Synthetic medical reports from 8 countries for training OCR and document processing models.
            Real reports will be added when available for enhanced training accuracy.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">{trainingData.length}</div>
              <div className="text-sm text-blue-700">Total Documents</div>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <div className="text-2xl font-bold text-green-600">{Object.keys(groupedData).length}</div>
              <div className="text-sm text-green-700">Countries</div>
            </div>
            <div className="text-center p-4 bg-purple-50 rounded-lg">
              <div className="text-2xl font-bold text-purple-600">
                {new Set(trainingData.map(d => d.document_type)).size}
              </div>
              <div className="text-sm text-purple-700">Document Types</div>
            </div>
            <div className="text-center p-4 bg-orange-50 rounded-lg">
              <div className="text-2xl font-bold text-orange-600">
                {trainingData.filter(d => d.training_metadata?.has_multilingual).length}
              </div>
              <div className="text-sm text-orange-700">Multilingual</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Generate New Data */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5 text-green-500" />
            Generate Synthetic Training Data
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 items-end">
            <div className="flex-1">
              <label className="text-sm font-medium mb-2 block">Country</label>
              <Select value={selectedCountry} onValueChange={setSelectedCountry}>
                <SelectTrigger>
                  <SelectValue placeholder="Select country" />
                </SelectTrigger>
                <SelectContent>
                  {countries.map(country => (
                    <SelectItem key={country} value={country}>
                      {getCountryFlag(country)} {country}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex-1">
              <label className="text-sm font-medium mb-2 block">Document Type</label>
              <Select value={selectedDocType} onValueChange={setSelectedDocType}>
                <SelectTrigger>
                  <SelectValue placeholder="Select document type" />
                </SelectTrigger>
                <SelectContent>
                  {documentTypes.map(type => (
                    <SelectItem key={type} value={type}>
                      {getDocumentTypeLabel(type)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button 
              onClick={handleGenerateData}
              disabled={!selectedCountry || !selectedDocType || isLoading}
              className="bg-green-500 hover:bg-green-600"
            >
              <Plus className="h-4 w-4 mr-2" />
              Generate
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Training Data by Country */}
      <div className="space-y-4">
        {Object.entries(groupedData).map(([country, data]) => (
          <Card key={country}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="h-5 w-5" />
                <span className="text-2xl">{getCountryFlag(country)}</span>
                {country}
                <Badge variant="secondary">{data.length} documents</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3">
                {data.map((item) => (
                  <div key={item.id} className="border rounded-lg p-4 hover:bg-gray-50">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <FileText className="h-4 w-4 text-blue-500" />
                        <div>
                          <div className="font-medium">{getDocumentTypeLabel(item.document_type)}</div>
                          <div className="text-sm text-gray-500">
                            Confidence: {Math.round((item.confidence_score || 0) * 100)}% • 
                            Language: {item.language_code?.toUpperCase()}
                            {item.training_metadata?.has_multilingual && (
                              <Badge variant="outline" className="ml-2">Multilingual</Badge>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => setViewingData(item)}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Button>
                        <Button variant="outline" size="sm">
                          <Download className="h-4 w-4 mr-1" />
                          Export
                        </Button>
                      </div>
                    </div>
                    {item.training_metadata?.source_hospital && (
                      <div className="mt-2 text-sm text-gray-600">
                        Source: {item.training_metadata.source_hospital} • 
                        Region: {item.training_metadata.region}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* View Data Modal */}
      {viewingData && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <Card className="max-w-4xl w-full max-h-[80vh] overflow-y-auto">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>{getCountryFlag(viewingData.country)} {getDocumentTypeLabel(viewingData.document_type)}</span>
                <Button variant="outline" onClick={() => setViewingData(null)}>Close</Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-medium mb-2">OCR Text:</h4>
                <div className="bg-gray-50 p-3 rounded font-mono text-sm whitespace-pre-wrap">
                  {viewingData.ocr_text}
                </div>
              </div>
              <div>
                <h4 className="font-medium mb-2">Extracted Entities:</h4>
                <pre className="bg-gray-50 p-3 rounded text-sm overflow-x-auto">
                  {JSON.stringify(viewingData.extracted_entities, null, 2)}
                </pre>
              </div>
              <div>
                <h4 className="font-medium mb-2">Training Metadata:</h4>
                <pre className="bg-gray-50 p-3 rounded text-sm overflow-x-auto">
                  {JSON.stringify(viewingData.training_metadata, null, 2)}
                </pre>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default MLTrainingTab;
