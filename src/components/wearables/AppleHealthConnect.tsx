
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Apple, 
  Link, 
  Unlink, 
  RefreshCw, 
  Shield, 
  Clock,
  Smartphone,
  Watch,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff
} from 'lucide-react';
import { useAppleHealthKit, AppleHealthDataType } from '@/hooks/useAppleHealthKit';
import { formatDistanceToNow } from 'date-fns';

interface AppleHealthConnectProps {
  onConnected?: () => void;
}

const dataTypeLabels: Record<AppleHealthDataType, string> = {
  heart_rate: 'Heart Rate',
  steps: 'Steps',
  active_energy: 'Active Energy',
  oxygen_saturation: 'Blood Oxygen',
  ecg: '2-Lead ECG',
  respiratory_rate: 'Respiratory Rate',
  blood_pressure_systolic: 'Blood Pressure (Systolic)',
  blood_pressure_diastolic: 'Blood Pressure (Diastolic)',
  sleep: 'Sleep Analysis',
  distance_walking: 'Walking Distance',
  resting_heart_rate: 'Resting Heart Rate',
  heart_rate_variability: 'HRV'
};

export const AppleHealthConnect: React.FC<AppleHealthConnectProps> = ({ onConnected }) => {
  const {
    loading,
    syncing,
    connection,
    isNativePlatform,
    connectAppleHealth,
    disconnectAppleHealth,
    syncHealthData
  } = useAppleHealthKit();

  const [appleId, setAppleId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleConnect = async () => {
    setError('');
    
    if (!appleId.trim()) {
      setError('Please enter your Apple ID');
      return;
    }
    
    if (!password.trim()) {
      setError('Please enter your password');
      return;
    }

    const success = await connectAppleHealth(appleId, password);
    if (success) {
      setAppleId('');
      setPassword('');
      onConnected?.();
    }
  };

  const handleDisconnect = async () => {
    await disconnectAppleHealth();
  };

  const handleSync = async () => {
    await syncHealthData();
  };

  if (connection.isConnected) {
    return (
      <Card className="border-green-500/20 bg-green-500/5">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-gray-900 to-gray-700 flex items-center justify-center">
                <Apple className="h-7 w-7 text-white" />
              </div>
              <div>
                <CardTitle className="flex items-center gap-2">
                  Apple Health
                  <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-500/20">
                    <CheckCircle2 className="h-3 w-3 mr-1" />
                    Connected
                  </Badge>
                </CardTitle>
                <CardDescription className="flex items-center gap-1 mt-1">
                  <Shield className="h-3 w-3" />
                  {connection.appleId}
                </CardDescription>
              </div>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {/* Device Info */}
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <Smartphone className="h-4 w-4" />
              <span>iPhone</span>
            </div>
            <div className="flex items-center gap-1">
              <Watch className="h-4 w-4" />
              <span>Apple Watch</span>
            </div>
            {connection.lastSyncAt && (
              <div className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                <span>Last sync: {formatDistanceToNow(new Date(connection.lastSyncAt), { addSuffix: true })}</span>
              </div>
            )}
          </div>

          {/* Synced Data Types */}
          <div>
            <Label className="text-sm font-medium mb-2 block">Synced Data Types</Label>
            <div className="flex flex-wrap gap-1.5">
              {connection.permissions.map(type => (
                <Badge key={type} variant="secondary" className="text-xs">
                  {dataTypeLabels[type] || type}
                </Badge>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-2 pt-2">
            <Button 
              onClick={handleSync} 
              disabled={syncing || loading}
              className="flex-1"
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${syncing ? 'animate-spin' : ''}`} />
              {syncing ? 'Syncing...' : 'Sync Now'}
            </Button>
            <Button 
              variant="outline" 
              onClick={handleDisconnect}
              disabled={loading}
              className="text-destructive hover:text-destructive"
            >
              <Unlink className="h-4 w-4 mr-2" />
              Disconnect
            </Button>
          </div>

          {!isNativePlatform && (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                For real-time sync with Apple Watch, please use the iOS app. 
                Web sync uses cached data from your last native app session.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-gray-900 to-gray-700 flex items-center justify-center">
            <Apple className="h-7 w-7 text-white" />
          </div>
          <div>
            <CardTitle>Connect Apple Health</CardTitle>
            <CardDescription>
              Sync your health data from iPhone and Apple Watch
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="appleId">Apple ID</Label>
            <Input
              id="appleId"
              type="email"
              placeholder="your.email@icloud.com"
              value={appleId}
              onChange={(e) => setAppleId(e.target.value)}
              disabled={loading}
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your Apple ID password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-0 top-0 h-full px-3"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <Alert>
            <Shield className="h-4 w-4" />
            <AlertDescription>
              Your credentials are securely encrypted and only used to authorize 
              Apple HealthKit access. We never store your password in plain text.
            </AlertDescription>
          </Alert>
        </div>

        {/* Data types to sync */}
        <div>
          <Label className="text-sm font-medium mb-2 block">Data Types to Sync</Label>
          <div className="flex flex-wrap gap-1.5">
            <Badge variant="secondary">Heart Rate</Badge>
            <Badge variant="secondary">2-Lead ECG</Badge>
            <Badge variant="secondary">Steps</Badge>
            <Badge variant="secondary">Blood Oxygen</Badge>
            <Badge variant="secondary">Active Energy</Badge>
            <Badge variant="secondary">Sleep</Badge>
            <Badge variant="secondary">HRV</Badge>
            <Badge variant="secondary">+5 more</Badge>
          </div>
        </div>

        <Button 
          onClick={handleConnect} 
          disabled={loading}
          className="w-full"
        >
          {loading ? (
            <>
              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
              Connecting...
            </>
          ) : (
            <>
              <Link className="h-4 w-4 mr-2" />
              Connect Apple Health
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
};

export default AppleHealthConnect;
