
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { WearablePlatformInfo, MeasurementDeviceInfo } from '@/types/wearables';

interface ConnectionCredentialsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (credentials: Record<string, string>) => Promise<boolean>;
  platformInfo?: WearablePlatformInfo;
  deviceInfo?: MeasurementDeviceInfo;
  isLoading: boolean;
}

const ConnectionCredentialsDialog: React.FC<ConnectionCredentialsDialogProps> = ({
  isOpen,
  onClose,
  onSubmit,
  platformInfo,
  deviceInfo,
  isLoading
}) => {
  const [credentials, setCredentials] = useState<Record<string, string>>({});
  const [submitLoading, setSubmitLoading] = useState(false);

  const info = platformInfo || deviceInfo;
  if (!info || !info.credentials) return null;

  const handleChange = (key: string, value: string) => {
    setCredentials(prev => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitLoading(true);
    try {
      const success = await onSubmit(credentials);
      if (success) {
        onClose();
      }
    } finally {
      setSubmitLoading(false);
    }
  };

  const isFormComplete = info.credentials.fields.every(field => 
    !field.required || credentials[field.key]
  );

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Connect to {info.name}</DialogTitle>
          <DialogDescription>
            Enter your credentials to connect to {info.name}.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {info.credentials.fields.map(field => (
            <div key={field.key} className="grid gap-2">
              <Label htmlFor={field.key}>
                {field.name} {field.required && <span className="text-red-500">*</span>}
              </Label>
              <Input
                id={field.key}
                type={field.type}
                placeholder={field.placeholder}
                value={credentials[field.key] || ''}
                onChange={(e) => handleChange(field.key, e.target.value)}
                required={field.required}
              />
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
              {submitLoading ? 'Connecting...' : 'Connect'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default ConnectionCredentialsDialog;
