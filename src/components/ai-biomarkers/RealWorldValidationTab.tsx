
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Database, Upload, CheckCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

const RealWorldValidationTab: React.FC = () => {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [formData, setFormData] = useState({
    studyId: '',
    participantId: '',
    age: 25,
    gender: 'female',
    ethnicity: 'Asian',
    fitzpatrickScale: 'III'
  });

  const handleSubmitValidationData = async () => {
    try {
      setIsUploading(true);
      
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        console.error('User not authenticated');
        return;
      }
      
      const validationEntry = {
        user_id: user.id,
        study_id: formData.studyId,
        participant_id: formData.participantId,
        fitzpatrick_scale: formData.fitzpatrickScale,
        age: formData.age,
        gender: formData.gender,
        ethnicity: formData.ethnicity,
        measured_biomarkers: {},
        measured_vitals: {},
        ground_truth_values: {},
        clinical_context: {},
        regulatory_metadata: {}
      };
      
      const { error } = await supabase
        .from('real_world_validation_data')
        .insert([validationEntry]);
      
      if (error) throw error;
      
      setUploadSuccess(true);
      setTimeout(() => setUploadSuccess(false), 3000);
    } catch (error) {
      console.error('Failed to submit validation data:', error);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="border-green-200 bg-green-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5 text-green-600" />
            Real-World Validation Data
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="studyId">Study ID</Label>
              <Input
                id="studyId"
                value={formData.studyId}
                onChange={(e) => setFormData(prev => ({ ...prev, studyId: e.target.value }))}
                placeholder="STUDY-001"
              />
            </div>
            <div>
              <Label htmlFor="participantId">Participant ID</Label>
              <Input
                id="participantId"
                value={formData.participantId}
                onChange={(e) => setFormData(prev => ({ ...prev, participantId: e.target.value }))}
                placeholder="P-001"
              />
            </div>
            <div>
              <Label htmlFor="age">Age</Label>
              <Input
                id="age"
                type="number"
                value={formData.age}
                onChange={(e) => setFormData(prev => ({ ...prev, age: parseInt(e.target.value) || 25 }))}
                min={18}
                max={100}
              />
            </div>
            <div>
              <Label htmlFor="fitzpatrick">Fitzpatrick Scale</Label>
              <select
                id="fitzpatrick"
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                value={formData.fitzpatrickScale}
                onChange={(e) => setFormData(prev => ({ ...prev, fitzpatrickScale: e.target.value }))}
              >
                <option value="I">I</option>
                <option value="II">II</option>
                <option value="III">III</option>
                <option value="IV">IV</option>
                <option value="V">V</option>
                <option value="VI">VI</option>
              </select>
            </div>
          </div>
          
          <Button 
            onClick={handleSubmitValidationData}
            disabled={isUploading}
            className="w-full"
          >
            {isUploading ? (
              <>
                <Upload className="h-4 w-4 mr-2 animate-spin" />
                Uploading Data...
              </>
            ) : uploadSuccess ? (
              <>
                <CheckCircle className="h-4 w-4 mr-2" />
                Upload Successful!
              </>
            ) : (
              <>
                <Upload className="h-4 w-4 mr-2" />
                Submit Validation Data
              </>
            )}
          </Button>

          <div className="flex gap-2 flex-wrap">
            <Badge variant="outline">
              Real-World Data
            </Badge>
            <Badge variant="default">
              Clinical Validation
            </Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default RealWorldValidationTab;
