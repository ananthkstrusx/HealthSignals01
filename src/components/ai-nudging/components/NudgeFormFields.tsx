
import React from 'react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';

interface NudgeFormFieldsProps {
  formData: {
    title: string;
    message: string;
    nudge_type: 'reminder' | 'encouragement' | 'milestone' | 'education';
    target_user_id: string;
    action_complexity: 'low' | 'medium' | 'high';
    timing_preference: string;
  };
  setFormData: React.Dispatch<React.SetStateAction<any>>;
}

const NudgeFormFields: React.FC<NudgeFormFieldsProps> = ({ formData, setFormData }) => {
  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="title">Nudge Title</Label>
          <Input
            id="title"
            placeholder="e.g., Complete your daily health check"
            value={formData.title}
            onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="nudge_type">Nudge Type</Label>
          <Select 
            value={formData.nudge_type} 
            onValueChange={(value: any) => setFormData(prev => ({ ...prev, nudge_type: value }))}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select nudge type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="reminder">Reminder</SelectItem>
              <SelectItem value="encouragement">Encouragement</SelectItem>
              <SelectItem value="milestone">Milestone</SelectItem>
              <SelectItem value="education">Education</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="message">Nudge Message</Label>
        <Textarea
          id="message"
          placeholder="Enter the motivating message for the user..."
          value={formData.message}
          onChange={(e) => setFormData(prev => ({ ...prev, message: e.target.value }))}
          rows={3}
          required
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="action_complexity">Action Complexity</Label>
          <Select 
            value={formData.action_complexity} 
            onValueChange={(value: any) => setFormData(prev => ({ ...prev, action_complexity: value }))}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select complexity" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="low">Low (Simple click/tap)</SelectItem>
              <SelectItem value="medium">Medium (Form completion)</SelectItem>
              <SelectItem value="high">High (Complex task)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="timing">Timing Preference</Label>
          <Select 
            value={formData.timing_preference} 
            onValueChange={(value) => setFormData(prev => ({ ...prev, timing_preference: value }))}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select timing" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="optimal">Optimal (AI-determined)</SelectItem>
              <SelectItem value="immediate">Immediate</SelectItem>
              <SelectItem value="delayed">Delayed</SelectItem>
              <SelectItem value="flexible">Flexible</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </>
  );
};

export default NudgeFormFields;
