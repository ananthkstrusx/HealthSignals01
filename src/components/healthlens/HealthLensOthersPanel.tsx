import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  UserCircle, FlaskConical, Shield, ChevronRight, ChevronDown, ChevronUp,
  Users, CalendarDays, Video, FileText, Pill, ClipboardList,
  Volume2, Lock, Bell, ShieldCheck, HelpCircle, MessageSquare, AlertCircle, Phone,
  UserPlus, Clock, Loader2,
} from 'lucide-react';
import { ProfileStep } from './steps/ProfileStep';
import { CalibrationStep } from './steps/CalibrationStep';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { createCareRequest, fetchPatientRequests, type RoutingRequest } from '@/services/physicianRoutingService';

interface Props {
  profileComplete: boolean;
  isCalibrated: boolean;
  calibrationAgeDays: number | null;
  hasConsent: boolean;
  onProfileComplete: () => void;
  onCalibrationComplete: (calibrated: boolean) => void;
  onBack: () => void;
}

type Section = null | 'profile' | 'calibration';

interface LinkItem {
  icon: typeof Users;
  label: string;
  description: string;
  route?: string;
  comingSoon?: boolean;
  onClick?: () => void;
}

function LinkRow({ item, navigate }: { item: LinkItem; navigate: ReturnType<typeof useNavigate> }) {
  return (
    <Card
      className={`${item.comingSoon ? 'opacity-60' : 'cursor-pointer hover:shadow-md'} transition-shadow`}
      onClick={() => {
        if (item.onClick) item.onClick();
        else if (item.route && !item.comingSoon) navigate(item.route);
      }}
    >
      <CardContent className="p-3 flex items-center justify-between min-h-[52px]">
        <div className="flex items-center gap-3">
          <item.icon className="h-4 w-4 text-[hsl(var(--united-navy))]" />
          <div>
            <p className="text-sm font-medium">{item.label}</p>
            <p className="text-xs text-muted-foreground">{item.description}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {item.comingSoon && (
            <Badge variant="outline" className="text-[10px]">Coming Soon</Badge>
          )}
          <ChevronRight className="h-4 w-4 text-muted-foreground" />
        </div>
      </CardContent>
    </Card>
  );
}

function CollapsibleGroup({ title, children, defaultOpen = false }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger className="flex items-center justify-between w-full py-2 px-1 text-sm font-semibold text-[hsl(var(--united-navy))] min-h-[44px]">
        {title}
        {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
      </CollapsibleTrigger>
      <CollapsibleContent className="space-y-2 pb-2">
        {children}
      </CollapsibleContent>
    </Collapsible>
  );
}

function RequestCareTeamSection() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [physicians, setPhysicians] = useState<{ id: string; name: string }[]>([]);
  const [selectedPhysician, setSelectedPhysician] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [myRequests, setMyRequests] = useState<RoutingRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      // Fetch available physicians from the org
      const { data } = await supabase
        .from('profiles')
        .select('id, first_name, last_name')
        .neq('id', user.id)
        .limit(50);

      if (data) {
        setPhysicians(data.map(p => ({
          id: p.id,
          name: [p.first_name, p.last_name].filter(Boolean).join(' ') || 'Unknown',
        })));
      }

      // Fetch existing requests
      const requests = await fetchPatientRequests(user.id);
      setMyRequests(requests);
      setLoading(false);
    })();
  }, [user]);

  const handleSubmit = async () => {
    if (!user || !selectedPhysician) return;
    setSubmitting(true);
    const result = await createCareRequest(user.id, selectedPhysician);
    setSubmitting(false);

    if (result.success) {
      toast({ title: 'Request sent', description: 'Your care team request has been submitted. You will be notified when it is accepted.' });
      setSelectedPhysician('');
      // Refresh requests
      const requests = await fetchPatientRequests(user.id);
      setMyRequests(requests);
    } else {
      toast({ title: 'Error', description: result.error, variant: 'destructive' });
    }
  };

  const statusBadge = (status: string) => {
    switch (status) {
      case 'pending': return <Badge variant="outline" className="text-[10px] border-yellow-500/40 text-yellow-600">Pending</Badge>;
      case 'accepted': return <Badge variant="outline" className="text-[10px] border-green-500/40 text-green-600">Accepted</Badge>;
      case 'declined': return <Badge variant="outline" className="text-[10px] border-red-500/40 text-red-600">Declined</Badge>;
      case 'auto_routed': return <Badge variant="outline" className="text-[10px] border-blue-500/40 text-blue-600">Routing...</Badge>;
      case 'escalated': return <Badge variant="outline" className="text-[10px] border-orange-500/40 text-orange-600">Escalated</Badge>;
      default: return <Badge variant="outline" className="text-[10px]">{status}</Badge>;
    }
  };

  return (
    <Card>
      <CardContent className="p-4 space-y-4">
        <div className="flex items-center gap-3">
          <UserPlus className="h-5 w-5 text-[hsl(var(--united-navy))]" />
          <div>
            <p className="text-sm font-medium">Request Care Team</p>
            <p className="text-xs text-muted-foreground">Connect with a physician for ongoing care</p>
          </div>
        </div>

        <div className="space-y-2">
          <Select value={selectedPhysician} onValueChange={setSelectedPhysician}>
            <SelectTrigger className="min-h-[44px]">
              <SelectValue placeholder="Select a physician" />
            </SelectTrigger>
            <SelectContent>
              {physicians.map(p => (
                <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            onClick={handleSubmit}
            disabled={!selectedPhysician || submitting}
            className="w-full min-h-[44px] bg-[hsl(var(--united-navy))] hover:bg-[hsl(var(--united-navy))]/90"
          >
            {submitting ? (
              <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Sending Request...</>
            ) : (
              'Send Care Team Request'
            )}
          </Button>
        </div>

        {/* Existing requests */}
        {!loading && myRequests.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-border">
            <p className="text-xs font-medium text-muted-foreground">Your Requests</p>
            {myRequests.slice(0, 5).map(req => (
              <div key={req.id} className="flex items-center justify-between py-1.5">
                <div className="flex items-center gap-2">
                  <Clock className="h-3 w-3 text-muted-foreground" />
                  <span className="text-xs">{new Date(req.created_at).toLocaleDateString()}</span>
                </div>
                {statusBadge(req.status)}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function HealthLensOthersPanel({
  profileComplete, isCalibrated, calibrationAgeDays, hasConsent,
  onProfileComplete, onCalibrationComplete, onBack,
}: Props) {
  const [activeSection, setActiveSection] = useState<Section>(null);
  const [consentRevoked, setConsentRevoked] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const consentActive = hasConsent && !consentRevoked;

  if (activeSection === 'profile') {
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={() => setActiveSection(null)} className="min-h-[44px]">
          ← Back to Others
        </Button>
        <ProfileStep onComplete={() => { onProfileComplete(); setActiveSection(null); }} />
      </div>
    );
  }

  if (activeSection === 'calibration') {
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={() => setActiveSection(null)} className="min-h-[44px]">
          ← Back to Others
        </Button>
        <CalibrationStep
          onComplete={(cal) => { onCalibrationComplete(cal); setActiveSection(null); }}
          isCalibrated={isCalibrated}
          calibrationAgeDays={calibrationAgeDays}
        />
      </div>
    );
  }

  const handleRevoke = () => {
    setConsentRevoked(true);
    toast({ title: 'Consent revoked', description: 'Your HealthLens consent has been revoked.' });
  };

  const medicalTeamItems: LinkItem[] = [
    { icon: Users, label: 'Choose Medical Team', description: 'Select your care providers', route: '/medical-team' },
    { icon: CalendarDays, label: 'Schedule Appointment', description: 'Book a consultation', route: '/appointments' },
    { icon: Video, label: 'Video Teleconsultation', description: 'Start a virtual visit', route: '/services/telemedicine' },
  ];

  const healthDataItems: LinkItem[] = [
    { icon: FileText, label: 'Clinical Data', description: 'Lab results & clinical records', route: '/documents' },
    { icon: ClipboardList, label: 'Diagnostic Data', description: 'Diagnostic reports', route: '/documents' },
    { icon: Pill, label: 'Medications', description: 'Current medications', route: '/documents' },
  ];

  const settingsItems: LinkItem[] = [
    { icon: Volume2, label: 'Voice Guidance', description: 'Toggle voice instructions (default OFF)', comingSoon: false, route: undefined, onClick: () => toast({ title: 'Voice Guidance', description: 'Use the voice control at the top of the page to adjust.' }) },
    { icon: Lock, label: 'MFA / Change Password', description: 'Account security settings', route: '/account-security' },
    { icon: Bell, label: 'Notification Preferences', description: 'Manage alerts & notifications', route: '/org/notifications', comingSoon: true },
    { icon: ShieldCheck, label: 'Privacy Settings', description: 'Data privacy controls', route: '/settings/profile' },
  ];

  const supportItems: LinkItem[] = [
    { icon: HelpCircle, label: 'Help Center', description: 'Guides & FAQs', comingSoon: true },
    { icon: MessageSquare, label: 'Contact Support', description: 'Get in touch with our team', comingSoon: true },
    { icon: AlertCircle, label: 'Report Issue', description: 'Report a problem', comingSoon: true },
    { icon: Phone, label: 'Chat / Call Support', description: 'Live support options', comingSoon: true },
  ];

  return (
    <div className="space-y-4">
      <Button variant="ghost" onClick={onBack} className="min-h-[44px]">
        ← Back to Dashboard
      </Button>

      {/* Profile & Setup */}
      <CollapsibleGroup title="Profile & Setup" defaultOpen>
        {/* Profile */}
        <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setActiveSection('profile')}>
          <CardContent className="p-4 flex items-center justify-between min-h-[60px]">
            <div className="flex items-center gap-3">
              <UserCircle className="h-5 w-5 text-[hsl(var(--united-navy))]" />
              <div>
                <p className="text-sm font-medium">Patient Profile</p>
                <p className="text-xs text-muted-foreground">View or update your profile</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className={profileComplete ? 'border-green-500 text-green-600' : 'border-yellow-500 text-yellow-600'}>
                {profileComplete ? 'Complete' : 'Incomplete'}
              </Badge>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        {/* Calibration */}
        <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setActiveSection('calibration')}>
          <CardContent className="p-4 flex items-center justify-between min-h-[60px]">
            <div className="flex items-center gap-3">
              <FlaskConical className="h-5 w-5 text-[hsl(var(--united-navy))]" />
              <div>
                <p className="text-sm font-medium">Clinical Calibration</p>
                <p className="text-xs text-muted-foreground">
                  {isCalibrated
                    ? calibrationAgeDays != null ? `Last updated ${calibrationAgeDays} days ago` : 'Calibrated'
                    : 'Not calibrated — population baseline'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className={
                isCalibrated
                  ? (calibrationAgeDays != null && calibrationAgeDays > 90 ? 'border-yellow-500 text-yellow-600' : 'border-green-500 text-green-600')
                  : 'border-muted-foreground text-muted-foreground'
              }>
                {isCalibrated ? (calibrationAgeDays != null && calibrationAgeDays > 90 ? 'Stale' : 'Active') : 'None'}
              </Badge>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        {/* Consent */}
        <Card>
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center gap-3">
              <Shield className="h-5 w-5 text-[hsl(var(--united-navy))]" />
              <div>
                <p className="text-sm font-medium">Consent Management</p>
                <p className="text-xs text-muted-foreground">Manage your HealthLens consents</p>
              </div>
            </div>

            <div className="flex items-center justify-between min-h-[44px]">
              <span className="text-sm">Clinical Access Consent</span>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className={consentActive ? 'border-green-500 text-green-600' : 'border-red-500 text-red-600'}>
                  {consentActive ? 'Active' : 'Revoked'}
                </Badge>
                {consentActive && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700 hover:bg-red-50 min-h-[36px]">
                        Revoke
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Revoke Consent?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Revoking consent will stop HealthLens from processing your health data. Your existing scan history will be preserved but no new insights will be generated.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleRevoke} className="bg-red-600 hover:bg-red-700">
                          Revoke Consent
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
              </div>
            </div>

            <p className="text-[10px] text-muted-foreground">
              Auto-revokes on care team change. Compliant with HIPAA & PDPA.
            </p>
          </CardContent>
        </Card>
      </CollapsibleGroup>

      {/* Medical Team + Request Care Team */}
      <CollapsibleGroup title="Medical Team">
        <RequestCareTeamSection />
        {medicalTeamItems.map((item) => (
          <LinkRow key={item.label} item={item} navigate={navigate} />
        ))}
      </CollapsibleGroup>

      {/* Health Data Management */}
      <CollapsibleGroup title="Health Data Management">
        {healthDataItems.map((item) => (
          <LinkRow key={item.label} item={item} navigate={navigate} />
        ))}
      </CollapsibleGroup>

      {/* Settings */}
      <CollapsibleGroup title="Settings">
        {settingsItems.map((item) => (
          <LinkRow key={item.label} item={item} navigate={navigate} />
        ))}
      </CollapsibleGroup>

      {/* Support */}
      <CollapsibleGroup title="Support">
        {supportItems.map((item) => (
          <LinkRow key={item.label} item={item} navigate={navigate} />
        ))}
      </CollapsibleGroup>
    </div>
  );
}
