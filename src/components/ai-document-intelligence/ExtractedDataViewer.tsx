
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, AlertTriangle, Info } from 'lucide-react';

interface ExtractedDataViewerProps {
  data: any;
}

const ExtractedDataViewer: React.FC<ExtractedDataViewerProps> = ({ data }) => {
  if (!data) {
    return (
      <Card>
        <CardContent className="text-center py-12">
          <Info className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">No Data Available</h3>
          <p className="text-muted-foreground">
            Process a document to see extracted data here.
          </p>
        </CardContent>
      </Card>
    );
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'normal':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'high':
      case 'low':
        return <AlertTriangle className="h-4 w-4 text-red-500" />;
      default:
        return <Info className="h-4 w-4 text-blue-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'normal':
        return <Badge variant="secondary" className="bg-green-100 text-green-800">Normal</Badge>;
      case 'high':
        return <Badge variant="destructive">High</Badge>;
      case 'low':
        return <Badge variant="destructive">Low</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* OCR Text Content */}
      {data.textContent && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Extracted Text Content</span>
              <Badge variant="secondary">
                {Math.round((data.textContent.confidence || 0) * 100)}% Confidence
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="bg-gray-50 p-4 rounded-lg">
              <pre className="text-sm whitespace-pre-wrap font-mono">
                {data.textContent.fullText || 'No text extracted'}
              </pre>
            </div>
            <div className="mt-4 flex gap-4 text-sm text-muted-foreground">
              <span>Pages: {data.textContent.pages || 1}</span>
              <span>Words: {data.textContent.words || 0}</span>
              <span>OCR Accuracy: {Math.round((data.textContent.confidence || 0) * 100)}%</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Extracted Entities */}
      {data.extractedEntities && (
        <>
          {/* Names */}
          {data.extractedEntities.names && data.extractedEntities.names.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Extracted Names</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {data.extractedEntities.names.map((nameObj: any, index: number) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                      <span className="font-medium">{nameObj.name || nameObj}</span>
                      {nameObj.confidence && (
                        <span className="text-sm text-muted-foreground">
                          {Math.round(nameObj.confidence * 100)}%
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Dates */}
          {data.extractedEntities.dates && data.extractedEntities.dates.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Extracted Dates</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {data.extractedEntities.dates.map((dateObj: any, index: number) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                      <span className="font-medium">{dateObj.date || dateObj}</span>
                      {dateObj.confidence && (
                        <span className="text-sm text-muted-foreground">
                          {Math.round(dateObj.confidence * 100)}%
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Measurements */}
          {data.extractedEntities.measurements && data.extractedEntities.measurements.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Extracted Measurements</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {data.extractedEntities.measurements.map((measurement: any, index: number) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                      <span className="font-medium">{measurement.value || measurement}</span>
                      {measurement.confidence && (
                        <span className="text-sm text-muted-foreground">
                          {Math.round(measurement.confidence * 100)}%
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* Structured Data (Lab Results, Vaccine Data, etc.) */}
      {data.structuredData && (
        <>
          {/* Lab Results */}
          {data.structuredData.labResults && data.structuredData.labResults.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Laboratory Results</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {data.structuredData.labResults.map((result: any, index: number) => (
                    <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        {getStatusIcon(result.status)}
                        <div>
                          <p className="font-medium">{result.testName}</p>
                          <p className="text-sm text-muted-foreground">
                            Reference: {result.referenceRange}
                          </p>
                        </div>
                      </div>
                      <div className="text-right space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">
                            {result.value} {result.unit}
                          </span>
                          {getStatusBadge(result.status)}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {Math.round(result.confidence * 100)}% confidence
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Vaccine Data */}
          {data.structuredData.vaccines && data.structuredData.vaccines.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Vaccination Records</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {data.structuredData.vaccines.map((vaccine: any, index: number) => (
                    <div key={index} className="p-3 border rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium">{vaccine.name}</h4>
                        <Badge variant="secondary">Vaccine</Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        {vaccine.dateAdministered && (
                          <div>
                            <span className="text-muted-foreground">Date: </span>
                            <span>{vaccine.dateAdministered}</span>
                          </div>
                        )}
                        {vaccine.lotNumber && (
                          <div>
                            <span className="text-muted-foreground">Lot: </span>
                            <span>{vaccine.lotNumber}</span>
                          </div>
                        )}
                        {vaccine.administeredBy && (
                          <div className="col-span-2">
                            <span className="text-muted-foreground">Administered by: </span>
                            <span>{vaccine.administeredBy}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Medications */}
          {data.structuredData.medicationsPrescribed && data.structuredData.medicationsPrescribed.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Prescribed Medications</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {data.structuredData.medicationsPrescribed.map((medication: any, index: number) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                      <div>
                        <span className="font-medium">{medication.name}</span>
                        <span className="ml-2 text-sm text-muted-foreground">{medication.dosage}</span>
                      </div>
                      <span className="text-sm text-muted-foreground">
                        {Math.round(medication.confidence * 100)}%
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* Clinical Terms */}
      {data.clinicalTerms && data.clinicalTerms.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Identified Clinical Terms</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {data.clinicalTerms.map((term: any, index: number) => (
                <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                  <div>
                    <span className="font-medium">{term.term}</span>
                    <Badge variant="outline" className="ml-2 text-xs">
                      {term.category}
                    </Badge>
                  </div>
                  <span className="text-sm text-muted-foreground">
                    {Math.round(term.confidence * 100)}%
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* AI Recommendations */}
      {data.recommendations && data.recommendations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>AI Recommendations</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {data.recommendations.map((recommendation: string, index: number) => (
                <li key={index} className="flex items-center gap-2">
                  <Info className="h-4 w-4 text-blue-500 flex-shrink-0" />
                  <span className="text-sm">{recommendation}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ExtractedDataViewer;
