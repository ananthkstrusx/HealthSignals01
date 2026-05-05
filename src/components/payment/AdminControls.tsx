
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Settings } from 'lucide-react';
import AdminPricingControls from '@/components/payment/AdminPricingControls';
import { useRegional } from '@/contexts/RegionalContext';

interface AdminControlsProps {
  isAdmin: boolean;
}

const AdminControls: React.FC<AdminControlsProps> = ({ isAdmin }) => {
  const [showAdminControls, setShowAdminControls] = useState(false);
  const { region, country } = useRegional();

  if (!isAdmin) return null;

  return (
    <Card className="border-orange-200 bg-orange-50">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Admin Controls
            {region && (
              <span className="text-sm font-normal text-gray-600">
                ({region}{country ? ` - ${country}` : ''})
              </span>
            )}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowAdminControls(!showAdminControls)}
          >
            {showAdminControls ? 'Hide Controls' : 'Show Controls'}
          </Button>
        </CardTitle>
      </CardHeader>
      {showAdminControls && (
        <CardContent>
          <AdminPricingControls userRegion={region} userCountry={country} />
        </CardContent>
      )}
    </Card>
  );
};

export default AdminControls;
