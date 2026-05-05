
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';
import { Database, User, Server, Clock, Calendar } from 'lucide-react';

interface ProfileSystemMetadataProps {
  profileData: any;
  isLoading: boolean;
}

const ProfileSystemMetadata: React.FC<ProfileSystemMetadataProps> = ({
  profileData,
  isLoading
}) => {
  // Format date for display
  const formatDate = (dateString: string) => {
    if (!dateString) return 'Not available';
    try {
      return format(new Date(dateString), 'PPP p');
    } catch (error) {
      return dateString;
    }
  };

  // Determine data source
  const determineDataSource = () => {
    if (!profileData) return 'Unknown';
    if (profileData.data_source) return profileData.data_source;
    if (profileData.imported_from) return `Imported from ${profileData.imported_from}`;
    return 'Manual Entry';
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="space-y-2">
                  <Skeleton className="h-4 w-[100px]" />
                  <Skeleton className="h-6 w-[200px]" />
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="p-6">
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <div className="flex items-center text-sm text-muted-foreground gap-2">
                <Database className="h-4 w-4" />
                <span>Patient ID</span>
              </div>
              <div className="font-medium flex items-center">
                <Badge variant="outline" className="mr-2">
                  {profileData?.id || 'Not assigned'}
                </Badge>
              </div>
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center text-sm text-muted-foreground gap-2">
                <Server className="h-4 w-4" />
                <span>Data Source</span>
              </div>
              <div className="font-medium flex items-center">
                <Badge 
                  variant={determineDataSource() === 'Manual Entry' ? 'outline' : 'default'}
                  className="mr-2"
                >
                  {determineDataSource()}
                </Badge>
              </div>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <div className="flex items-center text-sm text-muted-foreground gap-2">
                <Calendar className="h-4 w-4" />
                <span>Profile Created</span>
              </div>
              <div className="font-medium">
                {profileData?.created_at ? formatDate(profileData.created_at) : 'Not available'}
              </div>
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center text-sm text-muted-foreground gap-2">
                <Clock className="h-4 w-4" />
                <span>Last Updated</span>
              </div>
              <div className="font-medium">
                {profileData?.updated_at ? formatDate(profileData.updated_at) : 'Not available'}
              </div>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <div className="flex items-center text-sm text-muted-foreground gap-2">
                <User className="h-4 w-4" />
                <span>Created By</span>
              </div>
              <div className="font-medium">
                {profileData?.created_by || 'Patient'}
              </div>
            </div>
            
            <div className="space-y-2">
              <div className="text-sm text-muted-foreground">Medical Record Number</div>
              <div className="font-medium">
                {profileData?.medical_id || 'Not assigned'}
              </div>
            </div>
          </div>
          
          {profileData?.center_id && (
            <div className="space-y-2">
              <div className="text-sm text-muted-foreground">Associated Center ID</div>
              <div className="font-medium">{profileData.center_id}</div>
            </div>
          )}

          <div className="mt-6 p-4 bg-muted rounded-md">
            <h4 className="font-medium mb-2">System Notes</h4>
            <p className="text-sm text-muted-foreground">
              This section displays system-generated metadata about your profile. 
              This information is used for system administration and cannot be edited directly.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default ProfileSystemMetadata;
