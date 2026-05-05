import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, AlertTriangle, TrendingUp, Database } from 'lucide-react';

export const ClinicalValidationDashboard: React.FC = () => {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-muted-foreground">Overall Status</div>
                <div className="text-2xl font-bold mt-1">Optimal</div>
              </div>
              <CheckCircle2 className="h-8 w-8 text-green-600" />
            </div>
            <Badge className="mt-3 bg-green-100 text-green-800 border-green-200">
              All Gates Passed
            </Badge>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-muted-foreground">Avg Sensitivity</div>
                <div className="text-2xl font-bold mt-1">92.1%</div>
              </div>
              <TrendingUp className="h-8 w-8 text-primary" />
            </div>
            <div className="text-xs text-muted-foreground mt-3">
              Target: ≥ 90%
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-muted-foreground">Avg Specificity</div>
                <div className="text-2xl font-bold mt-1">92.8%</div>
              </div>
              <TrendingUp className="h-8 w-8 text-primary" />
            </div>
            <div className="text-xs text-muted-foreground mt-3">
              Target: ≥ 90%
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-muted-foreground">Synthetic Data</div>
                <div className="text-2xl font-bold mt-1">16.2%</div>
              </div>
              <Database className="h-8 w-8 text-primary" />
            </div>
            <div className="text-xs text-muted-foreground mt-3">
              Of training set
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Clinical Performance Gates</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-5 w-5 text-green-600" />
                <span className="font-medium">Bias ≤ Clinical Margin</span>
              </div>
              <Badge className="bg-green-100 text-green-800 border-green-200">Pass</Badge>
            </div>
            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-5 w-5 text-green-600" />
                <span className="font-medium">CV ≤ 4%</span>
              </div>
              <Badge className="bg-green-100 text-green-800 border-green-200">Pass</Badge>
            </div>
            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-5 w-5 text-green-600" />
                <span className="font-medium">R² ≥ 0.94</span>
              </div>
              <Badge className="bg-green-100 text-green-800 border-green-200">Pass</Badge>
            </div>
            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-5 w-5 text-green-600" />
                <span className="font-medium">Sensitivity & Specificity ≥ 90%</span>
              </div>
              <Badge className="bg-green-100 text-green-800 border-green-200">Pass</Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Regulatory Compliance Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 border rounded-lg">
              <div className="font-medium mb-2">FDA Guidelines</div>
              <Badge className="bg-green-100 text-green-800 border-green-200">Compliant</Badge>
              <p className="text-xs text-muted-foreground mt-2">
                Statistical validation meets FDA requirements
              </p>
            </div>
            <div className="p-4 border rounded-lg">
              <div className="font-medium mb-2">CE-IVDR Standards</div>
              <Badge className="bg-green-100 text-green-800 border-green-200">Compliant</Badge>
              <p className="text-xs text-muted-foreground mt-2">
                Performance criteria satisfied
              </p>
            </div>
            <div className="p-4 border rounded-lg">
              <div className="font-medium mb-2">WHO/AAMI</div>
              <Badge className="bg-green-100 text-green-800 border-green-200">Compliant</Badge>
              <p className="text-xs text-muted-foreground mt-2">
                International standards met
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Synthetic Data Augmentation Report</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between p-3 bg-muted rounded-lg">
              <span className="text-muted-foreground">Rare physiological ranges</span>
              <span className="font-medium">8.4% of dataset</span>
            </div>
            <div className="flex justify-between p-3 bg-muted rounded-lg">
              <span className="text-muted-foreground">Extreme lighting conditions</span>
              <span className="font-medium">4.2% of dataset</span>
            </div>
            <div className="flex justify-between p-3 bg-muted rounded-lg">
              <span className="text-muted-foreground">High motion sequences</span>
              <span className="font-medium">2.1% of dataset</span>
            </div>
            <div className="flex justify-between p-3 bg-muted rounded-lg">
              <span className="text-muted-foreground">Underrepresented populations</span>
              <span className="font-medium">1.5% of dataset</span>
            </div>
            <div className="flex justify-between items-center p-3 border-2 border-primary rounded-lg">
              <span className="font-medium">Total Synthetic Contribution</span>
              <span className="text-xl font-bold text-primary">16.2%</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
