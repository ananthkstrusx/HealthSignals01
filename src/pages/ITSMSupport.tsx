import React, { useState } from 'react';
import { Headphones, BarChart3, MessageSquare, Clock, Brain, BookOpen, TrendingUp, Shield, Settings } from 'lucide-react';
import { DataInputMobileLayout } from '@/components/data-input/DataInputMobileLayout';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import SupportDashboard from '@/components/itsm/SupportDashboard';
import TicketManager from '@/components/itsm/TicketManager';
import AITriagePanel from '@/components/itsm/AITriagePanel';
import KnowledgeBasePanel from '@/components/itsm/KnowledgeBasePanel';
import SLAEscalationPanel from '@/components/itsm/SLAEscalationPanel';
import SupportAnalytics from '@/components/itsm/SupportAnalytics';
import SupportAuditLog from '@/components/itsm/SupportAuditLog';
import SupportSettings from '@/components/itsm/SupportSettings';

type SupportTileId = 'dashboard' | 'tickets' | 'ai_triage' | 'knowledge_base' | 'sla' | 'analytics' | 'audit' | 'settings';

interface TileConfig {
  id: SupportTileId;
  label: string;
  icon: React.ElementType;
  description: string;
  content: React.ReactNode;
}

const ITSMSupport: React.FC = () => {
  const [activeTile, setActiveTile] = useState<SupportTileId>('dashboard');

  const tiles: TileConfig[] = [
    { id: 'dashboard', label: 'Dashboard', icon: BarChart3, description: 'Overview & KPIs', content: <SupportDashboard /> },
    { id: 'tickets', label: 'Tickets', icon: MessageSquare, description: 'Manage requests', content: <TicketManager /> },
    { id: 'ai_triage', label: 'AI Triage', icon: Brain, description: 'AI classification', content: <AITriagePanel /> },
    { id: 'knowledge_base', label: 'Knowledge Base', icon: BookOpen, description: 'Documentation', content: <KnowledgeBasePanel /> },
    { id: 'sla', label: 'SLA & Escalation', icon: Clock, description: 'Service levels', content: <SLAEscalationPanel /> },
    { id: 'analytics', label: 'Analytics', icon: TrendingUp, description: 'Reports', content: <SupportAnalytics /> },
    { id: 'audit', label: 'Audit Log', icon: Shield, description: 'Activity trail', content: <SupportAuditLog /> },
    { id: 'settings', label: 'Settings', icon: Settings, description: 'Configuration', content: <SupportSettings /> },
  ];

  const activeTileConfig = tiles.find(t => t.id === activeTile);

  return (
    <DataInputMobileLayout
      title="Support Operations Center"
      description="AI-Driven Support Platform — Classify, triage, escalate, and resolve issues across all applications"
      icon={Headphones}
    >
      {/* Badges */}
      <div className="flex flex-wrap gap-2 mb-4">
        <Badge className="bg-united-navy text-white border-united-navy">
          <Brain className="h-3 w-3 mr-1" />
          AI-Powered Triage
        </Badge>
        <Badge variant="outline" className="border-united-navy text-united-navy">
          <Clock className="h-3 w-3 mr-1" />
          SLA Monitoring
        </Badge>
        <Badge variant="outline" className="border-united-navy text-united-navy">
          <Shield className="h-3 w-3 mr-1" />
          Full Audit Trail
        </Badge>
      </div>

      {/* Tile Navigation */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 mb-6">
        {tiles.map((tile) => {
          const Icon = tile.icon;
          const isActive = activeTile === tile.id;

          return (
            <button
              key={tile.id}
              onClick={() => setActiveTile(tile.id)}
              className={cn(
                "flex flex-col items-center justify-center rounded-lg border-2 transition-all duration-200",
                "min-h-[88px] p-3 sm:p-4 touch-manipulation",
                "focus:outline-none focus:ring-2 focus:ring-united-gold/50",
                "hover:shadow-md",
                isActive
                  ? "bg-united-navy text-white border-united-gold shadow-lg"
                  : "bg-white dark:bg-card border-united-blue-light hover:border-united-gold"
              )}
            >
              <Icon className={cn("h-6 w-6 sm:h-7 sm:w-7 mb-1.5", isActive ? "text-white" : "text-black dark:text-white")} />
              <span className={cn("font-semibold text-xs sm:text-sm text-center", isActive ? "text-white" : "text-black dark:text-white")}>
                {tile.label}
              </span>
              <span className={cn("text-[10px] sm:text-xs mt-1 text-center hidden sm:block", isActive ? "text-white/80" : "text-black/70 dark:text-white/70")}>
                {tile.description}
              </span>
            </button>
          );
        })}
      </div>

      {activeTileConfig?.content}
    </DataInputMobileLayout>
  );
};

export default ITSMSupport;
