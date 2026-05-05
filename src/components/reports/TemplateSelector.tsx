import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Loader2 } from 'lucide-react';
import { ReportTemplate, ReportType } from '@/services/reportGenerationService';

interface TemplateSelectorProps {
  reportType: ReportType;
  selectedTemplate: string;
  onSelectTemplate: (templateId: string) => void;
  templates: ReportTemplate[];
  loading: boolean;
}

export const TemplateSelector = ({
  reportType,
  selectedTemplate,
  onSelectTemplate,
  templates,
  loading
}: TemplateSelectorProps) => {
  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center p-6">
          <Loader2 className="h-6 w-6 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Select Template</CardTitle>
        <CardDescription>
          Choose a template configuration for your report
        </CardDescription>
      </CardHeader>
      <CardContent>
        <RadioGroup value={selectedTemplate} onValueChange={onSelectTemplate}>
          {templates.map((template) => (
            <div key={template.id} className="flex items-start space-x-3 p-4 border rounded-lg hover:bg-accent/50 transition-colors">
              <RadioGroupItem value={template.id} id={template.id} />
              <div className="flex-1">
                <Label htmlFor={template.id} className="cursor-pointer">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium">{template.template_name}</span>
                    {template.is_default && (
                      <Badge variant="secondary" className="text-xs">Default</Badge>
                    )}
                  </div>
                  {template.template_config?.sections && (
                    <p className="text-sm text-muted-foreground">
                      Sections: {template.template_config.sections.join(', ')}
                    </p>
                  )}
                  {template.template_config?.format && (
                    <p className="text-xs text-muted-foreground mt-1">
                      Format: {template.template_config.format}
                    </p>
                  )}
                </Label>
              </div>
            </div>
          ))}
        </RadioGroup>

        {templates.length === 0 && (
          <p className="text-center text-muted-foreground py-6">
            No templates available for this report type
          </p>
        )}
      </CardContent>
    </Card>
  );
};
