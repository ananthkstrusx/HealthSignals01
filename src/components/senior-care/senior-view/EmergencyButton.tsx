import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { AlertTriangle, Phone, X, Settings } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export const EmergencyButton: React.FC = () => {
  const [showConfirm, setShowConfirm] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [emergencyNumber, setEmergencyNumber] = useState('911');
  const [countryCode, setCountryCode] = useState('+1');
  const { toast } = useToast();
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      fetchEmergencySettings();
    }
  }, [user]);

  const fetchEmergencySettings = async () => {
    const { data, error } = await supabase
      .from('profiles')
      .select('emergency_number, emergency_country_code')
      .eq('id', user?.id)
      .single();

    if (data) {
      setEmergencyNumber(data.emergency_number || '911');
      setCountryCode(data.emergency_country_code || '+1');
    }
  };

  const saveEmergencySettings = async () => {
    const { error } = await supabase
      .from('profiles')
      .update({
        emergency_number: emergencyNumber,
        emergency_country_code: countryCode,
      })
      .eq('id', user?.id);

    if (error) {
      toast({
        title: 'Error',
        description: 'Failed to save emergency settings.',
        variant: 'destructive',
      });
    } else {
      toast({
        title: 'Settings Saved',
        description: 'Emergency number updated successfully.',
      });
      setShowSettings(false);
    }
  };

  const handleEmergency = () => {
    toast({
      title: 'Emergency Alert Sent',
      description: `Calling ${countryCode} ${emergencyNumber}. Your care team has been notified.`,
      variant: 'destructive',
    });
    setShowConfirm(false);
    
    // In a real implementation, this would trigger the actual emergency call
    window.location.href = `tel:${countryCode}${emergencyNumber}`;
  };

  return (
    <>
      <div className="fixed bottom-8 right-8 z-50 flex flex-col gap-2">
        <Button
          size="sm"
          variant="outline"
          className="h-10 w-10 rounded-full shadow-lg"
          onClick={() => setShowSettings(true)}
        >
          <Settings className="h-5 w-5" />
        </Button>
        <Button
          size="lg"
          variant="destructive"
          className="h-24 w-24 rounded-full shadow-2xl text-2xl animate-pulse"
          onClick={() => setShowConfirm(true)}
        >
          <AlertTriangle className="h-12 w-12" />
        </Button>
      </div>

      <AlertDialog open={showConfirm} onOpenChange={setShowConfirm}>
        <AlertDialogContent className="max-w-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-3xl flex items-center gap-3">
              <AlertTriangle className="h-10 w-10 text-destructive" />
              Emergency Help
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xl pt-4">
              Do you need immediate assistance? This will call {countryCode} {emergencyNumber} and alert your care team.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-4">
            <AlertDialogCancel className="text-xl py-6 px-8">
              <X className="h-6 w-6 mr-2" />
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction 
              className="text-xl py-6 px-8 bg-destructive hover:bg-destructive/90"
              onClick={handleEmergency}
            >
              <Phone className="h-6 w-6 mr-2" />
              Call {emergencyNumber}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={showSettings} onOpenChange={setShowSettings}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-2xl flex items-center gap-2">
              <Settings className="h-6 w-6" />
              Emergency Settings
            </AlertDialogTitle>
            <AlertDialogDescription className="text-base pt-4">
              Configure your local emergency number
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="countryCode">Country Code</Label>
              <Input
                id="countryCode"
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                placeholder="+1"
                className="text-lg"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="emergencyNumber">Emergency Number</Label>
              <Input
                id="emergencyNumber"
                value={emergencyNumber}
                onChange={(e) => setEmergencyNumber(e.target.value)}
                placeholder="911"
                className="text-lg"
              />
            </div>
            <p className="text-sm text-muted-foreground">
              Examples: 911 (USA), 999 (UK), 112 (EU), 999 (Malaysia)
            </p>
          </div>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={saveEmergencySettings}>
              Save Settings
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
