
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { BodyAreaMappingService, BodyAreaMapping } from '@/services/bodyAreaMappingService';
import { History } from 'lucide-react';
import { HistoryItem } from './body-area/HistoryItem';

interface BodyAreaMappingHistoryProps {
  onSelectMapping?: (mapping: BodyAreaMapping) => void;
  showLinkOption?: boolean;
  dermatologyAnalysisId?: string;
}

export const BodyAreaMappingHistory: React.FC<BodyAreaMappingHistoryProps> = ({
  onSelectMapping,
  showLinkOption = false,
  dermatologyAnalysisId
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [mappings, setMappings] = useState<BodyAreaMapping[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.id) {
      fetchMappings();
    }
  }, [user?.id]);

  const fetchMappings = async () => {
    if (!user?.id) return;

    try {
      setLoading(true);
      const data = await BodyAreaMappingService.getUserBodyAreaMappings(user.id);
      setMappings(data);
    } catch (error) {
      console.error('Error fetching body area mappings:', error);
      toast({
        title: "Error",
        description: "Failed to load body area history",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await BodyAreaMappingService.deleteBodyAreaMapping(id);
      setMappings(prev => prev.filter(m => m.id !== id));
      toast({
        title: "Deleted",
        description: "Body area mapping removed"
      });
    } catch (error) {
      console.error('Error deleting mapping:', error);
      toast({
        title: "Error",
        description: "Failed to delete mapping",
        variant: "destructive"
      });
    }
  };

  const handleLinkToAnalysis = async (mappingId: string) => {
    if (!dermatologyAnalysisId) return;

    try {
      await BodyAreaMappingService.linkToAnalysis(mappingId, dermatologyAnalysisId);
      await fetchMappings();
      toast({
        title: "Linked",
        description: "Body area linked to analysis"
      });
    } catch (error) {
      console.error('Error linking to analysis:', error);
      toast({
        title: "Error",
        description: "Failed to link to analysis",
        variant: "destructive"
      });
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center text-gray-500">Loading history...</div>
        </CardContent>
      </Card>
    );
  }

  if (mappings.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="h-5 w-5" />
            Body Area History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center text-gray-500 py-4">
            No body area selections found
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <History className="h-5 w-5" />
          Body Area History ({mappings.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {mappings.map((mapping) => (
          <HistoryItem
            key={mapping.id}
            mapping={mapping}
            onSelect={onSelectMapping}
            onDelete={handleDelete}
            onLink={handleLinkToAnalysis}
            showLinkOption={showLinkOption}
            canLink={dermatologyAnalysisId !== undefined && !mapping.dermatology_analysis_id}
          />
        ))}
      </CardContent>
    </Card>
  );
};
