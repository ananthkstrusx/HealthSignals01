import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { User, Mail, Phone, Calendar, MapPin, Heart } from 'lucide-react';
import { format } from 'date-fns';

interface ViewPatientProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patientId: string;
}

export const ViewPatientProfileDialog: React.FC<ViewPatientProfileDialogProps> = ({
  open,
  onOpenChange,
  patientId,
}) => {
  const { data: profile, isLoading } = useQuery({
    queryKey: ['patient-profile', patientId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('senior_consent_management')
        .select('*')
        .eq('id', patientId)
        .single();

      if (error) throw error;
      return data;
    },
    enabled: open && !!patientId,
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Patient Profile
          </DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="py-8 text-center text-muted-foreground">Loading profile...</div>
        ) : profile ? (
          <div className="space-y-4 sm:space-y-6">
            {/* Profile Header */}
            <div className="flex flex-col sm:flex-row items-center gap-4 pb-4 border-b">
              <Avatar className="h-20 w-20 sm:h-24 sm:w-24">
                <AvatarImage src={''} />
                <AvatarFallback className="text-lg sm:text-xl">
                  {profile.senior_name?.[0] || 'P'}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 text-center sm:text-left space-y-1">
                <h3 className="text-xl sm:text-2xl font-bold">
                  {profile.senior_name || 'Unknown'}
                </h3>
                <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
                  <Badge variant="outline">Patient</Badge>
                  {profile.date_of_birth && (
                    <Badge variant="secondary">
                      Age: {new Date().getFullYear() - new Date(profile.date_of_birth).getFullYear()}
                    </Badge>
                  )}
                  {profile.care_plan_type && (
                    <Badge variant="outline" className="capitalize">
                      {profile.care_plan_type}
                    </Badge>
                  )}
                </div>
              </div>
            </div>

            {/* Contact Information */}
            <Card>
              <CardContent className="pt-6 space-y-3">
                <h4 className="font-semibold mb-3 flex items-center gap-2">
                  <Mail className="h-4 w-4" />
                  Contact Information
                </h4>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <div className="flex items-start gap-2">
                    <Mail className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-xs text-muted-foreground">Email</p>
                      <p className="font-medium break-all">{profile.senior_contact_email || 'N/A'}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2">
                    <Phone className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-xs text-muted-foreground">Phone</p>
                      <p className="font-medium">{profile.senior_contact_phone || 'N/A'}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-xs text-muted-foreground">Date of Birth</p>
                      <p className="font-medium">
                        {profile.date_of_birth
                          ? format(new Date(profile.date_of_birth), 'PPP')
                          : 'N/A'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2">
                    <User className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-xs text-muted-foreground">Gender</p>
                      <p className="font-medium capitalize">{profile.gender || 'N/A'}</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Additional Information */}
            <Card>
              <CardContent className="pt-6 space-y-3">
                <h4 className="font-semibold mb-3 flex items-center gap-2">
                  <Heart className="h-4 w-4" />
                  Medical Information
                </h4>
                
                <div className="space-y-2 text-sm">
                  <div>
                    <p className="text-xs text-muted-foreground">Consent Status</p>
                    <p className="font-medium capitalize">{profile.consent_status || 'N/A'}</p>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground">Consent Channel</p>
                    <p className="font-medium capitalize">{profile.consent_channel || 'N/A'}</p>
                  </div>

                  {profile.address && (
                    <div className="flex items-start gap-2 pt-2">
                      <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-xs text-muted-foreground">Address</p>
                        <p className="font-medium">{profile.address}</p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Account Status */}
            <div className="text-xs text-muted-foreground border-t pt-4">
              <p>Member since: {format(new Date(profile.created_at), 'PPP')}</p>
              <p>Last updated: {format(new Date(profile.updated_at), 'PPP')}</p>
            </div>
          </div>
        ) : (
          <div className="py-8 text-center text-muted-foreground">Profile not found</div>
        )}
      </DialogContent>
    </Dialog>
  );
};
