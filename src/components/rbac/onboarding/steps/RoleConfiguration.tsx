
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Shield, CheckCircle2, Settings } from 'lucide-react';
import { RolePermissionManager } from '../../RolePermissionManager';

interface RoleConfigurationProps {
  onComplete: () => void;
}

export const RoleConfiguration: React.FC<RoleConfigurationProps> = ({ onComplete }) => {
  const [isConfigured, setIsConfigured] = useState(false);

  // Auto-complete this step since role permissions have defaults
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsConfigured(true);
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="space-y-6">
      <div className="text-center">
        <Shield className="w-12 h-12 mx-auto text-primary mb-4" />
        <h3 className="text-lg font-semibold">Configure Role Permissions</h3>
        <p className="text-muted-foreground">
          Set up role-based access control permissions for your organization
        </p>
      </div>

      {/* Quick Setup Info */}
      <Card className="border-green-200 bg-green-50">
        <CardContent className="pt-4">
          <div className="flex items-center">
            <CheckCircle2 className="w-5 h-5 text-green-600 mr-2" />
            <div>
              <p className="text-sm font-medium">Default Permissions Applied</p>
              <p className="text-xs text-muted-foreground">
                Role permissions have been configured with secure defaults. You can customize them below or continue with the current settings.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Role Permission Manager */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center text-sm">
            <Settings className="w-4 h-4 mr-2" />
            Permission Configuration (Optional)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <RolePermissionManager />
        </CardContent>
      </Card>

      {/* Complete Button */}
      <Button 
        onClick={onComplete} 
        className="w-full"
        disabled={!isConfigured}
      >
        {isConfigured ? 'Complete Role Configuration' : 'Configuring...'}
      </Button>
    </div>
  );
};
