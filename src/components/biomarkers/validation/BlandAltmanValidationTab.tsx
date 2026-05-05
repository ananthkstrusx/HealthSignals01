import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle, Activity, TrendingUp, BarChart3 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useBiomarkerReadings } from '@/hooks/biomarkers/useBiomarkerReadings';
import { VALIDATION_BIOMARKERS } from '@/data/validationBiomarkers';
import { useBlandAltmanValidation } from '@/hooks/useBlandAltmanValidation';
import { calculateBlandAltmanMetrics } from '@/utils/blandAltmanCalculations';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

const BlandAltmanValidationTab: React.FC = () => {
  const { user } = useAuth();
  const { historicalReadings, isLoading } = useBiomarkerReadings(user?.id);
  const { validations, saveValidation, fetchValidations } = useBlandAltmanValidation(user?.id);
  const [selectedBiomarker, setSelectedBiomarker] = useState<string | null>(null);
  const [validationResults, setValidationResults] = useState<any>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [predictionValues, setPredictionValues] = useState<string>('');
  const [referenceValues, setReferenceValues] = useState<string>('');

  useEffect(() => {
    if (user?.id) {
      fetchValidations();
    }
  }, [user?.id, fetchValidations]);

  const handleValidation = useCallback(async () => {
    if (!selectedBiomarker) {
      alert('Please select a biomarker for validation.');
      return;
    }

    setIsValidating(true);
    try {
      const biomarkerInfo = VALIDATION_BIOMARKERS.find(b => b.name === selectedBiomarker);

      const predictions = predictionValues.split(',').map(Number).filter(num => !isNaN(num));
      const references = referenceValues.split(',').map(Number).filter(num => !isNaN(num));

      if (predictions.length !== references.length || predictions.length === 0) {
        alert('Prediction and reference values must be the same length and contain valid numbers.');
        return;
      }

      // Handle ALL biomarkers validation
      if (selectedBiomarker === 'ALL') {
        const allResults = [];
        
        // Validate each biomarker individually
        for (const biomarker of VALIDATION_BIOMARKERS.filter(b => b.name !== 'ALL')) {
          const result = await saveValidation(
            biomarker.name,
            predictions,
            references,
            biomarker.prompt
          );
          if (result) {
            allResults.push({ biomarker: biomarker.name, ...result });
          }
        }
        
        // Save a summary validation for ALL
        const results = await saveValidation(
          selectedBiomarker,
          predictions,
          references,
          biomarkerInfo?.prompt
        );

        setValidationResults({ ...results, allResults });
      } else {
        const results = await saveValidation(
          selectedBiomarker,
          predictions,
          references,
          biomarkerInfo?.prompt
        );

        setValidationResults(results);
      }
    } catch (error) {
      console.error('Validation error:', error);
      alert('Failed to perform validation. Please check the console for details.');
    } finally {
      setIsValidating(false);
    }
  }, [selectedBiomarker, predictionValues, referenceValues, saveValidation]);

  const renderValidationResults = () => {
    if (!validationResults) return null;

    return (
      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Validation Results for {selectedBiomarker}</CardTitle>
        </CardHeader>
        <CardContent>
          {selectedBiomarker === 'ALL' && validationResults.allResults ? (
            <div className="space-y-4">
              <div className="mb-4 p-4 bg-primary/5 rounded-lg">
                <h4 className="font-semibold mb-2">Overall Summary</h4>
                <p>Mean Difference: {validationResults.mean_difference.toFixed(2)}</p>
                <p>Standard Deviation of Difference: {validationResults.std_difference.toFixed(2)}</p>
                <p>Upper Limit of Agreement: {validationResults.upper_loa.toFixed(2)}</p>
                <p>Lower Limit of Agreement: {validationResults.lower_loa.toFixed(2)}</p>
                <p>Correlation Coefficient: {validationResults.correlation_coefficient.toFixed(2)}</p>
                <p>Total Biomarkers Validated: {validationResults.allResults.length}</p>
              </div>
              
              <h4 className="font-semibold">Individual Biomarker Results:</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {validationResults.allResults.map((result: any, index: number) => (
                  <div key={index} className="p-3 border rounded-md bg-background">
                    <h5 className="font-medium mb-2">{result.biomarker}</h5>
                    <div className="text-sm space-y-1">
                      <p>Mean Diff: {result.mean_difference.toFixed(2)}</p>
                      <p>Upper LOA: {result.upper_loa.toFixed(2)}</p>
                      <p>Lower LOA: {result.lower_loa.toFixed(2)}</p>
                      <p>Correlation: {result.correlation_coefficient.toFixed(2)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div>
              <p>Mean Difference: {validationResults.mean_difference.toFixed(2)}</p>
              <p>Standard Deviation of Difference: {validationResults.std_difference.toFixed(2)}</p>
              <p>Upper Limit of Agreement: {validationResults.upper_loa.toFixed(2)}</p>
              <p>Lower Limit of Agreement: {validationResults.lower_loa.toFixed(2)}</p>
              <p>Correlation Coefficient: {validationResults.correlation_coefficient.toFixed(2)}</p>
              <p>Sample Size: {validationResults.sample_size}</p>
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  return (
    <div>
      <Card>
        <CardHeader>
          <CardTitle>Bland-Altman Validation</CardTitle>
        </CardHeader>
        <CardContent>
          <p>Select a biomarker to perform Bland-Altman validation against historical readings.</p>

          <div className="grid gap-4 py-4">
            <Label htmlFor="biomarker">Biomarker</Label>
            <select
              id="biomarker"
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              value={selectedBiomarker || ''}
              onChange={(e) => setSelectedBiomarker(e.target.value)}
            >
              <option value="">Select a biomarker</option>
              {VALIDATION_BIOMARKERS.map((biomarker) => (
                <option key={biomarker.name} value={biomarker.name}>
                  {biomarker.name} ({biomarker.emoji})
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-4 py-4">
            <Label htmlFor="predictionValues">Prediction Values (comma-separated)</Label>
            <Input
              type="text"
              id="predictionValues"
              placeholder="e.g., 72, 73, 74, 75"
              value={predictionValues}
              onChange={(e) => setPredictionValues(e.target.value)}
            />
          </div>

          <div className="grid gap-4 py-4">
            <Label htmlFor="referenceValues">Reference Values (comma-separated)</Label>
            <Input
              type="text"
              id="referenceValues"
              placeholder="e.g., 70, 72, 73, 74"
              value={referenceValues}
              onChange={(e) => setReferenceValues(e.target.value)}
            />
          </div>

          <Button onClick={handleValidation} disabled={isValidating}>
            {isValidating ? (
              <>
                <Activity className="mr-2 h-4 w-4 animate-spin" />
                Validating...
              </>
            ) : (
              'Validate'
            )}
          </Button>

          {renderValidationResults()}
        </CardContent>
      </Card>

      {validations.length > 0 && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Past Validations</CardTitle>
          </CardHeader>
          <CardContent>
            {validations.map((validation) => (
              <div key={validation.id} className="mb-4 p-4 border rounded-md">
                <p>Biomarker: {validation.biomarker_name}</p>
                <p>Validation Date: {new Date(validation.validation_date).toLocaleDateString()}</p>
                <p>Mean Difference: {validation.mean_difference.toFixed(2)}</p>
                <p>Upper LOA: {validation.upper_loa.toFixed(2)}</p>
                <p>Lower LOA: {validation.lower_loa.toFixed(2)}</p>
                <p>Sample Size: {validation.sample_size}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default BlandAltmanValidationTab;
