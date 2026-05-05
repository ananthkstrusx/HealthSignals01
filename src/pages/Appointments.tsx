import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Plus, Calendar, Clock, Video, BarChart3, Settings, Users, Stethoscope, CreditCard, X, ChevronRight } from 'lucide-react';
import { useAppointments } from '@/hooks/useAppointments';
import { AppointmentBookingForm } from '@/components/appointments/AppointmentBookingForm';
import { AppointmentCard } from '@/components/appointments/AppointmentCard';
import { Appointment, AppointmentBookingData } from '@/types/appointments';
import { useAuth } from '@/contexts/AuthContext';
import PhysicianScheduleManager from '@/components/appointments/PhysicianScheduleManager';
import PatientDashboard from '@/components/appointments/PatientDashboard';
import AdminAnalyticsDashboard from '@/components/appointments/AdminAnalyticsDashboard';
import AppointmentPaymentProcessor from '@/components/appointments/AppointmentPaymentProcessor';
import { AppointmentConsentManager } from '@/components/appointments/AppointmentConsentManager';
import { AppointmentNotificationManager } from '@/components/appointments/AppointmentNotificationManager';
import { MedicalServiceMobileLayout } from '@/components/medical-services/MedicalServiceMobileLayout';
import { PhysicianTeamsCallManager } from '@/components/consultation/teams/PhysicianTeamsCallManager';
import { ConsultationRecordingsPanel } from '@/components/consultation/teams/ConsultationRecordingsPanel';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface TileConfig {
  id: string;
  title: string;
  description: string;
  icon: React.ElementType;
  badge?: string;
  badgeVariant?: 'default' | 'secondary' | 'outline' | 'destructive';
  roleRequired?: 'physician' | 'admin';
}

const Appointments = () => {
  const { user } = useAuth();
  const { appointments, loading, createAppointment, updateAppointment, cancelAppointment } = useAppointments();
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  const [selectedAppointmentForPayment, setSelectedAppointmentForPayment] = useState<string | null>(null);
  const [activeTile, setActiveTile] = useState<string | null>(null);

  const isPhysician = user?.role === 'physician' || user?.role === 'org_admin' || user?.role === 'super_user';
  const isAdmin = user?.role === 'org_admin' || user?.role === 'super_user';

  const handleCreateAppointment = async (data: AppointmentBookingData) => {
    try {
      await createAppointment(data);
      setShowBookingForm(false);
    } catch (error) {
      console.error('Failed to create appointment:', error);
    }
  };

  const handleEditAppointment = (appointment: Appointment) => {
    setEditingAppointment(appointment);
  };

  const handleUpdateAppointment = async (data: AppointmentBookingData) => {
    if (!editingAppointment) return;
    
    try {
      await updateAppointment(editingAppointment.id, data as Partial<Appointment>);
      setEditingAppointment(null);
    } catch (error) {
      console.error('Failed to update appointment:', error);
    }
  };

  const handleCancelAppointment = async (appointmentId: string) => {
    if (window.confirm('Are you sure you want to cancel this appointment?')) {
      try {
        await cancelAppointment(appointmentId, 'Cancelled by user');
      } catch (error) {
        console.error('Failed to cancel appointment:', error);
      }
    }
  };

  const handleJoinMeeting = (appointment: Appointment) => {
    updateAppointment(appointment.id, { status: 'in_progress' });
  };

  const handlePaymentComplete = (paymentId: string) => {
    console.log('Payment completed:', paymentId);
    setSelectedAppointmentForPayment(null);
  };

  // Get current date and time for comparison
  const now = new Date();

  // Filter appointments properly
  const upcomingAppointments = appointments.filter(apt => {
    const appointmentDateTime = new Date(`${apt.appointment_date}T${apt.appointment_time}`);
    return appointmentDateTime > now && apt.status !== 'cancelled' && apt.status !== 'completed';
  });

  const pastAppointments = appointments.filter(apt => {
    const appointmentDateTime = new Date(`${apt.appointment_date}T${apt.appointment_time}`);
    return appointmentDateTime <= now || apt.status === 'completed' || apt.status === 'cancelled';
  });

  // Define tiles
  const tiles: TileConfig[] = [
    {
      id: 'dashboard',
      title: 'Patient Dashboard',
      description: 'View appointments and consultation history',
      icon: Users,
    },
    {
      id: 'upcoming',
      title: 'Upcoming Appointments',
      description: 'Manage scheduled consultations',
      icon: Calendar,
      badge: upcomingAppointments.length.toString(),
      badgeVariant: 'default',
    },
    {
      id: 'past',
      title: 'Past Appointments',
      description: 'View appointment history and recordings',
      icon: Clock,
      badge: pastAppointments.length.toString(),
      badgeVariant: 'secondary',
    },
    {
      id: 'payments',
      title: 'Payment Management',
      description: 'Process consultation fees',
      icon: CreditCard,
    },
    ...(isPhysician ? [{
      id: 'schedule',
      title: 'Manage Schedule',
      description: 'Configure availability and time slots',
      icon: Settings,
      roleRequired: 'physician' as const,
    }] : []),
    ...(isAdmin ? [{
      id: 'analytics',
      title: 'Analytics Dashboard',
      description: 'View appointment metrics and insights',
      icon: BarChart3,
      roleRequired: 'admin' as const,
    }] : []),
  ];

  // Render tile content based on active tile
  const renderTileContent = () => {
    switch (activeTile) {
      case 'dashboard':
        return <PatientDashboard />;
      
      case 'upcoming':
        return (
          <div className="space-y-4 sm:space-y-6">
            {upcomingAppointments.length === 0 ? (
              <Card className="border-united-blue-light">
                <CardContent className="pt-6">
                  <div className="text-center py-8">
                    <Calendar className="h-12 w-12 text-united-blue mx-auto mb-4" />
                    <h3 className="text-lg font-medium mb-2 text-united-navy">No upcoming appointments</h3>
                    <p className="text-muted-foreground mb-4">
                      Schedule your next consultation with our medical team.
                    </p>
                    <Button 
                      onClick={() => setShowBookingForm(true)}
                      className="bg-united-gold hover:bg-united-gold/90 text-united-navy"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Book Your First Appointment
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:gap-6">
                {upcomingAppointments.map(appointment => (
                  <div key={appointment.id} className="space-y-4">
                    <AppointmentCard
                      appointment={appointment}
                      onEdit={handleEditAppointment}
                      onCancel={handleCancelAppointment}
                      onJoin={handleJoinMeeting}
                    />
                    
                    {/* Teams Video Consultation - Physician Only */}
                    {isPhysician && appointment.meeting_platform === 'teams' && (
                      <PhysicianTeamsCallManager
                        appointmentId={appointment.id}
                        patientName={`Patient ${appointment.patient_id.substring(0, 8)}`}
                        appointmentDateTime={`${appointment.appointment_date}T${appointment.appointment_time}`}
                      />
                    )}
                    
                    {/* Payment Integration */}
                    <Card className="border-united-blue-light bg-united-blue-muted/10">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm text-united-navy">Consultation Fee</CardTitle>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <Button 
                          onClick={() => setSelectedAppointmentForPayment(appointment.id)}
                          variant="outline"
                          size="sm"
                          className="w-full border-united-navy text-united-navy hover:bg-united-navy hover:text-white"
                        >
                          Process Payment ($150.00)
                        </Button>
                      </CardContent>
                    </Card>

                    {/* Consent Management */}
                    <AppointmentConsentManager
                      appointmentId={appointment.id}
                      physicianId={appointment.physician_id || ''}
                      onConsentUpdate={(consents) => console.log('Consents updated:', consents)}
                    />

                    {/* Notification Settings */}
                    <AppointmentNotificationManager
                      appointmentId={appointment.id}
                      appointmentDateTime={`${appointment.appointment_date}T${appointment.appointment_time}`}
                      userEmail={user?.email || ''}
                      userPhone={user?.phone}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      
      case 'past':
        return (
          <div className="space-y-4 sm:space-y-6">
            {pastAppointments.length === 0 ? (
              <Card className="border-united-blue-light">
                <CardContent className="pt-6">
                  <div className="text-center py-8">
                    <Clock className="h-12 w-12 text-united-blue mx-auto mb-4" />
                    <h3 className="text-lg font-medium mb-2 text-united-navy">No past appointments</h3>
                    <p className="text-muted-foreground">
                      Your appointment history will appear here.
                    </p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-6">
                <div className="grid grid-cols-1 gap-4 sm:gap-6">
                  {pastAppointments.map(appointment => (
                    <AppointmentCard
                      key={appointment.id}
                      appointment={appointment}
                      showActions={false}
                    />
                  ))}
                </div>
                
                {/* Consultation Recordings */}
                <ConsultationRecordingsPanel />
              </div>
            )}
          </div>
        );
      
      case 'schedule':
        return <PhysicianScheduleManager />;
      
      case 'analytics':
        return <AdminAnalyticsDashboard />;
      
      case 'payments':
        return (
          <Card className="border-united-blue-light">
            <CardHeader className="bg-united-blue-muted/10 rounded-t-lg">
              <CardTitle className="text-united-navy">Payment Management</CardTitle>
              <CardDescription>
                Manage consultation fees and payment processing
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="text-center py-8">
                <CreditCard className="h-12 w-12 text-united-blue mx-auto mb-4" />
                <p className="text-muted-foreground mb-4">
                  Select an appointment from the Upcoming tile to process payment.
                </p>
                <Button 
                  onClick={() => setActiveTile('upcoming')}
                  variant="outline"
                  className="border-united-navy text-united-navy hover:bg-united-navy hover:text-white"
                >
                  <Calendar className="h-4 w-4 mr-2" />
                  View Upcoming Appointments
                </Button>
              </div>
            </CardContent>
          </Card>
        );
      
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 p-4">
        <div className="animate-pulse">
          <div className="h-8 bg-united-blue-muted/40 rounded w-1/4 mb-4"></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-32 bg-united-blue-muted/30 rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <MedicalServiceMobileLayout
      title="Appointments"
      description="Comprehensive appointment management with virtual meetings, payments, and analytics"
      icon={Stethoscope}
      badges={[
        { label: `${upcomingAppointments.length} Upcoming`, variant: 'default', icon: Calendar },
        { label: "Virtual Meetings", variant: 'secondary', icon: Video },
        { label: "Payment Integration", variant: 'outline' }
      ]}
      headerActions={
        <Button 
          onClick={() => setShowBookingForm(true)} 
          className="w-full sm:w-auto bg-united-gold hover:bg-united-gold/90 text-united-navy font-medium"
        >
          <Plus className="h-4 w-4 mr-2" />
          Book Appointment
        </Button>
      }
    >
      {/* Tile Navigation or Active Content */}
      {!activeTile ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {tiles.map((tile) => (
            <Card
              key={tile.id}
              className={cn(
                "cursor-pointer transition-all duration-200",
                "border-united-blue-light hover:border-united-gold",
                "bg-gradient-to-br from-background to-united-blue-muted/10",
                "hover:shadow-lg hover:shadow-united-gold/10"
              )}
              onClick={() => setActiveTile(tile.id)}
            >
              <CardContent className="p-4 sm:p-6">
                <div className="flex items-start justify-between mb-3">
                  <div className="p-2 rounded-lg bg-united-blue-muted/20">
                    <tile.icon className="h-6 w-6 text-united-navy" />
                  </div>
                  <div className="flex items-center gap-2">
                    {tile.badge && (
                      <Badge 
                        variant={tile.badgeVariant || 'secondary'}
                        className={cn(
                          tile.badgeVariant === 'default' 
                            ? "bg-united-gold text-united-navy" 
                            : "bg-united-blue/10 text-united-navy border-united-blue-light"
                        )}
                      >
                        {tile.badge}
                      </Badge>
                    )}
                    <ChevronRight className="h-4 w-4 text-united-blue" />
                  </div>
                </div>
                <h3 className="font-semibold text-united-navy mb-1">{tile.title}</h3>
                <p className="text-sm text-muted-foreground">{tile.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Close Button */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {tiles.find(t => t.id === activeTile)?.icon && (
                <div className="p-2 rounded-lg bg-united-blue-muted/20">
                  {React.createElement(tiles.find(t => t.id === activeTile)!.icon, {
                    className: "h-5 w-5 text-united-navy"
                  })}
                </div>
              )}
              <h2 className="text-lg font-semibold text-united-navy">
                {tiles.find(t => t.id === activeTile)?.title}
              </h2>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setActiveTile(null)}
              className="border-united-navy text-united-navy hover:bg-united-navy hover:text-white"
            >
              <X className="h-4 w-4 mr-1" />
              Close
            </Button>
          </div>
          
          {/* Active Tile Content */}
          {renderTileContent()}
        </div>
      )}

      {/* Booking Form Dialog */}
      <Dialog open={showBookingForm} onOpenChange={setShowBookingForm}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-united-navy">Book New Appointment</DialogTitle>
          </DialogHeader>
          <AppointmentBookingForm
            onSubmit={handleCreateAppointment}
            loading={loading}
            onCancel={() => setShowBookingForm(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Edit Appointment Dialog */}
      <Dialog open={!!editingAppointment} onOpenChange={() => setEditingAppointment(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-united-navy">Edit Appointment</DialogTitle>
          </DialogHeader>
          {editingAppointment && (
            <AppointmentBookingForm
              onSubmit={handleUpdateAppointment}
              loading={loading}
              onCancel={() => setEditingAppointment(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Payment Processing Dialog */}
      <Dialog open={!!selectedAppointmentForPayment} onOpenChange={() => setSelectedAppointmentForPayment(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-united-navy">Process Payment</DialogTitle>
          </DialogHeader>
          {selectedAppointmentForPayment && (
            <AppointmentPaymentProcessor
              appointmentId={selectedAppointmentForPayment}
              consultationFee={150.00}
              onPaymentComplete={handlePaymentComplete}
            />
          )}
        </DialogContent>
      </Dialog>
    </MedicalServiceMobileLayout>
  );
};

export default Appointments;
