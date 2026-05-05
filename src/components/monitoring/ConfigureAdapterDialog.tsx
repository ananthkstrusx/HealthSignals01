
import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Trash2, Plus, Eye, EyeOff, AlertTriangle } from 'lucide-react';
import { IntegrationAdapter, AdapterSecret, fetchAdapterSecrets, upsertAdapterSecret, deleteAdapterSecret, updateAdapter, deleteAdapter } from '@/services/monitoring/integrationHubService';
import { useToast } from '@/components/ui/use-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';

interface ConfigureAdapterDialogProps {
  open: boolean;
  onClose: () => void;
  adapter: IntegrationAdapter;
  onUpdated: () => void;
  onDeleted: () => void;
}

const AUTH_TYPES = [
  { value: 'none', label: 'None' },
  { value: 'api_key', label: 'API Key' },
  { value: 'basic', label: 'Basic Auth' },
  { value: 'oauth', label: 'OAuth' },
  { value: 'custom', label: 'Custom' },
];

const ConfigureAdapterDialog: React.FC<ConfigureAdapterDialogProps> = ({ open, onClose, adapter, onUpdated, onDeleted }) => {
  const { toast } = useToast();
  const [apiEndpoint, setApiEndpoint] = useState(adapter.api_endpoint || '');
  const [protocol, setProtocol] = useState(adapter.protocol);
  const [authType, setAuthType] = useState(adapter.auth_type || 'none');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Secrets state
  const [secrets, setSecrets] = useState<AdapterSecret[]>([]);
  const [loadingSecrets, setLoadingSecrets] = useState(false);
  const [newKey, setNewKey] = useState('');
  const [newValue, setNewValue] = useState('');
  const [savingSecret, setSavingSecret] = useState(false);
  const [visibleSecrets, setVisibleSecrets] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (open) {
      setApiEndpoint(adapter.api_endpoint || '');
      setProtocol(adapter.protocol);
      setAuthType(adapter.auth_type || 'none');
      loadSecrets();
    }
  }, [open, adapter.id]);

  const loadSecrets = async () => {
    setLoadingSecrets(true);
    try {
      const data = await fetchAdapterSecrets(adapter.id);
      setSecrets(data);
    } catch {
      // Secrets may not be accessible if not admin
    } finally {
      setLoadingSecrets(false);
    }
  };

  const handleSaveConnection = async () => {
    if (apiEndpoint && apiEndpoint.length > 2048) return;
    setSaving(true);
    try {
      await updateAdapter(adapter.id, {
        api_endpoint: apiEndpoint.trim() || null,
        protocol: protocol.trim(),
        auth_type: authType,
      });
      toast({ title: 'Connection Updated', description: `${adapter.name} configuration saved.` });
      onUpdated();
    } catch (err: any) {
      toast({ title: 'Error', description: err.message || 'Failed to update adapter.', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const handleAddSecret = async () => {
    if (!newKey.trim() || !newValue.trim()) return;
    if (newKey.trim().length > 100 || newValue.length > 4096) return;
    setSavingSecret(true);
    try {
      await upsertAdapterSecret(adapter.id, newKey.trim(), newValue);
      setNewKey(''); setNewValue('');
      await loadSecrets();
      toast({ title: 'Credential Saved' });
    } catch (err: any) {
      toast({ title: 'Error', description: err.message || 'Failed to save credential.', variant: 'destructive' });
    } finally {
      setSavingSecret(false);
    }
  };

  const handleDeleteSecret = async (secretId: string) => {
    try {
      await deleteAdapterSecret(secretId);
      await loadSecrets();
      toast({ title: 'Credential Removed' });
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    }
  };

  const handleDeleteAdapter = async () => {
    setDeleting(true);
    try {
      await deleteAdapter(adapter.id);
      toast({ title: 'Adapter Deleted', description: `${adapter.name} has been removed.` });
      onDeleted();
      onClose();
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    } finally {
      setDeleting(false);
    }
  };

  const toggleSecretVisibility = (id: string) => {
    setVisibleSecrets(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const maskValue = (val: string) => '•'.repeat(Math.min(val.length, 20));

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Configure {adapter.name}</DialogTitle>
        </DialogHeader>
        <Tabs defaultValue="connection" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="connection">Connection</TabsTrigger>
            <TabsTrigger value="credentials">Credentials</TabsTrigger>
          </TabsList>

          <TabsContent value="connection" className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label htmlFor="cfg-endpoint">API Endpoint URL</Label>
              <Input id="cfg-endpoint" type="url" value={apiEndpoint} onChange={e => setApiEndpoint(e.target.value)} placeholder="https://..." maxLength={2048} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cfg-protocol">Protocol</Label>
              <Input id="cfg-protocol" value={protocol} onChange={e => setProtocol(e.target.value)} maxLength={50} />
            </div>
            <div className="space-y-2">
              <Label>Auth Type</Label>
              <Select value={authType} onValueChange={setAuthType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {AUTH_TYPES.map(a => <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-between pt-2">
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" size="sm" disabled={deleting}>
                    <Trash2 className="h-4 w-4 mr-1" /> Delete Adapter
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete {adapter.name}?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will permanently remove this adapter and all its stored credentials.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDeleteAdapter} className="bg-destructive text-destructive-foreground">
                      {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Delete'}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
              <Button onClick={handleSaveConnection} disabled={saving}>
                {saving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Saving...</> : 'Save Connection'}
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="credentials" className="space-y-4 mt-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <AlertTriangle className="h-3 w-3" />
              <span>Credentials are stored securely. Only admins can view or modify them.</span>
            </div>

            {loadingSecrets ? (
              <div className="flex justify-center py-4"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
            ) : (
              <div className="space-y-2">
                {secrets.map(s => (
                  <div key={s.id} className="flex items-center gap-2 p-2 rounded border border-border bg-muted/30">
                    <span className="text-sm font-medium text-foreground min-w-[100px]">{s.secret_key}</span>
                    <span className="text-sm text-muted-foreground flex-1 font-mono truncate">
                      {visibleSecrets.has(s.id) ? s.secret_value : maskValue(s.secret_value)}
                    </span>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => toggleSecretVisibility(s.id)}>
                      {visibleSecrets.has(s.id) ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDeleteSecret(s.id)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            <div className="border border-border rounded p-3 space-y-2">
              <p className="text-xs font-medium text-foreground">Add Credential</p>
              <div className="flex gap-2">
                <Input placeholder="Key (e.g. api_key)" value={newKey} onChange={e => setNewKey(e.target.value)} maxLength={100} className="flex-1" />
                <Input placeholder="Value" type="password" value={newValue} onChange={e => setNewValue(e.target.value)} maxLength={4096} className="flex-1" />
              </div>
              <Button size="sm" onClick={handleAddSecret} disabled={!newKey.trim() || !newValue.trim() || savingSecret}>
                {savingSecret ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Plus className="h-4 w-4 mr-1" />}
                Add
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default ConfigureAdapterDialog;
