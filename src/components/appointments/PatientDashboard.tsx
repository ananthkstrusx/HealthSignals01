
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Calendar, Clock, Download, FileText, Video, MapPin, Phone } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Appointment } from '@/types/appointments';

interface ConsultationReport {
  id: string;
  appointment_id: string;
  consultation_summary: string | null;
  physician_notes: string | null;
  test_recommendations: any[];
  prescription_details: any;
  follow_up_required: boolean;
  follow_up_date?: string | null;
  report_pdf_url?: string | null;
  created_at: string;
}

const PatientDashboard = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [consultationReports, setConsultationReports] = useState<ConsultationReport[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.id) {
      loadPatientData();
    }
  }, [user?.id]);

  const loadPatientData = async () => {
    try {
      // Load appointments
      const { data: appointmentsData, error: appointmentsError } = await supabase
        .from('appointments')
        .select('*')
        .eq('patient_id', user?.id)
        .order('appointment_date', { ascending: false });

      if (appointmentsError) throw appointmentsError;

      // Transform appointments data to match our interface
      const transformedAppointments: Appointment[] = (appointmentsData || []).map(item => ({
        id: item.id,
        patient_id: item.patient_id,
        physician_id: item.physician_id,
        appointment_date: item.appointment_date,
        appointment_time: item.appointment_time,
        appointment_type: item.appointment_type as 'consultation' | 'follow_up' | 'emergency' | 'routine_checkup',
        status: item.status as 'scheduled' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled' | 'no_show',
        meeting_platform: item.meeting_platform as 'teams' | 'google_meet' | 'in_person',
        meeting_url: item.meeting_url,
        meeting_id: item.meeting_id,
        auto_record: item.auto_record,
        auto_transcribe: item.auto_transcribe,
        virtual_waiting_room: item.virtual_waiting_room,
        notes: item.notes,
        duration_minutes: item.duration_minutes,
        created_at: item.created_at,
        updated_at: item.updated_at,
        created_by: item.created_by
      }));

      // Load consultation reports
      const { data: reportsData, error: reportsError } = await supabase
        .from('consultation_reports')
        .select('*')
        .eq('patient_id', user?.id)
        .order('created_at', { ascending: false });

      if (reportsError) throw reportsError;

      // Transform reports data to match our interface
      const transformedReports: ConsultationReport[] = (reportsData || []).map(item => ({
        id: item.id,
        appointment_id: item.appointment_id,
        consultation_summary: item.consultation_summary,
        physician_notes: item.physician_notes,
        test_recommendations: Array.isArray(item.test_recommendations) 
          ? item.test_recommendations 
          : [],
        prescription_details: typeof item.prescription_details === 'object' && item.prescription_details !== null 
          ? item.prescription_details 
          : {},
        follow_up_required: item.follow_up_required,
        follow_up_date: item.follow_up_date,
        report_pdf_url: item.report_pdf_url,
        created_at: item.created_at
      }));

      setAppointments(transformedAppointments);
      setConsultationReports(transformedReports);
    } catch (error) {
      console.error('Error loading patient data:', error);
      toast({
        title: 'Error',
        description: 'Failed to load your appointment data',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'confirmed':
        return 'bg-blue-100 text-blue-800';
      case 'scheduled':
        return 'bg-yellow-100 text-yellow-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const joinVirtualMeeting = (appointment: Appointment) => {
    if (appointment.meeting_url) {
      window.open(appointment.meeting_url, '_blank');
    }
  };

  const downloadReport = async (reportId: string, reportUrl?: string | null) => {
    if (reportUrl) {
      window.open(reportUrl, '_blank');
    } else {
      // Generate and download report
      try {
        // In a real app, this would call an API to generate the PDF
        toast({
          title: 'Generating Report',
          description: 'Your consultation report is being prepared for download.',
        });
      } catch (error) {
        toast({
          title: 'Error',
          description: 'Failed to download report',
          variant: 'destructive',
        });
      }
    }
  };

  const upcomingAppointments = appointments.filter(apt => 
    new Date(`${apt.appointment_date}T${apt.appointment_time}`) > new Date() &&
    apt.status !== 'cancelled'
  );

  const pastAppointments = appointments.filter(apt => 
    new Date(`${apt.appointment_date}T${apt.appointment_time}`) <= new Date() ||
    apt.status === 'completed'
  );

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-300 rounded w-1/4 mb-4"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-64 bg-gray-300 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Patient Dashboard</h1>
        <p className="text-muted-foreground">
          Manage your appointments and view consultation history
        </p>
      </div>

      <Tabs defaultValue="upcoming" className="space-y-6">
        <TabsList>
          <TabsTrigger value="upcoming" className="flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Upcoming ({upcomingAppointments.length})
          </TabsTrigger>
          <TabsTrigger value="past" className="flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Past Appointments ({pastAppointments.length})
          </TabsTrigger>
          <TabsTrigger value="reports" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Reports ({consultationReports.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upcoming" className="space-y-4">
          {upcomingAppointments.length === 0 ? (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center py-8">
                  <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium mb-2">No upcoming appointments</h3>
                  <p className="text-muted-foreground">
                    Schedule your next consultation with our medical team.
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {upcomingAppointments.map(appointment => (
                <Card key={appointment.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">
                        {appointment.appointment_type.replace('_', ' ').toUpperCase()}
                      </CardTitle>
                      <Badge className={getStatusColor(appointment.status)}>
                        {appointment.status}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center gap-2 text-sm">
                      <Calendar className="h-4 w-4" />
                      {new Date(appointment.appointment_date).toLocaleDateString()}
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Clock className="h-4 w-4" />
                      {appointment.appointment_time}
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      {appointment.meeting_platform === 'in_person' ? (
                        <>
                          <MapPin className="h-4 w-4" />
                          In-Person Consultation
                        </>
                      ) : (
                        <>
                          <Video className="h-4 w-4" />
                          {appointment.meeting_platform === 'teams' ? 'Microsoft Teams' : 'Google Meet'}
                        </>
                      )}
                    </div>

                    {appointment.meeting_platform !== 'in_person' && appointment.meeting_url && (
                      <Button 
                        onClick={() => joinVirtualMeeting(appointment)}
                        className="w-full"
                        variant="outline"
                      >
                        <Video className="h-4 w-4 mr-2" />
                        Join Virtual Meeting
                      </Button>
                    )}

                    {appointment.notes && (
                      <div className="text-sm text-muted-foreground">
                        <strong>Notes:</strong> {appointment.notes}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="past" className="space-y-4">
          {pastAppointments.length === 0 ? (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center py-8">
                  <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium mb-2">No past appointments</h3>
                  <p className="text-muted-foreground">
                    Your appointment history will appear here.
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pastAppointments.map(appointment => {
                const report = consultationReports.find(r => r.appointment_id === appointment.id);
                return (
                  <Card key={appointment.id}>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-lg">
                          {appointment.appointment_type.replace('_', ' ').toUpperCase()}
                        </CardTitle>
                        <Badge className={getStatusColor(appointment.status)}>
                          {appointment.status}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex items-center gap-2 text-sm">
                        <Calendar className="h-4 w-4" />
                        {new Date(appointment.appointment_date).toLocaleDateString()}
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <Clock className="h-4 w-4" />
                        {appointment.appointment_time}
                      </div>

                      {report && (
                        <div className="space-y-2">
                          {report.consultation_summary && (
                            <div className="text-sm">
                              <strong>Summary:</strong> {report.consultation_summary}
                            </div>
                          )}
                          {report.follow_up_required && (
                            <div className="text-sm text-orange-600">
                              <strong>Follow-up required:</strong> {report.follow_up_date}
                            </div>
                          )}
                          <Button
                            onClick={() => downloadReport(report.id, report.report_pdf_url)}
                            variant="outline"
                            size="sm"
                            className="w-full"
                          >
                            <Download className="h-4 w-4 mr-2" />
                            Download Report
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="reports" className="space-y-4">
          {consultationReports.length === 0 ? (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center py-8">
                  <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium mb-2">No consultation reports</h3>
                  <p className="text-muted-foreground">
                    Your consultation reports will appear here after appointments.
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {consultationReports.map(report => (
                <Card key={report.id}>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <span>Consultation Report</span>
                      <Badge variant="outline">
                        {new Date(report.created_at).toLocaleDateString()}
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {report.consultation_summary && (
                      <div>
                        <h4 className="font-medium mb-2">Summary</h4>
                        <p className="text-sm text-muted-foreground">{report.consultation_summary}</p>
                      </div>
                    )}

                    {report.physician_notes && (
                      <div>
                        <h4 className="font-medium mb-2">Physician Notes</h4>
                        <p className="text-sm text-muted-foreground">{report.physician_notes}</p>
                      </div>
                    )}

                    {report.test_recommendations && report.test_recommendations.length > 0 && (
                      <div>
                        <h4 className="font-medium mb-2">Recommended Tests</h4>
                        <ul className="text-sm text-muted-foreground list-disc list-inside">
                          {report.test_recommendations.map((test, index) => (
                            <li key={index}>{String(test)}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {report.follow_up_required && (
                      <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
                        <h4 className="font-medium text-orange-900 mb-1">Follow-up Required</h4>
                        <p className="text-sm text-orange-800">
                          Please schedule a follow-up appointment{report.follow_up_date && ` by ${new Date(report.follow_up_date).toLocaleDateString()}`}
                        </p>
                      </div>
                    )}

                    <Button
                      onClick={() => downloadReport(report.id, report.report_pdf_url)}
                      variant="outline"
                      className="w-full"
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Download Full Report
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default PatientDashboard;
