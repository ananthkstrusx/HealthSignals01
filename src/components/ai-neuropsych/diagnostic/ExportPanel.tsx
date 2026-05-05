import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FileText, Download, FileJson, FileCode } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export const ExportPanel: React.FC = () => {
  const { toast } = useToast();

  const handleExport = (format: string) => {
    toast({
      title: `Exporting ${format.toUpperCase()}`,
      description: `Generating diagnostic report in ${format} format...`,
    });
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base sm:text-lg">Export Diagnostic Report</CardTitle>
        <CardDescription className="text-xs sm:text-sm">
          Generate comprehensive report with AI findings and clinical notes
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <Button 
            variant="outline" 
            className="w-full text-sm"
            onClick={() => handleExport('pdf')}
          >
            <FileText className="h-4 w-4 mr-2" />
            PDF Report
          </Button>
          <Button 
            variant="outline" 
            className="w-full text-sm"
            onClick={() => handleExport('json')}
          >
            <FileJson className="h-4 w-4 mr-2" />
            JSON Data
          </Button>
          <Button 
            variant="outline" 
            className="w-full text-sm"
            onClick={() => handleExport('xml')}
          >
            <FileCode className="h-4 w-4 mr-2" />
            XML (EMR)
          </Button>
        </div>

        <div className="p-3 rounded-lg bg-muted/50 text-xs text-muted-foreground">
          <p className="font-medium mb-1">Report includes:</p>
          <ul className="space-y-0.5 ml-4 list-disc">
            <li>Multimodal AI findings (Facial, Speech, EEG)</li>
            <li>LLM diagnostic interpretation</li>
            <li>Clinical guidance & recommendations</li>
            <li>Clinician's confirmed diagnosis & notes</li>
            <li>Digital signature & timestamp</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};
