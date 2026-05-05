
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { EMRIntegrationInfo } from '@/types/emr';
import { useToast } from '@/components/ui/use-toast';
import { Loader2 } from 'lucide-react';

interface EMRConnectionDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (apiSettings: Record<string, string>, credentials: Record<string, string>) => Promise<boolean>;
  emrInfo: EMRIntegrationInfo;
  isLoading: boolean;
  initialApiSettings?: Record<string, string>;
  initialCredentials?: Record<string, string>;
}

const EMRConnectionDialog: React.FC<EMRConnectionDialogProps> = ({
  isOpen,
  onClose,
  onSubmit,
  emrInfo,
  isLoading,
  initialApiSettings = {},
  initialCredentials = {}
}) => {
  const { toast } = useToast();
  const [apiSettings, setApiSettings] = useState<Record<string, string>>(initialApiSettings);
  const [credentials, setCredentials] = useState<Record<string, string>>(initialCredentials);
  const [submitLoading, setSubmitLoading] = useState(false);

  if (!emrInfo || !emrInfo.apiSettings) return null;

  const handleApiSettingChange = (key: string, value: string) => {
    setApiSettings(prev => ({ ...prev, [key]: value }));
  };

  const handleCredentialChange = (key: string, value: string) => {
    setCredentials(prev => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitLoading(true);
    
    try {
      const success = await onSubmit(apiSettings, credentials);
      if (success) {
        toast({
          title: 'Connection Successful',
          description: `Successfully configured ${emrInfo.name} integration.`,
        });
        onClose();
      }
    } catch (error: any) {
      toast({
        title: 'Connection Failed',
        description: error.message || 'Failed to connect to EMR system.',
        variant: 'destructive'
      });
    } finally {
      setSubmitLoading(false);
    }
  };

  const isFormComplete = emrInfo.apiSettings.fields.every(field => 
    !field.required || apiSettings[field.key]
  );

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Configure {emrInfo.name} Integration</DialogTitle>
          <DialogDescription>
            Enter your API settings to connect to {emrInfo.name}.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {emrInfo.apiSettings.fields.map(field => (
            <div key={field.key} className="grid gap-2">
              <Label htmlFor={field.key}>
                {field.name} {field.required && <span className="text-red-500">*</span>}
              </Label>
              <Input
                id={field.key}
                type={field.type}
                placeholder={field.placeholder}
                value={apiSettings[field.key] || ''}
                onChange={(e) => handleApiSettingChange(field.key, e.target.value)}
                required={field.required}
              />
              {field.description && (
                <p className="text-xs text-muted-foreground">{field.description}</p>
              )}
            </div>
          ))}
          
          <DialogFooter className="mt-4">
            <Button 
              type="button" 
              variant="outline" 
              onClick={onClose}
              disabled={isLoading || submitLoading}
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={!isFormComplete || isLoading || submitLoading}
            >
              {submitLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Connecting...
                </>
              ) : (
                'Connect'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default EMRConnectionDialog;
