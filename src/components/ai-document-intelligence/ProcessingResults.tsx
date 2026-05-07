
import React, { memo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { FileCheck, Brain, AlertCircle, TrendingUp } from 'lucide-react';

interface ProcessingResultsProps {
  extractedData: any;
  isLoading: boolean;
}

const ProcessingResults = ({ extractedData, isLoading }: ProcessingResultsProps) => {
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5 animate-pulse" />
            Processing Document...
          </CardTitle>
          <CardDescription>AI analysis in progress</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            <div className="h-32 bg-gray-200 rounded"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!extractedData) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-muted-foreground" />
            No Results Yet
          </CardTitle>
          <CardDescription>Upload and process a document to see results here</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  // Ensure confidence is displayed as percentage (multiply by 100 if it's a decimal)
  const displayConfidence = (confidence: number) => {
    if (confidence <= 1) {
      return Math.round(confidence * 100);
    }
    return Math.round(confidence);
  };

  return (
    <div className="space-y-6">
      {/* Confidence Score */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-green-500" />
            Analysis Confidence
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-green-600">
            {extractedData.textContent?.confidence ? 
              `${displayConfidence(extractedData.textContent.confidence)}%` : 
              'N/A'
            }
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            AI confidence in text extraction and analysis
          </p>
        </CardContent>
      </Card>

      {/* Document Type & Classification */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileCheck className="h-5 w-5" />
            Document Classification
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2">
            <span className="font-medium">Type:</span>
            <Badge variant="secondary">{extractedData.documentType}</Badge>
          </div>
          
          {/* Document Statistics */}
          <div className="grid grid-cols-3 gap-4 p-4 bg-muted/50 rounded-lg">
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">
                {extractedData.actualCounts?.pages || extractedData.textContent?.pages || 1}
              </div>
              <div className="text-xs text-muted-foreground">Pages</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">
                {extractedData.actualCounts?.words || extractedData.textContent?.words || 0}
              </div>
              <div className="text-xs text-muted-foreground">Words</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">
                {extractedData.actualCounts?.clinicalTerms || extractedData.clinicalTerms?.length || 0}
              </div>
              <div className="text-xs text-muted-foreground">Clinical Terms</div>
            </div>
          </div>
          
          {extractedData.clinicalTerms && extractedData.clinicalTerms.length > 0 && (
            <div>
              <span className="font-medium">Clinical Terms:</span>
              <div className="flex flex-wrap gap-2 mt-2">
                {extractedData.clinicalTerms.slice(0, 10).map((term: any, index: number) => (
                  <Badge key={index} variant="outline" className="text-xs">
                    {term.term} ({Math.round((term.confidence || 0.7) * 100)}%)
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Extracted Text Content */}
      {extractedData.textContent && (
        <Card>
          <CardHeader>
            <CardTitle>Extracted Text</CardTitle>
            <CardDescription>
              {extractedData.actualCounts?.pages || extractedData.textContent.pages || 1} page(s), {extractedData.actualCounts?.words || extractedData.textContent.words || 0} words
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="bg-gray-50 p-4 rounded-lg max-h-64 overflow-y-auto">
              <pre className="whitespace-pre-wrap text-sm">
                {extractedData.textContent.fullText || 'No text extracted'}
              </pre>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Structured Data */}
      {extractedData.structuredData && Object.keys(extractedData.structuredData).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Structured Data</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {extractedData.structuredData.labResults && (
                <div>
                  <h4 className="font-semibold mb-2">Lab Results</h4>
                  <div className="grid gap-2">
                    {extractedData.structuredData.labResults.map((result: any, index: number) => (
                      <div key={index} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                        <span className="font-medium">{result.testName}</span>
                        <div className="text-right">
                          <span className="text-lg">{result.value} {result.unit}</span>
                          <Badge variant={result.status === 'normal' ? 'default' : 'destructive'} className="ml-2">
                            {result.status}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {extractedData.structuredData.vaccines && (
                <div>
                  <h4 className="font-semibold mb-2">Vaccination Records</h4>
                  <div className="grid gap-2">
                    {extractedData.structuredData.vaccines.map((vaccine: any, index: number) => (
                      <div key={index} className="p-2 bg-gray-50 rounded">
                        <div className="font-medium">{vaccine.name}</div>
                        <div className="text-sm text-muted-foreground">
                          Date: {vaccine.dateAdministered}
                          {vaccine.lotNumber && ` | Lot: ${vaccine.lotNumber}`}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Extracted Entities */}
      {extractedData.extractedEntities && (
        <Card>
          <CardHeader>
            <CardTitle>Extracted Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {extractedData.extractedEntities.dates && extractedData.extractedEntities.dates.length > 0 && (
              <div>
                <span className="font-medium">Dates:</span>
                <div className="flex flex-wrap gap-2 mt-1">
                  {extractedData.extractedEntities.dates.map((date: any, index: number) => (
                    <Badge key={index} variant="outline">{date.date}</Badge>
                  ))}
                </div>
              </div>
            )}

            {extractedData.extractedEntities.names && extractedData.extractedEntities.names.length > 0 && (
              <div>
                <span className="font-medium">Names:</span>
                <div className="flex flex-wrap gap-2 mt-1">
                  {extractedData.extractedEntities.names.map((name: any, index: number) => (
                    <Badge key={index} variant="outline">{name.name}</Badge>
                  ))}
                </div>
              </div>
            )}

            {extractedData.extractedEntities.measurements && extractedData.extractedEntities.measurements.length > 0 && (
              <div>
                <span className="font-medium">Measurements:</span>
                <div className="flex flex-wrap gap-2 mt-1">
                  {extractedData.extractedEntities.measurements.map((measurement: any, index: number) => (
                    <Badge key={index} variant="outline">{measurement.value}</Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* AI Recommendations */}
      {extractedData.recommendations && extractedData.recommendations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>AI Recommendations</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {extractedData.recommendations.map((rec: string, index: number) => (
                <li key={index} className="flex items-start gap-2">
                  <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
                  <span className="text-sm">{rec}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ProcessingResults;
