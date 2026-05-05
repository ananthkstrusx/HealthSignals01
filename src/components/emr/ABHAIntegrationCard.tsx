import React, { useState } from 'react';
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Shield, 
  User, 
  FileText, 
  Globe, 
  CheckCircle, 
  AlertTriangle,
  Loader2,
  Settings,
  RefreshCw,
  Trash2
} from 'lucide-react';
import { UserEMRIntegration } from '@/types/emr';

interface ABHAIntegrationCardProps {
  integration?: UserEMRIntegration;
  onConnect: () => void;
  onDisconnect: () => void;
  onDelete: () => void;
  onSync: () => void;
  onSettings: () => void;
  isLoading?: boolean;
  isSyncing?: boolean;
}

const ABHAIntegrationCard: React.FC<ABHAIntegrationCardProps> = ({
  integration,
  onConnect,
  onDisconnect,
  onDelete,
  onSync,
  onSettings,
  isLoading = false,
  isSyncing = false
}) => {
  const [showDetails, setShowDetails] = useState(false);

  const isConnected = integration?.is_connected;
  const lastSync = integration?.last_sync_at;

  const forecuraFeatures = [
    { icon: Shield, label: 'Secure Health ID Integration', enabled: isConnected },
    { icon: User, label: 'Patient Consent Management', enabled: isConnected },
    { icon: FileText, label: 'Digital Health Records', enabled: isConnected },
    { icon: Globe, label: 'Cross-Provider Interoperability', enabled: isConnected }
  ];

  return (
    <Card className={`transition-all duration-200 ${
      isConnected 
        ? 'border-primary/30 bg-primary/5 shadow-lg' 
        : 'hover:shadow-md border-border'
    }`}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <CardTitle className="text-lg">ABHA Integration</CardTitle>
              <p className="text-sm text-muted-foreground">
                Forecura Platform × Ayushman Bharat
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isConnected ? (
              <Badge variant="default" className="bg-green-600 hover:bg-green-700">
                <CheckCircle className="w-3 h-3 mr-1" />
                Connected
              </Badge>
            ) : (
              <Badge variant="outline">
                <AlertTriangle className="w-3 h-3 mr-1" />
                Not Connected
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Integration Features */}
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-muted-foreground">Forecura Platform Features</h4>
          <div className="grid grid-cols-1 gap-2">
            {forecuraFeatures.map((feature, index) => (
              <div 
                key={index}
                className={`flex items-center gap-2 p-2 rounded-md transition-colors ${
                  feature.enabled 
                    ? 'bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300' 
                    : 'bg-muted/50 text-muted-foreground'
                }`}
              >
                <feature.icon className="w-4 h-4" />
                <span className="text-sm">{feature.label}</span>
                {feature.enabled && (
                  <CheckCircle className="w-3 h-3 ml-auto text-green-600" />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Connection Details */}
        {isConnected && integration && (
          <div className="space-y-2">
            <button
              onClick={() => setShowDetails(!showDetails)}
              className="text-sm text-primary hover:underline"
            >
              {showDetails ? 'Hide' : 'Show'} Connection Details
            </button>
            
            {showDetails && (
              <div className="bg-muted/30 rounded-md p-3 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Provider ID:</span>
                  <span className="font-mono text-xs">
                    {integration.api_settings?.provider_id || 'N/A'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Gateway:</span>
                  <span className="font-mono text-xs">
                    {integration.api_settings?.gateway_url || 'N/A'}
                  </span>
                </div>
                {lastSync && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Last Sync:</span>
                    <span className="text-xs">
                      {new Date(lastSync).toLocaleDateString()}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-2 pt-2">
          {isConnected ? (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={onSync}
                disabled={isLoading || isSyncing}
                className="flex-1"
              >
                {isSyncing ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : (
                  <RefreshCw className="w-4 h-4 mr-2" />
                )}
                Sync Health Data
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={onSettings}
                disabled={isLoading}
              >
                <Settings className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={onDelete}
                disabled={isLoading}
                className="text-destructive hover:text-destructive"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </>
          ) : (
            <Button
              onClick={onConnect}
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <Shield className="w-4 h-4 mr-2" />
              )}
              Connect to ABHA
            </Button>
          )}
        </div>

        {/* Integration Benefits */}
        <div className="bg-muted/20 rounded-md p-3 mt-4">
          <h4 className="text-sm font-medium mb-2">Integration Benefits</h4>
          <ul className="text-xs text-muted-foreground space-y-1">
            <li>• Seamless access to patient health records across India</li>
            <li>• Secure digital health ID management</li>
            <li>• Automated consent workflows</li>
            <li>• Real-time health data synchronization</li>
            <li>• Compliance with ABDM standards</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};

export default ABHAIntegrationCard;