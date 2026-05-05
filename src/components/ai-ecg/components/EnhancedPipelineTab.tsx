
import React from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Brain } from 'lucide-react';

export function EnhancedPipelineTab() {
  return (
    <div className="border rounded-md p-4 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20">
      <div className="flex items-center gap-2 mb-3">
        <Brain className="w-5 h-5 text-blue-600" />
        <div className="text-sm font-medium">Enhanced Pipeline Analysis</div>
        <Badge variant="outline" className="text-xs">PyTorch</Badge>
      </div>
      <p className="text-sm text-muted-foreground mb-4">
        Use the enhanced pipeline for comprehensive ECG analysis with modular preprocessing, 
        representation learning, classification, and postprocessing capabilities.
      </p>
      <Button
        type="button"
        variant="outline"
        onClick={() => {
          window.location.hash = '#enhanced-pipeline';
        }}
        className="w-full"
      >
        <Brain className="w-4 h-4 mr-2" />
        Open Enhanced Pipeline
      </Button>
    </div>
  );
}
