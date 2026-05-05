
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2 } from 'lucide-react';

const CATEGORIES = [
  { value: 'device', label: 'Patient Monitor' },
  { value: 'ventilator', label: 'Ventilator' },
  { value: 'infusion', label: 'Infusion Pump' },
  { value: 'ems', label: 'EMS' },
  { value: 'emr', label: 'EMR / HMS' },
  { value: 'messaging', label: 'Messaging' },
  { value: 'ai', label: 'AI Service' },
  { value: 'lab', label: 'Laboratory' },
  { value: 'bed', label: 'Smart Bed' },
  { value: 'identity', label: 'Identity System' },
];

const AUTH_TYPES = [
  { value: 'none', label: 'None' },
  { value: 'api_key', label: 'API Key' },
  { value: 'basic', label: 'Basic Auth' },
  { value: 'oauth', label: 'OAuth' },
  { value: 'custom', label: 'Custom' },
];

interface AddAdapterDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: { name: string; category: string; protocol: string; api_endpoint?: string; auth_type?: string }) => Promise<void>;
}

const AddAdapterDialog: React.FC<AddAdapterDialogProps> = ({ open, onClose, onSubmit }) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('device');
  const [protocol, setProtocol] = useState('REST');
  const [apiEndpoint, setApiEndpoint] = useState('');
  const [authType, setAuthType] = useState('none');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || name.trim().length > 100) return;
    if (apiEndpoint && apiEndpoint.length > 2048) return;
    setLoading(true);
    try {
      await onSubmit({
        name: name.trim(),
        category,
        protocol: protocol.trim() || 'REST',
        api_endpoint: apiEndpoint.trim() || undefined,
        auth_type: authType,
      });
      setName(''); setApiEndpoint(''); setProtocol('REST'); setAuthType('none'); setCategory('device');
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add New Adapter</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="adapter-name">Name <span className="text-destructive">*</span></Label>
            <Input id="adapter-name" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Philips IntelliVue" maxLength={100} required />
          </div>
          <div className="space-y-2">
            <Label>Category</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {CATEGORIES.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="adapter-protocol">Protocol</Label>
            <Input id="adapter-protocol" value={protocol} onChange={e => setProtocol(e.target.value)} placeholder="REST, HL7 v2, FHIR..." maxLength={50} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="adapter-endpoint">API Endpoint URL</Label>
            <Input id="adapter-endpoint" type="url" value={apiEndpoint} onChange={e => setApiEndpoint(e.target.value)} placeholder="https://..." maxLength={2048} />
          </div>
          <div className="space-y-2">
            <Label>Authentication Type</Label>
            <Select value={authType} onValueChange={setAuthType}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {AUTH_TYPES.map(a => <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>Cancel</Button>
            <Button type="submit" disabled={!name.trim() || loading}>
              {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Adding...</> : 'Add Adapter'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AddAdapterDialog;
