
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Users, UserPlus, CheckCircle2, Upload } from 'lucide-react';
import { AddUserForm } from '../../user-manager/AddUserForm';
import { CsvImport } from '../../user-manager/CsvImport';
import { useUsers } from '../../user-manager/useUsers';

interface UserProvisioningProps {
  onComplete: () => void;
}

export const UserProvisioning: React.FC<UserProvisioningProps> = ({ onComplete }) => {
  const { users, organizations, fetchUsers } = useUsers();
  const [activeTab, setActiveTab] = useState<'single' | 'bulk'>('single');
  const [usersAdded, setUsersAdded] = useState(0);

  const handleUserCreated = () => {
    setUsersAdded(prev => prev + 1);
    fetchUsers();
    
    // Auto-complete if we have at least one user
    if (usersAdded >= 0) {
      setTimeout(() => {
        onComplete();
      }, 1000);
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <Users className="w-12 h-12 mx-auto text-primary mb-4" />
        <h3 className="text-lg font-semibold">Add Team Members</h3>
        <p className="text-muted-foreground">
          Add users to your organization and assign appropriate roles
        </p>
      </div>

      {/* Progress Indicator */}
      <Card className="border-blue-200 bg-blue-50">
        <CardContent className="pt-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Users Added: {users.length}</p>
              <p className="text-xs text-muted-foreground">
                Add at least one user to continue
              </p>
            </div>
            {users.length > 0 && (
              <CheckCircle2 className="w-6 h-6 text-green-600" />
            )}
          </div>
        </CardContent>
      </Card>

      {/* Tab Navigation */}
      <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg">
        <Button
          variant={activeTab === 'single' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => setActiveTab('single')}
          className="flex-1"
        >
          <UserPlus className="w-4 h-4 mr-2" />
          Add Single User
        </Button>
        <Button
          variant={activeTab === 'bulk' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => setActiveTab('bulk')}
          className="flex-1"
        >
          <Upload className="w-4 h-4 mr-2" />
          Bulk Import
        </Button>
      </div>

      {/* Tab Content */}
      {activeTab === 'single' ? (
        <AddUserForm 
          organizations={organizations} 
          onUserCreated={handleUserCreated} 
        />
      ) : (
        <CsvImport 
          onUsersImported={handleUserCreated} 
        />
      )}

      {/* Current Users Summary */}
      {users.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Added Users ({users.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {users.slice(0, 5).map((user) => (
                <div key={user.id} className="flex items-center justify-between text-sm">
                  <span>{user.email}</span>
                  <span className="text-muted-foreground capitalize">{user.role}</span>
                </div>
              ))}
              {users.length > 5 && (
                <p className="text-xs text-muted-foreground">
                  And {users.length - 5} more users...
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Auto-complete button */}
      {users.length > 0 && (
        <Button onClick={onComplete} className="w-full">
          Continue to Role Configuration
        </Button>
      )}
    </div>
  );
};
