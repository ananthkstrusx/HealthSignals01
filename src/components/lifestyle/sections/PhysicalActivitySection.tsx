
import React, { useState } from 'react';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Plus, Edit, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { PhysicalActivityEntry } from '../data-models';
import PhysicalActivityForm from '../forms/PhysicalActivityForm';

interface PhysicalActivitySectionProps {
  activities: PhysicalActivityEntry[];
  addActivity: (activity: Omit<PhysicalActivityEntry, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => Promise<boolean>;
  updateActivity: (id: string, updates: Partial<PhysicalActivityEntry>) => Promise<boolean>;
  deleteActivity: (id: string) => Promise<boolean>;
}

const PhysicalActivitySection: React.FC<PhysicalActivitySectionProps> = ({ 
  activities, 
  addActivity,
  updateActivity,
  deleteActivity
}) => {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<PhysicalActivityEntry | null>(null);

  const handleEdit = (activity: PhysicalActivityEntry) => {
    setEditingActivity(activity);
    setIsAddModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this activity?')) {
      await deleteActivity(id);
    }
  };

  const handleFormSubmit = async (data: Omit<PhysicalActivityEntry, 'id' | 'user_id' | 'created_at' | 'updated_at'>): Promise<boolean> => {
    try {
      if (editingActivity) {
        const success = await updateActivity(editingActivity.id, data);
        if (success) {
          setIsAddModalOpen(false);
          setEditingActivity(null);
        }
        return success;
      } else {
        const success = await addActivity(data);
        if (success) {
          setIsAddModalOpen(false);
        }
        return success;
      }
    } catch (error) {
      console.error('Error submitting activity:', error);
      return false;
    }
  };

  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), 'MMM dd, yyyy');
    } catch (error) {
      return dateString;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-medium">Physical Activities</h3>
        <Button 
          onClick={() => {
            setEditingActivity(null);
            setIsAddModalOpen(true);
          }}
        >
          <Plus className="mr-2 h-4 w-4" /> Add Activity
        </Button>
      </div>

      {activities.length === 0 ? (
        <div className="text-center p-4 border rounded-md bg-muted/50">
          <p className="text-muted-foreground">No physical activities recorded yet.</p>
          <Button
            variant="outline"
            className="mt-2"
            onClick={() => {
              setEditingActivity(null);
              setIsAddModalOpen(true);
            }}
          >
            <Plus className="mr-2 h-4 w-4" /> Add Your First Activity
          </Button>
        </div>
      ) : (
        <div className="border rounded-md">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Activity Type</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Intensity</TableHead>
                <TableHead>Steps</TableHead>
                <TableHead>Calories</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {activities.map((activity) => (
                <TableRow key={activity.id}>
                  <TableCell>{activity.activity_date}</TableCell>
                  <TableCell>{activity.activity_type}</TableCell>
                  <TableCell>{activity.duration_minutes} mins</TableCell>
                  <TableCell>{activity.intensity_level || 'N/A'}</TableCell>
                  <TableCell>{activity.steps || 'N/A'}</TableCell>
                  <TableCell>{activity.calories_burned || 'N/A'}</TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button variant="ghost" size="icon" onClick={() => handleEdit(activity)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(activity.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <PhysicalActivityForm
        open={isAddModalOpen}
        onOpenChange={setIsAddModalOpen}
        onSubmit={handleFormSubmit}
        initialData={editingActivity}
      />
    </div>
  );
};

export default PhysicalActivitySection;
