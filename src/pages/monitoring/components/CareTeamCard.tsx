import React from 'react';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Phone, MessageSquare, RefreshCw, Clock, UserPlus } from 'lucide-react';
import { DutyAssignment } from '@/services/monitoring/patientMonitoringService';
import { format } from 'date-fns';

interface CareTeamCardProps {
  careTeam: DutyAssignment[];
  mode: 'inpatient' | 'outpatient';
  onContact?: (staffId: string) => void;
  onHandoff?: () => void;
  onAddStaff?: () => void;
  isLoading?: boolean;
  className?: string;
}

export function CareTeamCard({
  careTeam,
  mode,
  onContact,
  onHandoff,
  onAddStaff,
  isLoading,
  className,
}: CareTeamCardProps) {
  const getRoleIcon = (role: string) => {
    switch (role.toLowerCase()) {
      case 'duty_nurse':
      case 'clinic_nurse':
        return '👩‍⚕️';
      case 'attending_physician':
      case 'physician':
        return '👨‍⚕️';
      case 'on_call_physician':
        return '🏥';
      case 'specialist':
        return '🔬';
      default:
        return '👤';
    }
  };

  const getRoleLabel = (role: string) => {
    return role.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  };

  const formatShiftTime = (start: string, end: string) => {
    return `${format(new Date(start), 'h:mm a')} - ${format(new Date(end), 'h:mm a')}`;
  };

  return (
    <Card className={cn('', className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            {mode === 'inpatient' ? 'CARE TEAM (Shift-Based)' : 'CARE TEAM (Appointment)'}
          </CardTitle>
          {onAddStaff && (
            <Button variant="ghost" size="sm" onClick={onAddStaff}>
              <UserPlus className="h-4 w-4" />
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? (
          <div className="flex items-center justify-center py-8 text-muted-foreground">
            <RefreshCw className="h-4 w-4 animate-spin mr-2" />
            Loading care team...
          </div>
        ) : careTeam.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <p>No care team assigned</p>
            {onAddStaff && (
              <Button variant="outline" size="sm" className="mt-2" onClick={onAddStaff}>
                <UserPlus className="h-4 w-4 mr-2" />
                Add Staff
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {careTeam.map((member) => (
              <div
                key={member.id}
                className={cn(
                  'flex items-center gap-3 p-2 rounded-lg',
                  member.is_primary && 'bg-primary/5 border border-primary/20'
                )}
              >
                <div className="text-2xl">{getRoleIcon(member.role_type)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium truncate">
                      {member.staff_profile
                        ? `${member.staff_profile.first_name} ${member.staff_profile.last_name}`
                        : 'Unknown Staff'}
                    </span>
                    {member.is_primary && (
                      <Badge variant="default" className="text-xs">Primary</Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {getRoleLabel(member.role_type)}
                  </p>
                  {mode === 'inpatient' ? (
                    <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
                      <Clock className="h-3 w-3" />
                      <span>Shift: {formatShiftTime(member.shift_start, member.shift_end)}</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
                      <Clock className="h-3 w-3" />
                      <span>Appt: {format(new Date(member.shift_start), 'h:mm a')}</span>
                    </div>
                  )}
                </div>
                {onContact && (
                  <div className="flex flex-col gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => onContact(member.staff_id)}
                    >
                      <Phone className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => onContact(member.staff_id)}
                    >
                      <MessageSquare className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Action Buttons */}
        {mode === 'inpatient' && onHandoff && careTeam.length > 0 && (
          <div className="pt-3 border-t">
            <Button variant="outline" className="w-full" onClick={onHandoff}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Handoff
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
