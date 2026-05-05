import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  Users, 
  UserPlus, 
  Shield, 
  Clock, 
  Building2, 
  Download,
  CheckSquare
} from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Checkbox } from '@/components/ui/checkbox';

export const BulkOperationsPanel: React.FC = () => {
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [bulkAction, setBulkAction] = useState<string>('');
  const [showPanel, setShowPanel] = useState(false);

  const bulkActions = [
    { value: 'assign_role', label: 'Assign Role', icon: Shield },
    { value: 'change_org', label: 'Transfer Organization', icon: Building2 },
    { value: 'extend_trial', label: 'Extend Trial Period', icon: Clock },
    { value: 'convert_permanent', label: 'Convert to Permanent', icon: UserPlus },
    { value: 'export', label: 'Export User Data', icon: Download },
  ];

  const handleBulkAction = () => {
    if (!bulkAction || selectedUsers.length === 0) {
      return;
    }
    
    // Bulk action logic will be implemented when called
    console.log(`Performing ${bulkAction} on ${selectedUsers.length} users`);
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <CheckSquare className="h-5 w-5" />
              Bulk Operations
              {selectedUsers.length > 0 && (
                <Badge variant="secondary">{selectedUsers.length} selected</Badge>
              )}
            </CardTitle>
            <CardDescription>
              Perform actions on multiple users simultaneously
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowPanel(!showPanel)}
          >
            {showPanel ? 'Hide' : 'Show'} Panel
          </Button>
        </div>
      </CardHeader>

      {showPanel && (
        <CardContent className="space-y-4">
          {selectedUsers.length === 0 && (
            <Alert>
              <AlertDescription>
                Select users from the user list to perform bulk operations. This feature will be available once users are selected.
              </AlertDescription>
            </Alert>
          )}

          {/* Bulk Action Selector */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Select Action</label>
            <Select value={bulkAction} onValueChange={setBulkAction}>
              <SelectTrigger>
                <SelectValue placeholder="Choose an action..." />
              </SelectTrigger>
              <SelectContent>
                {bulkActions.map((action) => (
                  <SelectItem key={action.value} value={action.value}>
                    <div className="flex items-center gap-2">
                      <action.icon className="h-4 w-4" />
                      {action.label}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Action-specific Options */}
          {bulkAction === 'assign_role' && (
            <div className="space-y-2">
              <label className="text-sm font-medium">New Role</label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Select role..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="patient">Patient</SelectItem>
                  <SelectItem value="physician">Physician</SelectItem>
                  <SelectItem value="nurse">Nurse</SelectItem>
                  <SelectItem value="pa_admin">PA Admin</SelectItem>
                  <SelectItem value="org_admin">Org Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {bulkAction === 'extend_trial' && (
            <div className="space-y-2">
              <label className="text-sm font-medium">Extension Period (days)</label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Select duration..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">7 days</SelectItem>
                  <SelectItem value="14">14 days</SelectItem>
                  <SelectItem value="30">30 days</SelectItem>
                  <SelectItem value="60">60 days</SelectItem>
                  <SelectItem value="90">90 days</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Execute Button */}
          <div className="flex gap-2">
            <Button
              onClick={handleBulkAction}
              disabled={!bulkAction || selectedUsers.length === 0}
              className="flex-1"
            >
              Execute Bulk Action
            </Button>
            {selectedUsers.length > 0 && (
              <Button
                variant="outline"
                onClick={() => setSelectedUsers([])}
              >
                Clear Selection
              </Button>
            )}
          </div>

          {/* Safety Notice */}
          {selectedUsers.length > 10 && (
            <Alert variant="destructive">
              <AlertDescription>
                You are about to modify {selectedUsers.length} users. Please review your selection carefully before proceeding.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      )}
    </Card>
  );
};
