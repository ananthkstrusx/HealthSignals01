import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { User, Stethoscope, Shield, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ViewMode } from '../types/SeniorCareState';

interface ModeSwitcherProps {
  currentMode: ViewMode;
  onModeChange: (mode: ViewMode) => void;
  isSuperUser: boolean;
  isPhysician: boolean;
}

const modeConfig: Record<ViewMode, { label: string; icon: typeof User; description: string }> = {
  patient: {
    label: 'Patient View',
    icon: User,
    description: 'Simplified health metrics'
  },
  clinician: {
    label: 'Clinician View',
    icon: Stethoscope,
    description: 'Detailed clinical data'
  },
  admin: {
    label: 'Admin View',
    icon: Shield,
    description: 'Full system access'
  }
};

export function SeniorCareModeSwitcher({ 
  currentMode, 
  onModeChange, 
  isSuperUser,
  isPhysician 
}: ModeSwitcherProps) {
  const CurrentIcon = modeConfig[currentMode].icon;
  
  // Determine available modes based on permissions
  const availableModes: ViewMode[] = ['patient'];
  if (isPhysician) availableModes.push('clinician');
  if (isSuperUser) availableModes.push('admin');

  if (availableModes.length === 1) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <CurrentIcon className="h-4 w-4" />
          <span className="hidden sm:inline">{modeConfig[currentMode].label}</span>
          <ChevronDown className="h-3 w-3 opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {availableModes.map((mode) => {
          const config = modeConfig[mode];
          const Icon = config.icon;
          return (
            <DropdownMenuItem
              key={mode}
              onClick={() => onModeChange(mode)}
              className={cn(
                "flex items-start gap-3 p-3 cursor-pointer",
                currentMode === mode && "bg-accent"
              )}
            >
              <Icon className="h-4 w-4 mt-0.5 shrink-0" />
              <div className="flex flex-col">
                <span className="font-medium">{config.label}</span>
                <span className="text-xs text-muted-foreground">{config.description}</span>
              </div>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
