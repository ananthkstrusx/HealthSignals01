import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useConsentRequests } from '@/hooks/useConsentRequests';

interface ConsentRequestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  seniorId: string;
  seniorName: string;
}

export const ConsentRequestDialog: React.FC<ConsentRequestDialogProps> = ({
  open,
  onOpenChange,
  seniorId,
  seniorName
}) => {
  const [scope, setScope] = useState<string>('read_health_data');
  const [message, setMessage] = useState('');
  const [notifyInApp, setNotifyInApp] = useState(true);
  const [notifyEmail, setNotifyEmail] = useState(false);
  const [notifySms, setNotifySms] = useState(false);

  const { sendRequest, isSendingRequest } = useConsentRequests();

  const handleSubmit = () => {
    const notificationMethods = [];
    if (notifyInApp) notificationMethods.push('in_app');
    if (notifyEmail) notificationMethods.push('email');
    if (notifySms) notificationMethods.push('sms');

    sendRequest({
      seniorId,
      scope,
      message: message || undefined,
      notificationMethods
    }, {
      onSuccess: () => {
        setMessage('');
        setScope('read_health_data');
        onOpenChange(false);
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Request Data Access</DialogTitle>
          <DialogDescription>
            Send a consent request to {seniorName} for data access approval
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="scope">Access Scope</Label>
            <Select value={scope} onValueChange={setScope}>
              <SelectTrigger id="scope">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="read_health_data">Read Health Data</SelectItem>
                <SelectItem value="read_write_health_data">Read & Write Health Data</SelectItem>
                <SelectItem value="read_medical_records">Read Medical Records</SelectItem>
                <SelectItem value="full_access">Full Access</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="message">Message (Optional)</Label>
            <Textarea
              id="message"
              placeholder="Explain why you need access to this data..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={3}
            />
          </div>

          <div className="space-y-3">
            <Label>Notification Methods</Label>
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="in-app"
                  checked={notifyInApp}
                  onCheckedChange={(checked) => setNotifyInApp(checked as boolean)}
                />
                <Label htmlFor="in-app" className="font-normal cursor-pointer">
                  In-app notification
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="email"
                  checked={notifyEmail}
                  onCheckedChange={(checked) => setNotifyEmail(checked as boolean)}
                />
                <Label htmlFor="email" className="font-normal cursor-pointer">
                  Email notification
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="sms"
                  checked={notifySms}
                  onCheckedChange={(checked) => setNotifySms(checked as boolean)}
                />
                <Label htmlFor="sms" className="font-normal cursor-pointer">
                  SMS notification
                </Label>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isSendingRequest}>
            {isSendingRequest ? 'Sending...' : 'Send Request'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
