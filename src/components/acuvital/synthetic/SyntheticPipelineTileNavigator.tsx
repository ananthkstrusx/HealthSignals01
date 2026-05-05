/**
 * Synthetic Pipeline Tile Navigator
 * United Airlines-themed 14-module grid with dependencies
 */

import React from 'react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import {
  Users,
  Scale,
  Stethoscope,
  Heart,
  Activity,
  Droplets,
  Camera,
  Video,
  Clock,
  AlertTriangle,
  Shield,
  Lock,
  GitBranch,
  CheckCircle2,
  Sliders,
  BarChart3,
  BookOpen,
  Zap,
  Waves,
  Wind,
  Move,
  ArrowLeftRight,
  Compass,
  ShieldCheck,
  Brain,
} from 'lucide-react';
import { SyntheticPipelineModule, MODULE_CONFIGS } from '@/types/syntheticPipelineTypes';

const MODULE_ICONS: Record<SyntheticPipelineModule, React.ElementType> = {
  population: Users,
  bmi_composition: Scale,
  clinical_conditions: Stethoscope,
  ecg_ground_truth: Heart,
  ecg_derived_labels: Activity,
  bp_vascular: Droplets,
  rppg_synthesis: Camera,
  video_domain: Video,
  circadian_timeseries: Clock,
  arrhythmia_distortion: AlertTriangle,
  fairness_audit: Shield,
  schema_lock: Lock,
  data_split: GitBranch,
  pipeline_validation: CheckCircle2,
  coefficient_deployment: Zap,
  post_training_calibration: Sliders,
  cause_effect_dashboard: BarChart3,
  system_authority: BookOpen,
  // PhysioTrace™ Signal Enhancement
  microvascular_enhancement: Waves,
  respiratory_cardiac_coupling: Wind,
  motion_artifact_classifier: Move,
  cross_system_load: ArrowLeftRight,
  context_anchoring: Compass,
  signal_reliability: ShieldCheck,
  nce_synthetic_training: Brain,
};

interface ModuleStatus {
  module: SyntheticPipelineModule;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'locked';
  progress?: number;
  recordsProcessed?: number;
}

interface SyntheticPipelineTileNavigatorProps {
  selectedModule: SyntheticPipelineModule | null;
  onSelectModule: (module: SyntheticPipelineModule) => void;
  moduleStatuses: ModuleStatus[];
  isRunning: boolean;
}

export function SyntheticPipelineTileNavigator({
  selectedModule,
  onSelectModule,
  moduleStatuses,
  isRunning,
}: SyntheticPipelineTileNavigatorProps) {
  const getModuleStatus = (moduleId: SyntheticPipelineModule): ModuleStatus | undefined => {
    return moduleStatuses.find(s => s.module === moduleId);
  };

  const getStatusColor = (status: ModuleStatus['status']) => {
    switch (status) {
      case 'completed':
        return 'bg-green-500';
      case 'running':
        return 'bg-blue-500 animate-pulse';
      case 'failed':
        return 'bg-red-500';
      case 'locked':
        return 'bg-gray-400';
      default:
        return 'bg-gray-300';
    }
  };

  const getStatusBadge = (status: ModuleStatus['status']) => {
    switch (status) {
      case 'completed':
        return <Badge className="text-[9px] bg-green-500 text-white">Done</Badge>;
      case 'running':
        return <Badge className="text-[9px] bg-blue-500 text-white animate-pulse">Running</Badge>;
      case 'failed':
        return <Badge className="text-[9px] bg-red-500 text-white">Failed</Badge>;
      case 'locked':
        return <Badge className="text-[9px] bg-gray-400 text-white">Locked</Badge>;
      default:
        return null;
    }
  };

  const checkDependenciesMet = (moduleId: SyntheticPipelineModule): boolean => {
    const config = MODULE_CONFIGS.find(m => m.id === moduleId);
    if (!config || config.dependencies.length === 0) return true;

    return config.dependencies.every(dep => {
      const depStatus = getModuleStatus(dep);
      return depStatus?.status === 'completed';
    });
  };

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-8 gap-3">
      {MODULE_CONFIGS.map((config) => {
        const Icon = MODULE_ICONS[config.id];
        const status = getModuleStatus(config.id);
        const isActive = selectedModule === config.id;
        const dependenciesMet = checkDependenciesMet(config.id);
        const isLocked = !dependenciesMet && status?.status !== 'completed';

        return (
          <button
            key={config.id}
            onClick={() => onSelectModule(config.id)}
            disabled={isRunning && status?.status !== 'running'}
            className={cn(
              'relative flex flex-col items-center justify-center p-3 rounded-lg border-2 transition-all duration-200',
              'min-h-[100px] text-center touch-manipulation',
              isActive
                ? 'bg-[hsl(210,100%,13%)] text-white border-[hsl(45,50%,52%)] shadow-lg'
                : isLocked
                  ? 'bg-gray-100 dark:bg-gray-800 border-gray-300 cursor-not-allowed opacity-60'
                  : 'bg-white dark:bg-card border-[hsl(210,100%,95%)] hover:border-[hsl(45,50%,52%)] hover:shadow-md'
            )}
          >
            {/* Status indicator */}
            <div className={cn(
              'absolute top-2 right-2 w-2 h-2 rounded-full',
              status ? getStatusColor(status.status) : 'bg-gray-300'
            )} />

            <Icon
              className={cn(
                'h-5 w-5 mb-2',
                isActive ? 'text-[hsl(45,50%,52%)]' : isLocked ? 'text-gray-400' : 'text-[hsl(210,100%,13%)]'
              )}
            />

            <span
              className={cn(
                'text-xs font-semibold leading-tight',
                isActive ? 'text-white' : isLocked ? 'text-gray-400' : 'text-[hsl(210,100%,13%)]'
              )}
            >
              {config.label}
            </span>

            <span
              className={cn(
                'text-[10px] mt-1 leading-tight',
                isActive ? 'text-white/80' : 'text-muted-foreground'
              )}
            >
              {config.description}
            </span>

            {/* Progress bar */}
            {status?.status === 'running' && status.progress !== undefined && (
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-200 rounded-b-lg overflow-hidden">
                <div 
                  className="h-full bg-[hsl(45,50%,52%)] transition-all duration-300"
                  style={{ width: `${status.progress}%` }}
                />
              </div>
            )}

            {/* Status badge */}
            <div className="absolute top-1 left-1">
              {status && getStatusBadge(status.status)}
            </div>

            {/* Dependency indicator */}
            {config.dependencies.length > 0 && !isActive && (
              <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 flex gap-0.5">
                {config.dependencies.map((dep, idx) => {
                  const depStatus = getModuleStatus(dep);
                  return (
                    <div
                      key={idx}
                      className={cn(
                        'w-1.5 h-1.5 rounded-full',
                        depStatus?.status === 'completed' ? 'bg-green-400' : 'bg-gray-300'
                      )}
                    />
                  );
                })}
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}
