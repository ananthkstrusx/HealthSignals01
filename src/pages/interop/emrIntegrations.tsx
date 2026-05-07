
import React, { memo,  useState  } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, AlertCircle, FilePlus, Database, RefreshCw, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { InteroperabilityMobileLayout } from '@/components/interoperability/InteroperabilityMobileLayout';
import { useEMRIntegrations } from '@/hooks/emr';
import { EMR_SYSTEMS } from '@/data/emrSystemsData';
import { EMRIntegrationInfo } from '@/types/emr';
import EMRSystemCard from '@/components/emr/EMRSystemCard';
import EMRConnectionDialog from '@/components/emr/EMRConnectionDialog';
import ABHAIntegrationCard from '@/components/emr/ABHAIntegrationCard';

const EMRIntegrationsPage = () => {
  const { 
    loading, 
    syncing, 
    emrIntegrations, 
    connectEMR, 
    disconnectEMR, 
    deleteEMRIntegration,
    syncEMRData,
    updateEMRSettings
  } = useEMRIntegrations();
  
  const { toast } = useToast();
  
  const [selectedEMR, setSelectedEMR] = useState<EMRIntegrationInfo | null>(null);
  const [configDialogOpen, setConfigDialogOpen] = useState(false);
  const [addNewDialogOpen, setAddNewDialogOpen] = useState(false);
  
  // Handle EMR connection with settings
  const handleConnectEMR = async (emrInfo: EMRIntegrationInfo) => {
    setSelectedEMR(emrInfo);
    setConfigDialogOpen(true);
  };
  
  // Submit EMR connection settings
  const handleSubmitEMRSettings = async (
    apiSettings: Record<string, string>,
    credentials: Record<string, string>
  ): Promise<boolean> => {
    if (!selectedEMR) return false;
    
    const result = await connectEMR(
      selectedEMR.name,
      selectedEMR.type,
      apiSettings,
      credentials
    );
    
    if (result.success) {
      toast({
        title: 'Connection Successful',
        description: result.message
      });
      return true;
    } else {
      toast({
        title: 'Connection Failed',
        description: result.message,
        variant: 'destructive'
      });
      return false;
    }
  };
  
  // Handle EMR update settings
  const handleUpdateSettings = (integration: any, emrInfo: EMRIntegrationInfo) => {
    setSelectedEMR(emrInfo);
    setConfigDialogOpen(true);
  };
  
  // Handle EMR disconnection
  const handleDisconnectEMR = async (integrationId: string, emrName: string) => {
    const result = await disconnectEMR(integrationId);
    
    if (result.success) {
      toast({
        title: 'Disconnected',
        description: result.message
      });
    } else {
      toast({
        title: 'Disconnect Failed',
        description: result.message,
        variant: 'destructive'
      });
    }
  };
  
  // Handle EMR deletion
  const handleDeleteEMR = async (integrationId: string, emrName: string) => {
    const result = await deleteEMRIntegration(integrationId);
    
    if (result.success) {
      toast({
        title: 'Integration Removed',
        description: result.message
      });
    } else {
      toast({
        title: 'Removal Failed',
        description: result.message,
        variant: 'destructive'
      });
    }
  };
  
  // Handle EMR sync
  const handleSyncEMR = async (integrationId: string, emrName: string) => {
    const result = await syncEMRData(integrationId);
    
    if (result.success) {
      toast({
        title: 'Sync Completed',
        description: result.message
      });
    } else {
      toast({
        title: 'Sync Failed',
        description: result.message,
        variant: 'destructive'
      });
    }
  };
  
  // Find connected integrations for each EMR
  const getIntegrationForEMR = (emrType: string) => {
    return emrIntegrations.find(
      integration => integration.provider_type === emrType
    );
  };

  // Get ABHA integration specifically
  const abhaIntegration = getIntegrationForEMR('abha');
  const abhaSystemInfo = EMR_SYSTEMS.find(emr => emr.type === 'abha');
  
  const connectedCount = emrIntegrations.filter(i => i.is_connected).length;

  const badges = [
    { label: 'Secure Integration', variant: 'default' as const, icon: Shield },
    { label: `${connectedCount} Connected`, variant: 'secondary' as const, icon: Database },
    { label: 'Auto Sync', variant: 'outline' as const, icon: RefreshCw }
  ];

  const headerActions = (
    <Button onClick={() => setAddNewDialogOpen(true)} className="flex gap-2 min-h-[40px] touch-manipulation text-xs sm:text-sm">
      <FilePlus className="w-4 h-4 flex-shrink-0" />
      <span className="hidden sm:inline">Add EMR System</span>
      <span className="sm:hidden">Add EMR</span>
    </Button>
  );

  return (
    <InteroperabilityMobileLayout
      title="EMR Integrations"
      description="Connect to your Electronic Medical Record (EMR) systems to automatically sync patient data, medical records, and appointments securely"
      icon={Database}
      badges={badges}
      headerActions={headerActions}
    >
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Integration Information</AlertTitle>
        <AlertDescription>
          Connect your EMR systems to automatically sync patient data, medical records, and appointments.
          Your data is securely stored and only accessible to you and your authorized healthcare providers.
        </AlertDescription>
      </Alert>

      {/* ABHA Integration - Featured */}
      {abhaSystemInfo && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-semibold">Forecura Platform Integration</h2>
            <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200">
              Featured
            </Badge>
          </div>
          <ABHAIntegrationCard
            integration={abhaIntegration}
            onConnect={() => handleConnectEMR(abhaSystemInfo)}
            onDisconnect={() => abhaIntegration && handleDisconnectEMR(abhaIntegration.id, abhaSystemInfo.name)}
            onDelete={() => abhaIntegration && handleDeleteEMR(abhaIntegration.id, abhaSystemInfo.name)}
            onSync={() => abhaIntegration && handleSyncEMR(abhaIntegration.id, abhaSystemInfo.name)}
            onSettings={() => abhaIntegration && handleUpdateSettings(abhaIntegration, abhaSystemInfo)}
            isLoading={loading}
            isSyncing={syncing}
          />
        </div>
      )}

      {/* Other EMR Systems */}
      <div className="space-y-4">
        <h3 className="text-lg font-medium text-muted-foreground">Other EMR Systems</h3>
      
      {loading ? (
        <Card>
          <CardContent className="flex items-center justify-center p-6">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </CardContent>
        </Card>
      ) : connectedCount === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center p-6 text-center">
            <p className="text-muted-foreground mb-2">No EMR systems connected yet</p>
            <p className="text-sm text-muted-foreground mb-4">
              Connect to your EMR systems to automatically sync your health data
            </p>
            <Button onClick={() => setAddNewDialogOpen(true)}>
              Connect an EMR System
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {emrIntegrations
            .filter(integration => integration.is_connected)
            .map(integration => {
              const emrInfo = EMR_SYSTEMS.find(
                emr => emr.type === integration.provider_type
              ) || EMR_SYSTEMS.find(emr => emr.id === 'other')!;
              
              return (
                <EMRSystemCard
                  key={integration.id}
                  emrInfo={emrInfo}
                  integration={integration}
                  onConnect={() => handleConnectEMR(emrInfo)}
                  onDisconnect={() => handleDisconnectEMR(integration.id, emrInfo.name)}
                  onDelete={() => handleDeleteEMR(integration.id, emrInfo.name)}
                  onSync={() => handleSyncEMR(integration.id, emrInfo.name)}
                  onSettings={() => handleUpdateSettings(integration, emrInfo)}
                  isLoading={loading}
                  isSyncing={syncing}
                />
              );
            })}
        </div>
      )}
      </div>
      
      {/* Add New EMR Dialog */}
      <Dialog open={addNewDialogOpen} onOpenChange={setAddNewDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Add EMR System</DialogTitle>
            <DialogDescription>
              Select an EMR system to integrate with your account.
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid grid-cols-1 gap-3 sm:gap-4 mt-4 max-h-[60vh] overflow-y-auto py-2">
            {EMR_SYSTEMS.map(emr => {
              const isConnected = !!getIntegrationForEMR(emr.type)?.is_connected;
              
              return (
                <Card 
                  key={emr.id} 
                  className={`cursor-pointer transition-colors hover:bg-muted/50 touch-manipulation ${
                    isConnected ? 'border-primary/30 bg-primary/5' : ''
                  }`}
                  onClick={() => {
                    setAddNewDialogOpen(false);
                    handleConnectEMR(emr);
                  }}
                >
                  <CardContent className="p-3 sm:p-4 flex flex-col items-start">
                    <h3 className="font-semibold text-sm sm:text-base">{emr.name}</h3>
                    <p className="text-xs sm:text-sm text-muted-foreground mt-1 line-clamp-2">
                      {emr.description}
                    </p>
                    {isConnected && (
                      <Badge className="mt-2" variant="outline">Connected</Badge>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>
      
      {/* EMR Configuration Dialog */}
      {selectedEMR && (
        <EMRConnectionDialog
          isOpen={configDialogOpen}
          onClose={() => setConfigDialogOpen(false)}
          onSubmit={handleSubmitEMRSettings}
          emrInfo={selectedEMR}
          isLoading={loading}
          initialApiSettings={
            getIntegrationForEMR(selectedEMR.type)?.api_settings
          }
          initialCredentials={{}} // We don't show existing credentials for security
        />
      )}
    </InteroperabilityMobileLayout>
  );
};

export default EMRIntegrationsPage;
