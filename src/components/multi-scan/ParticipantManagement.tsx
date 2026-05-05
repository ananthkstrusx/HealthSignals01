import React, { useEffect, useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Users, Activity, Calendar, TrendingUp } from 'lucide-react';
import { useParticipantManagement } from '@/hooks/multi-scan/useParticipantManagement';
import { ScanParticipant } from '@/types/multiScan';
import { formatDistanceToNow } from 'date-fns';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

interface ParticipantManagementProps {
  userId: string;
}

export const ParticipantManagement: React.FC<ParticipantManagementProps> = ({ userId }) => {
  const { participants, fetchParticipants, isLoading } = useParticipantManagement(userId);
  const [selectedParticipant, setSelectedParticipant] = useState<ScanParticipant | null>(null);

  useEffect(() => {
    fetchParticipants();
  }, [fetchParticipants]);

  // Sort participants alphabetically by full_name
  const sortedParticipants = useMemo(() => {
    return [...participants].sort((a, b) => 
      a.full_name.localeCompare(b.full_name, undefined, { sensitivity: 'base' })
    );
  }, [participants]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'default';
      case 'inactive':
        return 'secondary';
      case 'archived':
        return 'outline';
      default:
        return 'default';
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <Activity className="h-5 w-5 animate-spin mr-2" />
            <span>Loading participants...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Participant Management
          </CardTitle>
          <CardDescription>
            View and manage registered participants
          </CardDescription>
        </CardHeader>
        <CardContent>
          {sortedParticipants.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No participants registered yet. Use the Onboarding tab to add participants.
            </div>
          ) : (
            <Accordion type="single" collapsible className="space-y-2">
              {sortedParticipants.map((participant) => (
                <AccordionItem 
                  key={participant.id} 
                  value={participant.id}
                  className="border rounded-lg px-4"
                >
                  <AccordionTrigger 
                    className="hover:no-underline py-4"
                    onClick={() => setSelectedParticipant(participant)}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 w-full pr-4">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-lg text-left">{participant.full_name}</h3>
                        <Badge variant={getStatusColor(participant.status)}>
                          {participant.status}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <Activity className="h-4 w-4" />
                        <span className="font-semibold">{participant.scan_count}</span>
                        <span className="text-muted-foreground">scans</span>
                      </div>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="pb-4">
                    <div className="space-y-4 pt-2">
                      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm text-muted-foreground">
                        {participant.gender && (
                          <div>Gender: {participant.gender}</div>
                        )}
                        {participant.date_of_birth && (
                          <div>DOB: {new Date(participant.date_of_birth).toLocaleDateString()}</div>
                        )}
                        {participant.city && (
                          <div>City: {participant.city}</div>
                        )}
                        {participant.pin_code && (
                          <div>PIN: {participant.pin_code}</div>
                        )}
                      </div>

                      {participant.height_cm && participant.weight_kg && (
                        <div className="flex gap-4 text-sm">
                          <span>Height: {participant.height_cm} cm</span>
                          <span>Weight: {participant.weight_kg} kg</span>
                          {participant.bmi && (
                            <span>BMI: {participant.bmi.toFixed(1)}</span>
                          )}
                        </div>
                      )}

                      <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                        {participant.last_scan_date && (
                          <div className="flex items-center gap-2">
                            <Calendar className="h-3 w-3" />
                            Last scan: {formatDistanceToNow(new Date(participant.last_scan_date), { addSuffix: true })}
                          </div>
                        )}
                        <div className="flex items-center gap-2">
                          <TrendingUp className="h-3 w-3" />
                          Registered: {formatDistanceToNow(new Date(participant.onboarded_at), { addSuffix: true })}
                        </div>
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          )}
        </CardContent>
      </Card>

      {selectedParticipant && (
        <Card>
          <CardHeader>
            <CardTitle>Participant Details</CardTitle>
            <CardDescription>
              {selectedParticipant.full_name}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm text-muted-foreground">Gender</Label>
                  <p className="font-medium">{selectedParticipant.gender || 'Not specified'}</p>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Date of Birth</Label>
                  <p className="font-medium">
                    {selectedParticipant.date_of_birth 
                      ? new Date(selectedParticipant.date_of_birth).toLocaleDateString()
                      : 'Not specified'}
                  </p>
                </div>
              </div>

              {selectedParticipant.address && (
                <div>
                  <Label className="text-sm text-muted-foreground">Address</Label>
                  <p className="font-medium">
                    {selectedParticipant.address}
                    {selectedParticipant.city && `, ${selectedParticipant.city}`}
                    {selectedParticipant.state && `, ${selectedParticipant.state}`}
                    {selectedParticipant.pin_code && ` - ${selectedParticipant.pin_code}`}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label className="text-sm text-muted-foreground">Total Scans</Label>
                  <p className="text-2xl font-bold">{selectedParticipant.scan_count}</p>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Status</Label>
                  <Badge variant={getStatusColor(selectedParticipant.status)} className="mt-1">
                    {selectedParticipant.status}
                  </Badge>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Aadhar Method</Label>
                  <p className="font-medium">{selectedParticipant.aadhar_scan_method || 'none'}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

const Label: React.FC<{ className?: string; children: React.ReactNode }> = ({ className, children }) => (
  <label className={className}>{children}</label>
);
