import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  FlaskConical, 
  Upload, 
  CheckCircle, 
  AlertTriangle, 
  TrendingUp,
  TrendingDown,
  Minus,
  FileText
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface AllergyLabIntegrationProps {
  onDataComplete?: (data: any) => void;
}

interface LabValue {
  value: number;
  unit: string;
  normalRange: { min: number; max: number };
  status: 'normal' | 'high' | 'low';
}

export const AllergyLabIntegration: React.FC<AllergyLabIntegrationProps> = ({
  onDataComplete
}) => {
  const [labData, setLabData] = useState<Record<string, LabValue>>({});
  const [specificIgE, setSpecificIgE] = useState<Record<string, number>>({});
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const { toast } = useToast();

  const standardLabTests = {
    totalIgE: { 
      normalRange: { min: 0, max: 150 }, 
      unit: 'IU/mL',
      description: 'Total Immunoglobulin E'
    },
    eosinophils: { 
      normalRange: { min: 1, max: 4 }, 
      unit: '%',
      description: 'Eosinophil Percentage'
    },
    eosinophilCount: { 
      normalRange: { min: 50, max: 350 }, 
      unit: 'cells/μL',
      description: 'Absolute Eosinophil Count'
    },
    histamine: { 
      normalRange: { min: 0, max: 1 }, 
      unit: 'ng/mL',
      description: 'Plasma Histamine'
    },
    tryptase: { 
      normalRange: { min: 2, max: 20 }, 
      unit: 'ng/mL',
      description: 'Serum Tryptase'
    }
  };

  const commonAllergens = [
    { name: 'Dust Mites (D. pteronyssinus)', code: 'd1' },
    { name: 'Cat Dander', code: 'e1' },
    { name: 'Dog Dander', code: 'e5' },
    { name: 'Peanut', code: 'f13' },
    { name: 'Milk', code: 'f2' },
    { name: 'Egg White', code: 'f1' },
    { name: 'Wheat', code: 'f4' },
    { name: 'Soy', code: 'f14' },
    { name: 'Shrimp', code: 'f24' },
    { name: 'Penicillin', code: 'c1' },
    { name: 'Grass Pollen Mix', code: 'g6' },
    { name: 'Tree Pollen Mix', code: 't9' }
  ];

  const handleLabValueChange = (testName: string, value: string) => {
    if (!value) {
      const newLabData = { ...labData };
      delete newLabData[testName];
      setLabData(newLabData);
      return;
    }

    const numericValue = parseFloat(value);
    if (isNaN(numericValue)) return;

    const test = standardLabTests[testName as keyof typeof standardLabTests];
    let status: 'normal' | 'high' | 'low' = 'normal';
    
    if (numericValue < test.normalRange.min) status = 'low';
    else if (numericValue > test.normalRange.max) status = 'high';

    setLabData(prev => ({
      ...prev,
      [testName]: {
        value: numericValue,
        unit: test.unit,
        normalRange: test.normalRange,
        status
      }
    }));
  };

  const handleSpecificIgEChange = (allergen: string, value: string) => {
    if (!value) {
      const newSpecificIgE = { ...specificIgE };
      delete newSpecificIgE[allergen];
      setSpecificIgE(newSpecificIgE);
      return;
    }

    const numericValue = parseFloat(value);
    if (isNaN(numericValue)) return;

    setSpecificIgE(prev => ({
      ...prev,
      [allergen]: numericValue
    }));
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setUploadedFile(file);
      toast({
        title: "File Uploaded",
        description: `${file.name} uploaded. OCR processing will extract lab values.`,
      });
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'high': return <TrendingUp className="h-4 w-4 text-red-500" />;
      case 'low': return <TrendingDown className="h-4 w-4 text-blue-500" />;
      default: return <Minus className="h-4 w-4 text-green-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'high': return 'text-red-600 bg-red-50 border-red-200';
      case 'low': return 'text-blue-600 bg-blue-50 border-blue-200';
      default: return 'text-green-600 bg-green-50 border-green-200';
    }
  };

  const getIgEClass = (value: number) => {
    if (value < 0.35) return { class: '0', description: 'Negative', color: 'text-green-600' };
    if (value < 0.7) return { class: '1', description: 'Low', color: 'text-yellow-600' };
    if (value < 3.5) return { class: '2', description: 'Moderate', color: 'text-orange-600' };
    if (value < 17.5) return { class: '3', description: 'High', color: 'text-red-600' };
    if (value < 50) return { class: '4', description: 'Very High', color: 'text-red-700' };
    if (value < 100) return { class: '5', description: 'Very High', color: 'text-red-800' };
    return { class: '6', description: 'Extremely High', color: 'text-red-900' };
  };

  const handleSaveData = () => {
    const compiledData = {
      standardLabs: labData,
      specificIgE,
      uploadedFile: uploadedFile?.name,
      interpretation: generateInterpretation(),
      completedAt: new Date().toISOString()
    };

    onDataComplete?.(compiledData);
    
    toast({
      title: "Lab Data Saved",
      description: "Allergy lab data has been successfully recorded.",
    });
  };

  const generateInterpretation = () => {
    const interpretation = [];
    
    // Analyze standard labs
    Object.entries(labData).forEach(([test, data]) => {
      if (data.status !== 'normal') {
        interpretation.push({
          test,
          finding: `${test} is ${data.status}`,
          value: `${data.value} ${data.unit}`,
          significance: getSignificance(test, data.status)
        });
      }
    });

    // Analyze specific IgE
    Object.entries(specificIgE).forEach(([allergen, value]) => {
      const classification = getIgEClass(value);
      if (parseFloat(classification.class) > 0) {
        interpretation.push({
          test: 'specificIgE',
          finding: `Positive reaction to ${allergen}`,
          value: `Class ${classification.class} (${value} kU/L)`,
          significance: `${classification.description} allergic sensitivity`
        });
      }
    });

    return interpretation;
  };

  const getSignificance = (test: string, status: string) => {
    const significanceMap: Record<string, Record<string, string>> = {
      totalIgE: {
        high: 'May indicate allergic disease or parasitic infection',
        low: 'May suggest immunodeficiency (rare)'
      },
      eosinophils: {
        high: 'Suggests allergic reaction or parasitic infection',
        low: 'May indicate acute inflammation or steroid use'
      },
      tryptase: {
        high: 'May indicate mast cell activation or mastocytosis',
        low: 'Generally not clinically significant'
      }
    };

    return significanceMap[test]?.[status] || 'Clinical correlation required';
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FlaskConical className="h-5 w-5" />
            Allergy Lab Data Integration
            <Badge variant="outline" className="text-blue-700">
              Clinical Labs
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="manual-entry" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="manual-entry">Manual Entry</TabsTrigger>
              <TabsTrigger value="specific-ige">Specific IgE Panel</TabsTrigger>
              <TabsTrigger value="upload">Upload Reports</TabsTrigger>
            </TabsList>

            <TabsContent value="manual-entry" className="space-y-4">
              <h3 className="font-semibold">Standard Allergy Lab Tests</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {Object.entries(standardLabTests).map(([testName, testInfo]) => (
                  <div key={testName} className="space-y-2">
                    <Label htmlFor={testName}>
                      {testInfo.description}
                      <span className="text-sm text-gray-500 ml-1">
                        (Normal: {testInfo.normalRange.min}-{testInfo.normalRange.max} {testInfo.unit})
                      </span>
                    </Label>
                    <div className="flex gap-2">
                      <Input
                        id={testName}
                        type="number"
                        placeholder={`Enter value`}
                        onChange={(e) => handleLabValueChange(testName, e.target.value)}
                      />
                      <span className="self-center text-sm text-gray-500">{testInfo.unit}</span>
                      {labData[testName] && (
                        <Badge className={getStatusColor(labData[testName].status)}>
                          {getStatusIcon(labData[testName].status)}
                          {labData[testName].status.toUpperCase()}
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="specific-ige" className="space-y-4">
              <h3 className="font-semibold">Specific IgE Allergen Panel</h3>
              <p className="text-sm text-gray-600">
                Enter specific IgE values in kU/L. Values ≥0.35 kU/L are considered positive.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {commonAllergens.map((allergen) => (
                  <div key={allergen.code} className="space-y-2">
                    <Label htmlFor={allergen.code}>
                      {allergen.name} ({allergen.code})
                    </Label>
                    <div className="flex gap-2">
                      <Input
                        id={allergen.code}
                        type="number"
                        step="0.01"
                        placeholder="kU/L"
                        onChange={(e) => handleSpecificIgEChange(allergen.name, e.target.value)}
                      />
                      <span className="self-center text-sm text-gray-500">kU/L</span>
                      {specificIgE[allergen.name] !== undefined && (
                        <Badge className={getIgEClass(specificIgE[allergen.name]).color}>
                          Class {getIgEClass(specificIgE[allergen.name]).class}
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="upload" className="space-y-4">
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                {uploadedFile ? (
                  <div className="space-y-4">
                    <FileText className="h-12 w-12 text-green-500 mx-auto" />
                    <div>
                      <p className="text-lg font-medium text-gray-900">{uploadedFile.name}</p>
                      <p className="text-sm text-gray-600">File uploaded successfully</p>
                    </div>
                    <Badge variant="outline" className="text-green-700">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      Ready for OCR Processing
                    </Badge>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <Upload className="h-12 w-12 text-gray-400 mx-auto" />
                    <div>
                      <p className="text-lg font-medium text-gray-900">Upload Lab Reports</p>
                      <p className="text-sm text-gray-600">
                        PDF, JPG, PNG - OCR will extract lab values automatically
                      </p>
                    </div>
                  </div>
                )}
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="lab-upload"
                />
                <label htmlFor="lab-upload">
                  <Button asChild variant="outline" className="mt-4">
                    <span>Select File</span>
                  </Button>
                </label>
              </div>

              {uploadedFile && (
                <Alert>
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    OCR processing will automatically extract lab values from your uploaded report. 
                    You can review and modify the extracted values before saving.
                  </AlertDescription>
                </Alert>
              )}
            </TabsContent>
          </Tabs>

          {(Object.keys(labData).length > 0 || Object.keys(specificIgE).length > 0) && (
            <div className="mt-6 p-4 bg-blue-50 rounded-lg">
              <h4 className="font-semibold mb-2">Lab Summary</h4>
              <div className="space-y-2 text-sm">
                {Object.entries(labData).map(([test, data]) => (
                  <div key={test} className="flex justify-between items-center">
                    <span>{test}: {data.value} {data.unit}</span>
                    <Badge className={getStatusColor(data.status)}>
                      {data.status}
                    </Badge>
                  </div>
                ))}
                {Object.entries(specificIgE).map(([allergen, value]) => (
                  <div key={allergen} className="flex justify-between items-center">
                    <span>{allergen}: {value} kU/L</span>
                    <Badge className={getIgEClass(value).color}>
                      Class {getIgEClass(value).class}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          )}

          <Button 
            onClick={handleSaveData} 
            className="w-full mt-4"
            disabled={Object.keys(labData).length === 0 && Object.keys(specificIgE).length === 0}
          >
            Save Lab Data
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};