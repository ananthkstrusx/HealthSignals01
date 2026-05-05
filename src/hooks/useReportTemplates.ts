import { useState, useEffect } from 'react';
import { reportGenerationService, ReportTemplate, ReportType } from '@/services/reportGenerationService';
import { useToast } from '@/hooks/use-toast';

export const useReportTemplates = (reportType?: ReportType) => {
  const [templates, setTemplates] = useState<ReportTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchTemplates = async () => {
    try {
      const data = await reportGenerationService.getReportTemplates(reportType);
      setTemplates(data);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to load templates",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, [reportType]);

  const saveTemplate = async (template: Omit<ReportTemplate, 'id' | 'created_at' | 'updated_at' | 'created_by' | 'is_default'>) => {
    try {
      const saved = await reportGenerationService.saveCustomTemplate(template);
      setTemplates([saved, ...templates]);
      
      toast({
        title: "Template Saved",
        description: "Your custom template has been saved.",
      });
      
      return saved;
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to save template",
        variant: "destructive",
      });
      throw error;
    }
  };

  const updateTemplate = async (id: string, updates: Partial<ReportTemplate>) => {
    try {
      const updated = await reportGenerationService.updateTemplate(id, updates);
      setTemplates(templates.map(t => t.id === id ? updated : t));
      
      toast({
        title: "Template Updated",
        description: "Your template has been updated.",
      });
      
      return updated;
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to update template",
        variant: "destructive",
      });
      throw error;
    }
  };

  const deleteTemplate = async (id: string) => {
    try {
      await reportGenerationService.deleteTemplate(id);
      setTemplates(templates.filter(t => t.id !== id));
      
      toast({
        title: "Template Deleted",
        description: "Your template has been deleted.",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to delete template",
        variant: "destructive",
      });
      throw error;
    }
  };

  return {
    templates,
    loading,
    saveTemplate,
    updateTemplate,
    deleteTemplate,
    refetch: fetchTemplates
  };
};
