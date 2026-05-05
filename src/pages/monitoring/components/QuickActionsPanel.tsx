import React from 'react';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  ClipboardList, 
  Pill, 
  FileText, 
  AlertTriangle, 
  RefreshCw,
  Activity,
  MessageSquare,
  Phone,
  Stethoscope
} from 'lucide-react';

interface QuickAction {
  id: string;
  label: string;
  icon: React.ReactNode;
  variant?: 'default' | 'outline' | 'secondary' | 'destructive' | 'ghost';
  onClick: () => void;
  badge?: string;
  disabled?: boolean;
}

interface QuickActionsPanelProps {
  mode: 'inpatient' | 'outpatient';
  onLogVitals: () => void;
  onGiveMedication: () => void;
  onAddNote: () => void;
  onRaiseAlert: () => void;
  onHandoff: () => void;
  onContact?: () => void;
  pendingMedications?: number;
  pendingTasks?: number;
  className?: string;
}

export function QuickActionsPanel({
  mode,
  onLogVitals,
  onGiveMedication,
  onAddNote,
  onRaiseAlert,
  onHandoff,
  onContact,
  pendingMedications = 0,
  pendingTasks = 0,
  className,
}: QuickActionsPanelProps) {
  const actions: QuickAction[] = [
    {
      id: 'vitals',
      label: 'Log Vitals',
      icon: <ClipboardList className="h-4 w-4" />,
      onClick: onLogVitals,
      badge: pendingTasks > 0 ? String(pendingTasks) : undefined,
    },
    {
      id: 'medication',
      label: 'Give Meds',
      icon: <Pill className="h-4 w-4" />,
      onClick: onGiveMedication,
      badge: pendingMedications > 0 ? String(pendingMedications) : undefined,
    },
    {
      id: 'note',
      label: 'Add Note',
      icon: <FileText className="h-4 w-4" />,
      variant: 'outline',
      onClick: onAddNote,
    },
    {
      id: 'alert',
      label: 'Alert',
      icon: <AlertTriangle className="h-4 w-4" />,
      variant: 'destructive',
      onClick: onRaiseAlert,
    },
    {
      id: 'handoff',
      label: mode === 'inpatient' ? 'Handoff' : 'Refer',
      icon: <RefreshCw className="h-4 w-4" />,
      variant: 'outline',
      onClick: onHandoff,
    },
  ];

  if (onContact) {
    actions.push({
      id: 'contact',
      label: 'Contact',
      icon: <Phone className="h-4 w-4" />,
      variant: 'outline',
      onClick: onContact,
    });
  }

  return (
    <Card className={cn('', className)}>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          QUICK ACTIONS
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap gap-2">
          {actions.map((action) => (
            <Button
              key={action.id}
              variant={action.variant || 'default'}
              size="sm"
              className="relative gap-1.5 h-9 px-3 whitespace-nowrap"
              onClick={action.onClick}
              disabled={action.disabled}
            >
              {action.icon}
              <span>{action.label}</span>
              {action.badge && (
                <Badge
                  variant="destructive"
                  className="absolute -top-1.5 -right-1.5 h-4 w-4 p-0 flex items-center justify-center text-[10px]"
                >
                  {action.badge}
                </Badge>
              )}
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
