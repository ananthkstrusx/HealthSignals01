/**
 * Monitoring Tile Navigator
 * UA-themed tile grid for Forecura Monitoring landing page
 * Selected tile shows UA Navy + Gold; inactive tiles show white bg + black text
 */

import React from 'react';
import { cn } from '@/lib/utils';
import {
  LayoutGrid, Box, Sparkles, Users, Tablet,
  CheckCircle, Server, AlertTriangle, LucideIcon,
  Network, Ambulance, Building2, HeartPulse, UsersRound, BookOpen, Brain,
} from 'lucide-react';

export interface MonitoringTile {
  id: string;
  label: string;
  icon: LucideIcon;
  description: string;
}

export const tiles: MonitoringTile[] = [
  { id: 'overview', label: 'Risk Overview', icon: LayoutGrid, description: 'Patient risk triage grid' },
  { id: 'digital-twin', label: 'Digital Twin', icon: Box, description: 'TwinSphere visualization' },
  { id: 'insights', label: 'AI Insights', icon: Sparkles, description: 'Governed AI insight moments' },
  { id: 'admissions', label: 'Admissions', icon: Users, description: 'Patient admissions management' },
  { id: 'bedside', label: 'Bedside', icon: Tablet, description: 'Bedside live monitoring' },
  { id: 'validation', label: 'Validation', icon: CheckCircle, description: 'Clinician validation queue' },
  { id: 'devices', label: 'Devices', icon: Server, description: 'Device registry & gateway' },
  { id: 'alerts', label: 'Alerts', icon: AlertTriangle, description: 'Alerts & drift monitoring' },
  { id: 'integration-hub', label: 'Integration Hub', icon: Network, description: 'Device, EMS & EMR adapters' },
  { id: 'ems', label: 'EMS Telemetry', icon: Ambulance, description: 'Incoming ambulance patients' },
  { id: 'nurse-station', label: 'Nurse Station', icon: Users, description: 'Multi-patient risk ranking' },
  { id: 'command-center', label: 'Command Center', icon: Building2, description: 'Hospital-wide monitoring' },
  { id: 'ecg', label: 'ECG / Cardiovolt', icon: HeartPulse, description: 'ECG waveform analysis' },
  { id: 'care-team', label: 'Care Team', icon: UsersRound, description: 'RBAC team & consent' },
  { id: 'device-catalog', label: 'Device Catalog', icon: BookOpen, description: 'Supported device integrations' },
  { id: 'neurocognitive', label: 'NeuroCognitive', icon: Brain, description: 'Brain-aligned cognitive intelligence' },
];

interface MonitoringTileNavigatorProps {
  activeTile: string | null;
  onSelect: (id: string) => void;
}

export function MonitoringTileNavigator({ activeTile, onSelect }: MonitoringTileNavigatorProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
      {tiles.map((tile) => {
        const Icon = tile.icon;
        const isActive = activeTile === tile.id;
        return (
          <button
            key={tile.id}
            onClick={() => onSelect(tile.id)}
            className={cn(
              "flex flex-col items-center justify-center p-4 sm:p-6 rounded-lg border-2 transition-all duration-200",
              "min-h-[88px] touch-manipulation",
              "focus:outline-none focus:ring-2 focus:ring-united-gold/50",
              isActive
                ? "bg-united-navy-dark border-united-gold shadow-lg"
                : "bg-white border-border hover:border-united-gold hover:shadow-md"
            )}
          >
            <Icon className={cn(
              "h-8 w-8 mb-2",
              isActive ? "text-white" : "text-foreground"
            )} />
            <span className={cn(
              "font-semibold text-sm sm:text-base",
              isActive ? "text-white" : "text-foreground"
            )}>
              {tile.label}
            </span>
            <span className={cn(
              "text-xs mt-1 text-center hidden sm:block",
              isActive ? "text-white/70" : "text-muted-foreground"
            )}>
              {tile.description}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export default MonitoringTileNavigator;
