import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { ChartLine, Filter, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface GCOBIData {
  patient_id: string;
  biomarker: string;
  raw_value: number;
  corrected_value: number;
  genotype_melanin_index: number;
  optical_melanin_index: number;
  correction_delta: number;
  fitzpatrick_type: string;
  genotype_group: string;
}

// Mock data for research exploration
const mockGCOBIData: GCOBIData[] = [
  {
    patient_id: 'fc-001',
    biomarker: 'Hemoglobin',
    raw_value: 12.4,
    corrected_value: 13.8,
    genotype_melanin_index: 0.65,
    optical_melanin_index: 0.55,
    correction_delta: 1.4,
    fitzpatrick_type: 'V',
    genotype_group: 'MC1R variant'
  },
  {
    patient_id: 'fc-002',
    biomarker: 'SpO2',
    raw_value: 92,
    corrected_value: 96,
    genotype_melanin_index: 0.72,
    optical_melanin_index: 0.68,
    correction_delta: 4,
    fitzpatrick_type: 'VI',
    genotype_group: 'TYR variant'
  },
  {
    patient_id: 'fc-003',
    biomarker: 'Hemoglobin',
    raw_value: 14.2,
    corrected_value: 14.5,
    genotype_melanin_index: 0.25,
    optical_melanin_index: 0.30,
    correction_delta: 0.3,
    fitzpatrick_type: 'II',
    genotype_group: 'No variants'
  },
  {
    patient_id: 'fc-004',
    biomarker: 'HbA1c',
    raw_value: 7.8,
    corrected_value: 8.4,
    genotype_melanin_index: 0.58,
    optical_melanin_index: 0.62,
    correction_delta: 0.6,
    fitzpatrick_type: 'IV',
    genotype_group: 'SLC24A5 variant'
  },
  {
    patient_id: 'fc-005',
    biomarker: 'Bilirubin',
    raw_value: 1.2,
    corrected_value: 1.6,
    genotype_melanin_index: 0.68,
    optical_melanin_index: 0.71,
    correction_delta: 0.4,
    fitzpatrick_type: 'V',
    genotype_group: 'OCA2 variant'
  }
];

export const GCOBIExplorer: React.FC = () => {
  const [selectedBiomarker, setSelectedBiomarker] = useState<string>('all');
  const [selectedGenotypeGroup, setSelectedGenotypeGroup] = useState<string>('all');

  const filteredData = useMemo(() => {
    return mockGCOBIData.filter(item => {
      const biomarkerMatch = selectedBiomarker === 'all' || item.biomarker === selectedBiomarker;
      const genotypeMatch = selectedGenotypeGroup === 'all' || item.genotype_group === selectedGenotypeGroup;
      return biomarkerMatch && genotypeMatch;
    });
  }, [selectedBiomarker, selectedGenotypeGroup]);

  const stats = useMemo(() => {
    const largeCorrections = filteredData.filter(item => Math.abs(item.correction_delta) > 0.5).length;
    const avgCorrection = filteredData.reduce((sum, item) => sum + Math.abs(item.correction_delta), 0) / filteredData.length;
    
    return {
      totalSamples: filteredData.length,
      largeCorrections,
      avgCorrection: avgCorrection.toFixed(2),
      largeCorrectionsPercent: ((largeCorrections / filteredData.length) * 100).toFixed(1)
    };
  }, [filteredData]);

  const getBiomarkerUnit = (biomarker: string) => {
    switch (biomarker) {
      case 'Hemoglobin': return 'g/dL';
      case 'SpO2': return '%';
      case 'HbA1c': return '%';
      case 'Bilirubin': return 'mg/dL';
      default: return '';
    }
  };

  const getCorrectionSeverity = (delta: number) => {
    const absDelta = Math.abs(delta);
    if (absDelta > 1.0) return 'high';
    if (absDelta > 0.5) return 'medium';
    return 'low';
  };

  const getCorrectionBadgeVariant = (severity: string) => {
    switch (severity) {
      case 'high': return 'destructive';
      case 'medium': return 'default';
      default: return 'secondary';
    }
  };

  return (
    <div className="space-y-6">
      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Research Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Biomarker Type</label>
              <Select value={selectedBiomarker} onValueChange={setSelectedBiomarker}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Biomarkers</SelectItem>
                  <SelectItem value="Hemoglobin">Hemoglobin</SelectItem>
                  <SelectItem value="SpO2">SpO₂</SelectItem>
                  <SelectItem value="HbA1c">HbA1c</SelectItem>
                  <SelectItem value="Bilirubin">Bilirubin</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <label className="text-sm font-medium mb-2 block">Genotype Group</label>
              <Select value={selectedGenotypeGroup} onValueChange={setSelectedGenotypeGroup}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Genotypes</SelectItem>
                  <SelectItem value="MC1R variant">MC1R variant</SelectItem>
                  <SelectItem value="TYR variant">TYR variant</SelectItem>
                  <SelectItem value="SLC24A5 variant">SLC24A5 variant</SelectItem>
                  <SelectItem value="OCA2 variant">OCA2 variant</SelectItem>
                  <SelectItem value="No variants">No variants</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="flex items-end">
              <Button variant="outline" className="w-full">
                <Download className="h-4 w-4 mr-2" />
                Export Data
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6 text-center">
            <div className="text-2xl font-bold text-blue-600">{stats.totalSamples}</div>
            <div className="text-sm text-muted-foreground">Total Samples</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6 text-center">
            <div className="text-2xl font-bold text-orange-600">{stats.largeCorrections}</div>
            <div className="text-sm text-muted-foreground">Large Corrections</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6 text-center">
            <div className="text-2xl font-bold text-green-600">{stats.avgCorrection}</div>
            <div className="text-sm text-muted-foreground">Avg Correction</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6 text-center">
            <div className="text-2xl font-bold text-purple-600">{stats.largeCorrectionsPercent}%</div>
            <div className="text-sm text-muted-foreground">Large Correction Rate</div>
          </CardContent>
        </Card>
      </div>

      {/* Data Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ChartLine className="h-5 w-5" />
            GCOBI Correction Analysis
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-3">Patient ID</th>
                  <th className="text-left p-3">Biomarker</th>
                  <th className="text-left p-3">Raw Value</th>
                  <th className="text-left p-3">Corrected Value</th>
                  <th className="text-left p-3">Correction Δ</th>
                  <th className="text-left p-3">M_g</th>
                  <th className="text-left p-3">M_opt</th>
                  <th className="text-left p-3">Fitzpatrick</th>
                  <th className="text-left p-3">Genotype</th>
                </tr>
              </thead>
              <tbody>
                {filteredData.map((item, index) => {
                  const severity = getCorrectionSeverity(item.correction_delta);
                  const unit = getBiomarkerUnit(item.biomarker);
                  
                  return (
                    <tr key={index} className="border-b hover:bg-muted/50">
                      <td className="p-3 font-mono text-sm">{item.patient_id}</td>
                      <td className="p-3">{item.biomarker}</td>
                      <td className="p-3 font-mono">{item.raw_value} {unit}</td>
                      <td className="p-3 font-mono font-semibold">{item.corrected_value} {unit}</td>
                      <td className="p-3">
                        <Badge variant={getCorrectionBadgeVariant(severity)}>
                          {item.correction_delta >= 0 ? '+' : ''}{item.correction_delta} {unit}
                        </Badge>
                      </td>
                      <td className="p-3 font-mono text-sm">{item.genotype_melanin_index}</td>
                      <td className="p-3 font-mono text-sm">{item.optical_melanin_index}</td>
                      <td className="p-3 text-center">
                        <Badge variant="outline">{item.fitzpatrick_type}</Badge>
                      </td>
                      <td className="p-3 text-sm">{item.genotype_group}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          
          {filteredData.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              <ChartLine className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No data matches the selected filters</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Distribution Insights */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Correction Distribution by Genotype</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Array.from(new Set(filteredData.map(item => item.genotype_group))).map(genotype => {
                const genotypeData = filteredData.filter(item => item.genotype_group === genotype);
                const avgCorrection = genotypeData.reduce((sum, item) => sum + Math.abs(item.correction_delta), 0) / genotypeData.length;
                
                return (
                  <div key={genotype} className="flex justify-between items-center p-3 bg-muted rounded-lg">
                    <span className="text-sm font-medium">{genotype}</span>
                    <div className="text-right">
                      <div className="font-mono text-sm">{avgCorrection.toFixed(2)} avg</div>
                      <div className="text-xs text-muted-foreground">{genotypeData.length} samples</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Melanin Index vs Correction</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-sm text-muted-foreground mb-4">
              Higher melanin indices typically correlate with larger GCOBI corrections
            </div>
            <div className="space-y-2">
              {filteredData.map((item, index) => (
                <div key={index} className="flex items-center gap-4 p-2 bg-muted rounded">
                  <div className="flex-1">
                    <div className="text-xs text-muted-foreground">{item.patient_id}</div>
                    <div className="font-mono text-sm">M_g: {item.genotype_melanin_index}, M_opt: {item.optical_melanin_index}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-sm">Δ{item.correction_delta}</div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};