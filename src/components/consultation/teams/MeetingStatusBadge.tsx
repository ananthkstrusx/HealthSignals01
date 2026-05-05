
import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Circle, Play, Square } from 'lucide-react';

interface MeetingStatusBadgeProps {
  status: 'pending' | 'active' | 'ended';
  startTime?: Date | null;
}

export const MeetingStatusBadge: React.FC<MeetingStatusBadgeProps> = ({
  status,
  startTime,
}) => {
  const getStatusConfig = () => {
    switch (status) {
      case 'pending':
        return {
          icon: <Circle className="h-3 w-3" />,
          text: 'Ready to Start',
          variant: 'secondary' as const,
        };
      case 'active':
        return {
          icon: <Play className="h-3 w-3" />,
          text: startTime ? `Active (${startTime.toLocaleTimeString()})` : 'Active',
          variant: 'default' as const,
        };
      case 'ended':
        return {
          icon: <Square className="h-3 w-3" />,
          text: 'Ended',
          variant: 'outline' as const,
        };
      default:
        return {
          icon: <Circle className="h-3 w-3" />,
          text: 'Unknown',
          variant: 'secondary' as const,
        };
    }
  };

  const config = getStatusConfig();

  return (
    <Badge variant={config.variant} className="flex items-center gap-1">
      {config.icon}
      {config.text}
    </Badge>
  );
};
