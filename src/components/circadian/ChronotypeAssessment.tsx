
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Moon, Sun, Sunset, Clock, Loader2 } from 'lucide-react';
import { useCircadian } from '@/contexts/CircadianRhythmContext';
import { UserChronotype, CircadianRhythmSession } from '@/types/circadian';

interface ChronotypeAssessmentProps {
  chronotype: UserChronotype | null;
  sessions: CircadianRhythmSession[];
}

export const ChronotypeAssessment: React.FC<ChronotypeAssessmentProps> = ({ chronotype, sessions }) => {
  const { updateChronotype, isLoading: circadianLoading } = useCircadian();
  const [selectedChronotype, setSelectedChronotype] = useState<'morning' | 'intermediate' | 'evening'>(
    chronotype?.chronotype_class || 'intermediate'
  );
  const [isUpdating, setIsUpdating] = useState(false);

  const handleUpdateChronotype = async () => {
    setIsUpdating(true);
    try {
      await updateChronotype(selectedChronotype);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleChronotypeChange = (value: string) => {
    if (value === 'morning' || value === 'intermediate' || value === 'evening') {
      setSelectedChronotype(value);
    }
  };

  const getChronotypeIcon = (type: string) => {
    switch (type) {
      case 'morning': return <Sun className="h-5 w-5 text-yellow-500" />;
      case 'evening': return <Moon className="h-5 w-5 text-blue-500" />;
      case 'intermediate': return <Sunset className="h-5 w-5 text-orange-500" />;
      default: return <Clock className="h-5 w-5 text-gray-500" />;
    }
  };

  const getChronotypeColor = (type: string) => {
    switch (type) {
      case 'morning': return 'bg-yellow-100 text-yellow-800';
      case 'evening': return 'bg-blue-100 text-blue-800';
      case 'intermediate': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-blue-600" />
            Chronotype Assessment
          </CardTitle>
        </CardHeader>
        <CardContent>
          {chronotype ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {getChronotypeIcon(chronotype.chronotype_class)}
                  <div>
                    <div className="font-medium capitalize">{chronotype.chronotype_class} Type</div>
                    <div className="text-sm text-gray-600">
                      Confidence: {(chronotype.confidence_score * 100).toFixed(1)}%
                    </div>
                  </div>
                </div>
                <Badge className={getChronotypeColor(chronotype.chronotype_class)}>
                  {chronotype.chronotype_class}
                </Badge>
              </div>
              
              <div className="text-sm text-gray-600">
                Last assessed: {new Date(chronotype.last_assessment_date).toLocaleDateString()}
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <Clock className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <h3 className="text-lg font-medium mb-2">No Chronotype Data</h3>
              <p className="text-sm text-gray-600 mb-4">
                Complete multiple biomarker scans to determine your chronotype automatically, or set it manually below.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Manual Chronotype Selection</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <RadioGroup value={selectedChronotype} onValueChange={handleChronotypeChange}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="morning" id="morning" />
                <Label htmlFor="morning" className="flex items-center gap-2">
                  <Sun className="h-4 w-4 text-yellow-500" />
                  Morning Type - I'm naturally most alert in the morning
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="intermediate" id="intermediate" />
                <Label htmlFor="intermediate" className="flex items-center gap-2">
                  <Sunset className="h-4 w-4 text-orange-500" />
                  Intermediate Type - I'm flexible with my sleep schedule
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="evening" id="evening" />
                <Label htmlFor="evening" className="flex items-center gap-2">
                  <Moon className="h-4 w-4 text-blue-500" />
                  Evening Type - I'm naturally most alert in the evening
                </Label>
              </div>
            </RadioGroup>
            
            <Button 
              onClick={handleUpdateChronotype} 
              className="w-full"
              disabled={isUpdating || circadianLoading}
            >
              {isUpdating || circadianLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : (
                'Update Chronotype'
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {sessions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Session Pattern Analysis</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="p-3 bg-yellow-50 rounded-lg">
                <div className="text-2xl font-bold text-yellow-600">
                  {sessions.filter(s => s.session_type === 'morning').length}
                </div>
                <div className="text-sm text-yellow-800">Morning Sessions</div>
              </div>
              <div className="p-3 bg-orange-50 rounded-lg">
                <div className="text-2xl font-bold text-orange-600">
                  {sessions.filter(s => s.session_type === 'midday').length}
                </div>
                <div className="text-sm text-orange-800">Midday Sessions</div>
              </div>
              <div className="p-3 bg-blue-50 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">
                  {sessions.filter(s => s.session_type === 'evening').length}
                </div>
                <div className="text-sm text-blue-800">Evening Sessions</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ChronotypeAssessment;
