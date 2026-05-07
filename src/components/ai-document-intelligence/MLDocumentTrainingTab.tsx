
import React, { memo,  useState  } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { FileText, Download, Plus, RefreshCw, Globe } from 'lucide-react';
import { useSyntheticDocumentTraining } from '@/hooks/useSyntheticDocumentTraining';

const MLDocumentTrainingTab = () => {
  const { trainingData, isLoading, loadTrainingData, generateMoreData } = useSyntheticDocumentTraining();
  const [selectedCountry, setSelectedCountry] = useState('');
  const [selectedDocumentType, setSelectedDocumentType] = useState('');

  const countries = [
    { value: 'United States', label: 'United States', flag: '🇺🇸' },
    { value: 'Canada', label: 'Canada', flag: '🇨🇦' },
    { value: 'United Kingdom', label: 'United Kingdom', flag: '🇬🇧' },
    { value: 'India', label: 'India', flag: '🇮🇳' },
    { value: 'Malaysia', label: 'Malaysia', flag: '🇲🇾' },
    { value: 'Singapore', label: 'Singapore', flag: '🇸🇬' },
    { value: 'Indonesia', label: 'Indonesia', flag: '🇮🇩' },
    { value: 'China', label: 'China', flag: '🇨🇳' }
  ];

  const documentTypes = [
    { value: 'lab_report', label: 'Lab Report' },
    { value: 'prescription', label: 'Prescription' },
    { value: 'medical_record', label: 'Medical Record' },
    { value: 'imaging_report', label: 'Imaging Report' },
    { value: 'vaccination_record', label: 'Vaccination Record' },
    { value: 'discharge_summary', label: 'Discharge Summary' },
    { value: 'consultation_notes', label: 'Consultation Notes' }
  ];

  const handleGenerateData = async () => {
    if (!selectedCountry || !selectedDocumentType) return;
    
    await generateMoreData(selectedCountry, selectedDocumentType);
    setSelectedCountry('');
    setSelectedDocumentType('');
  };

  const groupedData = trainingData.reduce((acc, item) => {
    const key = item.country;
    if (!acc[key]) {
      acc[key] = [];
    }
    acc[key].push(item);
    return acc;
  }, {} as Record<string, typeof trainingData>);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="p-2 bg-blue-100 rounded-lg">
          <Globe className="h-6 w-6 text-blue-600" />
        </div>
        <div>
          <h2 className="text-2xl font-bold">ML Document Training</h2>
          <p className="text-muted-foreground">
            Synthetic medical documents from multiple countries for training AI models
          </p>
        </div>
      </div>

      {/* Data Generation Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5" />
            Generate Training Data
          </CardTitle>
          <CardDescription>
            Create synthetic document data for specific countries and document types
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Country/Region</label>
              <Select value={selectedCountry} onValueChange={setSelectedCountry}>
                <SelectTrigger>
                  <SelectValue placeholder="Select country" />
                </SelectTrigger>
                <SelectContent>
                  {countries.map((country) => (
                    <SelectItem key={country.value} value={country.value}>
                      <div className="flex items-center gap-2">
                        <span>{country.flag}</span>
                        {country.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Document Type</label>
              <Select value={selectedDocumentType} onValueChange={setSelectedDocumentType}>
                <SelectTrigger>
                  <SelectValue placeholder="Select document type" />
                </SelectTrigger>
                <SelectContent>
                  {documentTypes.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex gap-2">
            <Button 
              onClick={handleGenerateData}
              disabled={!selectedCountry || !selectedDocumentType || isLoading}
              className="flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Generate Synthetic Document
            </Button>
            <Button 
              variant="outline" 
              onClick={loadTrainingData}
              disabled={isLoading}
              className="flex items-center gap-2"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Training Data by Country */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Object.entries(groupedData).map(([country, items]) => {
          const countryObj = countries.find(c => c.value === country);
          
          return (
            <Card key={country}>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <span className="text-2xl">{countryObj?.flag}</span>
                  {countryObj?.label || country}
                </CardTitle>
                <CardDescription>
                  Training documents from {country}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Total Documents</span>
                    <Badge variant="secondary">{items.length}</Badge>
                  </div>
                  
                  <div className="space-y-2">
                    <span className="text-sm font-medium">Document Types:</span>
                    <div className="flex flex-wrap gap-1">
                      {[...new Set(items.map(item => item.document_type))].map(docType => (
                        <Badge key={docType} variant="outline" className="text-xs">
                          {docType.replace('_', ' ')}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Avg Confidence</span>
                    <span className="text-sm font-medium">
                      {Math.round(items.reduce((acc, item) => acc + item.confidence_score, 0) / items.length * 100)}%
                    </span>
                  </div>

                  {items.some(item => item.training_metadata?.has_multilingual) && (
                    <div className="flex items-center gap-1 text-xs text-blue-600">
                      <Globe className="h-3 w-3" />
                      Multilingual Support
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Recent Training Data */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Recent Training Documents
          </CardTitle>
          <CardDescription>
            Latest synthetic documents generated for training
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {trainingData.slice(0, 5).map((item) => {
              const countryObj = countries.find(c => c.value === item.country);
              const docTypeObj = documentTypes.find(d => d.value === item.document_type);
              
              return (
                <div key={item.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <span className="text-lg">{countryObj?.flag}</span>
                    <div>
                      <div className="font-medium">{docTypeObj?.label}</div>
                      <div className="text-sm text-muted-foreground">
                        {countryObj?.label} • {item.language_code?.toUpperCase()}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">
                      {Math.round(item.confidence_score * 100)}% confidence
                    </Badge>
                    <span className="text-sm text-muted-foreground">
                      {new Date(item.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Data Statistics */}
      <Card>
        <CardHeader>
          <CardTitle>Training Data Statistics</CardTitle>
          <CardDescription>
            Overview of synthetic document training data distribution
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{trainingData.length}</div>
              <div className="text-sm text-muted-foreground">Total Documents</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {[...new Set(trainingData.map(d => d.country))].length}
              </div>
              <div className="text-sm text-muted-foreground">Countries</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">
                {[...new Set(trainingData.map(d => d.document_type))].length}
              </div>
              <div className="text-sm text-muted-foreground">Document Types</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">
                {trainingData.filter(d => d.training_metadata?.has_multilingual).length}
              </div>
              <div className="text-sm text-muted-foreground">Multilingual</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default MLDocumentTrainingTab;
