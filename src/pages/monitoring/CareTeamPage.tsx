import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { UsersRound, ArrowLeft, Circle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { mockCareTeams, ROLE_COLORS } from '@/services/monitoring/careTeamService';
import { cn } from '@/lib/utils';

const CareTeamPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate('/monitoring')} className="touch-manipulation">
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <UsersRound className="h-7 w-7 text-united-navy dark:text-united-gold" />
        <div>
          <h1 className="text-2xl font-bold text-foreground">Care Team</h1>
          <p className="text-sm text-muted-foreground">RBAC care team assignments & roles</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {mockCareTeams.map(ct => (
          <Card key={ct.patientId} className="border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">{ct.patientName}</CardTitle>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="font-mono">{ct.patientId}</span>
                <span>•</span>
                <span>{ct.bed}</span>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {ct.members.map(m => (
                <div key={m.id} className="flex items-center justify-between py-1.5 border-b border-border last:border-0">
                  <div className="flex items-center gap-2">
                    <Circle className={cn('h-2 w-2 fill-current', m.onDuty ? 'text-success' : 'text-muted-foreground')} />
                    <span className="text-sm text-foreground">{m.name}</span>
                  </div>
                  <Badge variant="outline" className={cn('text-[10px]', ROLE_COLORS[m.role])}>
                    {m.role.replace('_', ' ')}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default CareTeamPage;
