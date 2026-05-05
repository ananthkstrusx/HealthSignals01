
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface ForecuraScanResult {
  id: string;
  timestamp: string;
  summary: string;
  biomarkers?: any;
  od_values?: {
    odRed?: number[] | number;
    odGreen?: number[] | number;
    odBlue?: number[] | number;
    odYellow?: number[] | number;
  };
}

interface ForecuraScanResultsProps {
  results: ForecuraScanResult[];
}

const ForecuraScanResults: React.FC<ForecuraScanResultsProps> = ({ results }) => {
  const formatODValue = (value: number[] | number | undefined): string => {
    if (Array.isArray(value)) {
      return `${value.length} samples`;
    }
    if (typeof value === 'number') {
      return value.toFixed(4);
    }
    return 'N/A';
  };

  const getODArrayStats = (value: number[] | number | undefined): { avg: string; latest: string } => {
    if (Array.isArray(value) && value.length > 0) {
      const avg = value.reduce((sum, val) => sum + val, 0) / value.length;
      const latest = value[value.length - 1];
      return {
        avg: avg.toFixed(4),
        latest: latest.toFixed(4)
      };
    }
    if (typeof value === 'number') {
      return {
        avg: value.toFixed(4),
        latest: value.toFixed(4)
      };
    }
    return { avg: 'N/A', latest: 'N/A' };
  };

  if (!results || results.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Forecura Scan Results</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-500 text-center py-8">
            No scan results available. Complete a scan to see results here.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Forecura Scan Results ({results.length})</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {results.map((result) => (
            <div key={result.id} className="border rounded-lg p-4 bg-gray-50">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <div className="font-medium text-lg">
                    {new Date(result.timestamp).toLocaleString()}
                  </div>
                  <div className="text-sm text-gray-600">{result.summary}</div>
                </div>
                <Badge variant="default">Completed</Badge>
              </div>

              {result.biomarkers && (
                <div className="mb-4">
                  <h4 className="font-medium text-sm mb-2 text-gray-700">Biomarkers</h4>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                    {Object.entries(result.biomarkers).map(([key, value]) => (
                      <div key={key} className="bg-white rounded p-2 border">
                        <div className="text-xs font-medium mb-1 capitalize">
                          {key.replace('_', ' ')}
                        </div>
                        <div className="font-mono">{String(value)}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {result.od_values && (
                <div>
                  <h4 className="font-medium text-sm mb-2 text-gray-700">OD Signal Data</h4>
                  <div className="bg-white rounded p-3 border">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                      {/* Red Channel */}
                      <div className="text-center">
                        <div className="text-red-600 font-bold mb-1">Red Channel</div>
                        <div className="font-mono">
                          {formatODValue(result.od_values.odRed)}
                        </div>
                        {Array.isArray(result.od_values.odRed) && (
                          <div className="text-gray-500 mt-1">
                            Avg: {getODArrayStats(result.od_values.odRed).avg}
                          </div>
                        )}
                      </div>

                      {/* Green Channel */}
                      <div className="text-center">
                        <div className="text-green-600 font-bold mb-1">Green Channel</div>
                        <div className="font-mono">
                          {formatODValue(result.od_values.odGreen)}
                        </div>
                        {Array.isArray(result.od_values.odGreen) && (
                          <div className="text-gray-500 mt-1">
                            Avg: {getODArrayStats(result.od_values.odGreen).avg}
                          </div>
                        )}
                      </div>

                      {/* Blue Channel */}
                      <div className="text-center">
                        <div className="text-blue-600 font-bold mb-1">Blue Channel</div>
                        <div className="font-mono">
                          {formatODValue(result.od_values.odBlue)}
                        </div>
                        {Array.isArray(result.od_values.odBlue) && (
                          <div className="text-gray-500 mt-1">
                            Avg: {getODArrayStats(result.od_values.odBlue).avg}
                          </div>
                        )}
                      </div>

                      {/* Yellow Channel */}
                      <div className="text-center">
                        <div className="text-yellow-600 font-bold mb-1">Yellow Channel</div>
                        <div className="font-mono">
                          {formatODValue(result.od_values.odYellow)}
                        </div>
                        {Array.isArray(result.od_values.odYellow) && (
                          <div className="text-gray-500 mt-1">
                            Avg: {getODArrayStats(result.od_values.odYellow).avg}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default ForecuraScanResults;
