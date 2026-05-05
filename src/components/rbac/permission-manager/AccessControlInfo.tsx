
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ShieldAlert } from 'lucide-react';

const AccessControlInfo: React.FC = () => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <ShieldAlert className="mr-2 h-5 w-5 text-amber-500" />
          Access Control Information
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4 text-sm">
          <div>
            <h3 className="font-medium">Default Role Access</h3>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li><span className="font-medium">Super User:</span> Complete access to all features including admin settings</li>
              <li><span className="font-medium">Organization Admin:</span> Access to organization management and user management</li>
              <li><span className="font-medium">Physician:</span> Access to patient data, clinical information, and medical records</li>
              <li><span className="font-medium">Nurse:</span> Limited access to patient data and clinical information</li>
              <li><span className="font-medium">Patient:</span> Access only to their own health data and consent management</li>
            </ul>
          </div>
          <div>
            <h3 className="font-medium">How Access Control Works</h3>
            <p className="mt-2">
              Permissions are checked whenever a user attempts to access a protected feature or page.
              The system verifies the user's role against the permission requirements before allowing access.
            </p>
          </div>
          <div>
            <h3 className="font-medium">Permission Hierarchy</h3>
            <p className="mt-2">
              Super Users have the highest level of access, followed by Organization Admins, then Physicians, 
              Nurses, and finally Patients with the most restricted access to only their own data.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default AccessControlInfo;
