import React from 'react';
import { Badge } from '@/components/ui/badge';
import { FlaskConical } from 'lucide-react';

const CPHIDemoBanner: React.FC<{ visible: boolean }> = ({ visible }) => {
  if (!visible) return null;
  return (
    <div className="flex items-center gap-2 p-2 rounded-md bg-muted/50 border border-border">
      <FlaskConical className="h-3.5 w-3.5 text-muted-foreground" />
      <span className="text-xs text-muted-foreground">
        Showing demo data — real results will appear after scans are completed.
      </span>
      <Badge variant="secondary" className="text-[10px] px-1.5 py-0">Demo</Badge>
    </div>
  );
};

export default CPHIDemoBanner;
